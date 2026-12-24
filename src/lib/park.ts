import type { Pet } from "@/app/dino/pet";
import { day } from "./dino-rewards";
export const games = [
  "bags",
  "four",
  "stack",
  "pucks",
  "rings",
  "bolas",
  "stage",
  "golf",
  "rope",
  "snow",
] as const;
export const gameNames = [
  "Корнхол",
  "4 в ряд",
  "Башня",
  "Эластика",
  "Кольцеброс",
  "Болас",
  "Сцена",
  "Гольф",
  "Рошфор",
  "Снежный король",
];
export type Result = {
  kind: (typeof games)[number];
  win: boolean;
  cup?: boolean;
  continuation?: boolean;
  team?: boolean;
  teamWin?: boolean;
  social?: boolean;
  score: number;
  key: string;
  clean?: boolean;
};
export const medals = [
  ["Каска строителя", "30 этажей в башне", "Архитектор"],
  ["Костюм гольфиста", "25 пройденных полей", "Гольфист"],
  ["Золотой шар", "Рошфор без падений", "Эквилибрист"],
  ["Электрогитара", "Все ноты концерта без промаха", "Виртуоз"],
  ["Корона", "Победа во всех 9 играх ярмарки", "Чемпион ярмарки"],
  ["Плащ", "50 побед над коллегами", "Легенда парка"],
  ["Шарф сезона", "5-й уровень сезона", "Северный ветер"],
  ["Ледяной след", "10-й уровень сезона", "Следопыт"],
  ["Полярная звезда", "15-й уровень сезона", "Звездочёт"],
  ["Северный огонь", "20-й уровень сезона", "Хранитель света"],
  ["Коньки", "Открытие катка командой", "Первый лёд"],
  ["Ледяная корона", "Три победы в Снежном короле", "Снежный король"],
] as const;
const count = (mask: number) => mask.toString(2).split("1").length - 1;
export const level = (xp: number) => Math.min(20, Math.floor(xp / 30));
export function newProgress() {
  return {
    day: -1,
    week: -1,
    month: "",
    visit: -1,
    xp: 0,
    levels: 0,
    sky: 0,
    outings: 0,
    paid: 0,
    won: false,
    daily: 0,
    weekly: 0,
    coins: 0,
    plays: games.map(() => 0),
    wins: games.map(() => 0),
    social: 0,
    stamps: 0,
    cups: 0,
    feathers: 0,
    bird: -1,
    item: -1,
    title: -1,
    unlocked: [] as number[],
    records: {} as Record<string, number>,
    recent: [] as string[],
    festival: "",
  };
}
export type Progress = ReturnType<typeof newProgress>;
export function calendar(p: Progress, now: number) {
  // Profiles created before the Snow King season have nine counters.
  p.outings ??= 0;
  while (p.plays.length < games.length) p.plays.push(0);
  while (p.wins.length < games.length) p.wins.push(0);
  const d = day(now),
    week = Math.floor((d + 3) / 7),
    month = new Date(now + 21600000).toISOString().slice(0, 7);
  if (month !== p.month) {
    p.month = month;
    p.xp = 0;
    p.levels = 0;
  }
  if (week !== p.week) {
    p.week = week;
    p.weekly = 0;
  }
  if (d !== p.day) {
    p.day = d;
    p.daily = 0;
    p.outings = 0;
    p.paid = 0;
    p.won = false;
  }
}
export function describe(p: Progress) {
  const target = p.day % 6;
  return {
    tasks: ["Победить · " + gameNames[target], "Поставить личный рекорд", "Сыграть с коллегой"],
    done: [1, 2, 4].map((bit) => !!(p.daily & bit)),
    week: count(p.weekly),
    walks: count(p.outings ?? 0),
    level: level(p.xp),
    birds: [1, 3, 6].map((n) => count(p.cups) >= n || p.feathers >= n * 2),
  };
}
export function unlock(p: Progress, index: number) {
  if (!p.unlocked.includes(index)) {
    p.unlocked.push(index);
    p.recent.unshift(medals[index][0]);
    p.recent.length = Math.min(p.recent.length, 5);
  }
}
export function award(p: Progress, r: Result, now: number, pet?: Pet) {
  calendar(p, now);
  const i = games.indexOf(r.kind),
    prev = p.records[r.key],
    low = /^(golf|rope|four|pucks)/.test(r.key);
  const best = r.score > 0 && (!prev || (low ? r.score < prev : r.score > prev));
  const before = p.daily,
    week = count(p.weekly);
  let coins = 0;
  if (r.continuation) {
    if (best) p.records[r.key] = r.score;
    if (i === 2 && r.score >= 30) unlock(p, 0);
    return 0;
  }
  p.plays[i]++;
  // Three distinct games per Omsk day count as playtime. Repeats stay free.
  const active = pet && count(p.outings) < 3 && !(p.outings & (1 << i));
  const cared = active && pet.sat >= 40 && pet.energy >= 30;
  if (active) {
    p.outings |= 1 << i;
    pet.mood = Math.min(100, pet.mood + (r.win ? 8 : 5));
    pet.energy = Math.max(0, pet.energy - 3);
    pet.sat = Math.max(10, Math.min(100, pet.sat + pet.excess - 4));
    pet.excess = Math.max(0, pet.excess - 4);
    pet.heavy = pet.heavy && pet.excess > 60;
    if (count(p.outings) === 3) pet.trust = Math.min(100, pet.trust + 1);
  }
  if (best) {
    p.records[r.key] = r.score;
    p.daily |= 2;
    if (prev) coins += 3;
  }
  if (r.social) p.daily |= 4;
  if (r.win) {
    p.wins[i]++;
    if (r.social) p.social++;
    if (i < 7) p.stamps |= 1 << i;
    if (r.cup && i < 6) p.cups |= 1 << i;
    if (i === p.day % 6 && !(p.daily & 1)) {
      p.feathers++;
      p.daily |= 1;
      coins += 5;
    }
    if (!p.won) coins += 5;
    p.won = true;
    coins += r.social ? 3 : 1;
    p.weekly |= 1 << i;
    if (r.kind === "golf" && p.wins[i] >= 25) unlock(p, 1);
    if (r.kind === "rope" && r.clean) unlock(p, 2);
    if (r.kind === "stage" && r.clean) unlock(p, 3);
    if (p.wins.slice(0, 9).every(Boolean)) unlock(p, 4);
    if (r.kind === "snow" && p.wins[i] >= 3) unlock(p, 11);
    if (p.social >= 50) unlock(p, 5);
  }
  if (i === 2 && r.score >= 30) unlock(p, 0);
  const weekly = week < 5 && count(p.weekly) >= 5;
  coins = Math.min(15 - p.paid, coins);
  p.paid += coins;
  if (weekly) coins += 20;
  p.coins += coins;
  p.xp = Math.min(
    600,
    p.xp + (cared ? 5 : 0) + (r.win ? 5 : 1) + 10 * count(p.daily & ~before) + (weekly ? 30 : 0),
  );
  for (let j = 0; j < 4; j++) if (level(p.xp) >= (j + 1) * 5) unlock(p, 6 + j);
  p.levels = level(p.xp);
  return coins;
}
