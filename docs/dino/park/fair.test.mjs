import { test } from "node:test";
import assert from "node:assert/strict";
import { Fair, unstableJoint } from "./fair.mjs";

function setup(kind, x, y, count = 2) {
  const fair = new Fair();
  const players = Array.from({ length: count }, (_, n) => ({ id: n + 1, x, y }));
  const send = (i, op, extra = {}) => fair.input(players[i], { op, kind, ...extra });
  players.forEach((_, i) => send(i, "sit"));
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

for (const [kind, x, y, target, points] of [
  ["bags", 1260, 304, 57, 3],
  ["rings", 1260, 640, 81, 5],
  ["bolas", 1812, 640, 44, 3],
]) {
  test(kind + " scores alternating throws on the server", () => {
    const { table, step, turn } = setup(kind, x, y);
    const n = kind === "bags" ? 4 : 3;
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
  for (let i = 0; i < 12; i++) {
    const deadline = fair.age + 6;
    while (fair.age < table.lock || Math.abs(fair.state()[0].x) > 4) {
      assert.ok(fair.age < deadline, "block must cross the centre within six seconds");
      step(1);
    }
    turn(table.players[table.turn] - 1, {});
    if (i === 3) fair.leave(1);
  }
  assert.equal(table.blocks.length, 13);
  assert.ok(table.blocks.slice(1).every(([, width]) => width === 36));
  assert.equal(table.winner, 1);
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
