import { prisma } from "@/server/db";
import { requireUser } from "@/server/auth/require";
import { jsonError, jsonOk } from "@/server/http";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, name: true, logoKey: true, logoUpdatedAt: true } },
      createdBy: { select: { id: true, displayName: true } },
      greenwichUser: {
        select: {
          id: true,
          displayName: true,
          greenwichRating: { select: { score: true } },
        },
      },
      lines: {
        orderBy: [{ position: "asc" }],
        include: {
          item: {
            select: {
              id: true,
              name: true,
              photo1Key: true,
              type: true,
              total: true,
              inRepair: true,
              broken: true,
              missing: true,
            },
          },
        },
      },
      greenwichMonthlyBonus: {
        select: { id: true, code: true, kind: true, discountPercent: true },
      },
      hiddenExpenses: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          comment: true,
          cost: true,
          internalPaymentMethod: true,
          sortOrder: true,
          createdAt: true,
          updatedAt: true,
        },
      },
      returnSplits: {
        select: {
          id: true,
          orderLineId: true,
          phase: true,
          condition: true,
          qty: true,
          comment: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: "asc" }],
      },
      project: { select: { id: true, title: true } },
    },
  });

  if (!order) return jsonError(404, "Not found");

  if (auth.user.role === "GREENWICH" && order.greenwichUserId !== auth.user.id) {
    return jsonError(403, "Forbidden");
  }

  // parentOrderId is used to mark quick supplements.
  // We use raw SQL because the Prisma client in this repo may lag schema updates.
  const quickRow = await prisma.$queryRaw<Array<{ parentOrderId: string | null }>>`
    SELECT "parentOrderId"
    FROM "Order"
    WHERE "id" = ${id}
    LIMIT 1
  `;

  const { greenwichUser, greenwichMonthlyBonus, lines, hiddenExpenses, returnSplits, project, ...orderBase } = order;

  const serialized: Record<string, unknown> = {
    ...orderBase,
    customer: {
      id: order.customer.id,
      name: order.customer.name,
      logoUrl: order.customer.logoKey
        ? `/api/customers/${order.customer.id}/logo?v=${order.customer.logoUpdatedAt?.getTime() ?? 0}`
        : null,
    },
    readyByDate: order.readyByDate.toISOString().slice(0, 10),
    startDate: order.startDate.toISOString().slice(0, 10),
    endDate: order.endDate.toISOString().slice(0, 10),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    estimateSentAt: order.estimateSentAt?.toISOString() ?? null,
    greenwichConfirmedAt: order.greenwichConfirmedAt?.toISOString() ?? null,
    deliveryPrice: order.deliveryPrice != null ? Number(order.deliveryPrice) : null,
    deliveryInternalCost: order.deliveryInternalCost != null ? Number(order.deliveryInternalCost) : null,
    deliveryInternalPaymentMethod: order.deliveryInternalPaymentMethod,
    montagePrice: order.montagePrice != null ? Number(order.montagePrice) : null,
    montageInternalCost: order.montageInternalCost != null ? Number(order.montageInternalCost) : null,
    montageInternalPaymentMethod: order.montageInternalPaymentMethod,
    demontagePrice: order.demontagePrice != null ? Number(order.demontagePrice) : null,
    demontageInternalCost: order.demontageInternalCost != null ? Number(order.demontageInternalCost) : null,
    demontageInternalPaymentMethod: order.demontageInternalPaymentMethod,
    payMultiplier: order.payMultiplier != null ? Number(order.payMultiplier) : null,
    rentalDiscountType: order.rentalDiscountType,
    rentalDiscountPercent: order.rentalDiscountPercent != null ? Number(order.rentalDiscountPercent) : null,
    rentalDiscountAmount: order.rentalDiscountAmount != null ? Number(order.rentalDiscountAmount) : null,
    greenwichRequestedDiscountType: order.greenwichRequestedDiscountType,
    greenwichRequestedDiscountPercent:
      order.greenwichRequestedDiscountPercent != null ? Number(order.greenwichRequestedDiscountPercent) : null,
    greenwichRequestedDiscountAmount:
      order.greenwichRequestedDiscountAmount != null ? Number(order.greenwichRequestedDiscountAmount) : null,
    greenwichDiscountRequestComment: order.greenwichDiscountRequestComment ?? null,
    greenwichUser: greenwichUser
      ? {
          id: greenwichUser.id,
          displayName: greenwichUser.displayName,
          ratingScore: greenwichUser.greenwichRating?.score ?? 70,
        }
      : null,
    greenwichMonthlyBonus,
    parentOrderId: quickRow?.[0]?.parentOrderId ?? null,
    lines: lines.map((l) => ({
      ...l,
      pricePerDaySnapshot: l.pricePerDaySnapshot != null ? Number(l.pricePerDaySnapshot) : null,
      payMultiplierSnapshot: l.payMultiplierSnapshot != null ? Number(l.payMultiplierSnapshot) : null,
      greenwichDiscountPercent: l.greenwichDiscountPercent != null ? Number(l.greenwichDiscountPercent) : null,
      warehouseComment: l.warehouseComment ?? null,
      greenwichComment: l.greenwichComment ?? null,
    })),
    returnSplits: returnSplits.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    })),
  };
  if (auth.user.role !== "WOWSTORG") {
    delete serialized.warehouseInternalNote;
  } else {
    serialized.warehouseInternalNote = order.warehouseInternalNote ?? null;
    serialized.hiddenExpenses = hiddenExpenses.map((expense) => ({
      ...expense,
      cost: Number(expense.cost),
      createdAt: expense.createdAt.toISOString(),
      updatedAt: expense.updatedAt.toISOString(),
    }));
  }

  if (auth.user.role === "GREENWICH") {
    delete serialized.projectId;
  } else if (auth.user.role === "WOWSTORG") {
    serialized.project =
      order.projectId && project ? { id: project.id, title: project.title } : null;
  }

  return jsonOk({ order: serialized });
}

