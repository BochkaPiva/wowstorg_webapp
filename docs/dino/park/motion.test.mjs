import { test } from "node:test";
import assert from "node:assert/strict";
import { Fair } from "./fair.mjs";
import { Park } from "./simulation.mjs";
import { ArenaMotion, TableMotion } from "./duels.mjs";

function setup(kind, x, y) {
  const fair = new Fair();
  const actor = { id:1, x, y };
  fair.input(actor, { op:"sit", kind });
  fair.input({ id:2, x, y }, { op:"sit", kind });
  fair.step(.5);
  const snapshot = () => structuredClone(fair.state()[0]);
  const t = snapshot();
  const motion = new TableMotion(t, 0);
  motion.frame(t, 0);
  const send = move => fair.input(actor, { kind, op:"turn", id:t.id, round:t.round, step:t.step, ...move });
  return { motion, t, send, snapshot, fair };
}

for (const [kind, x, y, action] of [
  ["bags",1260,304,{ power:.75, angle:.1 }],
  ["four",1812,304,{ col:3 }],
  ["stack",1260,472,{}],
  ["rings",1260,640,{ peg:2, release:true }],
  ["bolas",1812,640,{ release:true }],
]) {
  test(kind + " renders once before acknowledgement and leaves scoring to the server", () => {
    const { motion, t, send, snapshot, fair } = setup(kind,x,y);
    const move = { ...action, seen:t.now };
    const before = structuredClone(t);
    assert.ok(motion.preview(t, move, 0, 0));
    assert.equal(motion.frame(t, .016).step, 1);
    assert.equal(motion.preview(t, move, 0, .02), undefined);
    assert.deepEqual(t, before);
    assert.equal(snapshot().step, 0);
    fair.step(.63);
    send(move);
    const ack = snapshot();
    const frame = motion.frame(ack, .28);
    assert.equal(ack.step, 1);
    assert.equal(motion.waiting(ack,.28), false);
    const start = frame.drop?.at ?? frame.lastRing?.time ?? frame.shot?.time ??
      frame.bags?.at(-1)?.time ?? frame.lock - .45;
    assert.ok(Math.abs(motion.clock - start - .28) < .001);
    assert.equal(motion.matches({ ...ack, round:ack.round+1 }), false);
    assert.deepEqual(ack, snapshot());
  });
}

test("a failed request or dropped acknowledgement cannot leave a phantom move", () => {
  const { t, motion } = setup("four",1812,304);
  const job = motion.preview(t, { col:0 }, 0, 0);
  motion.cancel(job);
  assert.equal(motion.frame(t,.02).step, 0);
  assert.ok(motion.preview(t, { col:2 }, 0, .03));
  motion.cancel(job);
  assert.equal(motion.frame(t,.1).step, 1);
  assert.equal(motion.frame(t,1.6).step, 0);
});

test("pucks travel between snapshots and rapid shots keep their cooldown", () => {
  const { t, motion, fair, send, snapshot } = setup("pucks",1812,472);
  const shot = { index:7, power:1, angle:0 };
  const second = { ...shot, index:6 };
  assert.ok(motion.preview(t, shot, 0, 0));
  const y = motion.frame(t,.016).pucks[7].y;
  assert.ok(y < t.pucks[7].y);
  assert.equal(motion.preview(t, second, 0, .016), undefined);
  for (let i=2; i<=16; i++) motion.frame(t,i*.016);
  assert.ok(motion.preview(t, second, 0, .256));
  assert.equal(motion.frame(t,.273).pucks[6].y < t.pucks[6].y, true);
  assert.deepEqual(t.shots, [0,0]);
  fair.step(.63);
  send(shot);
  assert.ok(motion.waiting(snapshot(), .32));
  for (let i=1; i<=8; i++) fair.step(.63+i/30);
  send(second);
  const ack = snapshot();
  assert.ok(ack.pucks[6].dy < 0);
  const before = motion.frame(t, .39).pucks[6].y;
  const after = motion.frame(ack, .406).pucks[6].y;
  assert.ok(Math.abs(after-before) < 12);
  assert.equal(motion.pending, null);
  assert.deepEqual(ack.shots, [2,0]);
});

test("holding through a stalled stream does not consume the next shot's animation", () => {
  const { t, motion } = setup("pucks",1812,472);
  for (let i = 1; i <= 120; i++) motion.frame(t,i/60);
  assert.equal(motion.clock, t.now + .45);
  assert.ok(motion.preview(t, { index:7, power:1, angle:0 }, 0, 2));
  let y = t.pucks[7].y;
  for (let i = 1; i <= 8; i++) {
    const frame = motion.frame(t, 2 + i/60);
    assert.ok(frame.pucks[7].y < y);
    y = frame.pucks[7].y;
  }
  assert.ok(y < 120);
  assert.equal(t.pucks[7].y, 165);
  motion.frame(t, 3.6);
  assert.equal(motion.pending, null);
});

test("arena starts and stops on input, replays only unacknowledged time and respects obstacles", () => {
  const motion = new ArenaMotion(), f = { x:0, y:0, face:1 };
  const match = { x:0, y:0, t:1, team:[f] };
  const pos = wall => motion.project(match, f, wall, () => true).x;
  const id = motion.push(1,0,false,0,f);
  assert.ok(pos(.016) > 1);
  assert.equal(motion.project(match,f,.1,()=>false).x, 0);
  motion.push(0,0,false,.1,f);
  assert.ok(Math.abs(pos(.21)-10.9) < .01);
  Object.assign(f, { padRun:motion.run, padNo:id, padAt:.95, x:5.45 });
  assert.ok(Math.abs(pos(.26)-10.9) < .01);
  assert.equal(pos(2), 5.45);
  assert.equal(motion.project({ ...match,t:-1 },f,.2,()=>true), f);
});

test("an older joystick packet arriving after release cannot restart movement", () => {
  const park = new Park();
  const player = park.add();
  park.start(player);
  const pad = { op:"pad", padRun:5, x:1, y:0 };
  park.input(player, { ...pad, padNo:1 });
  park.input(player, { ...pad, padNo:3, x:0 });
  park.input(player, { ...pad, padNo:2 });
  const f = park.game.team.find(p => p.id === player.id);
  assert.equal(f.dx, 0);
  assert.equal(f.padNo, 3);
  park.input(player, { ...pad, padRun:6, padNo:1 });
  assert.equal(f.dx, 1);
});
