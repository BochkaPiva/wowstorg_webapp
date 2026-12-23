import { placeRing, ringScores, ringField, castBola } from "./duels.mjs";
// A single physical table per activity in the shared park. Public state contains no session keys.
const { abs, hypot, round, min, max } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const games = ["bags", "four", "stack", "pucks", "rings", "bolas"];
const coordinates = [
  [1260, 304],
  [1812, 304],
  [1260, 472],
  [1812, 472],
  [1260, 640],
  [1812, 640],
];
function line(cells, at) {
  const x = at % 7,
    y = Math.floor(at / 7);
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ]) {
    const row = [at];
    for (const sign of [-1, 1])
      for (let k = 1; k <= 3; k++) {
        let i = x + sign * dx * k,
          j = y + sign * dy * k;
        if (i < 0 || i > 6 || j < 0 || j > 5 || cells[j * 7 + i] !== cells[at]) break;
        row.push(j * 7 + i);
      }
    if (row.length >= 4) return row;
  }
}
function slot(cells, x) {
  for (let j = x + 35; j >= 0; j -= 7) if (!cells[j]) return j;
  return -1;
}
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
function newWind(t) {
  return (Math.random() - 0.5) * (t.cup ? 0.75 : 0.42);
}
function opening(t, now) {
  return t.cup ? 144 + round(39 * Math.sin((now - t.begin) * 1.65)) : 144;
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
    table.deadline = now + 75;
    table.pucks = [];
    for (const d of [-1, 1])
      for (let k = 0; k < 5; k++)
        table.pucks.push({ x: 64 + k * 40, y: 110 + d * (55 + (k % 2) * 18), dx: 0, dy: 0 });
    table.cool = [0, 0];
  }
}
function settle(t, winner, message) {
  t.done = true;
  t.winner = winner;
  t.message = message;
}
function play(t, m, now, side) {
  if (t.kind === "four") {
    if (!Number.isInteger(m.col) || m.col < 0 || m.col > 6) return;
    const k = slot(t.cells, m.col);
    if (k < 0) return;
    t.at = k;
    t.cells[k] = 1 + side;
    t.line = line(t.cells, k) || [];
    if (t.line.length) settle(t, t.players[side], "Четыре фишки в ряд!");
    else if (t.cells.every(Boolean)) settle(t, 0, "Ничья");
    t.lock = now + 0.45;
  } else if (t.kind === "rings") {
    if (t.over) return;
    const field = placeRing(t.field, m.peg, side);
    if (!field) return;
    t.lastRing = { side, peg: m.peg, time: now };
    t.field = field;
    t.frame = ringScores(field);
    t.lock = now + 0.76;
    if (t.step === 9) t.over = now + 1.35;
  } else if (t.kind === "bolas") {
    if (t.over || m.release !== true) return;
    const at = Number.isFinite(m.seen) ? clamp(m.seen, max(t.lock, now - 0.18), now) : now;
    const shot = castBola(t, at, side);
    t.shot = { ...shot, side, time: at };
    t.frame[side] += shot.value;
    t.masks[side] = shot.mask;
    t.lock = at + 1.38;
    if (t.step === 9) t.over = at + 1.9;
  } else if (t.kind === "bags") {
    if (t.over || !Number.isFinite(m.angle) || !Number.isFinite(m.power)) return;
    let x = 144 + clamp(m.angle, -1, 1) * 85 + t.wind * 85,
      y = 183 - clamp(m.power, 0, 1) * 169;
    let v =
      hypot((x - 144) / 14, (y - 57) / 9) <= 1
        ? 3
        : y >= 29 && y <= 130 && abs(x - 144) <= 43 + (y - 29) * 0.19
          ? 1
          : 0;
    let special = false;
    if (t.cup) {
      special =
        !t.bags.some((b) => b.side === side && b.special) && (m.double === true || t.throws >= 6);
      if (special) v *= 2;
    }
    t.frame[side] += v;
    t.bags.push({ x: round(x), y: round(y), v, side, time: now, special });
    t.wind = newWind(t);
    t.lock = now + 1.12;
    t.throws++;
    if (t.throws === 8) t.over = now + 1.95;
  } else if (t.kind === "stack") {
    // Compensate for one snapshot interval. The server computes the position.
    const at = Number.isFinite(m.seen) ? clamp(m.seen, max(t.lock, now - 0.18), now) : now;
    const x = blockX(t, at);
    const centre = t.blocks.at(-1)[0];
    const drift = t.drift || 0;
    const perfect =
      abs(x + drift - centre) <= (t.cup ? 1.5 : Math.max(1.5, 3 - t.blocks.length * 0.055));
    const landing = perfect ? centre : x + drift;
    const weight = t.cup && t.blocks.length % 4 === 0 ? 2 : 1;
    const candidate = [...t.blocks, [landing, 36, weight]];
    const slip = unstableJoint(candidate);
    t.drop = { x, landing, perfect, at: now, slip };
    if (slip) settle(t, 0, slip.index === t.blocks.length ? "Кубик не удержался" : "Башня перевесила");
    else {
      t.blocks = candidate;
      if (!t.builders.includes(t.players[side])) t.builders.push(t.players[side]);
      if (t.cup) t.drift = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.floor(Math.random() * 11));
      if (t.blocks.length === 13) t.message = "12 этажей! Продолжайте строить.";
    }
    t.lock = now + 0.61;
  } else {
    if (!Number.isInteger(m.index)) return;
    const p = t.pucks[m.index],
      sign = side === 0 ? 1 : -1;
    if (
      !p ||
      sign * (p.y - 110) < 1 ||
      !Number.isFinite(m.angle) ||
      !Number.isFinite(m.power) ||
      now < t.cool[side]
    )
      return;
    const slope = clamp(m.angle, -2.35, 2.35);
    // Keep diagonal shots from gaining unlimited speed.
    const speed = (235 + clamp(m.power, 0, 1) * 205) * Math.min(1, Math.SQRT2 / Math.hypot(slope, 1));
    p.dx = slope * speed;
    p.dy = -speed * sign;
    t.cool[side] = now + 0.22;
  }
  t.activity = now;
  t.step++;
  t.turn = (t.turn + 1) % t.players.length;
}
export function blockX(t, time) {
  let phase = max(0, time - t.lock) * (1.32 + min(2.1, 0.088 * t.blocks.length));
  if (t.blocks.length > 8) phase += 0.15 * Math.sin(phase * 2 + t.blocks.length * 0.6);
  if (t.cup) phase = phase * 1.14 + 0.24 * Math.sin(phase * 2 + t.blocks.length);
  return ((t.blocks.length % 2 ? -1 : 1) * round(Math.cos(phase) * 680)) / 10;
}
// Each contact must support the centre of mass of all cubes above it.
export function unstableJoint(blocks) {
  let sum = 0,
    mass = 0;
  for (let index = blocks.length - 1; index > 0; index--) {
    const [x, size, weight = 1] = blocks[index];
    const [below, width] = blocks[index - 1];
    mass += weight;
    sum += x * weight;
    const centre = sum / mass;
    const left = max(x - size / 2, below - width / 2);
    const right = min(x + size / 2, below + width / 2);
    if (centre <= left || centre >= right)
      return { index, dir: centre < below ? -1 : 1, pivot: centre < below ? left : right };
  }
  return null;
}
function slide(t, age) {
  const ps = t.pucks;
  for (let n = 0; n < 4; n++) {
    for (let p of ps) {
      let old = p.y;
      p.x += p.dx / 120;
      p.y += p.dy / 120;
      p.dx *= 0.982;
      p.dy *= 0.982;
      if (p.x < 16 || p.x > 272) {
        p.dx *= -0.78;
        p.x = clamp(p.x, 16, 272);
      }
      if (p.y < 16 || p.y > 204) {
        p.dy *= -0.78;
        p.y = clamp(p.y, 16, 204);
      }
      // Resolve the round puck against the two ends of the actual 42px gate.
      // A rectangular exclusion zone also blocked clean diagonal shots.
      const gate = opening(t, age);
      const dx = p.x < gate ? max(0, p.x - gate + 21) : min(0, p.x - gate - 21);
      const dy = p.y - clamp(p.y, 106, 114);
      const distance = hypot(dx, dy);
      if (distance < 7.5) {
        const nx = distance ? dx / distance : 0;
        const ny = distance ? dy / distance : old < 110 ? -1 : 1;
        p.x += nx * (7.5 - distance);
        p.y += ny * (7.5 - distance);
        const approach = p.dx * nx + p.dy * ny;
        if (approach < 0) {
          p.dx -= 1.75 * approach * nx;
          p.dy -= 1.75 * approach * ny;
        }
      }
    }
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) {
        const p = ps[i],
          q = ps[j],
          d = hypot(q.x - p.x, q.y - p.y);
        if (!d || d >= 15) continue;
        const x = (q.x - p.x) / d,
          y = (q.y - p.y) / d,
          f = max(0, (p.dx - q.dx) * x + (p.dy - q.dy) * y) * 0.88;
        p.dx -= x * f;
        p.dy -= y * f;
        q.dx += x * f;
        q.dy += y * f;
        p.x -= (x * (15 - d)) / 2;
        p.y -= (y * (15 - d)) / 2;
        q.x += (x * (15 - d)) / 2;
        q.y += (y * (15 - d)) / 2;
      }
  }
  if (ps.every((p) => p.y < 110)) settle(t, t.players[0], "На нижнем поле пусто!");
  if (ps.every((p) => p.y > 110)) settle(t, t.players[1], "На верхнем поле пусто!");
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
const botTimers = new WeakMap();
function botCast(t, now) {
  let plan = botTimers.get(t);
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
    botTimers.set(t, plan);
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
      } else if (t.turn === 1 && kind === "rings") play(t, { peg: ringBot(t) }, age, 1);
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
      now: this.age,
      gate: t.kind === "pucks" ? opening(t, this.age) : undefined,
      x: t.kind === "stack" ? blockX(t, this.age) : undefined,
      nextX: t.kind === "stack" ? blockX(t, this.age + 0.1) : undefined,
      pucks: t.pucks?.map(({ x, y }) => ({ x: round(x), y: round(y) })),
    }));
  }
}
