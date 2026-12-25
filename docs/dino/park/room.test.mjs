import test from "node:test";
import assert from "node:assert/strict";
import { Park, serve } from "./room.mjs";

test("three connected bridge decks are the only walkable midstream crossings", () => {
  const park = new Park(), p = park.add();
  for (const x of [768,1536,2384]) {
    for (let y=1300; y<=1548; y+=4) {
      park.input(p, { op:"walk", x, y });
      assert.deepEqual([p.x,p.y], [x,y]);
    }
  }
  for (let x=20; x<3050; x+=4) {
    if ([768,1536,2384].some(u => Math.abs(x-u)<32)) continue;
    park.input(p, { op:"walk", x, y:1424 });
    assert.notEqual(p.y,1424);
  }
});

test("snowball spectators receive no participation flag, real shots count", () => {
  const park = new Park(), idle = park.add(), active = park.add();
  park.start(idle);
  park.start(active);
  for (let i=0; i<68*30+1; i++) {
    if(i===101 || i===141) park.input(active,{op:"pad",fire:true,ax:1,ay:0});
    park.step();
  }
  assert.equal(park.last.team.find(f=>f.id===idle.id).played,false);
  assert.equal(park.last.team.find(f=>f.id===active.id).played,true);
});

test("the room shares only a valid companion sprite and allows removing it", () => {
  const park = new Park(),
    p = park.add();
  const bird = () => park.state().players[0][6];
  assert.equal(bird(), -1);
  park.input(p, { op: "companion", bird: 0 });
  for (const bad of ["2", 1.5, -2, 3, null]) park.input(p, { op: "companion", bird: bad });
  assert.equal(bird(), 0);
  park.input(p, { op: "companion", bird: -1 });
  assert.equal(bird(), -1);
});

test("a time limit with no crown holder ends in a draw for all 13 players", () => {
  const park = new Park();
  for (let i = 0; i < 13; i++) park.start(park.add());
  const guests = [...park.players.values()];
  for (const p of guests) {
    assert.ok(guests.every((q) => q === p || Math.hypot(p.x - q.x, p.y - q.y) > 38));
  }
  for (let i = 0; i < 68 * 30 + 1; i++) park.step();
  assert.equal(park.game, null);
  assert.equal(park.last.winner, null);
  assert.equal(park.last.team.length, 13);
});

test("calls only extend a nearby flock's visit and cannot move the other flock", () => {
  const park = new Park();
  const p = park.add();
  const visit = { op: "walk", x: 624, y: 1776, call: 3 };
  park.input(p, visit);
  assert.ok(park.state().ducks[0] > 4);
  for (let i = 0; i < 30; i++) park.step();
  for (let i = 0; i < 30; i++) park.input(p, visit);
  assert.deepEqual(park.state().ducks, [4.7, 0]);
  park.input(p, { ...visit, call: 21 });
  for (let i = 0; i < 150; i++) park.step();
  assert.deepEqual(park.state().ducks, [0, 0]);
});

test("all 13 players fit and see a single match, including late join and king leaving", () => {
  const park = new Park();
  const users = Array.from({ length: 13 }, () => park.add());
  for (let arena = 0; arena < 3; arena++) {
    park.start(users[0]);
    for (let i = 0; i < 95; i++) park.step();
    const game = park.game;
    for (const user of users) park.start(user);
    assert.equal(game, park.game);
    assert.equal(game.team.length, 13);
    assert.equal(new Set(game.team.map((f) => f.id)).size, 13);
    assert.ok(game.team.every((f) => park.inside(f.x, f.y) && f.id > 0));
    const leader = game.team[2];
    game.king = leader.id;
    park.leave(leader.id);
    assert.equal(game.king, 0);
    assert.deepEqual(game.crown, { x: leader.x, y: leader.y });
    assert.equal(game.team.length, 12);
    for (const p of users) park.leave(p.id);
    assert.equal(park.game, null);
  }
});
test("all arenas can be finished without waiting for other employees", () => {
  const park = new Park(),
    p = park.add();
  for (let i = 0; i < 3; i++) {
    park.start(p);
    for (let t = 0; t < 2100 && park.game; t++) park.step();
    assert.equal(park.game, null);
    assert.equal(park.last.team.length, 4);
    assert.ok(park.last.team[0].score > 0);
  }
});
test("server resolves hits, cover, cooldown, and ignores client scores", () => {
  const park = new Park(),
    clients = Array.from({ length: 4 }, () => park.add());
  for (const p of clients) park.start(p);
  const a = park.game,
    [first, second, third, fourth] = a.team;
  a.t = 1;
  a.king = second.id;
  Object.assign(first, { x: a.x, y: a.y + 80 });
  Object.assign(second, { x: a.x, y: a.y - 90 });
  Object.assign(third, { x: a.x - 170, y: a.y + 120 });
  Object.assign(fourth, { x: a.x + 170, y: a.y + 120 });
  const payload = { op: "pad", x: 0, y: 0, fire: true, ax: 0, ay: -1, score: 999, king: first.id };
  park.input(clients[0], payload);
  park.input(clients[0], payload);
  assert.equal(a.balls.length, 1);
  for (let i = 0; i < 30; i++) park.step();
  assert.equal(a.king, second.id);
  assert.equal(first.score, 0);
  Object.assign(second, { x: first.x + 77, y: first.y });
  park.input(clients[0], { ...payload, ax: 1, ay: 0 });
  for (let i = 0; i < 12; i++) park.step();
  assert.equal(a.king, first.id);
});
test("13 independent stream connections, one winner state and no room selector", async () => {
  const s = serve();
  await new Promise((resolve) => s.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + s.address().port;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 12000);
  try {
    const sessions = await Promise.all(
      Array.from({ length: 13 }, async () => {
        const res = await fetch(origin + "/events", { signal: ac.signal });
        assert.equal(res.status, 200);
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        async function next(ok) {
          for (;;) {
            const split = buffer.indexOf("\n\n");
            if (split >= 0) {
              const update = JSON.parse(buffer.slice(0, split).split("data: ")[1]);
              buffer = buffer.slice(split + 2);
              if (ok(update)) return update;
            } else {
              const { done, value } = await reader.read();
              if (done) throw Error("Connection lost");
              buffer += value;
            }
          }
        }
        const hello = await next((x) => x.token);
        async function send(op) {
          const r = await fetch(origin + "/play", {
            method: "POST",
            signal: ac.signal,
            headers: { origin, "content-type": "application/json", "x-park-player": hello.token },
            body: JSON.stringify({ op, room: hello.id }),
          });
          assert.equal(r.status, 204);
        }
        return { next, send };
      }),
    );
    await Promise.all(sessions.map((s) => s.send("join")));
    const ready = await Promise.all(sessions.map((s) => s.next((e) => e.match?.team.length === 13)));
    for (const event of ready) {
      assert.equal(event.players.length, 13);
      assert.deepEqual(
        event.match.team.map((p) => p.id),
        ready[0].match.team.map((p) => p.id),
      );
      assert.equal(event.match.id, ready[0].match.id);
      assert.ok(!event.token);
    }
    await sessions[0].send("leave");
    await Promise.all(sessions.map((s) => s.next((e) => e.match?.team.length === 12)));
  } finally {
    clearTimeout(timer);
    ac.abort();
    s.closeAllConnections();
    s.close();
  }
});
