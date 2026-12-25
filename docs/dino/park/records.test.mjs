import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Fair } from "./fair.mjs";
import { Records } from "./records.mjs";
import { trials, scoreSheet, trialState, beat, pull } from "./trials.mjs";

test("old ring and bola records stay separate from new duels in both modes", () => {
  const ranks = new Records(),
    players = new Map([
      [1, { guest: 42 }],
      [2, { guest: 64 }],
    ]);
  for (const kind of ["rings", "bolas"])
    for (const cup of [true, false]) {
      const suffix = cup ? "Cup" : "";
      ranks.save(kind + suffix, 42, 50);
      ranks.table({ kind, cup, players: [1, 2], frame: [9, 11], done: true }, players, 15);
      assert.deepEqual(ranks.entries[kind + suffix], [[42, 50]]);
      assert.deepEqual(ranks.entries[kind + "V2" + suffix], [
        [64, 11],
        [42, 9],
      ]);
    }
});

test("rematches can improve a result at the same table", () => {
  const fair = new Fair(),
    ranks = new Records();
  const p = { id: 1, guest: 1, x: 1812, y: 304 };
  const q = { ...p, id: 2, guest: 2 };
  const players = new Map([
    [1, p],
    [2, q],
  ]);
  fair.onScore = (t, now) => ranks.table(t, players, now);
  const kind = "four";
  for (const user of [p, q]) fair.input(user, { kind, op: "sit" });
  const t = fair.tables.get(kind);
  for (const cols of [
    [3, 1, 0, 1, 0, 2, 0, 2, 0],
    [0, 1, 0, 1, 0, 1, 0],
  ]) {
    if (t.done) fair.input(p, { op: "again", kind, id: t.id, round: t.round });
    for (const col of cols) {
      fair.step(fair.age + 1);
      fair.input(t.turn ? q : p, { op: "turn", kind, id: t.id, round: t.round, step: t.step, col });
    }
    assert.deepEqual(ranks.entries.four, [[1, Math.ceil(cols.length / 2)]]);
  }
});

test("save personal best per discipline and guest, including after a restart", () => {
  const dir = mkdtempSync(join(tmpdir(), "park-test-")),
    file = join(dir, "records.json");
  const r = new Records(file);
  const [key, g] = r.guest(),
    [, other] = r.guest();
  r.save("stack", g, 13);
  r.save("stack", g, 4);
  r.save("stack", other, 26);
  r.save("golf", g, 4);
  r.save("golf", g, 2);
  r.save("golf", other, 5);
  r.save("stackCup", other, 7);
  r.flush();
  const s = new Records(file);
  assert.equal(s.guest("parkGuest=" + key)[1], g);
  assert.deepEqual(s.entries, {
    stack: [
      [other, 26],
      [g, 13],
    ],
    golf: [
      [g, 2],
      [other, 5],
    ],
    stackCup: [[other, 7]],
  });
  unlinkSync(file);
  rmdirSync(dir);
});

test("only complete, timed attempts by the correct stand are eligible", () => {
  const records = new Records();
  function run(kind, log, duration, x = trials[kind][0]) {
    const player = { guest: 3, x, y: trials[kind][1] };
    records.trial(player, { op: "soloStart", kind }, 0);
    records.trial(player, { op: "soloFinish", kind, log }, duration);
  }
  const sequence = Array.from("11001222210100", (n, i) => [i * 150, +n]);
  run("rope", sequence.slice(2), 3500);
  run("rope", sequence, 1);
  run("rope", sequence, 3000, 80);
  run(
    "golf",
    [
      [0, -1039, 38],
      [1, 1780, 11],
    ],
    6000,
  );
  assert.deepEqual(records.entries, {});
  run("rope", sequence, 3000);
  run(
    "golf",
    [
      [0, -1039, 38],
      [1410, 1780, 11],
      [2435, 1074, 58],
      [3785, 1798, 11],
      [4810, -1080, 58],
      [6155, -1799, 46],
      [7565, 1484, 10],
    ],
    10000,
  );
  run(
    "stage",
    scoreSheet().map((n) => [n.time, n.lane]),
    36000,
  );
  assert.deepEqual(records.entries, { ropeFree: [[3, 1150]], golfFree: [[3, 7]], stage: [[3, 17910]] });
});

test("a concert needs real hits, can only settle once and keeps a legitimate loss", () => {
  const records = new Records();
  const p = {guest:9,x:trials.stage[0],y:trials.stage[1]};
  const start = () => records.trial(p, {op:"soloStart",kind:"stage"}, 0);
  const finish = log => records.trial(p, {op:"soloFinish",kind:"stage",log}, 36000);
  const notes = scoreSheet().slice(0, 3).map(n => [n.time, n.lane]);
  start();
  assert.equal(finish([[0, 1]]), undefined);
  start();
  assert.equal(finish(notes.slice(0, 2)), undefined);
  start();
  assert.equal(finish(notes).win, false);
  assert.equal(finish(notes), undefined);
});

test("misses break streaks, offbeat taps cost points, a hole stops the climb", () => {
  let a = trialState("stage");
  beat(a, 1800, 0);
  assert.equal(a.combo, 1);
  beat(a, 1950, 1);
  assert.equal(a.combo, 0);
  assert.equal(a.score, 63);
  beat(a, 2390, 1);
  beat(a, 3200);
  assert.equal(a.combo, 0);
  let b = trialState("rope");
  pull(b, 0);
  assert.equal(b.reset, true);
});

test("cup tower keeps building past the milestone, credits only actual contributors", () => {
  const r = new Records(),
    f = new Fair();
  const p = { id: 3, x: 1260, y: 472, guest: 9 },
    spectator = { ...p, id: 4, guest: 10 };
  const players = new Map([
    [3, p],
    [4, spectator],
  ]);
  f.onScore = (t, time) => r.table(t, players, time);
  f.input(p, { op: "sit", kind: "stack", cup: true });
  const t = f.tables.get("stack");
  for (let j = 0; j < 18; j++) {
    let end = f.age + 7;
    do {
      f.step(f.age + 1 / 120);
      assert.ok(f.age < end);
    } while (f.age < t.lock || Math.abs(f.state()[0].x + t.drift) > 1.5);
    if (j === 17) f.input(spectator, { op: "sit", kind: "stack" });
    f.input(p, { op: "turn", kind: "stack", id: t.id, round: t.round, step: t.step });
    assert.equal(t.done, false);
    if (j === 11) {
      assert.deepEqual(f.festival().lit, ["stack"]);
      f.lights.clear();
    }
  }
  assert.deepEqual(f.festival().lit, []);
  assert.deepEqual(r.entries.stackCup, [[9, 18]]);
  t.begin = -601;
  f.step(f.age + 1);
  assert.equal(f.tables.size, 1);
});
