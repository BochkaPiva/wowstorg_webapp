import type { Pet } from "./pet";
const tricks = {
  head: [
    ["wave", "Привет!"],
    ["nod", "Ещё за ушком!"],
    ["wink", "Мы с тобой команда!"],
  ],
  nose: [
    ["sneeze", "Апчхи!"],
    ["wink", "Попал в точку!"],
    ["peek", "А где мой нос?"],
  ],
  belly: [
    ["giggle", "Щекотно!"],
    ["dance", "Лови ритм!"],
    ["jump", "Ещё раз!"],
  ],
  tail: [
    ["wag", "Вот он, мой хвост!"],
    ["peek", "Кто там?"],
    ["bounce", "Оп-ля!"],
  ],
} as const;
export type Zone = keyof typeof tricks;
export function reactTo(
  zone: Zone,
  last: string,
  p: Pet,
): readonly [string, string] {
  const [, hat, neck, , , shirt] = p.outfit;
  if (zone === "head") {
    if (neck === 7 && last !== "dance") return ["dance", "Это мой трек!"];
    if (hat === 6 && last !== "bounce") return ["bounce", "Ква-ква!"];
    if (hat === 2 && last !== "bow") return ["bow", "Ваше Величество!"];
    if (hat === 13 && last !== "magic") return ["magic", "Загадай желание!"];
  }
  if (zone === "belly") {
    if (neck === 9 && last !== "pose") return ["pose", "Снимаю!"];
    if (shirt === 12 && last !== "magic") return ["magic", "Звёзды падают!"];
  }
  if (zone === "belly" && p.heavy && last !== "nod")
    return ["nod", "Нужно немного отдохнуть"];
  if (p.energy < 22 && last !== "nod") return ["nod", "Клонит в сон…"];
  if (zone === "belly" && p.sat < 25 && last !== "peek")
    return ["peek", "Слышишь, как урчит?"];
  if (!last) return tricks[zone][0];
  const pool = tricks[zone].filter(([id]) => id !== last);
  return pool[Math.floor(Math.random() * pool.length)];
}
