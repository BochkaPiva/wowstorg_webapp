import { currentSessionHash } from "@/server/auth/session";
import { randomUUID } from "node:crypto";
import { Park } from "../../../docs/dino/park/simulation.mjs";
import { Records } from "../../../docs/dino/park/records.mjs";
import { fairKey } from "../../../docs/dino/park/duels.mjs";
import { prisma } from "@/server/db";
import { change, festival } from "./account";
import { describe, medals, games, gameNames, type Progress, type Result } from "@/lib/park";
import type { Pet } from "@/app/dino/pet";
import { day } from "@/lib/dino-rewards";

type User = { id: string; role: string };
type Snapshot = Awaited<ReturnType<typeof change>>;
type Connection = {
  player: ReturnType<Park["add"]>;
  user: User;
  state: Snapshot;
  send: (data: unknown, event?: string) => void;
  close: () => void;
};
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
  blocks?: number[][];
  builders?: number[];
  begin: number;
};
function card(number: number, pet: Pet, g: Progress) {
  return {
    number,
    name: pet.name,
    level: describe(g).level,
    item: g.item,
    title: medals[g.title]?.[2] || "",
    unlocked: g.unlocked,
    recent: g.recent,
    records: g.records,
    plays: g.plays,
  };
}
function privateState(c: Connection) {
  const { pet, progress: p } = c.state;
  return { ...describe(p), ...p, coins: pet.coins };
}
export class Live {
  park = new Park();
  ranks = new Records(undefined);
  clients = new Map<string, Connection>();
  profiles = new Map<number, ReturnType<typeof card>>();
  team: Awaited<ReturnType<typeof festival>> | undefined;
  instance = randomUUID();
  last = 0;
  timer?: ReturnType<typeof setInterval>;
  applied = new WeakMap<Round, { round: number; heights: Map<number, number> }>();
  constructor() {
    Object.assign(this.park.fair, { onScore: (t: Round, age: number) => this.result(t, age) });
  }
  board() {
    const ranks: Record<string, number[][]> = {};
    for (const p of this.profiles.values())
      for (const [key, n] of Object.entries(p.records)) {
        if (key.includes("Day") && !key.endsWith(String(day(Date.now())))) continue;
        (ranks[key] ??= []).push([p.number, n]);
      }
    for (const [key, scores] of Object.entries(ranks))
      scores.sort(
        (a, b) => (/^(rope|golf|four|pucks)/.test(key) ? 1 : -1) * (a[1] - b[1]) || a[0] - b[0],
      );
    return {
      ranks,
      profiles: Object.fromEntries(this.profiles),
      visitors: Object.fromEntries([...this.clients.values()].map((v) => [v.player.id, v.state.number])),
      team: this.team,
    };
  }
  publish() {
    const board = this.board();
    for (const c of this.clients.values()) c.send(board);
  }
  async refresh() {
    const opened = this.team?.opened;
    this.team = await festival();
    if (!opened && this.team.opened) {
      for (const c of this.clients.values())
        this.sync(c, await change(c.user, randomUUID(), { op: "visit" }));
    }
    this.publish();
  }
  sync(c: Connection, s: Snapshot) {
    c.state = s;
    Object.assign(c.player, { bird: s.progress.bird });
    this.profiles.set(s.number, card(s.number, s.pet, s.progress));
    c.send({ mine: privateState(c) });
    this.publish();
  }
  result(t: Round, age: number) {
    const stack = t.kind === "stack";
    const height = (t.blocks?.length ?? 1) - 1;
    if (!t.done && (!stack || height < 12)) return;
    if (stack && height === 0) return;
    let run = this.applied.get(t);
    if (!run || run.round !== t.round) {
      run = { round: t.round, heights: new Map() };
      this.applied.set(t, run);
    }
    const people = t.players.filter((id) => id > 0 && (!stack || t.builders?.includes(id)));
    for (const id of people) {
      const c = [...this.clients.values()].find((conn) => conn.player.id === id);
      if (!c) continue;
      const last = run.heights.get(id);
      if (last !== undefined && (!stack || last >= height)) continue;
      const countTeam = run.heights.size === 0;
      run.heights.set(id, height);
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
      this.credit(c, [this.instance, t.id, t.round, stack ? height : 0].join("/"), outcome);
    }
  }
  credit(c: Connection, key: string, result: Result) {
    const apply = async (attempt = 0): Promise<void> => {
      try {
        const state = await change(c.user, key, { op: "result", result });
        this.sync(c, state);
        if (result.team) await this.refresh();
      } catch {
        if (attempt < 4) setTimeout(() => void apply(attempt + 1), 500 * 2 ** attempt);
        else c.send({ issue: "Не удалось подтвердить награду. Проверь соединение." });
      }
    };
    void apply();
  }
  command(user: User, token: string, m: Record<string, unknown>) {
    const c = this.clients.get(token);
    if (!c || c.user.id !== user.id) return false;
    if (m.op === "soloStart" || m.op === "soloFinish") {
      const value = this.ranks.trial(c.player, m);
      if (value) this.credit(c, randomUUID(), { ...value, kind: m.kind as Result["kind"], team: true });
    } else if (m.op !== "companion") this.park.input(c.player, m);
    return true;
  }
  async join(user: User, signal: AbortSignal) {
    const tokenHash = await currentSessionHash();
    if (!tokenHash) return new Response(null, { status: 401 });
    const state = await change(user, randomUUID(), { op: "open" });
    const list = await prisma.dinoProfile.findMany({
      where: {
        user: { isActive: true },
        OR: [
          { pet: { path: ["character"], equals: "boy" } },
          { pet: { path: ["character"], equals: "girl" } },
        ],
      },
      select: { number: true, pet: true, progress: true },
    });
    this.profiles.clear();
    for (const r of list)
      this.profiles.set(
        r.number,
        card(r.number, r.pet as unknown as Pet, r.progress as unknown as Progress),
      );
    this.profiles.set(state.number, card(state.number, state.pet, state.progress));
    this.team = await festival();
    if (signal.aborted) return new Response(null, { status: 204 });
    if ([...this.clients.values()].some((c) => c.user.id === user.id))
      return new Response("event: duplicate\ndata: {}\n\n", {
        headers: { "Content-Type": "text/event-stream" },
      });
    const token = randomUUID();
    const player = this.park.add();
    Object.assign(player, {
      guest: state.number,
      bird: state.progress.bird,
      skin: state.pet.outfit[0] % 10,
    });
    const encoder = new TextEncoder();
    let closed = false;
    let check: ReturnType<typeof setInterval> | undefined;
    const close = () => {
      if (closed) return;
      closed = true;
      clearInterval(check);
      this.clients.delete(token);
      this.park.remove(player.id);
      if (!this.clients.size) {
        clearInterval(this.timer);
        this.timer = undefined;
      } else this.publish();
    };
    const stream = new ReadableStream<Uint8Array>({
      start: (controller) => {
        const send = (data: unknown, event?: string) => {
          if (closed) return;
          try {
            if ((controller.desiredSize ?? 0) < -200) {
              controller.close();
              close();
              return;
            }
            controller.enqueue(
              encoder.encode(
                (event ? "event: " + event + "\n" : "") + "data: " + JSON.stringify(data) + "\n\n",
              ),
            );
          } catch {
            close();
          }
        };
        check = setInterval(() => {
          void prisma.session
            .findFirst({
              where: {
                tokenHash,
                userId: user.id,
                expiresAt: { gt: new Date() },
                user: { isActive: true, mustSetPassword: false },
              },
              select: { userId: true },
            })
            .then((valid) => {
              if (valid || closed) return;
              close();
              controller.close();
            })
            .catch(() => {});
        }, 60_000);
        this.clients.set(token, { player, user, state, send, close });
        signal.addEventListener(
          "abort",
          () => {
            close();
            try {
              controller.close();
            } catch {}
          },
          { once: true },
        );
        send(
          {
            token,
            id: player.id,
            guest: state.number,
            ...this.board(),
            mine: { ...state.progress, ...describe(state.progress), coins: state.pet.coins },
            medals,
            games,
            gameNames,
            ...this.park.state(),
          },
          "welcome",
        );
        this.publish();
        if (!this.timer) {
          this.last = performance.now();
          let tick = 0;
          this.timer = setInterval(() => {
            const now = performance.now();
            this.last = Math.max(now - 500, this.last);
            while (this.last + 1000 / 30 <= now) {
              this.park.step();
              this.last += 1000 / 30;
            }
            const snapshot = this.park.state();
            for (const c of this.clients.values()) c.send(snapshot);
            if (++tick % 900 === 0) void this.refresh().catch(() => {});
          }, 1000 / 15);
        }
      },
      cancel: close,
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "private, no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  }
}
const scope = globalThis as typeof globalThis & { wowPark?: Live };
export const live = (scope.wowPark ??= new Live());
