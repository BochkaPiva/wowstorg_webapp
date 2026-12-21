import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { jsonOk } from "@/server/http";
import { calcOrderPricing } from "@/server/orders/order-pricing";
import { rentalCoins, rewardStart, type Rewards } from "@/lib/dino-rewards";
import { roundMoney } from "@/lib/money";

export async function GET() {
  const auth = await requireRole("GREENWICH");
  if (!auth.ok) return auth.response;
  const userId = auth.user.id;
  const orders = await prisma.order.findMany({
    where: {
      greenwichUserId: userId,
      source: "GREENWICH_INTERNAL",
      status: "CLOSED",
      parentOrderId: null,
      createdAt: { gte: new Date(rewardStart) },
      closedAt: { not: null },
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      rentalStartPartOfDay: true,
      rentalEndPartOfDay: true,
      payMultiplier: true,
      rentalDiscountType: true,
      rentalDiscountPercent: true,
      rentalDiscountAmount: true,
      lines: {
        select: {
          requestedQty: true,
          issuedQty: true,
          pricePerDaySnapshot: true,
          payMultiplierSnapshot: true,
        },
      },
      greenwichRatingOverdueDelta: true,
      greenwichRatingEvents: {
        where: { userId, type: { in: ["PERFECT_RETURN", "RETURN_OVERDUE"] } },
        select: { type: true },
      },
      serviceFeedback: { select: { authorId: true } },
    },
  });
  const response: Rewards = {
    userId,
    orders: orders.map((order) => {
      const rental = calcOrderPricing({
        ...order,
        discount: order,
        quantityMode: "issued",
      }).rentalSubtotalAfterDiscount;
      const events = order.greenwichRatingEvents;
      return {
        id: order.id,
        base: rentalCoins(roundMoney(rental)),
        perfect:
          order.greenwichRatingOverdueDelta >= 0 &&
          events.some((e) => e.type === "PERFECT_RETURN") &&
          !events.some((e) => e.type === "RETURN_OVERDUE"),
        review: order.serviceFeedback?.authorId === userId,
      };
    }),
  };
  return jsonOk(response, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
