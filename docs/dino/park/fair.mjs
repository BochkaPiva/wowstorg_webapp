import { blockX, tableRules, placeRing, ringScores, ringField, ringSweep, castBola } from "./duels.mjs";
export { blockX, unstableJoint } from "./duels.mjs";
const { line, slot, newWind, opening, settle, play, slide } = tableRules;
// A single physical table per activity in the shared park. Public state contains no session keys.
const { abs, hypot, round, max } = Math;
const games = ["bags", "four", "stack", "pucks", "rings", "bolas"];
const coordinates = [
  [1260, 304],
  [1812, 304],
  [1260, 472],
  [1812, 472],
  [1260, 640],
  [1812, 640],
];
function choose(cells) {
  // Prefer a winning drop, a mandatory block and then safe central lanes.
  const order = [3, 2, 4, 1, 5, 0, 6].filter((x) => slot(cells, x) >= 0);
  const win = (color, col) => {
    let k = slot(cells, col);
    if (k < 0) return false;
    cells[k] = color;
    let yes = line(cells, k);
    cells[k] = 0;
    return !!yes;
  };
  for (let c of [2, 1]) for (let i of order) if (win(c, i)) return i;
  let choice = order[0],
    best = -Infinity;
  for (let i of order) {
    const n = slot(cells, i);
    cells[n] = 2;
    const score =
      order.filter((x) => win(2, x)).length * 4 -
      (order.some((x) => win(1, x)) ? 50 : 0) -
      abs(i - 3) +
      Math.random() * 2;
    cells[n] = 0;
    if (score > best) {
      choice = i;
      best = score;
    }
  }
  return choice;
}
// The difficult opponent searches alternating drops. Ice blocks are neutral.
const lanes = [3, 2, 4, 1, 5, 0, 6];
const windows = [];
for (let i = 0; i < 42; i++)
  for (const d of [1, 7, 6, 8]) {
    if (i + d * 3 >= 42 || (d === 6 && i % 7 < 3) || ((d === 1 || d === 8) && i % 7 > 3)) continue;
    windows.push([i, i + d, i + 2 * d, i + 3 * d]);
  }
function evaluate(cells) {
  let total = 0;
  for (const group of windows) {
    let us = 0,
      them = 0;
    for (const i of group) {
      if (cells[i] === 3) {
        us = them = 1;
        break;
      }
      if (cells[i] === 1) them++;
      if (cells[i] === 2) us++;
    }
    if (!them) total += [0, 1, 7, 32][us];
    if (!us) total -= [0, 1, 7, 32][them];
  }
  return total;
}
export function cupMove(cells) {
  let chosen = -1;
  function search(depth, sign, alpha, beta) {
    if (!depth) return sign * evaluate(cells);
    let best = -Infinity;
    for (const col of lanes) {
      const at = slot(cells, col);
      if (at < 0) continue;
      cells[at] = sign === 1 ? 2 : 1;
      const value = line(cells, at) ? 10000 + depth : -search(depth - 1, -sign, -beta, -alpha);
      cells[at] = 0;
      if (value > best) {
        best = value;
        if (depth === 5) chosen = col;
      }
      alpha = max(alpha, best);
      if (alpha >= beta) break;
    }
    return best === -Infinity ? 0 : best;
  }
  search(5, 1, -Infinity, Infinity);
  return chosen;
}
function reset(table, now) {
  const players = table.players;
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
function botThrow(t) {
  if (!t.cup)
    return {
      angle: -t.wind + (Math.random() - 0.5) * 0.6,
      power: 0.72 + (Math.random() - 0.5) * 0.42,
    };
  const y = 57;
  return {
    angle: -t.wind + (Math.random() - 0.5) * 0.32,
    power: (183 - y) / 169 + (Math.random() - 0.5) * 0.18,
    double: abs(t.wind) < 0.13,
  };
}
// Negamax prefers preserving the single steal until it can break a chain.
export function ringBot(t, random = Math.random) {
  function choices(field, side, depth, alpha, beta) {
    const scores = ringScores(field);
    if (!depth)
      return scores[side] - scores[1 - side] + 0.85 * (field.steals[side] - field.steals[1 - side]);
    for (let i = 0; i < 8; i++) {
      const next = placeRing(field, i, side);
      if (!next) continue;
      alpha = Math.max(alpha, -choices(next, 1 - side, depth - 1, -beta, -alpha));
      if (alpha >= beta) break;
    }
    return alpha;
  }
  let best = -Infinity,
    peg;
  for (let i = 0; i < 8; i++) {
    const next = placeRing(t.field, i, t.turn);
    if (!next) continue;
    const v =
      -choices(next, 1 - t.turn, Math.min(9 - t.step, t.cup ? 4 : 2), -Infinity, Infinity) +
      random() * (t.cup ? 2.2 : 4.5);
    if (v > best) {
      peg = i;
      best = v;
    }
  }
  return peg;
}
function botRing(t, now) {
  if (t.botPlan?.step !== t.step || t.botPlan.round !== t.round) {
    // Aim for the first pass through the centre with a small timing error.
    const at = t.lock + Math.PI / (2 * ringSweep(t));
    const error = (Math.random() - 0.5) * (t.cup ? 0.48 : 0.88);
    t.botPlan = { step:t.step, round:t.round, at:at + error, peg:ringBot(t) };
  }
  if (now >= t.botPlan.at)
    play(t, { peg:t.botPlan.peg, release:true, seen:now }, now, 1);
}
function botCast(t, now) {
  let plan = t.botPlan;
  if (!plan || plan.round !== t.round || plan.step !== t.step) {
    let best = -Infinity;
    plan = { step: t.step, round: t.round, at: now };
    for (let dt = 0; dt < 3.6; dt += 0.025) {
      const shot = castBola(t, now + dt, 1);
      const fresh = shot.bar >= 0 && !(t.masks[1] & (1 << shot.bar));
      const v = shot.value + (fresh ? 2.5 : 0) - dt * 0.31 + Math.random() * 0.45;
      if (v > best) {
        best = v;
        plan.at = now + dt;
      }
    }
    plan.at += (Math.random() - 0.5) * (t.cup ? 0.21 : 0.39);
    t.botPlan = plan;
  }
  if (now >= plan.at) play(t, { release: true }, now, 1);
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
    this.onScore?.(t, this.age);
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
      if (m.bot === true && kind !== "stack") t.players.push(-1);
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
    if (t.done || now < t.lock || m.op !== "turn" || (m.step !== t.step && kind !== "pucks")) return;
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
      if (kind === "pucks") {
        slide(t, age);
        if (!t.done && age >= t.deadline) {
          const bottom = t.pucks.filter((p) => p.y > 110).length,
            top = t.pucks.filter((p) => p.y < 110).length;
          settle(
            t,
            bottom === top ? 0 : t.players[bottom < top ? 0 : 1],
            "Время вышло. Шайб внизу — " + bottom + ", вверху — " + top + ".",
          );
        }
      }
      if (t.over && age >= t.over) {
        const diff = t.frame[0] - t.frame[1];
        let win = diff >= 0 ? 0 : 1;
        t.points[win] += abs(diff);
        if (kind !== "bags" || t.points[win] >= 7)
          settle(t, diff ? t.players[win] : 0, "Партия окончена");
        else {
          t.message = "Раунд " + t.frame.join("– ");
          t.frame = [0, 0];
          t.bags = [];
          t.over = 0;
          t.throws = 0;
          t.turn = diff === 0 ? t.turn : win;
          t.lock = age + 0.5;
        }
      }
      this.record(t);
      if (t.done || !t.players.includes(-1) || age < t.lock + 0.58 || t.over) continue;
      if (kind === "pucks") {
        if (age < t.cool[1] + (t.cup ? 0.82 : 1.25)) continue;
        const options = t.pucks
          .map((p, i) => ({ p, i }))
          .filter(({ p }) => p.y < 109 && abs(p.dx) + abs(p.dy) < 50);
        if (t.cup) options.sort((a, b) => abs(a.p.x - opening(t, age)) - abs(b.p.x - opening(t, age)));
        const i = options[0]?.i ?? -1;
        if (i >= 0) {
          const p = t.pucks[i];
          play(
            t,
            {
              index: i,
              angle:
                (opening(t, age + (110 - p.y) / 330) - p.x) / (110 - p.y) + 0.19 * (Math.random() - 0.5),
              power: 0.73,
            },
            age,
            1,
          );
        }
      } else if (t.turn === 1 && kind === "rings") botRing(t, age);
      else if (t.turn === 1 && kind === "bolas") botCast(t, age);
      else if (t.turn === 1)
        play(
          t,
          kind === "four" ? { col: t.cup ? cupMove(t.cells) : choose(t.cells) } : botThrow(t),
          age,
          1,
        );
    }
  }
  state() {
    return [...this.tables.values()].map((t) => ({
      ...t,
      botPlan: undefined,
      now: this.age,
      gate: t.kind === "pucks" ? opening(t, this.age) : undefined,
      x: t.kind === "stack" ? blockX(t, this.age) : undefined,
      nextX: t.kind === "stack" ? blockX(t, this.age + 0.1) : undefined,
      pucks: t.pucks?.map(({ x, y, dx, dy }) => ({
        x: round(x * 100) / 100, y: round(y * 100) / 100,
        dx: round(dx * 100) / 100, dy: round(dy * 100) / 100,
      })),
    }));
  }
}
