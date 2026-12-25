import { randomInt, randomUUID } from "node:crypto";
import { z } from "zod";
import { finaleLevel, parkSeason } from "@/lib/park";

export const signalInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("join"), month: z.string().regex(/^\d{4}-\d{2}$/) }),
  z.object({ action: z.literal("leave"), ticket: z.string().uuid() }),
  z.object({ action: z.literal("step"), ticket: z.string().uuid(), index: z.number().int().min(0).max(4),
    direction: z.number().int().min(0).max(3) }),
]);
type Keeper = {
  id: number; seat: string; ticket: string; pattern: number[]; index: number; lit: number; expires: number; misses: number;
};
export type Beacons = {
  month: string; requiredLevel: number; crew: Keeper[]; until: number; finished: number; winners: number[];
};
export const beaconMonth = parkSeason;
export function freshSignals(now: number): Beacons {
  return { month: beaconMonth(now), requiredLevel: finaleLevel, crew: [], until: 0, finished: 0, winners: [] };
}
export function atRink(p: { x: number; y: number }) {
  return Math.hypot((p.x - 1100) / 122, (p.y - 1580) / 86) <= 1;
}
function reset(k: Keeper) {
  k.ticket = randomUUID();
  k.index = k.lit = 0;
  k.pattern = Array.from({ length: 5 }, () => randomInt(4));
}
// Timers use wall time, including periods when no worker is running.
export function refreshSignals(b: Beacons, now: number) {
  if (beaconMonth(now) !== b.month || b.requiredLevel !== finaleLevel) Object.assign(b, freshSignals(now));
  if (b.until && b.until <= now) b.crew = [];
  b.crew = b.crew.filter(k => k.expires > now);
  if (b.until && b.crew.length < 4) {
    b.until = 0;
    b.crew.forEach(reset);
  }
  for (const k of b.crew) if (k.lit && k.lit <= now) reset(k);
}
export function leaveSignals(b: Beacons, id: number, now: number) {
  b.crew = b.crew.filter(k => k.id !== id);
  refreshSignals(b, now);
}
export function signal(b: Beacons, id: number, level: number, input: z.infer<typeof signalInput>, now: number) {
  refreshSignals(b, now);
  const k = b.crew.find(p => p.id === id);
  if (input.action === "leave") {
    if (k?.seat === input.ticket) leaveSignals(b, id, now);
    return [];
  }
  if (level < finaleLevel || b.finished > now) return [];
  if (input.action === "join") {
    if (input.month !== b.month || k || b.crew.length >= 4) return [];
    b.crew.push({ id, seat: randomUUID(), ticket: randomUUID(), pattern: [], index: 0, lit: 0, expires: now + 120000, misses: 0 });
    if (b.crew.length === 4) {
      b.until = now + 60000;
      for (const p of b.crew) {
        p.expires = b.until;
        reset(p);
      }
    }
    return [];
  }
  if (!b.until || !k || k.lit || input.ticket !== k.ticket || input.index !== k.index) return [];
  if (k.pattern[k.index] !== input.direction) {
    k.misses++;
    reset(k);
    return [];
  }
  if (++k.index === k.pattern.length) k.lit = now + 18000;
  if (!b.crew.every(p => p.lit > now)) return [];
  b.winners = b.crew.map(p => p.id);
  b.crew = [];
  b.until = 0;
  b.finished = now + 12000;
  return b.winners;
}

export function signalsFor(b: Beacons, id: number, now: number) {
  const k = b.crew.find(p => p.id === id);
  return {
    crew: b.crew.map(p => [p.id, Math.max(0, Math.ceil((p.lit - now) / 1000))]),
    left: Math.max(0, Math.ceil(((b.until || k?.expires || 0) - now) / 1000)),
    mine: k ? { seat: k.seat, ticket: k.ticket, pattern: k.pattern, index: k.index, misses: k.misses } : null,
    success: b.finished > now ? b.winners : [],
  };
}
