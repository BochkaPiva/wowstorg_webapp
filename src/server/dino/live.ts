import { currentSessionHash } from "@/server/auth/session";
import { randomUUID } from "node:crypto";
import { Park } from "../../../docs/dino/park/simulation.mjs";
import { Records } from "../../../docs/dino/park/records.mjs";
import { fairKey } from "../../../docs/dino/park/duels.mjs";
import { prisma } from "@/server/db";
import { change, command, festival } from "./account";
import {
  artifacts,
  finaleLevel,
  wornPrizes,
  track,
  rooms,
  winPayout,
  calendar,
  describe,
  medals,
  mailRoute,
  mailBag,
  games,
  gameNames,
  type Progress,
  type Result,
} from "@/lib/park";
import { advance, ageAt, stage, type Pet } from "@/app/dino/pet";
import { parkPortrait } from "@/app/dino/Dino";
import { day } from "@/lib/dino-rewards";
import { atRink, freshSignals, leaveSignals, refreshSignals, signal, signalInput, signalsFor } from "./beacons";

type User = { id: string; role: string };
type Round = {
  id: number;
  round: number;
  kind: Result["kind"];
  done: boolean;
  cup: boolean;
  players: number[];
  winner: number;
  frame?: number[];
  cells?: number[];
  shots?: number[];
  blocks?: number[][];
  builders?: number[];
  begin: number;
};
function card(number: number, pet: Pet, g: Progress) {
  return {
    number,
    name: pet.name,
    level: describe(g).level,
    gear: wornPrizes(g),
    title: medals[g.title]?.[2] || "",
    unlocked: g.unlocked,
    recent: g.recent,
    records: g.records,
    plays: g.plays,
  };
}
type Member = { user: User; number: number; id: number; token: string; until: number };
type Award = { user: User; key: string; result: Result };
type Data = { revision: bigint; data: string };
type Tx = import("@prisma/client").Prisma.TransactionClient;
const trials = new Records(undefined);

// Only the simulation is shared. Never include session cookies, private profiles or the
// pathfinding work buffers in the room or forward this checkpoint to the browser.
class Room {
  park = new Park();
  signals = freshSignals(Date.now());
  instance: string = randomUUID();
  members: Member[] = [];
  applied: Record<string, { table: number; round: number; heights: Record<number, number> }> = {};
  awards: Award[] = [];
  board = 0;
  time = Date.now();
  constructor(data: string) {
    const p = this.park;
    if (data) {
      const s = JSON.parse(data);
      this.instance = s.instance;
      if (s.signals) this.signals = s.signals;
      this.members = s.members;
      this.board = s.board;
      this.applied = s.applied;
      this.time = s.time;
      Object.assign(p, s.park, { players: new Map(s.players) });
      Object.assign(p.fair, s.fair, { tables: new Map(s.tables), lights: new Set(s.lights) });
      const game = s.park.game;
      if (game?.team.some((f: { id: number }) => f.id < 0) && game.t >= 0) {
        p.flood(game.team.find((f: { id: number }) => f.id === game.king) ?? game.crown);
      }
    }
    Object.assign(p.fair, { onScore: (t: Round, age: number) => this.result(t, age) });
  }
  encode() {
    const { age, ducks, last, serial, round, game, players, fair } = this.park;
    const { time, board, instance, applied, members } = this;
    return JSON.stringify({
      time,
      board,
      instance,
      signals: this.signals,
      applied,
      members,
      park: { age, ducks, last, serial, round, game },
      players: [...players],
      fair: { age: fair.age, version: fair.version, show: fair.show, showAt: fair.showAt },
      tables: [...fair.tables],
      lights: [...fair.lights],
    });
  }
  remove(member: Member) {
    leaveSignals(this.signals, member.id, Date.now());
    this.members = this.members.filter((m) => m !== member);
    this.park.remove(member.id);
    this.board++;
  }
  advance(now: number) {
    refreshSignals(this.signals, now);
    for (const m of this.members) if (m.until <= now) this.remove(m);
    const dt = 1000 / 30;
    this.time = Math.max(now - 500, this.time);
    while (this.time + dt <= now) {
      const previous = this.park.last;
      this.park.step();
      const last = this.park.last as {
        id: number;
        winner: number | null;
        team: { id: number; score: number; played: boolean }[];
      } | null;
      if (last && previous !== last) {
        const participants = last.team.filter((f) => f.id > 0 && f.played);
        let team = true;
        for (const f of participants) {
          const m = this.members.find((m) => m.id === f.id);
          if (!m) continue;
          this.awards.push({
            user: m.user,
            key: this.instance + "/snow/" + last.id,
            result: {
              kind: "snow",
              key: "snow",
              win: last.winner === m.id,
              social: participants.length > 1,
              score: f.score,
              team,
            },
          });
          team = false;
        }
      }
      this.time += dt;
    }
  }
  async save(tx: Tx) {
    for (const { user, key, result } of this.awards)
      await change(user, key, { op: "result", result }, tx);
    if (this.awards.length) this.board++;
    const data = this.encode();
    const row = await tx.dinoRoom.update({
      where: { id: 1 },
      data: { data, revision: { increment: 1 } },
      select: { revision: true },
    });
    return { revision: row.revision, data };
  }
  result(t: Round, age: number) {
    const stack = t.kind === "stack";
    const height = (t.blocks?.length ?? 1) - 1;
    if (!t.done && (!stack || height < 12)) return;
    if (stack && height === 0) return;
    let run = this.applied[t.kind];
    if (!run || run.table !== t.id || run.round !== t.round) {
      run = { table: t.id, round: t.round, heights: {} };
      this.applied[t.kind] = run;
    }
    const people = t.players.filter((id, side) =>
      id > 0 && (!stack || t.builders?.includes(id)) &&
      (t.kind !== "pucks" || (t.shots?.[side] ?? 0) > 0));
    for (const id of people) {
      const c = this.members.find((m) => m.id === id);
      if (!c) continue;
      const last = run.heights[id];
      if (last !== undefined && (!stack || last >= height)) continue;
      const countTeam = Object.keys(run.heights).length === 0;
      run.heights[id] = height;
      const side = t.players.indexOf(id);
      const win = stack ? height >= 12 : t.winner === id;
      const score = stack
        ? height
        : (t.frame?.[side] ??
          (win
            ? t.kind === "four"
              ? (t.cells?.filter((v) => v === side + 1).length ?? 0)
              : Math.round((age - t.begin) * 1000)
            : 0));
      const outcome = {
        kind: t.kind,
        win,
        score,
        cup: t.cup,
        social: people.length > 1,
        key: fairKey(t.kind, t.cup),
        team: countTeam,
        teamWin: stack ? win : t.winner > 0,
        continuation: stack && last !== undefined,
      };
      this.awards.push({
        user: c.user,
        key: [this.instance, t.id, t.round, stack ? height : 0].join("/"),
        result: outcome,
      });
    }
  }
}

async function locked<T>(work: (room: Room, tx: Tx) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    let rows = await tx.$queryRaw<Data[]>`SELECT revision,data FROM "DinoRoom" WHERE id=1 FOR UPDATE`;
    if (!rows.length) {
      // An unlogged table can be emptied by a database recovery.
      await tx.$executeRaw`INSERT INTO "DinoRoom" (id) VALUES (1) ON CONFLICT DO NOTHING`;
      rows = await tx.$queryRaw<Data[]>`SELECT revision,data FROM "DinoRoom" WHERE id=1 FOR UPDATE`;
    }
    const room = new Room(rows[0].data);
    room.advance(Date.now());
    const value = await work(room, tx);
    const snapshot = await room.save(tx);
    return { value, snapshot };
  });
}

function gameState(room: Room, id: number) {
  return {
    ...room.park.state(),
    signals: signalsFor(room.signals, id, Date.now()),
    visitors: Object.fromEntries(room.members.map((m) => [m.id, m.number])),
  };
}
async function standings(room: Room) {
  const team = await festival();
  const list = await prisma.dinoProfile.findMany({
    where: { user: { isActive: true } },
    select: { number: true, pet: true, progress: true },
  });
  const profiles = new Map<number, ReturnType<typeof card>>();
  const personal = new Map<number, { pet: Pet; progress: Progress }>();
  for (const r of list) {
    const pet = advance(r.pet as unknown as Pet, Date.now()),
      progress = r.progress as unknown as Progress;
    if (!pet.character && !room.members.some((m) => m.number === r.number)) continue;
    calendar(progress, Date.now());
    profiles.set(r.number, card(r.number, pet, progress));
    personal.set(r.number, { pet, progress });
  }
  const ranks: Record<string, number[][]> = {};
  for (const p of profiles.values())
    for (const [key, n] of Object.entries(p.records)) {
      if (key.includes("Day") && !key.endsWith(String(day(Date.now())))) continue;
      (ranks[key] ??= []).push([p.number, n]);
    }
  for (const [key, scores] of Object.entries(ranks))
    scores.sort((a, b) => (/^(rope|golf|four|pucks)/.test(key) ? 1 : -1) * (a[1] - b[1]) || a[0] - b[0]);
  const aurora = [...personal.values()].some(p => p.progress.auroraFinal);
  return { personal, public: { ranks, team: { ...team, aurora }, profiles: Object.fromEntries(profiles) } };
}

// A worker shares reads among all attached SSE streams. Only roll physics forward if the
// checkpoint is still current. A competing POST or another worker wins atomically.
export class Live {
  latest?: Data;
  pending?: Promise<Room>;
  board?: { revision: number; at: number; result: ReturnType<typeof standings> };
  remember(s: Data) {
    if (!this.latest || s.revision > this.latest.revision) this.latest = s;
  }
  async read() {
    const last = this.latest?.revision ?? BigInt(-1);
    const [row] = await prisma.$queryRaw<
      Data[]
    >`SELECT revision,CASE WHEN revision=${last} THEN '' ELSE data END AS data FROM "DinoRoom" WHERE id=1`;
    if (!row) throw Error("Room reset");
    if (!this.latest || (row.revision < this.latest.revision && !row.revision)) this.latest = row;
    this.remember(row);
    const version = this.latest!;
    const room = new Room(version.data);
    const now = Date.now();
    const active = room.park.game || room.park.fair.tables.size;
    // Bot tables advance on input checkpoints, not on stream polling.
    const realtime = room.park.game || [...room.park.fair.tables.values()].some(
      t => !t.local && !t.done && t.kind !== "four",
    );
    const advanceInterval = realtime ? 58 : 180;
    if ((active && now - room.time >= advanceInterval) || room.members.some((m) => m.until <= now)) {
      room.advance(now);
      if (room.awards.length) room.board++;
      const data = room.encode();
      const commit = async (tx: Tx) => {
        const wrote = await tx.dinoRoom.updateMany({
          where: { id: 1, revision: version.revision },
          data: { data, revision: { increment: 1 } },
        });
        if (!wrote.count) return false;
        for (const a of room.awards) await change(a.user, a.key, { op: "result", result: a.result }, tx);
        return true;
      };
      const ok = room.awards.length ? await prisma.$transaction(commit) : await commit(prisma);
      if (ok) this.remember({ revision: version.revision + BigInt(1), data });
      else return new Room(this.latest!.data);
    } else if (!active) room.advance(now);
    return room;
  }
  tick() {
    return (this.pending ??= this.read().finally(() => {
      this.pending = undefined;
    }));
  }
  scores(room: Room) {
    if (!this.board || room.board !== this.board.revision || day(Date.now()) !== day(this.board.at) ||
        Date.now() - this.board.at > 60000) {
      this.board = { revision: room.board, at: Date.now(), result: standings(room) };
      this.board.result.catch(() => {
        this.board = undefined;
      });
    }
    return this.board;
  }
  async command(user: User, token: string, msg: Record<string, unknown>) {
    const { value, snapshot } = await locked(async (room, tx) => {
      const member = room.members.find((m) => m.token === token && m.user.id === user.id);
      if (!member) return false;
      const player = room.park.players.get(member.id);
      const arena = room.park.game as { team: { id: number }[] } | null;
      const inMatch = () => arena?.team.some(f => f.id === member.id) ||
        [...room.park.fair.tables.values()].some((t: Round) => !t.done && t.players.includes(member.id));
      // Internal only. The postcard handler has verified and saved the image.
      if (msg.op === "deliver" && typeof msg.place === "number" && msg.day === day(Date.now())) {
        if (inMatch()) return false;
        const saved = await change(user, "postcard/" + msg.day, {
          op:"deliver", place:msg.place, day:msg.day, x:player.x, y:player.y,
        }, tx);
        room.board++;
        return saved.progress.sentToday;
      }
      if (msg.op === "signal") {
        const input = signalInput.parse(msg);
        const now = Date.now();
        if (input.action === "leave") {
          signal(room.signals, member.id, 0, input, now);
          return true;
        }
        if (!atRink(player) || inMatch()) return false;
        // Admission checks the persisted season. Steps require the same live seat.
        let level = finaleLevel;
        if (input.action === "join") {
          const row = await tx.dinoProfile.findUniqueOrThrow({ where: { userId: user.id }, select: { progress: true } });
          const progress = row.progress as unknown as Progress;
          calendar(progress, now);
          level = describe(progress).level;
          if (level < finaleLevel) return false;
          player.attempt = null;
        }
        const winners = signal(room.signals, member.id, level, input, now);
        for (const id of winners) {
          const m = room.members.find(c => c.id === id);
          if (!m) throw Error("Missing keeper");
          const month = room.signals.month;
          await change(m.user, "finale/" + month, { op: "aurora", month, keeper: true }, tx);
        }
        if (winners.length) room.board++;
        return true;
      }
      if (["join", "sit", "soloStart", "again"].includes(String(msg.op)))
        leaveSignals(room.signals, member.id, Date.now());
      if (["wear", "festival", "claim", "spin", "room", "readStory"].includes(String(msg.op))) {
        const input = command.parse(msg);
        const s = await change(user, randomUUID(), input, tx);
        player.bird = s.progress.bird;
        room.board++;
      } else if (msg.op === "soloStart" || msg.op === "soloFinish") {
        if (inMatch()) return false;
        const result = trials.trial(player, msg, Date.now());
        if (result)
          room.awards.push({
            user,
            key: randomUUID(),
            result: { ...result, kind: msg.kind as Result["kind"], team: true },
          });
      } else if (msg.op === "turn") {
        const table = room.park.fair.tables.get(String(msg.kind));
        if (!table || msg.id !== table.id || msg.round !== table.round || !table.players.includes(member.id))
          return "missed" as const;
        const before = table.step;
        room.park.input(player, msg);
        if (table.local) {
          if (!table.done && table.local.tick < Number(msg.until)) return "missed" as const;
        } else if (table.step === before) return "missed" as const;
      } else room.park.input(player, msg);
      if (!atRink(player)) leaveSignals(room.signals, member.id, Date.now());
      return true;
    });
    this.remember(snapshot);
    return value;
  }
  async join(user: User, req: Request) {
    const tokenHash = await currentSessionHash();
    if (!tokenHash) return new Response(null, { status: 401 });
    const state = await change(user, randomUUID(), { op: "visit" });
    const resume = req.headers.get("last-event-id");
    const { value: member, snapshot } = await locked(async (room) => {
      let m = room.members.find((m) => m.user.id === user.id);
      // Explicit entry wins. An older tab reconnecting automatically cannot steal it back.
      if (m && resume && m.token !== resume) return null;
      const p = m ? room.park.players.get(m.id) : room.park.add();
      Object.assign(p, {
        guest: state.number,
        bird: state.progress.bird,
        skin: 0,
      });
      if (!m) {
        m = { user, id: p.id, number: state.number, token: randomUUID(), until: 0 };
        room.members.push(m);
      }
      m.user = user;
      m.until = Date.now() + 25000;
      m.token = randomUUID();
      room.board++;
      return m;
    });
    this.remember(snapshot);
    const headers = {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-store, no-transform",
      "X-Accel-Buffering": "no",
    };
    if (!member) return new Response("event: replaced\ndata: {}\n\n", { headers });
    const { token, number, id } = member;
    const encoder = new TextEncoder();
    const start = Date.now();
    let closed = false;
    let timer: ReturnType<typeof setTimeout>;
    let lastCheck = start;
    let lastBoard: ReturnType<Live["scores"]> | undefined;
    const rendered = new Map<number, string>();
    let welcome = true;
    let failures = 0;
    const close = (renew = false) => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      if (!renew)
        void locked(async (room) => {
          const m = room.members.find((m) => m.token === token);
          if (m) room.remove(m);
        }).catch(() => {});
    };
    const stream = new ReadableStream<Uint8Array>({
      start: (controller) => {
        const end = (renew = false) => {
          if (closed) return;
          if (renew) controller.enqueue(encoder.encode("event: renew\ndata: {}\n\n"));
          close(renew);
          controller.close();
        };
        req.signal.addEventListener("abort", () => end(), { once: true });
        if (req.signal.aborted) return end();
        controller.enqueue(encoder.encode("retry: 400\nid: " + token + "\n\n"));
        const send = (obj: unknown, event = "") => {
          if (closed) return;
          controller.enqueue(
            encoder.encode(
              (event ? "event: " + event + "\n" : "") + "data: " + JSON.stringify(obj) + "\n\n",
            ),
          );
        };
        function replaced() {
          send({}, "replaced");
          end(true);
        }
        const loop = async () => {
          if (closed) return;
          const now = Date.now();
          let delay = 66;
          try {
            if (now - start > 240000 || (controller.desiredSize ?? 0) < -100) return end(true);
            if (now - lastCheck > 9000) {
              const valid = await prisma.session.findFirst({
                where: {
                  tokenHash,
                  userId: user.id,
                  expiresAt: { gt: new Date() },
                  user: { isActive: true, mustSetPassword: false },
                },
                select: { userId: true },
              });
              if (!valid) return end();
              const refreshed = await locked(async (r) => {
                const m = r.members.find((m) => m.token === token);
                if (!m) return false;
                m.until = Date.now() + 25000;
                return true;
              });
              if (!refreshed.value) return replaced();
              this.remember(refreshed.snapshot);
              lastCheck = now;
            }
            let room = await this.tick();
            if (!room.members.some((m) => m.token === token)) room = await this.tick();
            if (!room.members.some((m) => m.token === token)) return replaced();
            const scores = this.scores(room);
            const data: Record<string, unknown> = gameState(room, id);
            if (!room.park.game && !room.park.fair.tables.size)
              delay = room.members.length > 1 ? 140 : 500;
            else if (!room.park.game && [...room.park.fair.tables.values()].every(t => t.local || t.done))
              delay = 140;
            if (scores !== lastBoard) {
              const result = await scores.result;
              let own = result.personal.get(number);
              if (result.public.team.opened && own && !own.progress.unlocked.includes(10))
                own = await change(user, randomUUID(), { op: "visit" });
              if (!own) return end();
              if (result.public.team.aurora && !own.progress.signalGift) {
                const month = own.progress.month;
                own = await change(user, "park-gift/" + month, { op: "aurora", month, keeper: false });
              }
              const portraits: Record<number, string> = {};
              for (const m of room.members) {
                const record = result.personal.get(m.number);
                if (!record) continue;
                const { pet, progress } = record;
                const appearance = {
                  look: pet.outfit,
                  age: stage(ageAt(pet, Date.now())),
                  sat: pet.sat,
                  mood: pet.mood,
                  heavy: pet.heavy,
                  character: pet.character,
                  gear: wornPrizes(progress),
                };
                const key = JSON.stringify(appearance);
                if (rendered.get(m.number) === key) continue;
                portraits[m.number] = parkPortrait(appearance);
                rendered.set(m.number, key);
              }
              Object.assign(data, result.public, {
                portraits,
                mine: {
                  ...own.progress,
                  ...describe(own.progress),
                  coins: own.pet.coins,
                  sat: own.pet.sat,
                  energy: own.pet.energy,
                  mood: own.pet.mood,
                  trust: own.pet.trust,
                },
              });
              lastBoard = scores;
            }
            if (welcome)
              Object.assign(data, {
                token,
                id,
                guest: number,
                medals,
                mailRoute,
                mailBag,
                games,
                gameNames,
                artifacts,
                partnerCoupons: user.role === "GREENWICH",
                track,
                rooms,
                winPayout,
              });
            send(data, welcome ? "welcome" : "");
            welcome = false;
            failures = 0;
          } catch {
            if (++failures >= 4) return end(true);
            delay = 250;
          }
          if (!closed) timer = setTimeout(() => void loop(), Math.max(12, delay - (Date.now() - now)));
        };
        void loop();
      },
      cancel: () => close(),
    });
    return new Response(stream, { headers });
  }
}
const scope = globalThis as typeof globalThis & { wowPark?: Live };
export const live = process.env.NODE_ENV === "development" ? new Live() : (scope.wowPark ??= new Live());
