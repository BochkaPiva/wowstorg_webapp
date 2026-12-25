import { describe, expect, it } from "vitest";
import { atRink, freshSignals, leaveSignals, refreshSignals, signal, signalsFor } from "@/server/dino/beacons";

const start = Date.UTC(2026, 11, 25);
function lobby() {
  const room = freshSignals(start);
  const join = (id: number, level = 20) => signal(room, id, level, { action: "join", month: room.month }, start);
  function play(id: number, now = start + 1) {
    const k = room.crew.find(c => c.id === id)!;
    return k.pattern.map((direction,index) =>
      signal(room, id, 20, { action: "step", direction, index, ticket: k.ticket }, now)).flat();
  }
  return { room, join, play };
}

describe("Северное сияние", () => {
  it("matches the rink and admits four distinct eligible keepers only", () => {
    expect(atRink({x:1100,y:1636})).toBe(true);
    expect(atRink({x:900,y:1580})).toBe(false);
    const { room, join } = lobby();
    join(9,5); join(10,19); expect(room.crew).toHaveLength(0);
    for (const i of [1,1,2,3]) join(i);
    expect(room.until).toBe(0);
    join(4,20); join(5);
    expect(room.crew.map(k=>k.id)).toEqual([1,2,3,4]);
    expect(signalsFor(room,5,start).mine).toBeNull();
    expect(JSON.stringify(signalsFor(room,1,start))).not.toContain(room.crew[1].ticket);
  });
  it("rejects stale and repeated steps and changes the puzzle on error", () => {
    const { room, join } = lobby();
    for (const i of [1,2,3,4]) join(i);
    const k = room.crew[0];
    const step = { action:"step" as const, ticket:k.ticket, direction:k.pattern[0], index:0 };
    signal(room,1,20,step,start);
    signal(room,1,20,step,start);
    expect(k.index).toBe(1);
    signal(room,1,20,{...step,index:1,direction:(k.pattern[1]+1)%4},start);
    signal(room,1,20,step,start);
    expect(k.index).toBe(0);
    expect(k.ticket).not.toBe(step.ticket);
  });
  it("requires overlapping lights and settles the last response once", () => {
    const { room, join, play } = lobby();
    for (const i of [1,2,3,4]) join(i);
    play(1);
    for (const i of [2,3,4]) expect(play(i,start+19000)).toEqual([]);
    expect(play(1,start+20000)).toEqual([1,2,3,4]);
    signal(room,1,20,{action:"join",month:room.month},start+21000);
    expect(room.crew).toHaveLength(0);
  });
  it("drops old lights on member loss, timeout or month rollover", () => {
    const { room, join, play } = lobby();
    for (const i of [1,2,3,4]) join(i);
    play(1);
    leaveSignals(room,4,start+1);
    expect(room.crew[0].lit).toBe(0);
    refreshSignals(room,start+62000);
    expect(room.crew).toHaveLength(0);
    join(1);
    refreshSignals(room, Date.UTC(2026,11,31,18));
    expect(room.month).toBe("2026-12");
    refreshSignals(room, Date.UTC(2027,0,31,18));
    expect(room.month).toBe("2027-02");
    expect(room.crew).toHaveLength(0);
  });
});
