import type { GreenwichBonusKind } from "@prisma/client";

export const wheelKinds = ["RATING_BOOST", "RECOVERY", "LEGEND"] as const;
export const couponNames: Record<GreenwichBonusKind, string> = {
  MONTHLY: "Бонус лидера",
  RATING_BOOST: "Золотой пропуск",
  RECOVERY: "Талисман восстановления",
  LEGEND: "Пропуск легенды",
};

export type Coupon = {
  id: string;
  code: string;
  kind: GreenwichBonusKind;
  discountPercent: number;
  validUntil: string;
  recovery?: number;
};

export function couponDetails(b: Pick<Coupon, "kind" | "discountPercent" | "recovery">) {
  switch (b.kind) {
    case "MONTHLY":
      return "Дополнительная скидка на аренду суммируется со скидкой уровня.";
    case "RATING_BOOST":
      return "Скидка как при рейтинге на 10 баллов выше. Сам рейтинг сохранится.";
    case "LEGEND":
      return "Максимальная скидка уровня на аренду при любом рейтинге.";
    case "RECOVERY":
      return (
        "Верните всё вовремя, чистым и без повреждений. " +
        (b.recovery
          ? "При текущем рейтинге бонус составит +" + b.recovery + " балл" + (b.recovery === 1 ? "" : b.recovery < 5 ? "а" : "ов") + "."
          : "Бонус за возврат — до 5 баллов.")
      );
  }
}

const date = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Omsk",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
export const couponDate = (value: string) => date.format(new Date(value));
