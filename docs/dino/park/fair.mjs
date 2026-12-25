import { blockX, tableRules, ringField, fairEngine } from "./duels.mjs";
export { blockX, unstableJoint } from "./duels.mjs";
export const { cupMove, ringBot } = fairEngine;
const { newWind, opening, play } = tableRules;
// A single physical table per activity in the shared park. Public state contains no session keys.
const { hypot, round } = Math;
const games = ["bags", "four", "stack", "pucks", "rings", "bolas"];
const coordinates = [
  [1260, 304],
  [1812, 304],
  [1260, 472],
  [1812, 472],
  [1260, 640],
  [1812, 640],
];
function reset(table, now) {
  const players = table.players;
  if (table.local) {
    table.local = { tick:0, seq:0, seed:Math.floor(Math.random()*4294967296), started:Date.now() };
    table.now = now;
    delete table.botPlan;
  }
  Object.assign(table, {
    players,
    begin: now,
    activity: now,
    lock: now + 0.35,
    round: table.round + 1,
    step: 0,
    turn: 0,
    done: false,
    winner: 0,
    recorded: false,
    scored: false,
    message: "",
    points: [0, 0],
  });
  if (table.kind === "four") Object.assign(table, { cells: Array(42).fill(0), line: [], at: -1 });
  if (table.kind === "four" && table.cup) {
    const col = 1 + Math.floor(Math.random() * 2);
    table.cells[35 + col] = table.cells[41 - col] = 3;
  }
  if (table.kind === "rings" || table.kind === "bolas") {
    Object.assign(table, { frame: [0, 0], over: 0 });
    if (table.kind === "rings")
      Object.assign(table, { field: ringField(table.cup), lastRing: null, turn: table.starter ?? 0 });
    else Object.assign(table, { masks: [0, 0], shot: null, offset: Math.random() * Math.PI * 2 });
  }
  if (table.kind === "bags")
    Object.assign(table, {
      bags: [],
      wind: table.cup ? newWind(table) : 0.08,
      frame: [0, 0],
      over: 0,
      throws: 0,
    });
  if (table.kind === "stack")
    Object.assign(table, { blocks: [[0, 68]], drop: null, builders: [], heightRecorded: 0 });
  if (table.kind === "stack" && table.cup) {
    table.blocks[0][1] = 44;
    table.drift = 0;
  }
  if (table.kind === "pucks") {
    table.shots = [0, 0];
    table.deadline = now + 75;
    table.pucks = [];
    for (const d of [-1, 1])
      for (let k = 0; k < 5; k++)
        table.pucks.push({ x: 64 + k * 40, y: 110 + d * (55 + (k % 2) * 18), dx: 0, dy: 0 });
    table.cool = [0, 0];
  }
}
// Never accept scores, puck positions, seeds, or a winner from the renderer.
// Replay into a copy so an invalid or out-of-order batch cannot partly commit.
function replay(t, m) {
  const { until, moves } = m;
  if (!Number.isInteger(until) || until < t.local.tick || until > 36000 ||
      until > (Date.now() - t.local.started) * .06 + 6 ||
      !Array.isArray(moves) || moves.length > 48) return;
  const next = structuredClone(t);
  for (const input of moves) {
    if (!Number.isSafeInteger(input?.seq) || input.seq <= 0) return;
    if (input.seq <= next.local.seq) continue;
    if (input.seq !== next.local.seq + 1 || !Number.isInteger(input.tick) ||
        input.tick < next.local.tick || input.tick > until) return;
    fairEngine.run(next, input.tick);
    if (!fairEngine.act(next, input)) return;
  }
  fairEngine.run(next, until);
  return next;
}

export class Fair {
  tables = new Map();
  lights = new Set();
  show = 0;
  showAt = -100;
  festival() {
    return { lit: [...this.lights], show: this.show, elapsed: this.age - this.showAt };
  }
  record(t) {
    this.onScore?.(t, t.local ? t.now : this.age);
    if (
      !t.cup ||
      t.recorded ||
      !((t.kind === "stack" && t.blocks?.length >= 13) || (t.done && t.winner > 0))
    )
      return;
    t.recorded = true;
    this.lights.add(t.kind);
    if (this.lights.size === 3) {
      this.lights.clear();
      this.show++;
      this.showAt = this.age;
    }
  }
  age = 0;
  version = 0;
  leave(id) {
    for (const [kind, t] of this.tables) {
      let i = t.players.indexOf(id);
      if (i < 0) continue;
      if (t.players.length === 1 || t.players.includes(-1)) {
        this.tables.delete(kind);
        continue;
      }
      if (kind === "stack") {
        const turnId = t.players[t.turn];
        t.players.splice(i, 1);
        t.turn = turnId === id ? i % t.players.length : t.players.indexOf(turnId);
        t.activity = this.age;
      } else {
        t.players.splice(i, 1);
        reset(t, this.age);
        t.message = "Соперник вышел";
      }
    }
  }
  input(p, m) {
    const kind = m.kind,
      i = games.indexOf(kind);
    if (i < 0) return;
    let t = this.tables.get(kind),
      now = this.age;
    if (m.op === "stand") {
      if (t?.players.includes(p.id)) this.leave(p.id);
      return;
    }
    if (m.op === "sit") {
      if (t?.players.includes(p.id) || hypot(p.x - coordinates[i][0], p.y - coordinates[i][1]) > 148)
        return;
      if (t && (t.done || t.players.length >= (kind === "stack" ? 4 : 2) || m.bot === true)) return;
      this.leave(p.id);
      if (!t) {
        t = { kind, cup: m.cup === true, players: [], round: 0, id: ++this.version };
        this.tables.set(kind, t);
        reset(t, now);
      }
      t.players.push(p.id);
      if (m.bot === true && kind !== "stack") {
        t.players.push(-1);
        if (m.local === true) t.local = {};
      }
      if (kind !== "stack") reset(t, now);
      t.activity = now;
      return;
    }
    if (!t || m.id !== t.id || m.round !== t.round) return;
    let side = t.players.indexOf(p.id);
    if (side === -1) return;
    if (m.op === "again" && t.done) {
      if (kind === "rings") t.starter = 1 - (t.starter ?? 0);
      reset(t, now);
      return;
    }
    if (t.done || m.op !== "turn") return;
    if (t.local) {
      const next = replay(t, m);
      if (!next) return;
      Object.assign(t, next, { activity:now });
      if (t.done) this.record(t);
      return;
    }
    if (now < t.lock || (m.step !== t.step && kind !== "pucks")) return;
    if (kind !== "stack" && t.players.length < 2) return;
    if (kind !== "pucks" && side !== t.turn) return;
    play(t, m, now, side);
    this.record(t);
  }
  step(age) {
    this.age = age;
    for (const [kind, t] of this.tables) {
      if (age - t.activity > (t.done ? 40 : 100) || (kind !== "stack" && age - t.begin > 600)) {
        this.tables.delete(kind);
        continue;
      }
      if (t.done || t.players.length < 2) continue;
      if (t.local) continue;
      fairEngine.advance(t, age);
      this.record(t);
    }
  }
  state() {
    return [...this.tables.values()].map((t) => ({
      ...t,
      botPlan: t.local ? t.botPlan : undefined,
      now: t.local ? t.now : this.age,
      gate: t.kind === "pucks" ? opening(t, t.local ? t.now : this.age) : undefined,
      x: t.kind === "stack" ? blockX(t, this.age) : undefined,
      nextX: t.kind === "stack" ? blockX(t, this.age + 0.1) : undefined,
      pucks: t.local ? t.pucks : t.pucks?.map(({ x, y, dx, dy }) => ({
        x: round(x * 100) / 100, y: round(y * 100) / 100,
        dx: round(dx * 100) / 100, dy: round(dy * 100) / 100,
      })),
    }));
  }
}
