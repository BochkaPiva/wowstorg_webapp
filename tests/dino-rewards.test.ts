// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { collect, initial, care, prices, purchase } from "@/app/dino/pet";
import {
  recordVisit,
  visits,
  rentalCoins,
  rewardStart,
} from "@/lib/dino-rewards";
import { GET } from "@/app/api/greenwich/dino-rewards/route";

const { auth, find } = vi.hoisted(() => ({ auth: vi.fn(), find: vi.fn() }));
vi.mock("@/server/auth/require", () => ({ requireRole: auth }));
vi.mock("@/server/db", () => ({ prisma: { order: { findMany: find } } }));
const now = Date.parse(rewardStart);
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe("Монеты Дино", () => {
  it("uses Omsk days, counts visits separately per user, never pays for reloads or missed days", () => {
    const t = Date.parse("2026-12-21T23:59:59+06:00");
    recordVisit("a", t);
    recordVisit("a", t);
    recordVisit("a", t + 1000);
    recordVisit("a", t + 5 * 86400000);
    recordVisit("b", t);
    expect(visits("a").total).toBe(3);
    expect(visits("b").total).toBe(1);
  });
  it("limits payouts across price tiers and preserves the minimum saving period", () => {
    expect(
      [
        0, 4999.99, 5000, 9999.99, 10000, 24999.99, 25000, 49999.99, 50000, 1e8,
      ].map(rentalCoins),
    ).toEqual([3, 3, 4, 4, 5, 5, 6, 6, 7, 7]);
    const best = { id: "1", base: 7, perfect: true, review: true };
    const a = care(collect(initial(now), 1, [best]), "pet", now);
    const b = care(
      collect({ ...a, daily: [] }, 2, [best, { ...best, id: "2" }]),
      "pet",
      now + 86400000,
    );
    expect(b.coins).toBe(24);
    expect(Math.min(...prices.flat().filter(Boolean))).toBeGreaterThan(b.coins);
  });
  it("credits the first feedback once, even when reviewed later or awards are replayed after a purchase", () => {
    const o = { id: "one", base: 5, perfect: true, review: false };
    const p = collect(initial(now), 18, [o, o]);
    expect(p.coins).toBe(25);
    const q = purchase(p, [0, 0, 0, 5, 0, 0]);
    expect(q.coins).toBe(0);
    const reviewed = { ...o, review: true };
    const v = collect(q, 18, [reviewed]);
    expect(v.coins).toBe(1);
    expect(collect(v, 18, [reviewed, o])).toBe(v);
    expect(collect(v, 17, [])).toBe(v);
  });
  it("rejects unauthorised requests before looking up orders", async () => {
    auth.mockResolvedValue({
      ok: false,
      response: new Response(null, { status: 403 }),
    });
    expect((await GET()).status).toBe(403);
    expect(auth).toHaveBeenCalledWith("GREENWICH");
    expect(find).not.toHaveBeenCalled();
  });
  it("uses new, closed main orders only, issued quantities, duration and discounts exactly once", async () => {
    auth.mockResolvedValue({ ok: true, user: { id: "a" } });
    const order = {
      id: "o",
      startDate: new Date("2026-12-22"),
      endDate: new Date("2026-12-24"),
      payMultiplier: 1,
      lines: [
        {
          requestedQty: 10,
          issuedQty: 2,
          pricePerDaySnapshot: 4000,
          payMultiplierSnapshot: 0.75,
        },
      ],
      rentalDiscountType: "AMOUNT",
      rentalDiscountAmount: 3000,
      greenwichRatingOverdueDelta: 0,
      greenwichRatingEvents: [{ type: "PERFECT_RETURN" }],
      serviceFeedback: { authorId: "a", rating: 1 },
    };
    find.mockResolvedValue([
      order,
      {
        ...order,
        id: "late",
        greenwichRatingOverdueDelta: -1,
        serviceFeedback: null,
      },
      {
        ...order,
        id: "dirty",
        greenwichRatingEvents: [{ type: "RETURN_DIRTY" }],
        serviceFeedback: { authorId: "a", rating: 5 },
      },
    ]);
    const res = await GET();
    expect(find.mock.calls[0][0].where).toEqual({
      greenwichUserId: "a",
      source: "GREENWICH_INTERNAL",
      status: "CLOSED",
      parentOrderId: null,
      createdAt: { gte: new Date(rewardStart) },
      closedAt: { not: null },
    });
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.json()).toEqual({
      userId: "a",
      orders: [
        { id: "o", base: 4, perfect: true, review: true },
        { id: "late", base: 4, perfect: false, review: false },
        { id: "dirty", base: 4, perfect: false, review: true },
      ],
    });
  });
});
