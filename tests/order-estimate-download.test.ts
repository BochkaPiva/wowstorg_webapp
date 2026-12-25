import ExcelJS from "exceljs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), order: vi.fn(), file: vi.fn() }));
vi.mock("@/server/auth/require", () => ({ requireUser: mocks.auth }));
vi.mock("@/server/db", () => ({ prisma: { order: { findUnique: mocks.order } } }));
vi.mock("@/server/file-storage", () => ({ getEstimateFile: mocks.file }));

import { GET } from "@/app/api/orders/[id]/estimate/route";

const download = () => GET(new Request("http://localhost/api/orders/test/estimate"), {
  params: Promise.resolve({ id: "test" }),
});

const order = {
  id: "test", status: "CLOSED", estimateFileKey: "test.xlsx", greenwichUserId: "owner",
  eventName: "Событие", customer: { name: "Заказчик" },
  startDate: new Date("2026-12-01"), endDate: new Date("2026-12-01"),
  rentalStartPartOfDay: "MORNING", rentalEndPartOfDay: "EVENING",
  payMultiplier: "0.70", clientPaymentMethod: "NON_CASH", rentalDiscountType: "NONE",
  deliveryEnabled: true, deliveryPrice: 13200, deliveryComment: null,
  montageEnabled: true, montagePrice: 1500, montageComment: null,
  demontageEnabled: true, demontagePrice: 1500, demontageComment: null,
  lines: [
    { item: { name: "Стол" }, requestedQty: 2, pricePerDaySnapshot: "10000", payMultiplierSnapshot: null },
    { item: { name: "Стул" }, requestedQty: 4, pricePerDaySnapshot: "1000", payMultiplierSnapshot: "0.7" },
  ],
};

async function sheet(response: Response) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await response.arrayBuffer());
  return wb.worksheets[0];
}

function rowFor(ws: ExcelJS.Worksheet, column: number, label: string) {
  const cell = ws.getColumn(column).values.findIndex(value => value === label);
  if (cell < 1) throw Error("Missing row: " + label);
  return ws.getRow(cell);
}

describe("order estimate download", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.auth.mockResolvedValue({ ok: true, user: { id: "owner", role: "GREENWICH" } });
    mocks.order.mockResolvedValue(order);
    mocks.file.mockResolvedValue(Buffer.from("previously sent"));
  });

  it("rebuilds the closed order with current quantities, locked prices, services and tax", async () => {
    const response = await download();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const ws = await sheet(response);
    expect(ws.getColumn(4).values.filter(v => v === "шт.")).toHaveLength(2);
    expect(rowFor(ws, 2, "Стол").getCell(5).value).toBe(2);
    expect(rowFor(ws, 2, "Стул").getCell(5).value).toBe(4);
    expect(rowFor(ws, 6, "Аренда").getCell(8).result).toBe(16800);
    expect(rowFor(ws, 6, "Доп. услуги").getCell(8).result).toBe(16200);
    expect(rowFor(ws, 6, "Налог 6%").getCell(8).result).toBe(1980);
    expect(rowFor(ws, 6, "Всего по смете").getCell(8).result).toBe(34980);
    expect(mocks.file).not.toHaveBeenCalled();
  });

  it.each(["APPROVED_BY_GREENWICH", "PICKING", "ISSUED", "RETURN_DECLARED"])(
    "uses current order data for the warehouse at %s and subtracts the discount once",
    async status => {
      mocks.auth.mockResolvedValue({ ok: true, user: { id: "staff", role: "WOWSTORG" } });
      mocks.order.mockResolvedValue({
        ...order, status, rentalDiscountType: "PERCENT", rentalDiscountPercent: 10,
        lines: [{ ...order.lines[1], payMultiplierSnapshot: "0.8" }],
      });
      const ws = await sheet(await download());
      expect(ws.getColumn(2).values).not.toContain("Стол");
      expect(rowFor(ws, 2, "Стул").getCell(8).result).toBe(3200);
      expect(rowFor(ws, 6, "Аренда после скидки").getCell(8).result).toBe(2880);
      expect(mocks.file).not.toHaveBeenCalled();
    },
  );

  it.each(["SUBMITTED", "ESTIMATE_SENT", "CHANGES_REQUESTED", "CANCELLED"])(
    "preserves the published workbook at %s", async status => {
      mocks.order.mockResolvedValue({ ...order, status });
      expect(await (await download()).text()).toBe("previously sent");
      expect(mocks.file).toHaveBeenCalledWith("test.xlsx");
    },
  );

  it("keeps unpublished estimates and another customer's order inaccessible", async () => {
    mocks.order.mockResolvedValueOnce({ ...order, estimateFileKey: null });
    expect((await download()).status).toBe(404);
    mocks.auth.mockResolvedValue({ ok: true, user: { id: "other", role: "GREENWICH" } });
    expect((await download()).status).toBe(403);
    expect(mocks.file).not.toHaveBeenCalled();
  });
});
