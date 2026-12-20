import { z } from "zod";
import { omskDate } from "@/lib/control-calendar";
import { reviewYears, yearReview } from "@/lib/year-review";
import { usableStockUnits } from "@/lib/inventory-stock";
import { prisma } from "@/server/db";
import { requireUser } from "@/server/auth/require";
import { jsonError, jsonOk } from "@/server/http";
import { getOrSetRuntimeCache } from "@/server/runtime-cache";
import { calcOrderPricing } from "@/server/orders/order-pricing";

const ACTIVE_STATUSES = [
  "SUBMITTED",
  "ESTIMATE_SENT",
  "CHANGES_REQUESTED",
  "APPROVED_BY_GREENWICH",
  "PICKING",
  "ISSUED",
  "RETURN_DECLARED",
] as const;

export async function GET(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  if (auth.user.role !== "GREENWICH") {
    return jsonError(403, "Forbidden");
  }

  const userId = auth.user.id;
  const search = new URL(request.url).searchParams;
  if (search.has("year")) {
    const current = Number(omskDate().slice(0,4));
    const years = reviewYears(current);
    const parsed = z.coerce.number().int().refine(y => years.includes(y)).safeParse(search.get("year"));
    if (!parsed.success) return jsonError(400,"За этот год итоги недоступны.");
    const year = parsed.data;
    const review = await getOrSetRuntimeCache(`dash:year:${userId}:${year}`, 60_000, async () => {
      const period = {
        source:"GREENWICH_INTERNAL", status:"CLOSED", parentOrderId:null,
        startDate:{gte:new Date(Date.UTC(year,0,1)),lt:new Date(Date.UTC(year+1,0,1))},
      } as const;
      const issued = {issuedQty:{gt:0},item:{internalOnly:false}};
      const [orders,team,catalog] = await Promise.all([
        prisma.order.findMany({
          where: {...period,greenwichUserId:userId},
          select:{
            startDate:true,
            lines:{where:issued,select:{itemId:true,issuedQty:true,item:{select:{name:true}}}},
          },
        }),
        // Server-only peer sample. Share only the minimal ID pairs for this year.
        getOrSetRuntimeCache(`dash:year-team:${year}`, 60_000, () => prisma.order.findMany({
          where: {...period,greenwichUser:{role:"GREENWICH"}},
          select:{greenwichUserId:true,lines:{where:issued,select:{itemId:true}}},
        })),
        prisma.item.findMany({
          where:{
            isActive:true, internalOnly:false, type:{not:"CONSUMABLE"}, total:{gt:0},
            // Exclude the viewer's previous rentals across all years and supplements.
            orderLines:{none:{issuedQty:{gt:0},order:{greenwichUserId:userId}}},
          },
          select:{id:true,name:true,total:true,inRepair:true,broken:true,missing:true},
        }),
      ]);
      return yearReview(orders,year,{userId,team,candidates:catalog.filter(item=>usableStockUnits(item)>0)});
    });
    return jsonOk(review);
  }

  const data = await getOrSetRuntimeCache(`dash:greenwich:${userId}`, 12_000, async () => {
    const [activeCount, completedCount, nearestOrder] = await Promise.all([
    prisma.order.count({
      where: {
        greenwichUserId: userId,
        status: { in: [...ACTIVE_STATUSES] },
      },
    }),
    prisma.order.count({
      where: {
        greenwichUserId: userId,
        status: "CLOSED",
      },
    }),
    prisma.order.findFirst({
      where: {
        greenwichUserId: userId,
        status: { in: [...ACTIVE_STATUSES] },
      },
      orderBy: [{ endDate: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        status: true,
        eventName: true,
        customer: { select: { name: true } },
        readyByDate: true,
        startDate: true,
        endDate: true,
        rentalStartPartOfDay: true,
        rentalEndPartOfDay: true,
        createdAt: true,
        payMultiplier: true,
        deliveryEnabled: true,
        deliveryPrice: true,
        montageEnabled: true,
        montagePrice: true,
        demontageEnabled: true,
        demontagePrice: true,
        rentalDiscountType: true,
        rentalDiscountPercent: true,
        rentalDiscountAmount: true,
        clientPaymentMethod: true,
        lines: { select: { requestedQty: true, pricePerDaySnapshot: true, payMultiplierSnapshot: true } },
      },
    }),
    ]);

    let nearestParentId: string | null = null;
    if (nearestOrder) {
      const quickRow = await prisma.$queryRaw<Array<{ parentOrderId: string | null }>>`
        SELECT "parentOrderId" FROM "Order" WHERE "id" = ${nearestOrder.id} LIMIT 1
      `;
      nearestParentId = quickRow?.[0]?.parentOrderId ?? null;
    }

    const nearest = nearestOrder
      ? {
          id: nearestOrder.id,
          status: nearestOrder.status,
          parentOrderId: nearestParentId,
          customerName: nearestOrder.customer.name,
          eventName: nearestOrder.eventName?.trim() || null,
        readyByDate: nearestOrder.readyByDate.toISOString().slice(0, 10),
        startDate: nearestOrder.startDate.toISOString().slice(0, 10),
        endDate: nearestOrder.endDate.toISOString().slice(0, 10),
        rentalStartPartOfDay: nearestOrder.rentalStartPartOfDay,
        rentalEndPartOfDay: nearestOrder.rentalEndPartOfDay,
          totalAmount: calcOrderPricing({
            startDate: nearestOrder.startDate,
            endDate: nearestOrder.endDate,
            rentalStartPartOfDay: nearestOrder.rentalStartPartOfDay,
            rentalEndPartOfDay: nearestOrder.rentalEndPartOfDay,
            payMultiplier: nearestOrder.payMultiplier,
            deliveryEnabled: nearestOrder.deliveryEnabled,
            deliveryPrice: nearestOrder.deliveryPrice,
            montageEnabled: nearestOrder.montageEnabled,
            montagePrice: nearestOrder.montagePrice,
            demontageEnabled: nearestOrder.demontageEnabled,
            demontagePrice: nearestOrder.demontagePrice,
            lines: nearestOrder.lines,
            discount: nearestOrder,
            clientPaymentMethod: nearestOrder.clientPaymentMethod,
          }).grandTotal,
        }
      : null;

    return {
      activeCount,
      completedCount,
      nearest,
    };
  });
  return jsonOk(data);
}

