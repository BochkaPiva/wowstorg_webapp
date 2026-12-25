import test from "node:test";
import assert from "node:assert/strict";
import { Fair } from "./fair.mjs";
import { BotRound, placeRing } from "./duels.mjs";

const desks = { bags:[1260,304], four:[1812,304], pucks:[1812,472], rings:[1260,640], bolas:[1812,640] };
const wire = data => JSON.parse(JSON.stringify(data));
function setup(kind, cup = false) {
  const fair = new Fair();
  const [x,y] = desks[kind], user = { id:12, x, y };
  const send = m => fair.input(user, wire(m));
  send({ op:"sit", bot:true, local:true, kind, cup });
  const server = fair.tables.get(kind);
  server.local.seed = 1719;
  const snapshot = () => wire(fair.state()[0]);
  const client = new BotRound(snapshot(), 0);
  return { fair, server, send, snapshot, client };
}

function action(t) {
  switch (t.kind) {
    case "pucks": {
      const index = t.pucks.findIndex(p => p.y > 135 && Math.abs(p.dy) < 70);
      if (index < 0) return;
      const p = t.pucks[index];
      return { index, angle:(t.gate-p.x)/(p.y-110), power:.89 };
    }
    case "four": return { col:t.cells.slice(0,7).findIndex(x => !x) };
    case "rings": return { release:true, peg:t.field.pegs.findIndex((_, i) => placeRing(t.field,i,0)) };
    case "bolas": return { release:true };
    case "bags": return { angle:-t.wind, power:126/169 };
  }
}

for (const kind of Object.keys(desks)) for (const cup of [false,true]) {
  test(kind + (cup ? " cup" : "") + " full bot round agrees after dropped, reordered and duplicate batches", () => {
    const { fair, server, client, send, snapshot } = setup(kind,cup);
    let late, results = 0, packets = 0;
    fair.onScore = () => results++;
    const start = Date.now() - 600000;
    for (let i = 1; i < 36000; i++) {
      const wall = i/60;
      server.local.started = start;
      const t = client.frame(wall);
      if (!t.done && !t.over && t.now >= t.lock && (kind === "pucks" ? i%16 === 0 : !t.turn)) {
        const input = action(t);
        if (input) assert.ok(client.input(input));
      }
      const packet = client.packet(wall);
      if (packet) {
        if (++packets % 3 === 1 && !t.done) { late = packet; continue; }
        send(packet);
        if (late) send(late);
        send(packet);
        client.acknowledge(snapshot());
        assert.equal(server.local.seq,t.local.seq);
        assert.equal(server.local.tick,t.local.tick);
        assert.deepEqual(wire(server.pucks ?? []),wire(t.pucks ?? []));
        assert.equal(server.step,t.step);
        assert.equal(server.local.seed,t.local.seed);
      }
      if (server.done) break;
    }
    assert.ok(client.state.done && server.done);
    assert.equal(results,1);
    assert.equal(client.queue.length,0);
    assert.equal(server.winner,client.state.winner);
    assert.deepEqual(server.shots,client.state.shots);
    assert.deepEqual(server.frame,client.state.frame);
    assert.deepEqual(server.points,client.state.points);
  });
}

test("five fast flicks on separate pucks survive one delayed request", () => {
  const { server, send, client } = setup("pucks");
  server.local.started -= 2000;
  for (let i=0; i<5; i++) {
    client.frame(.4 + i*.12);
    assert.ok(client.input({ index:5+i, power:1, angle:0 }));
  }
  const packet = client.packet(1);
  send(packet);
  send(packet);
  assert.deepEqual(server.shots,[5,0]);
  assert.deepEqual(server.pucks,client.state.pucks);
});

test("server rejects future clocks, skipped shots and invalid batches atomically", () => {
  const { server, send, snapshot, client } = setup("pucks");
  client.frame(1);
  assert.ok(client.input({ index:7, power:1, angle:0 }));
  const packet = client.packet(1);
  send(packet);
  assert.equal(server.local.tick,0);
  server.local.started -= 2000;
  const before = snapshot();
  send({ ...packet, moves:[{ ...packet.moves[0], seq:2 }] });
  send({ ...packet, moves:[...packet.moves, { ...packet.moves[0], seq:2 }] });
  send({ ...packet, moves:[{ ...packet.moves[0], index:0 }] });
  assert.deepEqual(snapshot(),before);
  send({ ...packet, winner:12, score:9999, done:true });
  assert.equal(server.done,false);
  assert.deepEqual(server.shots,[1,0]);
  const resumed = new BotRound(snapshot(),3);
  assert.deepEqual(resumed.frame(4).pucks,client.frame(2).pucks);
});
