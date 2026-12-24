import { initial } from "@/app/dino/pet";
import { expect, it } from "vitest";
import { award, describe, calendar, games, newProgress, type Result } from "@/lib/park";
import { day } from "@/lib/dino-rewards";

const now = Date.parse("2026-12-22T12:00:00+06:00");
const play = (kind: Result["kind"], opts: Partial<Result> = {}): Result => ({
  kind,
  key: kind,
  score: 1,
  win: true,
  ...opts,
});
it("keeps weekly rewards outside the daily limit, records all nine wins", () => {
  const p = newProgress();
  for (const kind of games) award(p, play(kind, { social: true, cup: true }), now);
  expect(p.paid).toBe(15);
  expect(p.coins).toBe(35);
  expect(p.stamps).toBe(127);
  expect(p.cups).toBe(63);
  expect(describe(p).birds.every(Boolean)).toBe(true);
  expect(p.unlocked).toContain(4);
  expect(p.daily).toBe(7);
  expect(p.feathers).toBe(1);
  expect(award(p, play("four"), now)).toBe(0);
  expect(p.coins).toBe(35);
});
it("credits only an improved time, changes the game and resets at Omsk midnight", () => {
  const p = newProgress();
  const kind = games[day(now) % 6];
  expect(award(p, play(kind), now)).toBe(11);
  expect(award(p, play(kind), now)).toBe(1);
  const a = newProgress();
  award(a, play("rope", { score: 12340 }), now);
  expect(award(a, play("rope", { score: 12000, clean: true }), now)).toBe(4);
  expect(a.unlocked).toContain(2);
  expect(a.records.rope).toBe(12000);
  calendar(a, Date.parse("2026-12-22T18:00Z"));
  expect(a.paid).toBe(0);
  expect(a.daily).toBe(0);
  expect(a.weekly).not.toBe(0);
});
it("tower milestones never multiply match credit", () => {
  const p = newProgress();
  award(p, play("stack", { score: 12 }), now);
  const before = p.coins;
  for (let i = 13; i <= 30; i++) award(p, play("stack", { score: i, continuation: true }), now);
  expect(p.unlocked).toContain(0);
  expect(p.records.stack).toBe(30);
  expect(p.wins[2]).toBe(1);
  expect(p.coins).toBe(before);
});
it("does not remove inventory when a season changes", () => {
  const p = newProgress();
  for (let i = 0; i < 130; i++) award(p, play("golf", { social: true }), now);
  expect(describe(p).level).toBe(20);
  expect(p.unlocked).toEqual(expect.arrayContaining([1, 5, 6, 7, 8, 9]));
  calendar(p, Date.parse("2027-01-01T00:00+06:00"));
  expect(describe(p).level).toBe(0);
  expect(p.unlocked).toContain(9);
  expect(p.coins).toBe(15);
});
it("counts three distinct activities per day, without charging for replays or extra floors", () => {
  const pet = { ...initial(now), mood: 40, sat: 60, energy: 70, trust: 10 };
  const p = newProgress();
  award(p, play("snow", { win: false, score: 0 }), now, pet);
  expect(p.xp).toBe(6);
  expect(pet).toMatchObject({ sat: 56, mood: 45, energy: 67, trust: 10 });
  award(p, play("snow"), now, pet);
  award(p, play("stack"), now, pet);
  award(p, play("stack", { continuation: true, score: 15 }), now, pet);
  expect(describe(p).walks).toBe(2);
  award(p, play("bags"), now, pet);
  award(p, play("four"), now, pet);
  expect(pet).toMatchObject({ sat: 48, mood: 61, energy: 61, trust: 11 });
  award(p, play("bags"), now + 86400000, pet);
  expect(describe(p).walks).toBe(1);
  expect(pet.sat).toBe(44);
});
it("keeps play available when tired and consumes surplus first", () => {
  const pet = { ...initial(now), mood: 99, energy: 2, sat: 100, excess: 63, heavy: true };
  const p = newProgress();
  award(p, play("snow", { win: false, score: 0 }), now, pet);
  expect(p.xp).toBe(1);
  expect(pet).toMatchObject({ mood: 100, sat: 100, excess: 59, heavy: false, energy: 0 });
});
it("preserves older profiles and gives one ice crown after three wins", () => {
  const p = newProgress();
  p.plays.pop();
  p.wins.pop();
  Reflect.deleteProperty(p, "outings");
  for (const kind of games.slice(0, 9)) award(p, play(kind), now);
  expect(p.unlocked).toContain(4);
  for (let i = 0; i < 2; i++) award(p, play("snow"), now);
  expect(p.unlocked).not.toContain(11);
  for (let i = 0; i < 2; i++) award(p, play("snow"), now);
  expect(p.unlocked.filter((i) => i === 11)).toHaveLength(1);
  expect(p.plays[9]).toBe(4);
  expect(p.wins[9]).toBe(4);
});
