// Deterministic test players, not live player win rates. Run with node scripts/dino-balance.mjs
import { Fair } from "../docs/dino/park/fair.mjs";
import { castBola, placeRing, ringScores } from "../docs/dino/park/duels.mjs";
import { Park } from "../docs/dino/park/simulation.mjs";
let seed = 1647;
const original = Math.random;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const noise = () => random() + random() + random() - 1.5;
function four(cells, trained) {
  const drops = [0, 1, 2, 3, 4, 5, 6]
    .map((x) => cells.findLastIndex((c, i) => !c && i % 7 === x))
    .filter((k) => k >= 0);
  const value = (k, side) => {
    let v = 0;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 1],
    ]) {
      let n = 1;
      for (const d of [1, -1]) {
        let x = (k % 7) + d * dx,
          y = Math.floor(k / 7) + d * dy;
        while (x >= 0 && x < 7 && y >= 0 && y < 6 && cells[y * 7 + x] === side) {
          n++;
          x += d * dx;
          y += d * dy;
        }
      }
      v += n >= 4 ? (side === 1 ? 1000 : 100) : trained ? (n * n) / 3 : 0;
    }
    return v;
  };
  return drops
    .map((k) => [k % 7, value(k, 1) + value(k, 2) - Math.abs((k % 7) - 3) + random() * 3])
    .sort((a, b) => b[1] - a[1])[0][0];
}
function match(kind, x, y, cup, trained) {
  const fair = new Fair(),
    player = { id: 1, x, y };
  fair.input(player, { op: "sit", kind, bot: true, cup });
  const t = fair.tables.get(kind);
  let next = 0;
  for (let tick = 1; tick < 18000; tick++) {
    const time = tick / 30;
    fair.step(time);
    if (t.done) return [t.winner, time];
    if (!fair.tables.has(kind)) break;
    if ((t.turn && kind !== "pucks") || t.over || t.lock + 0.36 > time || time < next) continue;
    let m = { op: "turn", kind, round: t.round, id: t.id, step: t.step };
    if (kind === "four") m.col = four(t.cells, trained);
    if (kind === "rings") {
      let best = -Infinity;
      for (let i = 0; i < 8; i++) {
        const field = placeRing(t.field, i, 0);
        if (!field) continue;
        const [a, b] = ringScores(field);
        const rank = a - b + random() * 2 + (trained ? field.steals[0] * 2.6 : 0);
        if (rank > best) {
          best = rank;
          m.peg = i;
        }
      }
    }
    if (kind === "bags") {
      m.angle = -t.wind + noise() * (trained ? 0.16 : 0.3);
      m.power = 126 / 169 + noise() * (trained ? 0.1 : 0.18);
      m.double = Math.abs(t.wind) < 0.13;
    }
    if (kind === "bolas") {
      let best = 0,
        delay = 0;
      for (let i = 0; i < 90; i++) {
        const shot = castBola(t, time + i / 30, 0);
        const v = shot.value + (shot.bar >= 0 && !(t.masks[0] & (1 << shot.bar)) ? 2 : 0) - i * 0.01;
        if (v > best) {
          best = v;
          delay = i;
        }
      }
      tick += Math.max(0, delay + Math.round(noise() * (trained ? 3 : 6)));
      fair.step(tick / 30);
      m.release = true;
    }
    if (kind === "pucks") {
      const gate = (at) => 144 + (cup ? 39 * Math.sin(at * 1.65) : 0);
      const eligible = t.pucks
        .map((p, i) => ({ ...p, i }))
        .filter((p) => p.y > 111 && Math.abs(p.dx) + Math.abs(p.dy) < 50);
      const q = eligible.sort((a, b) => Math.abs(a.x - gate(time)) - Math.abs(b.x - gate(time)))[0];
      if (!q) continue;
      m.index = q.i;
      m.power = 0.73;
      m.angle = (gate(time + (trained ? (q.y - 110) / 330 : 0)) - q.x) / (q.y - 110) + noise() * 0.16;
      next = time + (trained ? 0.7 : 1.1);
    }
    fair.input(player, m);
  }
  return [null, 600];
}
function snow(trained, n) {
  const park = new Park();
  park.round = n % 3;
  const p = park.add();
  park.start(p);
  for (let i = 0; i < 2100 && !park.last; i++) {
    const a = park.game,
      me = a.team.find((q) => q.id === p.id);
    if (i % 6 === 0) {
      const closest = a.team
        .filter((f) => f !== me)
        .sort((u, v) => Math.hypot(u.x - me.x, u.y - me.y) - Math.hypot(v.x - me.x, v.y - me.y))[0];
      const own = a.king === p.id;
      const target = own ? closest : a.team.find((q) => q.id === a.king) || a.crown;
      let x = target.x - me.x,
        y = target.y - me.y;
      const norm = Math.hypot(x, y) || 1;
      const sign = own ? -1 : 1;
      park.input(p, {
        op: "pad",
        x: (sign * x) / norm,
        y: (sign * y) / norm,
        fire: trained || i % 24 === 0,
        ax: x / norm,
        ay: y / norm,
        dash: trained && norm > 45,
      });
    }
    park.step();
  }
  return [park.last?.winner ?? 0, park.age];
}
const size = Number(process.argv[2] || 100);
try {
  Math.random = random;
  for (const [kind, x, y] of [
    ["bags", 1260, 304],
    ["four", 1812, 304],
    ["pucks", 1812, 472],
    ["bolas", 1812, 640],
    ["rings", 1260, 640],
    ["snow"],
  ]) {
    for (const cup of kind === "snow" ? [true] : [false, true])
      for (const trained of [false, true]) {
        let wins = 0,
          draws = 0,
          timeout = 0,
          seconds = 0;
        for (let i = 0; i < size; i++) {
          const [w, t] = kind === "snow" ? snow(trained, i) : match(kind, x, y, cup, trained);
          if (w === 1) wins++;
          if (w === 0) draws++;
          if (w === null) timeout++;
          seconds += t;
        }
        console.log(
          [
            kind,
            cup ? "cup" : "base",
            trained ? "B" : "A",
            wins,
            draws,
            timeout,
            Math.round(seconds / size),
          ].join(" "),
        );
      }
  }
} finally {
  Math.random = original;
}
