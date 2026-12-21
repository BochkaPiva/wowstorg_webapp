export const venues = [
  [
    "Зимний парк",
    "Снег засыпал площадку для дженги.",
    "Расчистить настил",
    "Позвать дворника",
    "Перенести игру под навес",
    "Под навесом нет света.",
    "Протянуть гирлянду",
    "Позвать электрика",
  ],
  [
    "Лофт",
    "Фотозона шире грузового лифта.",
    "Разобрать арку",
    "Занести вдвоём",
    "Собрать только центр",
    "В кадре видны коробки.",
    "Переставить коробки",
    "Позвать декоратора",
  ],
  [
    "Дворец спорта",
    "Шайбы для игры остались у соседнего входа.",
    "Сходить за шайбами",
    "Послать курьера",
    "Заменить шайбы мячами",
    "Мячи выкатываются за площадку.",
    "Собрать бортик",
    "Позвать монтажника",
  ],
];
export const incidents = [
  ["Пропал звук у ведущего.", "Сменить микрофон", "Позвать звукорежиссёра"],
  [
    "У входа очередь за браслетами.",
    "Открыть вторую стойку",
    "Позвать координатора",
  ],
  ["Перепутали указатели залов.", "Развесить заново", "Позвать администратора"],
];

export function begin(v: number, b: number) {
  return { v, b, t: 5, k: 0, help: true, patch: false };
}
export type Round = ReturnType<typeof begin>;
export function choices(g: Round) {
  const { v, b, t, k, patch, help } = g,
    V = venues[v];
  const [prompt, a, c] = !k
    ? V.slice(1, 4)
    : k === 1 && patch
      ? V.slice(5, 8)
      : incidents[(b + k - 1) % 3];
  const options = [a, c, ...(k ? [] : [V[4]])].map((label, i) => {
    const cost = (i ? 1 : 2) + Number(k > 0 && k === b);
    return { cost, label, enabled: cost <= t && (i !== 1 || help) };
  });
  return { prompt, options };
}
export function play(g: Round, i: number) {
  if (g.k >= 3) return g;
  const choice = choices(g).options[i];
  if (!choice?.enabled) return g;
  return {
    ...g,
    t: g.t - choice.cost,
    k: g.k + 1,
    patch: g.patch || i === 2,
    help: g.help && i !== 1,
  };
}
