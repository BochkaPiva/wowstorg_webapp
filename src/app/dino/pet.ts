import {
  day,
  perfectBonus,
  reviewBonus,
  type OrderReward,
} from "@/lib/dino-rewards";
export { day };
export const paints = [
  "#9c40d6",
  "#ffc629",
  "#4dc6a5",
  "#57b5ef",
  "#fa817a",
  "#eca3db",
  "#86bd53",
  "#ff954b",
  "#655ad7",
  "#51cdd2",
  "#ed7065",
  "#9074ed",
  "#49b597",
  "#eed1a1",
];
export const shadows = [
  "#7723ae",
  "#ed9216",
  "#179f8a",
  "#2986d6",
  "#d9515c",
  "#bb5da6",
  "#579632",
  "#e35d30",
  "#41349b",
  "#28869c",
  "#b23e47",
  "#5c48bc",
  "#198174",
  "#ce935d",
];
export const groups = [
  [
    "Окрас",
    "Слива",
    "Манго",
    "Мята",
    "Небо",
    "Коралл",
    "Сакура",
    "Лайм",
    "Апельсин",
    "Ирис",
    "Лагуна",
    "Гранат",
    "Сирень",
    "Хвоя",
    "Крем",
  ],
  [
    "Шапки",
    "Снять",
    "Бини",
    "Корона",
    "Колпак",
    "Кепка",
    "Берет",
    "Лягушка",
    "Котик",
    "Панама",
    "Цилиндр",
    "Шеф",
    "Ковбой",
    "Медведь",
    "Волшебник",
    "Ромашки",
    "Лётчик",
    "Моряк",
    "Венок из роз",
    "Алый бант",
    "Диадема",
    "Бабочки",
  ],
  [
    "Детали",
    "Снять",
    "Шарф",
    "Бабочка",
    "Бандана",
    "Медаль",
    "Галстук",
    "Жемчуг",
    "Наушники",
    "Галстук-бант",
    "Камера",
    "Кулон",
    "Косынка",
    "Сердечко",
    "Воротничок",
  ],
  [
    "Лапы",
    "Снять",
    "Варежки",
    "Манжеты",
    "Бокс",
    "Звёзды",
    "Браслеты",
    "Капитан",
    "Пчёлки",
    "Лёд",
    "Клубника",
    "Спорт",
  ],
  [
    "Очки",
    "Снять",
    "Лимонад",
    "Шоколад",
    "Сердечки",
    "Полночь",
    "Море",
    "Клуб",
    "Солнце",
    "Лес",
    "Закат",
  ],
  [
    "Одежда",
    "Снять",
    "Матроска",
    "Садовник",
    "Толстовка",
    "Теннис",
    "Скафандр",
    "Дождевик",
    "Арбуз",
    "Фрак",
    "Радуга",
    "Кимоно",
    "Пилот",
    "Звездопад",
    "В горошек",
    "Ромашковое",
    "Пачка",
    "Морское",
    "Звёздный бал",
  ],
];
export const prices = [
  [0, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90],
  [
    0, 60, 180, 90, 40, 65, 125, 115, 70, 100, 95, 95, 110, 145, 65, 120, 80,
    55, 30, 125, 45,
  ],
  [0, 45, 45, 35, 110, 55, 80, 120, 45, 110, 75, 50, 25, 35],
  [0, 45, 30, 85, 90, 25, 60, 70, 85, 75, 40],
  [0, 65, 55, 120, 105, 70, 80, 70, 60, 90],
  [0, 35, 65, 55, 45, 160, 80, 65, 130, 90, 100, 110, 150, 40, 60, 75, 55, 125],
];
export const moments = [
  ["head", "Привет!", "Коснись макушки"],
  ["nose", "Апчхи!", "Нажми на нос"],
  ["belly", "Щекотно", "Пощекочи животик"],
  ["tail", "Хвост трубой", "Найди кончик хвоста"],
  ["meal", "За столом", "Покорми Дино"],
  ["walk", "На взлёте", "Раскачай качели"],
  ["bath", "В пене", "Лопни пузырёк"],
  ["nap", "Сладких снов", "Дождись рассвета"],
] as const;
export type MemoryId = (typeof moments)[number][0];
export const prize = "5-12";
type Snap = { id: MemoryId; look: number[]; age: number; at: number };
export const validLook = (look: unknown): look is number[] =>
  Array.isArray(look) &&
  look.length === prices.length &&
  prices.every(
    (list, i) => Number.isInteger(look[i]) && list[look[i]] !== undefined,
  );
export type Character = "boy" | "girl";
export const stages = (p: Pet) =>
  p.character === "girl"
    ? ["Малышка", "Подросток", "Взрослая"]
    : ["Малыш", "Подросток", "Взрослый"];
export const DAY = 86400000;
export const stage = (age: number) => (age < 30 ? 0 : age < 120 ? 1 : 2);
export const ageAt = (p: Pet, now: number) =>
  Math.min(120, Math.max(0, now - p.born) / DAY + p.cycles * 0.5);
export const defaultName = "Дино";
export const nameLimit = 12;
export function petName(value: unknown) {
  if (typeof value !== "string") return "";
  const clean = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  return clean.length <= nameLimit &&
    /^[\p{L}][\p{L}\p{M}0-9 ’'-]*$/u.test(clean) &&
    /[\p{L}\p{M}0-9]$/u.test(clean)
    ? clean
    : "";
}
export function initial(now: number) {
  return {
    name: defaultName,
    character: null as Character | null,
    sat: 58,
    excess: 0,
    heavy: false,
    mood: 78,
    energy: 85,
    clean: 68,
    trust: 12,
    born: now,
    cycles: 0,
    lastMeal: 0,
    coins: 0,
    visits: 0,
    receipts: [] as OrderReward[],
    owned: [] as string[],
    outfit: prices.map(() => 0),
    album: [] as Snap[],
    time: now,
    today: day(now),
    daily: [] as string[],
  };
}
export type Pet = ReturnType<typeof initial>;
export function advance(p: Pet, now: number) {
  const hours = Math.min(60, Math.max(0, Math.floor((now - p.time) / 3600000)));
  const reset = day(now) > p.today;
  if (!hours && !reset) return p;
  return {
    ...p,
    // Сначала переваривается лишняя еда. Даже короткие визиты дают тот же результат.
    sat: Math.max(
      10,
      p.sat - Math.max(0, hours - Math.ceil(p.excess / 10)) * 2,
    ),
    excess: Math.max(0, p.excess - hours * 10),
    heavy: p.heavy && p.excess - hours * 10 > 60,
    energy: Math.min(100, p.energy + hours * 3),
    clean: Math.max(20, p.clean - hours),
    today: day(now),
    time: now - ((now - p.time) % 3600000),
    daily: reset ? [] : p.daily,
  };
}
export function loadPet(key: string) {
  const now = Date.now(),
    base = initial(now);
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? "null");
    if (p && typeof p === "object") {
      p.name = petName(p.name) || defaultName;
      p.excess ??= 0;
      p.heavy ??= false;
      p.visits ??= 0;
      p.receipts = Array.isArray(p.receipts)
        ? p.receipts.filter(validReward)
        : [];
      const seen = new Set();
      p.album = Array.isArray(p.album)
        ? p.album.filter((s: Snap) => {
            if (
              !s ||
              !moments.some(([id]) => id === s.id) ||
              seen.has(s.id) ||
              !validLook(s.look) ||
              ![0, 1, 2].includes(s.age) ||
              !Number.isSafeInteger(s.at) ||
              s.at < 0 ||
              s.at > 8640000000000000
            )
              return false;
            seen.add(s.id);
            return true;
          })
        : [];
    }
    if (Array.isArray(p?.outfit) && [4, 5].includes(p.outfit.length))
      while (p.outfit.length < prices.length) p.outfit.push(0);
    if (p && typeof p === "object" && p.character === undefined)
      p.character = null;
    if (
      !p ||
      !Object.entries(base).every(([k, v]) =>
        k === "name"
          ? typeof p.name === "string"
          : k === "character"
            ? [null, "boy", "girl"].includes(p[k])
            : k === "heavy"
              ? typeof p.heavy === "boolean"
              : Array.isArray(v)
                ? Array.isArray(p[k])
                : Number.isSafeInteger(p[k]) && p[k] >= 0,
      ) ||
      p.excess > 100 ||
      p.sat > 100 ||
      !validLook(p.outfit)
    )
      return base;
    // Old demo rounds must not count towards daily care or block its bonus.
    p.daily = p.daily.filter((action: unknown) => action !== "game");
    delete p.plays;
    return advance(p, now);
  } catch {
    return base;
  }
}
export const actions = {
  apple: ["Яблоко", 20, 0, 15, 0, "Хрум!"],
  soup: ["Тыквенный суп", 32, 12, 0, 0, "Вот это обед!"],
  berry: ["Ягоды", 2, 2, 0, 0, "Кажется, я весь в ягодах!"],
  pet: ["Погладить", 0, 12, 0, 0, "Ещё за ушком!"],
  walk: ["Прогулка", -15, 16, -14, -8, "Вот это прогулка!"],
  bath: ["Искупать", 0, 6, 0, 50, "Чистые лапки!"],
  nap: ["Вздремнуть", -4, 5, 38, 0, "Я выспался!"],
} as const;
export type Act = keyof typeof actions;
const limit = (n: number, min = 0) => Math.min(100, Math.max(min, n));
// Разница накопленных значений не теряет единицы при округлении.
export function care(p: Pet, a: Act, now: number, step?: number) {
  const count = a === "walk" ? 4 : a === "bath" ? 5 : 1;
  if (
    step !== undefined &&
    (!Number.isInteger(step) || step < 1 || step > count)
  )
    return p;
  const part = (n: number) =>
    step === undefined
      ? n
      : Math.round((n * step) / count) - Math.round((n * (step - 1)) / count);
  const [, f, j, r, w] = actions[a];
  const food = part(f),
    joy = part(j),
    rest = part(r),
    wash = part(w);
  const kind = food > 0 ? "meal" : a;
  if (a === "walk" && p.energy < -rest) return p;
  if (a === "bath" && p.clean === 100) return p;
  if (food > 0 && p.heavy) return p;
  const surplus = Math.min(100, Math.max(0, p.sat + p.excess + food - 100));
  const excess = a === "walk" ? Math.max(0, surplus - part(25)) : surplus;
  const heavy = excess === 100 || (p.heavy && excess > 60);
  const extraMeal = food > 0 && p.sat >= 100;
  const first = !p.daily.includes(kind);
  const bonus = p.daily.length ? 0 : 1;
  const growth =
    food > 0 &&
    p.sat <= 60 &&
    now - p.lastMeal >= DAY &&
    !p.daily.includes("growth") &&
    ageAt(p, now) < 120;
  const daily = first ? [...p.daily, kind] : p.daily;
  return {
    ...p,
    sat: limit(p.sat + p.excess + food, 10),
    excess,
    heavy,
    mood: limit(p.mood + (extraMeal ? 0 : joy)),
    energy: limit(p.energy + (extraMeal ? 0 : rest)),
    clean: limit(p.clean + wash, 20),
    trust: limit(p.trust + (first ? 1 : 0)),
    cycles: p.cycles + Number(growth),
    lastMeal: growth ? now : p.lastMeal,
    daily: growth ? [...daily, "growth"] : daily,
    coins: p.coins + bonus,
  };
}
export const mealCost = { berry:0, apple:1, soup:2 } as const;
export function payForCare(p:Pet,a:Act,now:number,step?:number,unlimited=false){
  const cost=unlimited?0:(a==="apple"||a==="soup"?mealCost[a]:0);
  if(cost>p.coins)return p;
  const next=care(p,a,now,step);
  if(next===p||!cost)return next;
  return {...next,coins:next.coins-cost};
}

function validReward(x: OrderReward) {
  return (
    x &&
    typeof x.id === "string" &&
    Number.isInteger(x.base) &&
    x.base >= 3 &&
    x.base <= 7 &&
    typeof x.perfect === "boolean" &&
    typeof x.review === "boolean"
  );
}

// Preserve the first award for each order. A later review can add only its own bonus.
export function collect(p: Pet, visits: number, orders: OrderReward[]): Pet {
  const count = Math.max(visits, p.visits);
  let extra = count - p.visits;
  const byOrder = new Map(p.receipts.map((r) => [r.id, r]));
  for (const r of orders) {
    if (!validReward(r)) continue;
    const old = byOrder.get(r.id);
    if (!old) {
      extra +=
        r.base + (r.perfect ? perfectBonus : 0) + (r.review ? reviewBonus : 0);
      byOrder.set(r.id, r);
    } else if (!old.review && r.review) {
      extra += reviewBonus;
      byOrder.set(r.id, { ...old, review: true });
    }
  }
  return extra
    ? {
        ...p,
        coins: p.coins + extra,
        visits: count,
        receipts: [...byOrder.values()],
      }
    : p;
}

export function remember(p: Pet, id: MemoryId, at: number): Pet {
  if (p.album.some((s) => s.id === id)) return p;
  const album = [
    ...p.album,
    { id, at, age: stage(ageAt(p, at)), look: [...p.outfit] },
  ];
  const owned =
    album.length === moments.length && !p.owned.includes(prize)
      ? [...p.owned, prize]
      : p.owned;
  return { ...p, album, owned };
}
export function cost(p: Pet, look: number[], unlimited = false) {
  if (unlimited) return 0;
  return look.reduce(
    (sum, v, j) => sum + (p.owned.includes(j + "-" + v) ? 0 : prices[j][v]),
    0,
  );
}
export function purchase(p: Pet, look: number[], unlimited = false, storeOnly = false) {
  if (!validLook(look) || (look[5] === 12 && !p.owned.includes(prize)))
    return p;
  const n = cost(p, look, unlimited);
  if (n > p.coins) return p;
  return {
    ...p,
    coins: p.coins - n,
    outfit: storeOnly ? p.outfit : look,
    owned: Array.from(
      new Set([...p.owned, ...look.map((v, j) => j + "-" + v)]),
    ),
  };
}
export function wish(p: Pet) {
  if (p.heavy)
    return p.character === "girl" ? "Ох, я объелась…" : "Ох, я объелся…";
  if (p.sat < 25) return "Хочется перекусить";
  if (p.energy < 30) return "Хочу вздремнуть";
  if (p.clean < 45) return "Пора в ванну";
  if (p.sat >= 90) return "Хочу на прогулку";
  return p.mood < 40
    ? "Погладь меня"
    : p.mood < 70
      ? "Мне уютно"
      : "Всё отлично!";
}
