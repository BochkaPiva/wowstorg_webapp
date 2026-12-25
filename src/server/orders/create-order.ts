import { Prisma, ProjectActivityKind, type OrderSource, type Role } from "@prisma/client";

import { validateRentalPartCombo, type RentalPartOfDay } from "@/lib/rental-days";
import { utcTodayDateOnlyString } from "@/server/dates";
import { findOrCreateCustomerByIdentity } from "@/server/customers/identity";
import { makeEstimateArtifactsForOrder } from "@/server/orders/estimate-artifacts";
import { calcOrderPricing, validateOrderDiscount, type OrderDiscountType } from "@/server/orders/order-pricing";
import type { OrderServicePaymentMethod } from "@/lib/order-service-internal-costs";
import { getReservedQtyByItemId } from "@/server/orders/reserve";
import { appendProjectActivityLog } from "@/server/projects/activity-log";
import { seedProjectEstimateFromOrder } from "@/server/projects/seed-estimate-from-order";
import { getGreenwichRatingBenefit } from "@/server/ratings/greenwich-rating";
import { couponPercent, previewRecovery } from "@/server/ratings/coupon-rules";
import { getGreenwichItemBenefits } from "@/server/ratings/greenwich-offers";
import {
  getActiveGreenwichMonthlyBonus,
  redeemGreenwichMonthlyBonus,
} from "@/server/ratings/greenwich-bonuses";

type InputLine = {
  itemId: string;
  qty: number;
  comment?: string | null;
  sourceKitId?: string | null;
};

export type CreateOrderInput = {
  actorUserId: string;
  actorRole: Role;
  customerId?: string | null;
  customerName?: string | null;
  readyByDate: string;
  startDate: string;
  endDate: string;
  eventName?: string | null;
  comment?: string | null;
  deliveryEnabled?: boolean;
  deliveryComment?: string | null;
  deliveryPrice?: number;
  montageEnabled?: boolean;
  montageComment?: string | null;
  montagePrice?: number;
  demontageEnabled?: boolean;
  demontageComment?: string | null;
  demontagePrice?: number;
  /** Только склад (WOWSTORG); не передаётся от Greenwich. */
  deliveryInternalCost?: number | null;
  montageInternalCost?: number | null;
  demontageInternalCost?: number | null;
  deliveryInternalPaymentMethod?: OrderServicePaymentMethod;
  montageInternalPaymentMethod?: OrderServicePaymentMethod;
  demontageInternalPaymentMethod?: OrderServicePaymentMethod;
  source?: OrderSource;
  greenwichUserId?: string | null;
  greenwichMonthlyBonusId?: string | null;
  projectId?: string | null;
  targetEstimateVersionId?: string | null;
  rentalDiscountType?: OrderDiscountType;
  rentalDiscountPercent?: number | null;
  rentalDiscountAmount?: number | null;
  clientPaymentMethod?: OrderServicePaymentMethod;
  greenwichRequestedDiscountType?: OrderDiscountType;
  greenwichRequestedDiscountPercent?: number | null;
  greenwichRequestedDiscountAmount?: number | null;
  greenwichDiscountRequestComment?: string | null;
  lines: InputLine[];
  rentalStartPartOfDay?: RentalPartOfDay;
  rentalEndPartOfDay?: RentalPartOfDay;
};

export type CreateOrderResult = {
  id: string;
  projectId: string | null;
};

export class CreateOrderError extends Error {
  code: string;
  details?: Record<string, unknown>;

  constructor(code: string, message?: string, details?: Record<string, unknown>) {
    super(message ?? code);
    this.code = code;
    this.details = details;
  }
}

function normalizeComment(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function normalizeNullableComment(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function parseDateOnlyToUtcMidnight(value: string): Date {
  const [y, m, d] = value.split("-").map((v) => Number(v));
  const dt = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
  if (Number.isNaN(dt.getTime())) throw new CreateOrderError("INVALID_DATE");
  return dt;
}

function addDateOnlyDays(value: string, days: number): string {
  const [y, m, d] = value.split("-").map((v) => Number(v));
  const dt = new Date(Date.UTC(y, m - 1, d + days, 0, 0, 0, 0));
  if (Number.isNaN(dt.getTime())) throw new CreateOrderError("INVALID_DATE");
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function resolveReadyByDateInput(input: CreateOrderInput, isWarehouse: boolean): string {
  if (!isWarehouse) return input.readyByDate;
  const warehouseReadyByDate = addDateOnlyDays(input.startDate, -1);
  const minCalendarDay = utcTodayDateOnlyString();
  return warehouseReadyByDate >= minCalendarDay ? warehouseReadyByDate : minCalendarDay;
}

function groupLines(lines: InputLine[]): Array<InputLine & { qty: number }> {
  const grouped = new Map<string, InputLine & { qty: number }>();
  for (const line of lines) {
    const itemId = line.itemId.trim();
    const sourceKitId = line.sourceKitId?.trim() || undefined;
    const key = `${itemId}::${sourceKitId ?? ""}`;
    const prev = grouped.get(key);
    if (prev) {
      prev.qty += line.qty;
      const nextComment = normalizeComment(line.comment ?? null);
      if (nextComment) {
        prev.comment = prev.comment ? `${prev.comment}\n${nextComment}` : nextComment;
      }
    } else {
      grouped.set(key, {
        itemId,
        qty: line.qty,
        comment: normalizeComment(line.comment ?? null),
        sourceKitId,
      });
    }
  }
  return [...grouped.values()];
}

export async function createOrderInTransaction(
  tx: Prisma.TransactionClient,
  input: CreateOrderInput,
): Promise<CreateOrderResult> {
  const isWarehouse = input.actorRole === "WOWSTORG";
  if (!isWarehouse && input.actorRole !== "GREENWICH") {
    throw new CreateOrderError("FORBIDDEN");
  }

  const hasProjectId = Boolean(input.projectId?.trim());
  if (hasProjectId && !isWarehouse) {
    throw new CreateOrderError("PROJECT_FORBIDDEN");
  }

  const hasCustomerId = Boolean(input.customerId?.trim());
  const hasCustomerName = Boolean(input.customerName?.trim());
  if (!hasProjectId && !hasCustomerId && !hasCustomerName) {
    throw new CreateOrderError("CUSTOMER_REQUIRED");
  }

  const readyByDateInput = resolveReadyByDateInput(input, isWarehouse);
  const readyByDate = parseDateOnlyToUtcMidnight(readyByDateInput);
  const startDate = parseDateOnlyToUtcMidnight(input.startDate);
  const endDate = parseDateOnlyToUtcMidnight(input.endDate);
  const minCalendarDay = utcTodayDateOnlyString();
  if (
    readyByDateInput < minCalendarDay ||
    input.startDate < minCalendarDay ||
    input.endDate < minCalendarDay
  ) {
    throw new CreateOrderError("DATE_IN_PAST");
  }
  if (!(readyByDate.getTime() <= startDate.getTime())) {
    throw new CreateOrderError("READY_AFTER_START");
  }
  if (!(startDate.getTime() <= endDate.getTime())) {
    throw new CreateOrderError("END_BEFORE_START");
  }

  const rentalStartPartOfDay: RentalPartOfDay = input.rentalStartPartOfDay ?? "MORNING";
  const rentalEndPartOfDay: RentalPartOfDay = input.rentalEndPartOfDay ?? "MORNING";
  const rentalCombo = validateRentalPartCombo({
    startDate: input.startDate,
    endDate: input.endDate,
    rentalStartPartOfDay,
    rentalEndPartOfDay,
  });
  if (!rentalCombo.ok) {
    throw new CreateOrderError("INVALID_RENTAL_PARTS", rentalCombo.message);
  }

  const lines = groupLines(input.lines);
  if (lines.length === 0) {
    throw new CreateOrderError("LINES_REQUIRED");
  }

  let source: OrderSource;
  let greenwichUserId: string | null;
  let payMultiplier: string;
  let rating: Awaited<ReturnType<typeof getGreenwichRatingBenefit>> | undefined;

  if (isWarehouse) {
    source = input.source ?? "WOWSTORG_EXTERNAL";
    if (source === "GREENWICH_INTERNAL") {
      if (!input.greenwichUserId?.trim()) {
        throw new CreateOrderError("GREENWICH_USER_REQUIRED");
      }
      greenwichUserId = input.greenwichUserId.trim();
      rating = await getGreenwichRatingBenefit(tx, greenwichUserId);
      payMultiplier = String(rating.payMultiplier);
    } else {
      greenwichUserId = null;
      payMultiplier = "1";
    }
  } else {
    source = "GREENWICH_INTERNAL";
    greenwichUserId = input.actorUserId;
    rating = await getGreenwichRatingBenefit(tx, greenwichUserId);
    payMultiplier = String(rating.payMultiplier);
  }

  if (hasProjectId) {
    source = "WOWSTORG_EXTERNAL";
    greenwichUserId = null;
    payMultiplier = "1";
  }

  let monthlyBonusId: string | null = null;
  let monthlyBonusPercent: number | null = null;
  let recovery = false;
  let discountFloor: number | undefined;
  if (input.greenwichMonthlyBonusId?.trim()) {
    if (source !== "GREENWICH_INTERNAL" || !greenwichUserId) {
      throw new CreateOrderError("MONTHLY_BONUS_UNAVAILABLE");
    }
    const bonus = await getActiveGreenwichMonthlyBonus(tx, {
      userId: greenwichUserId,
      bonusId: input.greenwichMonthlyBonusId.trim(),
    });
    if (!bonus || !rating || (isWarehouse && bonus.kind !== "MONTHLY"))
      throw new CreateOrderError("MONTHLY_BONUS_UNAVAILABLE", "Обновите список бонусов и выберите доступный купон.");
    monthlyBonusId = bonus.id;
    recovery = bonus.kind === "RECOVERY";
    if (recovery && !previewRecovery(rating))
      throw new CreateOrderError("MONTHLY_BONUS_UNAVAILABLE", "Талисман сейчас не добавит баллов. Сохраните его.");
    monthlyBonusPercent = couponPercent(bonus, rating);
    if (!recovery && bonus.kind !== "MONTHLY") discountFloor = rating.tier.discountPercent + monthlyBonusPercent;
  }

  let customerIdToUse: string;
  let orderProjectId: string | null = null;

  if (input.projectId?.trim()) {
    const project = await tx.project.findFirst({
      where: { id: input.projectId.trim(), archivedAt: null },
      select: { id: true, customerId: true },
    });
    if (!project) throw new CreateOrderError("PROJECT_NOT_FOUND");
    if (!project.customerId) throw new CreateOrderError("PROJECT_CUSTOMER_REQUIRED");
    if (hasCustomerName) throw new CreateOrderError("PROJECT_CUSTOMER_CONFLICT");
    if (hasCustomerId && input.customerId!.trim() !== project.customerId) {
      throw new CreateOrderError("PROJECT_CUSTOMER_MISMATCH");
    }
    customerIdToUse = project.customerId;
    orderProjectId = project.id;
  } else if (hasCustomerName) {
    const name = input.customerName!.trim();
    customerIdToUse = (await findOrCreateCustomerByIdentity(tx, name)).id;
  } else {
    const customer = await tx.customer.findFirst({
      where: { id: input.customerId!.trim(), isActive: true, mergedIntoId: null },
      select: { id: true },
    });
    if (!customer) throw new CreateOrderError("CUSTOMER_NOT_FOUND");
    customerIdToUse = customer.id;
  }

  const itemIds = [...new Set(lines.map((line) => line.itemId))];
  const items = await tx.item.findMany({
    where: { id: { in: itemIds }, isActive: true, internalOnly: isWarehouse ? undefined : false },
    select: {
      id: true,
      pricePerDay: true,
      total: true,
      inRepair: true,
      broken: true,
      missing: true,
      internalOnly: true,
    },
  });
  if (items.length !== itemIds.length) {
    throw new CreateOrderError("ITEM_NOT_FOUND");
  }
  if (!isWarehouse && items.some((item) => item.internalOnly)) {
    throw new CreateOrderError("ITEM_NOT_FOUND");
  }
  const itemById = new Map(items.map((item) => [item.id, item]));
  const itemBenefits = greenwichUserId
    ? await getGreenwichItemBenefits(tx, {
        userId: greenwichUserId,
        itemIds,
        monthlyBonusPercent,
        rating,
      })
    : new Map();

  if (monthlyBonusId && !recovery && !items.some(item =>
    Number(item.pricePerDay) > 0 && itemBenefits.get(item.id)?.improvesPrice
  )) throw new CreateOrderError("MONTHLY_BONUS_UNAVAILABLE", "Этот бонус не снизит стоимость аренды. Снимите его или выберите другой.");

  const reserved = await getReservedQtyByItemId({
    db: tx,
    startDate,
    endDate,
    rentalStartPartOfDay,
    rentalEndPartOfDay,
  });
  for (const line of lines) {
    const item = itemById.get(line.itemId)!;
    const availableTotal = Math.max(0, item.total - item.inRepair - item.broken - item.missing);
    const reservedQty = reserved.get(line.itemId) ?? 0;
    const availableForDates = Math.max(0, availableTotal - reservedQty);
    if (line.qty > availableForDates) {
      throw new CreateOrderError("EXCEEDS_AVAILABILITY", undefined, {
        itemId: line.itemId,
        availableForDates,
      });
    }
  }

  const actualDiscount = {
    rentalDiscountType: isWarehouse && !greenwichUserId ? (input.rentalDiscountType ?? "NONE") : "NONE",
    rentalDiscountPercent: isWarehouse && !greenwichUserId ? input.rentalDiscountPercent ?? null : null,
    rentalDiscountAmount: isWarehouse && !greenwichUserId ? input.rentalDiscountAmount ?? null : null,
  };
  const clientPaymentMethod: OrderServicePaymentMethod = isWarehouse
    ? (input.clientPaymentMethod ?? "NON_CASH")
    : "NON_CASH";
  const pricingPreview = calcOrderPricing({
    startDate,
    endDate,
    rentalStartPartOfDay,
    rentalEndPartOfDay,
    payMultiplier: Number(payMultiplier),
    deliveryEnabled: input.deliveryEnabled ?? false,
    deliveryPrice: input.deliveryPrice ?? null,
    montageEnabled: input.montageEnabled ?? false,
    montagePrice: input.montagePrice ?? null,
    demontageEnabled: input.demontageEnabled ?? false,
    demontagePrice: input.demontagePrice ?? null,
    lines: lines.map((line) => ({
      itemId: line.itemId,
      requestedQty: line.qty,
      pricePerDaySnapshot: itemById.get(line.itemId)!.pricePerDay,
      payMultiplierSnapshot: itemBenefits.get(line.itemId)?.payMultiplier,
    })),
    discount: actualDiscount,
    clientPaymentMethod,
  });
  const discountValidation = validateOrderDiscount({
    discount: actualDiscount,
    rentalSubtotalBeforeDiscount: pricingPreview.rentalSubtotalBeforeDiscount,
  });
  if (!discountValidation.ok) {
    throw new CreateOrderError("INVALID_DISCOUNT", discountValidation.message);
  }

  const order = await tx.order.create({
    data: {
      source,
      status: "SUBMITTED",
      createdById: input.actorUserId,
      greenwichUserId,
      greenwichMonthlyBonusId: monthlyBonusId,
      customerId: customerIdToUse,
      projectId: orderProjectId ?? undefined,
      eventName: normalizeComment(input.eventName ?? null),
      comment: normalizeComment(input.comment ?? null),
      readyByDate,
      startDate,
      endDate,
      rentalStartPartOfDay,
      rentalEndPartOfDay,
      deliveryEnabled: input.deliveryEnabled ?? false,
      deliveryComment: normalizeNullableComment(input.deliveryComment),
      deliveryPrice: input.deliveryPrice != null ? input.deliveryPrice : undefined,
      montageEnabled: input.montageEnabled ?? false,
      montageComment: normalizeNullableComment(input.montageComment),
      montagePrice: input.montagePrice != null ? input.montagePrice : undefined,
      demontageEnabled: input.demontageEnabled ?? false,
      demontageComment: normalizeNullableComment(input.demontageComment),
      demontagePrice: input.demontagePrice != null ? input.demontagePrice : undefined,
      ...(isWarehouse && input.deliveryInternalCost !== undefined
        ? { deliveryInternalCost: input.deliveryInternalCost }
        : {}),
      ...(isWarehouse && input.deliveryInternalPaymentMethod !== undefined
        ? { deliveryInternalPaymentMethod: input.deliveryInternalPaymentMethod }
        : {}),
      ...(isWarehouse && input.montageInternalCost !== undefined
        ? { montageInternalCost: input.montageInternalCost }
        : {}),
      ...(isWarehouse && input.montageInternalPaymentMethod !== undefined
        ? { montageInternalPaymentMethod: input.montageInternalPaymentMethod }
        : {}),
      ...(isWarehouse && input.demontageInternalCost !== undefined
        ? { demontageInternalCost: input.demontageInternalCost }
        : {}),
      ...(isWarehouse && input.demontageInternalPaymentMethod !== undefined
        ? { demontageInternalPaymentMethod: input.demontageInternalPaymentMethod }
        : {}),
      payMultiplier,
      clientPaymentMethod,
      rentalDiscountType: actualDiscount.rentalDiscountType,
      rentalDiscountPercent:
        actualDiscount.rentalDiscountType === "PERCENT" ? actualDiscount.rentalDiscountPercent : null,
      rentalDiscountAmount:
        actualDiscount.rentalDiscountType === "AMOUNT" ? actualDiscount.rentalDiscountAmount : null,
      greenwichRequestedDiscountType: "NONE",
      greenwichRequestedDiscountPercent: null,
      greenwichRequestedDiscountAmount: null,
      greenwichDiscountRequestComment: null,
      lines: {
        create: lines.map((line, index) => ({
          itemId: line.itemId,
          sourceKitId: line.sourceKitId ?? undefined,
          requestedQty: line.qty,
          pricePerDaySnapshot: itemById.get(line.itemId)!.pricePerDay,
          payMultiplierSnapshot: itemBenefits.get(line.itemId)?.payMultiplier,
          greenwichOfferId: itemBenefits.get(line.itemId)?.offerId ?? undefined,
          greenwichDiscountPercent: itemBenefits.get(line.itemId)?.discountPercent,
          greenwichDiscountSource: itemBenefits.get(line.itemId)?.sourceLabel,
          greenwichComment: normalizeComment(line.comment ?? null),
          position: index,
        })),
      },
    },
    select: { id: true },
  });

  if (monthlyBonusId && greenwichUserId) {
    const redeemed = await redeemGreenwichMonthlyBonus(tx, {
      bonusId: monthlyBonusId,
      appliedPercent: discountFloor,
      userId: greenwichUserId,
      orderId: order.id,
    });
    if (!redeemed) {
      throw new CreateOrderError(
        "MONTHLY_BONUS_UNAVAILABLE",
        "Бонус уже использован, истёк или был применён в другой заявке",
      );
    }
  }

  if (source === "WOWSTORG_EXTERNAL") {
    const artifacts = await makeEstimateArtifactsForOrder(tx, order.id);
    const now = new Date();
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "APPROVED_BY_GREENWICH",
        estimateSentAt: now,
        estimateSentSnapshot: artifacts.estimateSentSnapshot as unknown as object,
        estimateFileKey: artifacts.estimateFileKey,
        greenwichConfirmedAt: now,
        greenwichConfirmedSnapshot: artifacts.estimateSentSnapshot as unknown as object,
      },
    });
  }

  if (orderProjectId) {
    await seedProjectEstimateFromOrder(tx, {
      projectId: orderProjectId,
      orderId: order.id,
      actorUserId: input.actorUserId,
      targetVersionId: input.targetEstimateVersionId?.trim() || undefined,
    });
    await appendProjectActivityLog(tx, {
      projectId: orderProjectId,
      actorUserId: input.actorUserId,
      kind: ProjectActivityKind.ORDER_LINKED,
      payload: { orderId: order.id },
    });
  }

  return { id: order.id, projectId: orderProjectId };
}
