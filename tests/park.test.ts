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
