import type { GreenwichBonusKind } from "@prisma/client";

// Same wall time next month in Omsk. Clamp Jan 29–31 to the last day of February.
export function wheelValidUntil(start: Date): Date {
  const offset = 6 * 3_600_000;
  const date = new Date(start.getTime() + offset);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + 2, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return new Date(date.getTime() - offset);
}

export function couponPercent(
  bonus: { kind: GreenwichBonusKind; discountPercent: number },
  rating: {
    score: number;
    tier: { discountPercent: number };
    tiers: { minScore: number; discountPercent: number }[];
  },
) {
  if (bonus.kind === "MONTHLY") return bonus.discountPercent;
  if (bonus.kind === "RECOVERY") return 0;
  const score = bonus.kind === "LEGEND" ? 100 : Math.min(100, rating.score + 10);
  const eligible = rating.tiers.filter((t) => t.minScore <= score);
  const target =
    bonus.kind === "LEGEND"
      ? Math.max(0, ...eligible.map((t) => t.discountPercent))
      : (eligible.at(-1)?.discountPercent ?? 0);
  return Math.max(0, Math.round((target - rating.tier.discountPercent) * 100) / 100);
}

export function recoveryPoints(perfectReturn: boolean, delta: number, scoreAfterReturn: number) {
  return perfectReturn ? Math.max(0, Math.min(5, delta, 100 - scoreAfterReturn)) : 0;
}

export function previewRecovery(rating: { perfectReturnReward: number; score: number }) {
  return recoveryPoints(true, rating.perfectReturnReward, rating.score + rating.perfectReturnReward);
}
