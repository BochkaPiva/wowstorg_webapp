import { prisma } from "@/server/db";
import { requireUser } from "@/server/auth/require";
import { buildEstimateXlsx } from "@/server/estimate-xlsx";
import { getEstimateFile } from "@/server/file-storage";
import type { OrderStatus } from "@prisma/client";

// During review the customer may only download the version actually sent.
// Once agreed, the current order is authoritative, including historical closures.
const currentEstimateStatuses = new Set<OrderStatus>([
  "APPROVED_BY_GREENWICH", "PICKING", "ISSUED", "RETURN_DECLARED", "CLOSED",
]);

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;

  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      estimateFileKey: true,
      greenwichUserId: true,
      status: true,
      eventName: true,
      customer: { select: { name: true } },
      startDate: true,
      endDate: true,
      rentalStartPartOfDay: true,
      rentalEndPartOfDay: true,
      payMultiplier: true,
      clientPaymentMethod: true,
      rentalDiscountType: true,
      rentalDiscountPercent: true,
      rentalDiscountAmount: true,
      deliveryEnabled: true,
      deliveryPrice: true,
      deliveryComment: true,
      montageEnabled: true,
      montagePrice: true,
      montageComment: true,
      demontageEnabled: true,
      demontagePrice: true,
      demontageComment: true,
      lines: {
        orderBy: { position: "asc" },
        select: {
          itemId: true,
          item: { select: { name: true } },
          requestedQty: true,
          pricePerDaySnapshot: true,
          payMultiplierSnapshot: true,
        },
      },
    },
  });

  if (!order || !order.estimateFileKey) {
    return new Response(null, { status: 404 });
  }

  const isWarehouse = auth.user.role === "WOWSTORG";
  const isOwner = order.greenwichUserId === auth.user.id;
  if (!isWarehouse && !isOwner) {
    return new Response(null, { status: 403 });
  }

  const buf = currentEstimateStatuses.has(order.status)
    ? await buildEstimateXlsx(order)
    : await getEstimateFile(order.estimateFileKey);
  if (!buf) return new Response(null, { status: 404 });
  const filename = `smeta-${order.id}.xlsx`;
  return new Response(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(buf.length),
    },
  });
}
