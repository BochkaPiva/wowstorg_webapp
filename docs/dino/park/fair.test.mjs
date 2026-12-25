import { test } from "node:test";
import assert from "node:assert/strict";
import { landingAt, placeRing, ringScores, ringField, castBola, ringSweep, ringDrift, ringWindow } from "./duels.mjs";
import { Fair, unstableJoint, cupMove, ringBot } from "./fair.mjs";

function setup(kind, x, y, count = 2, cup = false) {
  const fair = new Fair();
  const players = Array.from({ length: count }, (_, n) => ({ id: n + 1, x, y }));
  const send = (i, op, extra = {}) => fair.input(players[i], { op, kind, ...extra });
  players.forEach((_, i) => send(i, "sit", { cup: i === 0 && cup }));
  const table = fair.tables.get(kind);
  const step = (frames) => {
    for (let j = 0; j < frames; j++) fair.step(fair.age + 1 / 30);
  };
  const turn = (i, extra) =>
    send(i, "turn", {
      id: table.id,
      round: table.round,
      step: table.step,
      ...extra,
    });
  step(15);
  return { fair, table, turn, send, step };
}

test("puck participation counts only launches accepted by physics, resets with a rematch", () => {
  const { table, turn, send } = setup("pucks",1812,472);
  turn(0, { index:1, angle:0, power:1 });
  assert.deepEqual(table.shots,[0,0]);
  turn(0, { index:7, angle:0, power:1 });
  turn(0, { index:8, angle:0, power:1 });
  assert.deepEqual(table.shots,[1,0]);
  table.done = true;
  send(0,"again",{id:table.id,round:table.round});
  assert.deepEqual(table.shots,[0,0]);
});

test("the same board accepts two visitors and rejects stale or out-of-turn moves", () => {
  const { table, step, turn } = setup("four", 1812, 304, 3);
  assert.deepEqual(table.players, [1, 2]);
  turn(1, { col: 4 });
  turn(0, { col: -1 });
  turn(0, { col: 4, round: 0 });
  assert.equal(table.step, 0);
  for (let j = 0; j < 7; j++) {
    turn(j % 2, { col: j % 2 });
    step(15);
  }
  assert.equal(table.winner, 1);
  assert.equal(table.line.length, 4);
});

test("the bot blocks a vertical threat", () => {
  const fair = new Fair();
  fair.input({ id: 1, x: 1812, y: 304 }, { op: "sit", kind: "four", bot: true });
  const t = fair.tables.get("four");
  t.turn = 1;
  for (const i of [35, 28, 21]) t.cells[i] = 1;
  fair.step(1);
  assert.equal(t.cells[14], 2);
});

for (const [kind, x, y, target, points] of [["bags", 1260, 304, 57, 3]]) {
  test(kind + " scores alternating throws on the server", () => {
    const { table, step, turn } = setup(kind, x, y);
    const n = 4;
    for (let i = 0; i < n; i++) {
      turn(0, { angle: -table.wind, power: (183 - target) / 169 });
      turn(0, { power: 0, angle: 0 });
      step(36);
      turn(1, { angle: 1, power: 0, score: 99 });
      step(36);
    }
    step(36);
    assert.equal(table.winner, 1);
    assert.deepEqual(table.frame, [n * points, 0]);
  });
}

test("four builders take turns, a departing builder passes the block", () => {
  const { fair, table, step, turn } = setup("stack", 1260, 472, 5);
  assert.deepEqual(table.players, [1, 2, 3, 4]);
  turn(2, {});
  assert.equal(table.step, 0);
  for (let i = 0; i < 22; i++) {
    const deadline = fair.age + 6;
    while (fair.age < table.lock || Math.abs(fair.state()[0].x) > 4) {
      assert.ok(fair.age < deadline, "block must cross the centre within six seconds");
      step(1);
    }
    turn(table.players[table.turn] - 1, {});
    if (i === 3) fair.leave(1);
  }
  assert.equal(table.blocks.length, 23);
  assert.ok(table.blocks.slice(1).every(([, width]) => width === 36));
  assert.equal(table.done, false);
});

test("a leaning tower can tip at a lower joint even when the top cube is supported", () => {
  const base = [
    [0, 68],
    [0, 36],
    [14, 36],
  ];
  assert.equal(unstableJoint(base), null);
  assert.equal(unstableJoint([...base, [5, 36]]), null);
  assert.deepEqual(unstableJoint([...base, [28, 36]]), { index: 2, dir: 1, pivot: 18 });
  assert.equal(
    unstableJoint([
      [0, 68],
      [-34, 36],
    ]).dir,
    -1,
  );
});

test("the displayed landing and server collision agree even with delayed input at height", () => {
  const { table, fair, step, turn } = setup("stack", 1260, 472, 1, true);
  for (let n = 1; n <= 50; n++) {
    table.drift = n === 1 ? 0 : (n % 2 ? 1 : -1) * (6 + (n % 11));
    const deadline = fair.age + 3;
    while (fair.age < table.lock || !landingAt(table, fair.age).perfect) {
      assert.ok(fair.age < deadline);
      step(1);
    }
    const seen = fair.age;
    const prediction = landingAt(table, seen);
    step(7);
    turn(0, { seen });
    assert.equal(table.drop.landing, prediction.landing);
    assert.equal(table.drop.slip, null);
    assert.equal(table.blocks.length, n + 1);
  }
  step(22);
  turn(0, { seen: fair.age - 1 });
  assert.equal(table.step, 50);
});
test("all cup wind offsets allow a perfect frame on a 30 Hz display", () => {
  for (let height = 18; height <= 64; height++) {
    const blocks = Array.from({ length: height }, () => [0, 36]);
    const frames = Array.from(
      { length: 85 },
      (_, i) => landingAt({ blocks, cup: true, lock: 0 }, i / 30).x,
    );
    for (let drift = -16; drift <= 16; drift++)
      assert.ok(
        frames.some((x) => Math.abs(x + drift) <= 3),
        "height=" + height + " drift=" + drift,
      );
  }
});
test("a complete miss has no imaginary pivot on the tower", () => {
  assert.deepEqual(
    unstableJoint([
      [0, 68],
      [0, 36],
      [60, 36],
    ]),
    { index: 2, dir: 1, pivot: 60, miss: true },
  );
});
test("a missed cube falls whole and the next attempt starts with an empty stand", () => {
  const { table, step, turn, send } = setup("stack", 1260, 472, 1);
  turn(0, { seen: 1e6, x: 0 });
  assert.equal(table.done, true);
  assert.equal(table.blocks.length, 1);
  assert.equal(table.drop.slip.index, 1);
  step(40);
  send(0, "again", { id: table.id, round: table.round });
  assert.equal(table.drop, null);
  assert.equal(table.done, false);
  assert.equal(table.blocks.length, 1);
});

test("a puck crosses through the slot, a shot elsewhere bounces back", () => {
  const { table, step, turn } = setup("pucks", 1812, 472);
  turn(0, { index: 2, power: 1, angle: 0 });
  assert.equal(table.step, 0);
  turn(0, { index: 7, power: 1, angle: 0 });
  step(8);
  assert.ok(table.pucks[7].y < 110);
  turn(0, { index: 5, power: 1, angle: 0 });
  step(8);
  assert.ok(table.pucks[5].y > 110);
  assert.ok(table.pucks[5].dy > 0);
});

test("a wide shot can reach the opening from a back corner", () => {
  const { table, step, turn } = setup("pucks", 1812, 472);
  const p = table.pucks[7];
  p.x = 20;
  p.y = 199;
  for (const i of [5, 6, 8, 9]) table.pucks[i].x = 220 + (i - 5) * 12;
  turn(0, { index: 7, power: 1, angle: 124 / 89 });
  step(14);
  assert.ok(p.y < 110);
});
test("elastic finishes by count, draws on a tie and resets its clock on rematch", () => {
  const { table, fair, send } = setup("pucks", 1812, 472);
  fair.step(75.1);
  assert.equal(table.done, true);
  assert.equal(table.winner, 0);
  send(0, "again", { id: table.id, round: table.round });
  assert.ok(table.deadline > 150);
  table.pucks[7].y = 80;
  fair.step(150.2);
  assert.equal(table.winner, 1);
});
function cupThrows(kind, x, y) {
  const { table, step, turn, fair } = setup(kind, x, y, 2, true);
  const aim = (u, v, double = false) => {
    turn(table.turn, { angle: (u - 144) / 85 - table.wind, power: (183 - v) / 169, double });
    step(36);
  };
  return { aim, table, step, fair };
}

test("one golden bag per side, a missed double cannot be reused", () => {
  const { aim, table, step } = cupThrows("bags", 1260, 304);
  for (let i = 0; i < 4; i++) {
    aim(144, 57, true);
    aim(144, 180, true);
  }
  step(36);
  assert.deepEqual(table.frame, [15, 0]);
  assert.equal(table.bags.filter((b) => b.special).length, 2);
  assert.equal(table.winner, 1);
});

test("links cross the seam, intercepting breaks chains, protected pegs cannot be taken", () => {
  const { fair, table, step, turn, send } = setup("rings", 1260, 640);
  const play = (peg) => {
    while (fair.age < table.lock || Math.abs(ringDrift(table, fair.age)) > 0.05) step(1);
    turn(table.turn, { peg, score: 999, release:true, seen:fair.age });
    step(33);
  };
  for (const peg of [-1, 8, 0.5, null, "0"]) play(peg);
  assert.equal(table.step, 0);
  play(0);
  play(3);
  play(7);
  assert.deepEqual(table.frame, [6, 1]);
  play(0);
  assert.deepEqual(table.frame, [1, 4]);
  assert.deepEqual(table.field.steals, [1, 0]);
  play(0);
  assert.equal(table.step, 4);
  play(7);
  play(7);
  play(1);
  assert.equal(table.step, 6);
  play(1);
  play(2);
  play(4);
  play(5);
  play(6);
  assert.equal(table.step, 10);
  play(4);
  step(30);
  assert.equal(table.step, 10);
  assert.equal(table.done, true);
  assert.deepEqual(table.frame, ringScores(table.field));
  send(1, "again", { id: table.id, round: table.round });
  assert.equal(table.turn, 1);
  assert.deepEqual(table.frame, [0, 0]);
  assert.deepEqual(table.field.steals, [1, 1]);
});

test("rings require release, a legal peg and a timed aim; a miss spends one ring but no steal", () => {
  for (const cup of [false,true]) {
    const { fair, table, step, turn } = setup("rings", 1260, 640, 2, cup);
    const center = table.lock + Math.PI / (2 * ringSweep(table));
    turn(0, { peg:0 });
    turn(0, { peg:0, release:true, seen:NaN });
    turn(1, { peg:0, release:true, seen:fair.age });
    assert.equal(table.step,0);
    while (fair.age < center) step(1);
    turn(0, { peg:0, release:true, seen:center, score:999, hit:false });
    assert.equal(table.lastRing.hit,true);
    assert.deepEqual(table.frame,[table.field.values[0],0]);
    const prev = structuredClone(table.field);
    step(34);
    // A forged future centre is clamped to server time, which is at the edge.
    turn(1, { peg:0, release:true, seen:table.lock + Math.PI / (2 * ringSweep(table)), hit:true });
    assert.equal(table.step,2);
    assert.equal(table.lastRing.hit,false);
    assert.ok(Math.abs(table.lastRing.drift) > ringWindow(table,0));
    assert.deepEqual(table.field,prev);
    turn(1, { peg:0, release:true, seen:fair.age });
    assert.equal(table.step,2);
  }
});

test("ring bot plays both modes through ten shots with the same sight as the player", () => {
  for (const cup of [false,true]) {
    const { fair, table, step, turn } = setup("rings", 1260, 640, 1, cup);
    table.players.push(-1);
    let shot = 0;
    for (let i=0; i<1200 && !table.done; i++) {
      step(1);
      if (table.turn === 0 && !table.over && fair.age >= table.lock && Math.abs(ringDrift(table, fair.age)) < 0.08)
        turn(0,{ peg:ringBot(table), release:true, seen:fair.age });
      if (table.step > shot) {
        shot = table.step;
        const { hit, drift, peg } = table.lastRing;
        assert.equal(hit, Math.abs(drift) <= ringWindow(table,peg));
      }
    }
    assert.equal(shot,10);
    assert.ok(table.done);
    assert.deepEqual(table.frame,ringScores(table.field));
  }
});

test("bot and players always have a legal move on shuffled fields", () => {
  let seed = 87123;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 40; n++) {
    const t = { field: ringField(true, next), cup: n % 2 === 0 };
    for (t.step = 0; t.step < 10; t.step++) {
      t.turn = (n + t.step) % 2;
      const before = structuredClone(t.field);
      const peg = ringBot(t, next);
      assert.deepEqual(t.field, before);
      const valid = t.field.values.map((_, i) => placeRing(t.field, i, t.turn)).filter(Boolean);
      assert.ok(placeRing(t.field, peg, t.turn));
      t.field = n % 3 ? valid[Math.floor(next() * valid.length)] : placeRing(t.field, peg, t.turn);
    }
  }
});

test("bolas counts one complete set, precision and only server-computed targets", () => {
  const { table, turn, step, fair, send } = setup("bolas", 1812, 640, 2, true);
  turn(0, { angle: 0, power: 1 });
  assert.equal(table.step, 0);
  for (const bar of [0, 0, 1, 0, 2, 0, 2, 0, 0, 0]) {
    const start = fair.age;
    while (true) {
      const result = castBola(table, fair.age, table.turn);
      if (result.perfect && result.bar === bar) break;
      assert.ok(fair.age - start < 6);
      step(1);
    }
    turn(table.turn, { release: true, bar: 8, score: 99, seen: fair.age });
    assert.equal(table.shot.bar, bar);
    step(43);
  }
  step(20);
  assert.equal(table.done, true);
  assert.deepEqual(table.frame, [20, 20]);
  assert.deepEqual(table.masks, [7, 1]);
  assert.equal(table.winner, 0);
  send(1, "again", { id: table.id, round: table.round });
  assert.deepEqual(table.masks, [0, 0]);
  assert.equal(table.shot, null);
});

test("a release cannot rewind past the latency allowance or launch twice", () => {
  const { table, turn, step, fair } = setup("bolas", 1812, 640);
  step(30);
  turn(0, { release: true, seen: -200 });
  assert.equal(table.shot.time, fair.age - 0.18);
  turn(1, { release: true });
  assert.equal(table.step, 1);
  step(50);
  turn(1, { release: true, seen: 123456 });
  assert.equal(table.shot.time, fair.age);
});

test("all heights are hittable even at the final speed, misses never score", () => {
  for (const cup of [true, false])
    for (let i = 0; i < 24; i++) {
      const t = { cup, offset: i / 4, lock: 4, begin: 0, step: 8, masks: [0, 0] };
      const hits = new Set();
      for (let j = 0; j < 150; j++) {
        const s = castBola(t, 4 + j / 30, 0);
        hits.add(s.bar);
        if (s.bar === -1) assert.equal(s.value, 0);
      }
      assert.equal(hits.size, 4);
    }
});

test("cup play respects ice and searches without mutating the board", () => {
  const { table } = setup("four", 1812, 304, 2, true);
  assert.equal(table.cells.filter((n) => n === 3).length, 2);
  for (const color of [1, 2]) {
    const cells = table.cells.slice();
    cells[35] = cells[28] = cells[21] = color;
    const copy = cells.slice();
    assert.equal(cupMove(cells), 0);
    assert.deepEqual(cells, copy);
  }
});

test("a heavy fourth cube can overbalance a lower joint", () => {
  const blocks = [
    [0, 44],
    [0, 36],
    [10, 36],
    [16, 36],
    [25, 36],
  ];
  assert.equal(unstableJoint(blocks), null);
  blocks[4].push(2);
  assert.equal(unstableJoint(blocks).index, 2);
});

test("the moving gate blocks a shot that would cross a fixed slot", () => {
  const { fair, table, turn, step } = setup("pucks", 1812, 472, 2, true);
  assert.ok(fair.state()[0].gate > 166);
  turn(0, { index: 7, angle: 0, power: 1 });
  step(8);
  assert.ok(table.pucks[7].dy > 0);
});

test("three distinct cup wins launch one shared show, repeats and bot wins do not", () => {
  const fair = new Fair();
  const win = { cup: true, winner: 1, done: true, kind: "four" };
  fair.record({ ...win, winner: -1 });
  fair.record({ ...win, cup: false });
  assert.deepEqual(fair.festival().lit, []);
  fair.record(win);
  fair.record({ ...win, recorded: false });
  fair.record({ ...win, recorded: false, kind: "stack" });
  assert.deepEqual(fair.festival().lit, ["four", "stack"]);
  fair.record({ ...win, recorded: false, kind: "bags" });
  fair.record(win);
  assert.deepEqual(fair.festival(), { show: 1, lit: [], elapsed: 0 });
});
