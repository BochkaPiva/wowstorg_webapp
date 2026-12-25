import { describe, expect, it } from "vitest";
import {
  couponPercent,
  previewRecovery,
  recoveryPoints,
  wheelValidUntil,
} from "@/server/ratings/coupon-rules";
import { resolveGreenwichDiscount } from "@/server/ratings/greenwich-offers";
import { wheelKinds } from "@/lib/greenwich-coupon";
import { artifacts } from "@/lib/park";

describe("Купоны Grinvich", () => {
  const tiers = [
    { minScore: 0, discountPercent: 10 },
    { minScore: 75, discountPercent: 25 },
    { minScore: 90, discountPercent: 30 },
  ];
  const rating = { score: 85, tier: tiers[1], tiers };
  it("сохраняет порядок секторов колеса", () => {
    expect(wheelKinds.length).toBe(artifacts.length);
    expect(wheelKinds).toEqual(["RATING_BOOST", "RECOVERY", "LEGEND"]);
  });
  it.each([
    ["2026-01-30T19:00:00.000Z", "2026-02-27T19:00:00.000Z"],
    ["2028-01-31T17:59:00.000Z", "2028-02-29T17:59:00.000Z"],
    ["2026-12-31T18:02:12.567Z", "2027-01-31T18:02:12.567Z"],
  ])("действует календарный месяц по Омску с %s", (start, end) => {
    expect(wheelValidUntil(new Date(start)).toISOString()).toBe(end);
  });
  it("вычисляет прибавку по уровням и оставляет выгодное предложение", () => {
    const boost = { kind: "RATING_BOOST" as const, discountPercent: 0 };
    expect(couponPercent(boost, rating)).toBe(5);
    expect(couponPercent(boost, { ...rating, score: 76 })).toBe(0);
    expect(couponPercent({ ...boost, kind: "LEGEND" }, { ...rating, score: 76 })).toBe(5);
    expect(couponPercent({ ...boost, kind: "RECOVERY" }, rating)).toBe(0);
    expect(couponPercent({ kind: "MONTHLY", discountPercent: 12 }, rating)).toBe(12);
    expect(rating.score).toBe(85);
    expect(
      resolveGreenwichDiscount({
        tierDiscountPercent: 25,
        monthlyBonusPercent: couponPercent(boost, rating),
        personalOfferDiscountPercent: 35,
      }).discountPercent,
    ).toBe(35);
  });
  it("удваивает только положительные баллы за идеальный возврат, до +5 и максимум 100", () => {
    expect(previewRecovery({ perfectReturnReward: 5, score: 95 })).toBe(0);
    expect(previewRecovery({ perfectReturnReward: 5, score: 93 })).toBe(2);
    expect(recoveryPoints(false, 5, 80)).toBe(0);
    expect(recoveryPoints(true, -1, 80)).toBe(0);
    expect(recoveryPoints(true, 3, 80)).toBe(3);
    expect(recoveryPoints(true, 8, 80)).toBe(5);
    expect(recoveryPoints(true, 5, 99)).toBe(1);
  });
});
