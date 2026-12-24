import { initial, payForCare, advance, collect, DAY } from "@/app/dino/pet";
import { expect, it } from "vitest";
import {
  takeGift,
  spinWheel,
  winPayout,
  award,
  describe,
  calendar,
  games,
  newProgress,
  type Result,
} from "@/lib/park";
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
  expect(p.daily).toBe(15);
  expect(p.feathers).toBe(1);
  expect(award(p, play("four"), now)).toBe(0);
  expect(p.coins).toBe(35);
});
it("credits only an improved time, changes the game and resets at Omsk midnight", () => {
  const p = newProgress();
  const kind = games[day(now) % 6];
  expect(award(p, play(kind), now)).toBe(5 + winPayout[kind][0]);
  expect(award(p, play(kind), now)).toBe(0);
  const a = newProgress();
  award(a, play("rope", { score: 12340 }), now);
  expect(award(a, play("rope", { score: 12000, clean: true }), now)).toBe(1);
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
it("does not let one day of grinding unlock a wheel", () => {
  const p = newProgress();
  for (let i = 0; i < 130; i++) award(p, play("golf", { social: true }), now);
  expect(p.xp).toBe(20);
  expect(p.tickets).toBe(0);
  expect(p.activated).toBe(0);
  expect(p.unlocked).toEqual(expect.arrayContaining([1, 5]));
});
const seasonStart = Date.parse("2027-01-01T12:00:00+06:00");
it("requires twenty different active days, pays once and carries unclaimed prizes into the next month", () => {
  const p = newProgress();
  for (let i = 0; i < 20; i++) {
    const t = seasonStart + (i + Math.floor(i / 4)) * DAY;
    for (const kind of games) award(p, play(kind), t);
    expect(p.xp).toBeGreaterThanOrEqual(50 * (i + 1));
    expect(p.todayXp).toBe(50);
    expect(p.activated).toBe(i + 1);
    expect(p.tickets).toBe(i === 19 ? 1 : 0);
  }
  const before = p.coins;
  expect(takeGift(p, 1)).toBe(true);
  expect(takeGift(p, 1)).toBe(false);
  expect(p.coins).toBe(before + 3);
  expect(takeGift(p, 2)).toBe(true);
  expect(p.unlocked).toContain(12);
  calendar(p, seasonStart + 31 * DAY);
  expect(p.activated).toBe(0);
  expect(p.xp).toBe(0);
  expect(p.tickets).toBe(1);
  expect(p.rooms).toEqual(["mint", "blue"]);
  expect(p.unlocked).toContain(9);
  expect(takeGift(p, 1)).toBe(false);
  const coins = p.coins;
  expect(spinWheel(p, 0, () => 1)).toBe(true);
  expect(spinWheel(p, 0, () => 2)).toBe(false);
  expect(p.relics).toEqual([0, 1, 0]);
  expect(p.coins).toBe(coins + 15);
});
it("consumes a blank ticket once without paying out or overwriting owned items", () => {
  const p = { ...newProgress(), tickets: 2 };
  expect(spinWheel(p, 0, () => 0)).toBe(true);
  expect(spinWheel(p, 1, () => 4)).toBe(false);
  expect(spinWheel(p, 1, () => 3)).toBe(true);
  expect(spinWheel(p, 1, () => 2)).toBe(false);
  expect(p).toMatchObject({ tickets: 0, coins: 15, spins: 2, artifact: -1, relics: [1, 0, 0] });
});
it("awards weekly variety and attendance once and resets both on Monday in Omsk", () => {
  const p = newProgress();
  for (let i = 0; i < 4; i++) {
    for (const kind of games) award(p, play(kind), now + i * DAY);
    expect(p.xp).toBe((i + 1) * 50 + 10 + (i >= 2 ? 20 : 0));
    expect(p.weekDays).toBe(i + 1);
    expect(describe(p).variety).toBe(10);
  }
  calendar(p, Date.parse("2026-12-27T18:00Z"));
  expect(p.weekDays).toBe(0);
  expect(describe(p).variety).toBe(0);
  expect(p.xp).toBe(230);
});
it("has a second gate even when XP was already full", () => {
  const p = newProgress();
  calendar(p, now);
  Object.assign(p, { xp: 1000, activated: 19 });
  for (const kind of games) award(p, play(kind), now);
  expect(p.tickets).toBe(1);
  for (const kind of games) award(p, play(kind), now + DAY);
  expect(p.tickets).toBe(1);
});
it("never charges for failed care or staff meals", () => {
  const pet = initial(now);
  expect(payForCare(pet, "soup", now)).toBe(pet);
  const rich = { ...pet, coins: 2, daily: ["pet"] };
  expect(payForCare(rich, "soup", now).coins).toBe(0);
  expect(payForCare({ ...rich, heavy: true }, "soup", now).coins).toBe(2);
  expect(payForCare(rich, "soup", now, undefined, true).coins).toBe(2);
  expect(payForCare(rich, "berry", now)).toMatchObject({ sat: 60, coins: 2 });
});
it("funds a full season for a player without a single win, review or rental", () => {
  const p = newProgress();
  let pet = initial(seasonStart);
  for (let i = 0; i < 20; i++) {
    const t = seasonStart + i * DAY;
    pet = collect(advance(pet, t), i + 1, []);
    pet = payForCare(pet, "berry", t);
    if (i > 0) {
      pet = payForCare(pet, "soup", t);
      pet = payForCare(pet, "apple", t);
    }
    for (const kind of ["four", "rings", "bags"] as const)
      pet.coins += award(p, play(kind, { win: false, score: 0 }), t, pet);
    expect(pet.sat).toBeGreaterThanOrEqual(40);
    expect(pet.coins).toBeGreaterThanOrEqual(0);
  }
  expect(p.tickets).toBe(1);
  expect(pet.coins).toBe(43);
});
it("counts three distinct activities per day, without charging for replays or extra floors", () => {
  const pet = { ...initial(now), mood: 40, sat: 60, energy: 70, trust: 10 };
  const p = newProgress();
  award(p, play("snow", { win: false, score: 0 }), now, pet);
  expect(p.xp).toBe(20);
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
  expect(p.xp).toBe(10);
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
it("pays the difference for a harder win and never repeats the full prize", () => {
  const p = newProgress();
  award(p, play("four"), now);
  expect(award(p, play("four", { cup: true }), now)).toBe(4);
  expect(award(p, play("four", { cup: true }), now)).toBe(0);
  expect(award(p, play("four"), now)).toBe(0);
});
it("preserves the previous tier and inventory without inventing days", () => {
  const p = newProgress();
  calendar(p, now);
  p.xp = 300;
  p.unlocked = [6, 7];
  Reflect.deleteProperty(p, "activated");
  calendar(p, now);
  expect(describe(p).level).toBe(10);
  expect(p.activated).toBe(0);
  expect(p.tickets).toBe(0);
  expect(p.unlocked).toEqual([6, 7]);
});
