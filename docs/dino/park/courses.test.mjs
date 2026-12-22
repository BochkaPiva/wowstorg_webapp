import { test } from "node:test";
import assert from "node:assert/strict";
import {
  trialState,
  stroke,
  pull,
  courseDay,
  courseSeed,
  courseKey,
  trials,
  golfHz,
} from "./trials.mjs";
import { Records } from "./records.mjs";
function golfRun(seed) {
  const s = trialState("golf", seed),
    dir = Math.sign(s.pin[0] - 144),
    log = [];
  const path = s.gates.flatMap(([x, y]) => [
    [x - 16 * dir, y],
    [x + 16 * dir, y],
  ]);
  path.push(s.pin);
  let time = 0;
  for (const [x, y] of path) {
    for (let tries = 0; tries < 5 && !s.done; tries++) {
      let dist = Math.hypot(y - s.y, x - s.x);
      if (dist < 3 && x !== s.pin[0]) break;
      const angle = Math.round((Math.atan2(y - s.y, x - s.x) * 1800) / Math.PI);
      let choice = 1,
        error = Infinity;
      // Aim at each turn and choose among normal slider values.
      for (let force = Math.max(1, Math.floor(dist / 3) - 2); force <= 100; force++) {
        const next = { ...s };
        stroke(next, angle, force);
        const d = Math.hypot(next.x - x, next.y - y);
        if (d < error) {
          error = d;
          choice = force;
        }
        if (d < 1 || next.done) break;
      }
      log.push([time, angle, choice]);
      const frames = stroke(s, angle, choice);
      time += Math.ceil((frames.length * 1000) / golfHz) + 80;
    }
  }
  return { s, log, time };
}
function ropeRun(seed) {
  const s = trialState("rope", seed);
  let paths = [[s, []]];
  for (let row = 0; row < 14; row++) {
    const next = new Map();
    for (let [entry, path] of paths)
      for (let d = 0; d < 3; d++) {
        let a = { ...entry, rings: entry.rings.slice() };
        if (!pull(a, d) || a.reset) continue;
        if (!next.has(a.x) || next.get(a.x)[0].bonus < a.bonus) next.set(a.x, [a, path.concat(d)]);
      }
    paths = [...next.values()];
  }
  return paths.find(([a]) => a.done);
}
test("random boards have a route via both rings, and cannot be cleared by just holding up", () => {
  const layouts = new Set();
  for (let i = 0; i < 500; i++) {
    const seed = courseSeed("rope", 30000 + i);
    const [s] = ropeRun(seed);
    assert.ok(s.done);
    assert.equal(s.bonus, 800);
    assert.equal(s.falls, 0);
    assert.ok(s.holes.some(([x]) => !x));
    layouts.add(JSON.stringify(s.holes));
  }
  assert.equal(layouts.size, 500);
});
test("golf is playable through actual shots across the different layouts", () => {
  const layouts = new Set();
  for (let i = 0; i < 72; i++) {
    const seed = courseSeed("golf", 30000 + i);
    const { s } = golfRun(seed);
    assert.ok(s.done, "unreachable seed " + seed);
    assert.ok(s.shots <= 10);
    layouts.add(s.layout);
  }
  assert.equal(layouts.size, 4);
});
test("daily and free play use distinct verified scores", () => {
  const r = new Records(),
    day = courseDay();
  for (const kind of ["golf", "rope"]) {
    const seed = courseSeed(kind, day);
    const [x, y] = trials[kind],
      p = { guest: 22, x, y };
    const log = kind === "golf" ? golfRun(seed).log : ropeRun(seed)[1].map((u, j) => [j * 155 + 200, u]);
    const finish = () => r.trial(p, { kind, op: "soloFinish", log }, 60000);
    r.trial(p, { kind, op: "soloStart", day, seed: seed + 1 }, 0);
    finish();
    assert.equal(r.entries[courseKey(kind, day)], undefined);
    for (const d of [day, 0]) {
      r.trial(p, { kind, op: "soloStart", day: d, seed }, 0);
      finish();
      assert.equal(r.entries[courseKey(kind, d)][0][1], kind === "rope" ? 1415 : log.length);
    }
  }
});
test("golf power, cushioning and bunker friction affect the resting point", () => {
  let s = trialState("golf", 0);
  Object.assign(s, { x: 30, y: 110, walls: [], sand: [] });
  const soft = { ...s },
    hard = { ...s },
    sand = { ...s, sand: [[80, 110, 20, 30]] };
  stroke(soft, 0, 25);
  stroke(hard, 0, 62);
  stroke(sand, 0, 62);
  assert.ok(soft.x < hard.x && sand.x < hard.x);
  assert.ok(stroke(s, 0, 100).length);
  assert.ok(s.bounces > 0);
  assert.equal(stroke(s, 0, 101), undefined);
});
