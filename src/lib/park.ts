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
  ["Шапка полярника", "2-й уровень сезона", "Полярник"],
  ["Очки лыжника", "7-й уровень сезона", "Скоростной спуск"],
  ["Лунный кулон", "12-й уровень сезона", "Лунный странник"],
  ["Шапка с ушками", "18-й уровень сезона", "Северный кот"],
] as const;
// Positive numbers are coins, negatives reference the permanent trophy collection.
export const track = [
  3,
  -12,
  4,
  5,
  -6,
  5,
  -13,
  "mint",
  6,
  -7,
  6,
  -14,
  7,
  7,
  -8,
  "blue",
  8,
  -15,
  10,
  -9,
] as const;
export const rooms = { mint: "Мятная комната", blue: "Лунная комната" };
export const artifacts = [
  [
    "Золотой пропуск",
    "Для одной заявки скидка считается при рейтинге на 10 баллов выше. Сам рейтинг не меняется.",
  ],
  [
    "Талисман восстановления",
    "Следующий идеальный возврат удваивает положительные баллы за него. Дополнительно до 5 баллов.",
  ],
  ["Пропуск легенды", "На одну заявку действует максимальная скидка уровня независимо от рейтинга."],
] as const;
export const winPayout = {
  bags: [1, 3],
  four: [3, 7],
  stack: [3, 4],
  pucks: [1, 4],
  rings: [2, 3],
  bolas: [1, 3],
  snow: [2, 2],
  stage: [3, 3],
  golf: [2, 2],
  rope: [3, 3],
} as const;
const count = (mask: number) => mask.toString(2).split("1").length - 1;
export const level = (xp: number) => Math.min(20, Math.floor(xp / 50));
export function newProgress() {
  return {
    day: -1,
    week: -1,
    month: "",
    visit: -1,
    xp: 0,
    activated: 0,
    wheelEarned: false,
    payouts: games.map(() => 0),
    todayXp: 0,
    claimed: 0,
    tickets: 0,
    spins: 0,
    artifact: -1,
    relics: [0, 0, 0],
    theme: "",
    rooms: [] as string[],
    levels: 0,
    sky: 0,
    outings: 0,
    paid: 0,
    won: false,
    daily: 0,
    weekly: 0,
    weekGames: 0,
    weekDays: 0,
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
  if (p.activated === undefined) {
    // Preserve the old tier without treating old matches as days played.
    p.xp = Math.min(1000, Math.floor((p.xp * 50) / 30));
    Object.assign(p, {
      activated: 0,
      wheelEarned: false,
      todayXp: 0,
      claimed: 0,
      tickets: 0,
      spins: 0,
      artifact: -1,
      relics: [0, 0, 0],
      theme: "",
      rooms: [],
    });
  }
  p.payouts ??= games.map(() => 0);
  p.weekGames ??= 0;
  p.weekDays ??= 0;
  // Profiles created before the Snow King season have nine counters.
  p.outings ??= 0;
  while (p.plays.length < games.length) p.plays.push(0);
  while (p.wins.length < games.length) p.wins.push(0);
  const d = day(now),
    week = Math.floor((d + 3) / 7),
    month = new Date(now + 21600000).toISOString().slice(0, 7);
  if (month !== p.month) {
    // Collect outstanding gifts before resetting the board. Unused spins carry over.
    if (p.month) for (let i = 1; i <= level(p.xp); i++) takeGift(p, i);
    p.activated = 0;
    p.wheelEarned = false;
    p.claimed = 0;
    p.month = month;
    p.xp = 0;
    p.levels = 0;
  }
  if (week !== p.week) {
    p.week = week;
    p.weekly = 0;
    p.weekGames = 0;
    p.weekDays = 0;
  }
  if (d !== p.day) {
    p.day = d;
    p.daily = 0;
    p.outings = 0;
    p.todayXp = 0;
    p.payouts = games.map(() => 0);
    p.paid = 0;
    p.won = false;
  }
}
export function describe(p: Progress) {
  const target = p.day % 6;
  return {
    target,
    todayBonus: !!(p.daily & 8),
    week: count(p.weekly),
    variety: count(p.weekGames),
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
export function takeGift(p: Progress, tier: number) {
  if (!Number.isInteger(tier) || tier < 1 || tier > level(p.xp) || p.claimed & (1 << (tier - 1)))
    return false;
  const prize = track[tier - 1];
  p.claimed |= 1 << (tier - 1);
  if (typeof prize === "string") {
    if (!p.rooms.includes(prize)) p.rooms.push(prize);
    else p.coins += 5;
  } else if (prize > 0) p.coins += prize;
  else if (p.unlocked.includes(-prize)) p.coins += 5;
  else unlock(p, -prize);
  return true;
}
// Three prizes and a blank, each repeated twice on the wheel.
export const wheelOutcomes = artifacts.length + 1;
export function spinWheel(p: Progress, serial: number, draw: () => number) {
  if (p.tickets <= 0 || p.spins !== serial) return false;
  const index = draw();
  if (!Number.isInteger(index) || index < 0 || index >= wheelOutcomes) return false;
  p.tickets--;
  p.spins++;
  p.artifact = index === artifacts.length ? -1 : index;
  if (p.artifact === -1) return true;
  p.relics[index]++;
  p.coins += 15;
  return true;
}
function seasonXp(p: Progress, value: number, weekly = false) {
  const delta = weekly ? value : Math.min(50 - p.todayXp, value);
  if (!weekly) p.todayXp += delta;
  p.xp = Math.min(1000, p.xp + delta);
  p.levels = level(p.xp);
  if (!p.wheelEarned && p.xp === 1000 && p.activated >= 20) {
    p.wheelEarned = true;
    p.tickets++;
  }
}
export function seasonBonus(p: Progress) {
  if (p.daily & 8) return;
  p.daily |= 8;
  seasonXp(p, 10);
}
export function award(p: Progress, r: Result, now: number, pet?: Pet) {
  calendar(p, now);
  const i = games.indexOf(r.kind),
    prev = p.records[r.key],
    low = /^(golf|rope|four|pucks)/.test(r.key);
  const best = r.score > 0 && (!prev || (low ? r.score < prev : r.score > prev));
  const week = count(p.weekly);
  let coins = 0;
  if (r.continuation) {
    if (best) p.records[r.key] = r.score;
    if (i === 2 && r.score >= 30) unlock(p, 0);
    return 0;
  }
  p.plays[i]++;
  if (!(p.weekGames & (1 << i))) {
    p.weekGames |= 1 << i;
    if (count(p.weekGames) === 6) seasonXp(p, 10, true);
  }
  // Three distinct games per Omsk day count as playtime. Repeats stay free.
  const active = count(p.outings) < 3 && !(p.outings & (1 << i));
  const cared = pet && pet.sat >= 40 && pet.energy >= 30;
  if (active) {
    p.outings |= 1 << i;
    if (count(p.outings) === 3) {
      p.activated++;
      if (++p.weekDays === 3) seasonXp(p, 20, true);
    }
    seasonXp(p, count(p.outings) === 3 ? 20 : 10);
    coins++;
  }
  if (r.win || r.social || i === p.day % 6 || (active && cared)) seasonBonus(p);
  if (active && pet) {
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
    if (prev && !(p.daily & 16)) {
      p.daily |= 16;
      coins += 1;
    }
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
      coins += 2;
    }
    if (!p.won) coins += 2;
    p.won = true;
    const payout = r.social ? 4 : winPayout[r.kind][r.cup ? 1 : 0];
    const already = p.payouts[i] ?? 0;
    coins += Math.max(0, payout - already);
    p.payouts[i] = Math.max(already, payout);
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

  return coins;
}
