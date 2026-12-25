"use client";

import React from "react";
import {BonusPicker, choiceEffect, type Choice} from "./BonusPicker";
import {couponNames,type Coupon} from "@/lib/greenwich-coupon";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useClientReady } from "@/lib/use-client-ready";
import { useJsonResource, useReadResource } from "@/lib/use-json-resource";

import { AppShell } from "@/app/_ui/AppShell";
import { CartSkeleton, ListSkeleton } from "@/app/_ui/Skeleton";
import { CartRelatedSuggestions } from "@/app/cart/CartRelatedSuggestions";
import { ItemModal } from "@/app/catalog/ItemModal";
import {
  CompactOrderDiscountControl,
  getOrderDiscountError,
  type OrderDiscountType,
  type OrderDiscountValue,
} from "@/app/orders/OrderDiscountControl";
import { useAuth } from "@/app/providers";
import { loadCart, saveCart, clearCart, type CartLine } from "@/lib/cart";
import { addDays, catalogDatesFromStorage, todayDateOnly } from "@/lib/catalogDates";
import { ORDER_TAX_RATE } from "@/lib/constants";
import type { OrderServicePaymentMethod } from "@/lib/order-service-internal-costs";
import { billableRentalDaysFromDateOnly, type RentalPartOfDay } from "@/lib/rental-days";
import Image from "next/image";
import {Icon} from "../_ui/Playroom";
import {Period} from "../catalog/Period";
import {useAvailability} from "../catalog/useAvailability";
import { Sheet } from "../_ui/Mobile";
import {CartComposition, CheckoutDetails, CheckoutHeader, EditRow, PeoplePicker, PriceSummary, ResponsiveAction, Services, type Service} from "./Flow";
import "./flow.css";
import "./cart.css";
import "../catalog/catalog.css";
import "../checkout/checkout.css";

type CatalogItem = {
  id: string;
  name: string;
  description: string | null;
  type: "ASSET" | "BULK" | "CONSUMABLE";
  pricePerDay: string;
  basePricePerDay?: number;
  loyalty?: {
    discountPercent: number;
    source: "RATING_TIER" | "PERSONAL_OFFER";
    sourceLabel: string;
    offerTitle: string | null;
  } | null;
  photo1Key: string | null;
  availability: { availableNow: number; availableForDates?: number };
};
const EMPTY_ITEMS: CatalogItem[] = [];
type CartState = { lines: CartLine[]; persist: boolean };
type CartAction = { type: "replace"; lines: CartLine[] } | { type: "stock"; items: CatalogItem[]; demo: boolean };
function cartReducer(state: CartState, action: CartAction): CartState {
  if (action.type === "replace") return { lines: action.lines, persist: false };
  let changed = false;
  const lines = state.lines.map(line => {
    const item = action.items.find(entry => entry.id === line.itemId);
    if (!item) return line;
    const cap = action.demo ? item.availability.availableNow : item.availability.availableForDates ?? item.availability.availableNow;
    const qty = Math.max(0, cap) <= 0 ? 0 : Math.min(line.qty, Math.max(0, cap));
    if (qty !== line.qty) changed = true;
    return { ...line, qty };
  }).filter(line => line.qty > 0);
  return changed ? { lines, persist: true } : state;
}

function formatDateRu(dateOnly: string) {
  const [y, m, d] = dateOnly.split("-").map((v) => Number(v));
  if (!y || !m || !d) return dateOnly;
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
}

function formatMoneyRub(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(value);
}

type Customer = { id: string; name: string };
type GreenwichUser = {
  id: string;
  displayName: string;
  ratingScore: number;
  tierName: string;
  discountPercent: number;
  payMultiplier: number;
  activeBonuses: ActiveMonthlyBonus[];
  activeOffers: Array<{
    id: string;
    title: string;
    discountPercent: number;
    itemIds: string[];
  }>;
};
type ActiveMonthlyBonus = {
  id: string;
  code: string;
  discountPercent: number;
  validUntil: string;
};
type MyBonusSnapshot = {
  rating: { tierDiscountPercent: number; score:number };
  activeBonuses: Coupon[];
};
type DraftOrderResponse = {
  draftOrder?: {
    id: string;
    estimateVersionId: string | null;
    title: string | null;
    comment: string | null;
    lines: Array<{
      id: string;
      itemId: string;
      itemName: string;
      qty: number;
      plannedDays: number;
      comment: string | null;
      periodGroup: string | null;
      pricePerDaySnapshot: number | null;
    }>;
  } | null;
  error?: { message?: string };
};

export default function CartPage() {
  return <React.Suspense fallback={<AppShell title="Корзина"><ListSkeleton rows={4} /></AppShell>}><CartEntry /></React.Suspense>;
}

function CartEntry() {
  const params = useSearchParams();
  const ready = useClientReady();
  const { state } = useAuth();
  const context = {
    quickParentId: params.get("quickParentId"), projectId: params.get("projectId"),
    projectMode: params.get("projectMode") === "demo" ? "demo" as const : "dated" as const,
    initialEstimateVersionId: params.get("estimateVersionId"), returnTo: params.get("returnTo"),
  };
  if (!ready || state.status !== "authenticated") return <AppShell title="Корзина"><ListSkeleton rows={4} /></AppShell>;
  return <CartContent key={JSON.stringify([state.user.id, state.user.role, context])} {...context} />;
}

function CartContent({ quickParentId, projectId, projectMode, initialEstimateVersionId, returnTo }: {
  quickParentId: string | null; projectId: string | null; projectMode: "dated" | "demo";
  initialEstimateVersionId: string | null; returnTo: string | null;
}) {
  const router = useRouter();
  const { state } = useAuth();
  const authRole = state.status === "authenticated" ? state.user.role : null;
  const [estimateVersionId, setEstimateVersionId] = React.useState(initialEstimateVersionId);
  const isQuickSupplement = Boolean(quickParentId);
  const isProjectCart = Boolean(projectId) && !quickParentId;
  const isProjectDemoCart = isProjectCart && projectMode === "demo";
  const cartScope = quickParentId
    ? `quick:${quickParentId}`
    : projectId
      ? isProjectDemoCart
        ? `project-demo:${projectId}`
        : `project:${projectId}`
      : undefined;

  const [projectContext, setProjectContext] = React.useState<{
    id: string;
    title: string;
    customerId: string;
    customerName: string;
    eventStartDate?: string | null;
    eventEndDate?: string | null;
    eventDateConfirmed?: boolean;
    draftOrder?: {
      id: string;
      title: string | null;
      linesCount: number;
      estimateVersionId: string | null;
    } | null;
  } | null>(null);
  const [projectCartError, setProjectCartError] = React.useState<string | null>(() => isProjectCart && authRole !== "WOWSTORG" ? "Корзина проекта доступна только со склада (Wowstorg)." : null);
  const [draftLineMetaByItemId, setDraftLineMetaByItemId] = React.useState<
    Record<
      string,
      {
        id?: string;
        plannedDays: number;
        comment: string | null;
        periodGroup: string | null;
      }
    >
  >({});

  const [cartState, dispatchCart] = React.useReducer(cartReducer, cartScope, scope => ({ lines: loadCart(scope), persist: false }));
  const cart = cartState.lines;
  const setCart = React.useCallback((lines: CartLine[]) => dispatchCart({ type: "replace", lines }), []);
  React.useEffect(() => {
    if (cartState.persist) saveCart(cartState.lines, cartScope);
  }, [cartState, cartScope]);
  const [qtyDrafts, setQtyDrafts] = React.useState<Record<string, string>>(() => Object.fromEntries(cart.map(line => [line.itemId, String(line.qty)])));
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(null);
  const [initialDates] = React.useState(() => isQuickSupplement || isProjectDemoCart ? null : catalogDatesFromStorage());
  const [startDate, setStartDate] = React.useState<string | null>(initialDates?.startDate ?? null);
  const [endDate, setEndDate] = React.useState<string | null>(initialDates?.endDate ?? null);
  const [readyByDate, setReadyByDate] = React.useState<string | null>(initialDates?.readyByDate ?? null);
  const [rentalStartPartOfDay, setRentalStartPartOfDay] = React.useState<RentalPartOfDay>(initialDates?.rentalStartPartOfDay ?? "MORNING");
  const [rentalEndPartOfDay, setRentalEndPartOfDay] = React.useState<RentalPartOfDay>(initialDates?.rentalEndPartOfDay ?? "EVENING");
  if (startDate && startDate === endDate && (rentalStartPartOfDay !== "MORNING" || rentalEndPartOfDay !== "EVENING")) {
    setRentalStartPartOfDay("MORNING"); setRentalEndPartOfDay("EVENING");
  }

  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [customerInput, setCustomerInput] = React.useState("");
  const [eventName, setEventName] = React.useState("");
  const [comment, setComment] = React.useState("");
  const [deliveryEnabled, setDeliveryEnabled] = React.useState(false);
  const [deliveryComment, setDeliveryComment] = React.useState("");
  const [deliveryPrice, setDeliveryPrice] = React.useState("");
  const [deliveryInternalCost, setDeliveryInternalCost] = React.useState("");
  const [deliveryInternalPaymentMethod, setDeliveryInternalPaymentMethod] =
    React.useState<OrderServicePaymentMethod>("NON_CASH");
  const [montageEnabled, setMontageEnabled] = React.useState(false);
  const [montageComment, setMontageComment] = React.useState("");
  const [montagePrice, setMontagePrice] = React.useState("");
  const [montageInternalCost, setMontageInternalCost] = React.useState("");
  const [montageInternalPaymentMethod, setMontageInternalPaymentMethod] =
    React.useState<OrderServicePaymentMethod>("NON_CASH");
  const [demontageEnabled, setDemontageEnabled] = React.useState(false);
  const [demontageComment, setDemontageComment] = React.useState("");
  const [demontagePrice, setDemontagePrice] = React.useState("");
  const [demontageInternalCost, setDemontageInternalCost] = React.useState("");
  const [demontageInternalPaymentMethod, setDemontageInternalPaymentMethod] =
    React.useState<OrderServicePaymentMethod>("NON_CASH");
  const [rentalDiscountType, setRentalDiscountType] = React.useState<OrderDiscountType>("NONE");
  const [rentalDiscountPercent, setRentalDiscountPercent] = React.useState<OrderDiscountValue>("");
  const [rentalDiscountAmount, setRentalDiscountAmount] = React.useState<OrderDiscountValue>("");
  const [clientPaymentMethod, setClientPaymentMethod] =
    React.useState<OrderServicePaymentMethod>("NON_CASH");

  const [orderType, setOrderType] = React.useState<"greenwich" | "external">("external");
  const [greenwichUsers, setGreenwichUsers] = React.useState<GreenwichUser[]>([]);
  const [greenwichUserId, setGreenwichUserId] = React.useState("");
  const { data: confirmedBonus, loading:bonusLoading, error:bonusError, refresh:refreshBonus } = useJsonResource<MyBonusSnapshot>(authRole === "GREENWICH" ? "/api/greenwich/bonuses" : null, "Не удалось загрузить бонусы");
  // Корзина привязана к аккаунту. При сетевой ошибке сохраняем последний расчёт до повторной проверки.
  const [lastBonus, setLastBonus] = React.useState<MyBonusSnapshot | null>(null);
  if (confirmedBonus && confirmedBonus !== lastBonus) setLastBonus(confirmedBonus);
  const myBonus = confirmedBonus ?? lastBonus;
  const [selectedMonthlyBonusId, setSelectedMonthlyBonusId] = React.useState("");

  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!quickParentId) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/orders/${quickParentId}/quick-supplement/parent`, { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as
          | {
              parentId?: string;
              readyByDate?: string;
              startDate?: string;
              endDate?: string;
              rentalStartPartOfDay?: RentalPartOfDay;
              rentalEndPartOfDay?: RentalPartOfDay;
              eventName?: string;
              comment?: string;
            }
          | null;
        if (!res.ok || !data) throw new Error(data ? "Parent fetch failed" : "Parent fetch failed");

        if (cancelled) return;
        setStartDate(data.startDate ?? null);
        setEndDate(data.endDate ?? null);
        setReadyByDate(data.readyByDate ?? null);
        setRentalStartPartOfDay(data.rentalStartPartOfDay ?? "MORNING");
        setRentalEndPartOfDay(data.rentalEndPartOfDay ?? "MORNING");
        setEventName(data.eventName ?? "");
        setComment(data.comment ?? "");

        // При смене родительской заявки сбрасываем локальный блок услуг и цен.
        setDeliveryEnabled(false);
        setMontageEnabled(false);
        setDemontageEnabled(false);
        setDeliveryComment("");
        setMontageComment("");
        setDemontageComment("");
        setDeliveryPrice("");
        setDeliveryInternalCost("");
        setMontagePrice("");
        setMontageInternalCost("");
        setDemontagePrice("");
        setDemontageInternalCost("");

        // Для расчётов итоговой суммы в quick режиме используем Greenwich-коэффициент.
        setOrderType("greenwich");

        // Заказчик в quick режиме берём с родительской заявки.
        setCustomerInput("");
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Не удалось загрузить родительскую заявку");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [quickParentId]);

  React.useEffect(() => {
    if (!projectId || quickParentId) {
      return;
    }
    if (authRole !== "WOWSTORG") {
      return;
    }
    let cancelled = false;
    fetch(`/api/projects/${projectId}`, { cache: "no-store" })
      .then((r) => r.json().catch(() => null))
      .then(
        (data: {
          project?: {
            id: string;
            title: string;
            customer: { id: string; name: string };
            eventStartDate?: string | null;
            eventEndDate?: string | null;
            eventDateConfirmed?: boolean;
            draftOrder?: {
              id: string;
              title: string | null;
              linesCount: number;
              estimateVersionId: string | null;
            } | null;
          };
          error?: { message?: string };
        } | null) => {
          if (cancelled) return;
          if (!data?.project) {
            setProjectCartError(data?.error?.message ?? "Проект не найден");
            return;
          }
          const p = data.project;
          if (!isProjectDemoCart && p.eventDateConfirmed && p.eventStartDate && p.eventEndDate) {
            setStartDate(current => current ?? p.eventStartDate ?? null);
            setEndDate(current => current ?? p.eventEndDate ?? null);
            setReadyByDate(current => current ?? p.eventStartDate ?? null);
          }
          setProjectContext({
            id: p.id,
            title: p.title,
            customerId: p.customer.id,
            customerName: p.customer.name,
            eventStartDate: p.eventStartDate ?? null,
            eventEndDate: p.eventEndDate ?? null,
            eventDateConfirmed: p.eventDateConfirmed ?? false,
            draftOrder: p.draftOrder ?? null,
          });
          setCustomerInput(p.customer.name);
          setOrderType("external");
          setEventName((prev) => (prev.trim() ? prev : p.title));
        },
      )
      .catch(() => {
        if (!cancelled) {
          setProjectContext(null);
          setProjectCartError("Не удалось загрузить проект");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authRole, projectId, quickParentId, isProjectDemoCart]);


  /**
   * Синхронизируем черновик поля ввода с корзиной, но не затираем:
   * - пустую строку (пользователь стирает количество до blur);
   * - промежуточный ввод, пока число в поле совпадает с qty в корзине.
   * Раньше использовалось prev ?? String(qty) — при нажатии «+» qty росло, а черновик оставался старым.
   */
  const [qtySource, setQtySource] = React.useState(cart);
  if (qtySource !== cart) {
    setQtySource(cart);
    setQtyDrafts((prev) => {
      const next: Record<string, string> = {};
      for (const l of cart) {
        const p = prev[l.itemId];
        if (p === "") {
          next[l.itemId] = "";
        } else if (p !== undefined && p !== "") {
          const n = Number.parseInt(p, 10);
          next[l.itemId] = Number.isFinite(n) && n === l.qty ? p : String(l.qty);
        } else {
          next[l.itemId] = String(l.qty);
        }
      }
      return next;
    });
  }

  React.useEffect(() => {
    if (!initialDates) return;
    localStorage.setItem("catalog_readyByDate", initialDates.readyByDate);
    localStorage.setItem("catalog_startDate", initialDates.startDate);
    localStorage.setItem("catalog_endDate", initialDates.endDate);
    localStorage.setItem("catalog_rentalStartPart", initialDates.rentalStartPartOfDay);
    localStorage.setItem("catalog_rentalEndPart", initialDates.rentalEndPartOfDay);
  }, [initialDates]);

  React.useEffect(() => {
    if (isQuickSupplement || isProjectDemoCart) return;
    if (typeof window === "undefined" || !startDate || !endDate) return;
    localStorage.setItem("catalog_rentalStartPart", rentalStartPartOfDay);
    localStorage.setItem("catalog_rentalEndPart", rentalEndPartOfDay);
  }, [rentalStartPartOfDay, rentalEndPartOfDay, startDate, endDate, isProjectDemoCart, isQuickSupplement]);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/customers", { cache: "no-store" })
      .then((res) => res.json().catch(() => null))
      .then((data: { customers?: Customer[] } | null) => {
        if (!cancelled) setCustomers(data?.customers ?? []);
      })
      .catch(() => {
        if (!cancelled) setCustomers([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);


  React.useEffect(() => {
    if (authRole !== "WOWSTORG") return;
    let cancelled = false;
    fetch("/api/users/greenwich", { cache: "no-store" })
      .then((res) => res.json().catch(() => null))
      .then((data: { users?: GreenwichUser[] } | null) => {
        if (!cancelled) setGreenwichUsers(data?.users ?? []);
      })
      .catch(() => {
        if (!cancelled) setGreenwichUsers([]);
      });
    return () => {
      cancelled = true;
    };
  }, [authRole]);

  const [bonusOwner, setBonusOwner] = React.useState(greenwichUserId);
  if (bonusOwner !== greenwichUserId) { setBonusOwner(greenwichUserId); setSelectedMonthlyBonusId(""); }

  const cartItemIdsKey = React.useMemo(() => cart.map((l) => l.itemId).sort().join(","), [cart]);

  React.useEffect(() => {
    if (!isProjectDemoCart || !projectId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}/draft-order`, { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as DraftOrderResponse | null;
        if (!res.ok || !data || cancelled) return;
        const metaByItemId = Object.fromEntries(
          (data.draftOrder?.lines ?? []).map((line) => [
            line.itemId,
            {
              id: line.id,
              plannedDays: Math.max(1, line.plannedDays ?? 1),
              comment: line.comment ?? null,
              periodGroup: line.periodGroup ?? null,
            },
          ]),
        );
        setDraftLineMetaByItemId(metaByItemId);
        const next = (data.draftOrder?.lines ?? []).map((line) => ({
          itemId: line.itemId,
          qty: line.qty,
          pricePerDay: line.pricePerDaySnapshot ?? undefined,
        }));
        const localCart = loadCart(cartScope);
        if (localCart.length === 0 && next.length > 0) {
          saveCart(next, cartScope);
          setCart(next);
        }
        if (data.draftOrder?.estimateVersionId) {
          setEstimateVersionId(data.draftOrder.estimateVersionId);
        }
        setComment(data.draftOrder?.comment ?? "");
        setEventName((prev) => prev.trim() || data.draftOrder?.title?.trim() || "");
      } catch {
        // ignore: empty draft is normal
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cartScope, isProjectDemoCart, projectId, setCart]);

  const itemParams = new URLSearchParams({ ids: cartItemIdsKey });
  if (!isProjectDemoCart && startDate && endDate) {
    itemParams.set("startDate", startDate); itemParams.set("endDate", endDate);
    itemParams.set("rentalStartPartOfDay", rentalStartPartOfDay); itemParams.set("rentalEndPartOfDay", rentalEndPartOfDay);
  }
  if (quickParentId) itemParams.set("excludeOrderId", quickParentId);
  const itemsUrl = `/api/catalog/items?${itemParams}`;
  const {confirm:confirmDates,read}=useAvailability<CatalogItem>();
  const readItems = React.useCallback(async (signal?: AbortSignal) => {
    const loaded=(await read(itemsUrl,signal)).items;
    if (!signal?.aborted && loaded.length > 0) {
      // Apply stock caps only from this acknowledged response, never from stale items.
      dispatchCart({ type: "stock", items: loaded, demo: isProjectDemoCart });
    }
    return loaded;
  }, [itemsUrl, isProjectDemoCart, read]);
  const itemsRead = useReadResource(cartItemIdsKey ? itemsUrl : null, readItems, "Не удалось загрузить позиции корзины");
  const items = itemsRead.data ?? EMPTY_ITEMS;
  const loading = itemsRead.loading;


  function maxQtyForItem(itemId: string): number | null {
    const inv = items.find((i) => i.id === itemId);
    if (!inv) return null;
    if (isProjectDemoCart) {
      return Math.max(0, inv.availability.availableNow);
    }
    const max = inv.availability.availableForDates ?? inv.availability.availableNow;
    return Math.max(0, max);
  }

  const setQty = React.useCallback((itemId: string, qty: number) => {
    const item = items.find(entry => entry.id === itemId);
    const cap = !item ? null : Math.max(0, isProjectDemoCart ? item.availability.availableNow : item.availability.availableForDates ?? item.availability.availableNow);
    const clamped =
      cap === null ? Math.max(0, qty) : cap <= 0 ? 0 : Math.max(0, Math.min(qty, cap));
    const next = cart
      .map((l) => (l.itemId === itemId ? { ...l, qty: clamped } : l))
      .filter((l) => l.qty > 0);
    if (!next.some((l) => l.itemId === itemId) && clamped > 0) {
      next.push({ itemId, qty: clamped });
    }
    setCart(next);
    saveCart(next, cartScope);
  }, [items, isProjectDemoCart, cart, cartScope, setCart]);


  function remove(itemId: string) {
    setCart(cart.filter((l) => l.itemId !== itemId));
    saveCart(cart.filter((l) => l.itemId !== itemId), cartScope);
    setQtyDrafts((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }

  function commitQtyDraft(itemId: string) {
    const raw = qtyDrafts[itemId] ?? "";
    if (raw.trim() === "") {
      setQty(itemId, 0);
      setQtyDrafts((prev) => ({ ...prev, [itemId]: "" }));
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setQty(itemId, 0);
      setQtyDrafts((prev) => ({ ...prev, [itemId]: "" }));
      return;
    }
    setQty(itemId, parsed);
  }

  const isGreenwich = authRole === "GREENWICH";
  const isWarehouse = authRole === "WOWSTORG";

  const customerInputTrim = customerInput.trim();
  const matchedCustomer =
    customerInputTrim &&
    customers.find((c) => c.name.localeCompare(customerInputTrim, undefined, { sensitivity: "accent" }) === 0);
  const canSubmitCustomer = isQuickSupplement
    ? true
    : isProjectCart
      ? Boolean(projectContext?.customerId && !projectCartError)
      : Boolean(customerInputTrim);
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const lines = cart
    .map((l) => ({ line: l, item: itemMap.get(l.itemId) }))
    .filter((x): x is { line: CartLine; item: CatalogItem } => x.item != null);

  // У склада при выборе «выдача Greenwich» корзина считается со скидкой; для 3-х лиц — полная цена.
  // Greenwich получает из каталога уже цены со скидкой, поэтому multiplier для них не применяем.
  const selectedGreenwichUser = greenwichUsers.find((user) => user.id === greenwichUserId);
  const activeCheckoutBonuses = isGreenwich
    ? myBonus?.activeBonuses ?? []
    : isWarehouse && orderType === "greenwich"
      ? selectedGreenwichUser?.activeBonuses ?? []
      : [];
  const activeTierDiscount = isGreenwich
    ? myBonus?.rating.tierDiscountPercent ?? 0
    : selectedGreenwichUser?.discountPercent ?? 0;
  const canApplyMonthlyBonus =
    !isQuickSupplement && !isProjectCart && activeCheckoutBonuses.length > 0 &&
    (isGreenwich || (isWarehouse && orderType === "greenwich" && selectedGreenwichUser));
  const canUseManualOrderDiscount = isWarehouse && orderType === "external" && !isQuickSupplement;
  const displayMultiplier =
    isWarehouse && orderType === "greenwich" ? (selectedGreenwichUser?.payMultiplier ?? 1) : 1;
  const priceWithBonus = (item: CatalogItem, selectedMonthlyBonus?: ActiveMonthlyBonus) => {
    const catalogPrice = Number(item.pricePerDay) || 0;
    if (isGreenwich) {
      if (!selectedMonthlyBonus || !canApplyMonthlyBonus) return catalogPrice;
      const basePrice = Number(item.basePricePerDay ?? catalogPrice) || 0;
      const currentDiscount = item.loyalty?.discountPercent ?? activeTierDiscount;
      const finalDiscount = Math.max(
        currentDiscount,
        Math.min(100, activeTierDiscount + selectedMonthlyBonus.discountPercent),
      );
      return Math.min(catalogPrice, Math.round(basePrice * (1 - finalDiscount / 100)*100)/100);
    }
    if (!isWarehouse || orderType !== "greenwich" || !selectedGreenwichUser) return catalogPrice;
    const personalDiscount = selectedGreenwichUser.activeOffers
      .filter((offer) => offer.itemIds.includes(item.id))
      .reduce((maximum, offer) => Math.max(maximum, offer.discountPercent), 0);
    const ratingDiscount = selectedMonthlyBonus && canApplyMonthlyBonus
      ? Math.min(100, selectedGreenwichUser.discountPercent + selectedMonthlyBonus.discountPercent)
      : selectedGreenwichUser.discountPercent;
    const bestDiscount = Math.max(personalDiscount, ratingDiscount);
    return catalogPrice * (1 - bestDiscount / 100);
  };

  const rentalDays =
    !isProjectDemoCart && startDate && endDate
      ? billableRentalDaysFromDateOnly({
          startDate,
          endDate,
          rentalStartPartOfDay,
          rentalEndPartOfDay,
        })
      : isProjectDemoCart
        ? 1
        : 0;
  const options:Choice[]=(myBonus?.activeBonuses??[]).map(b=>{
    const saving=Math.round(lines.reduce((sum,{line,item})=>
      sum+(priceWithBonus(item)-priceWithBonus(item,b))*line.qty,0)*(rentalDays||1)*100)/100;
    const reason=b.kind==="RECOVERY"
      ? (!b.recovery?"При текущем рейтинге талисман не добавит баллов":"")
      : saving>0?"":!b.discountPercent?"Скидка уровня останется прежней":"Купон не снижает текущую цену";
    return {...b,saving,reason};
  });
  const chosen=options.find(b=>b.id===selectedMonthlyBonusId&&!b.reason);
  const checkingCoupon = isGreenwich && !!selectedMonthlyBonusId && !isQuickSupplement && !isProjectCart;
  const invalidCoupon = checkingCoupon && !chosen
    ? options.find(b=>b.id===selectedMonthlyBonusId)?.reason || "Купон больше недоступен. Снимите его или выберите другой."
    : undefined;
  const couponBlocked = checkingCoupon && (bonusLoading || !!bonusError || !chosen);
  const couponScope = JSON.stringify([customerInputTrim, startDate, endDate, rentalStartPartOfDay,
    rentalEndPartOfDay, cart.map(({itemId, qty}) => [itemId, qty])]);
  React.useEffect(() => {
    if (!checkingCoupon) return;
    const verify = () => void refreshBonus();
    verify();
    window.addEventListener("focus", verify);
    return () => window.removeEventListener("focus", verify);
  }, [checkingCoupon, selectedMonthlyBonusId, couponScope, refreshBonus]);
  React.useEffect(() => {
    if (!checkingCoupon || !chosen?.validUntil) return;
    const expiresAt = Date.parse(chosen.validUntil);
    let timer: number;
    function schedule() {
      const left = expiresAt - Date.now();
      if (left <= 0) void refreshBonus();
      else timer = window.setTimeout(schedule, Math.min(left, 2_147_483_647));
    }
    if (Number.isFinite(expiresAt)) schedule();
    return () => window.clearTimeout(timer);
  }, [checkingCoupon, chosen?.validUntil, refreshBonus]);
  const selectedMonthlyBonus = isGreenwich?chosen:activeCheckoutBonuses.find(b=>b.id===selectedMonthlyBonusId);
  const getDisplayPrice=(item:CatalogItem)=>priceWithBonus(item,selectedMonthlyBonus);
  const totalPerDay = lines.reduce((sum, { line, item }) => sum + getDisplayPrice(item)*line.qty,0);
  const totalForPeriod = totalPerDay * (rentalDays || 1);
  const requestedRentalDiscount =
    rentalDiscountType === "PERCENT"
      ? totalForPeriod * (Number(rentalDiscountPercent || 0) / 100)
      : rentalDiscountType === "AMOUNT"
        ? Number(rentalDiscountAmount || 0)
        : 0;
  const rentalDiscountValue = canUseManualOrderDiscount
    ? Math.min(totalForPeriod, Math.max(0, Number.isFinite(requestedRentalDiscount) ? requestedRentalDiscount : 0))
    : 0;
  const totalForPeriodAfterDiscount = Math.max(0, totalForPeriod - rentalDiscountValue);

  const deliveryPriceNum =
    deliveryEnabled && deliveryPrice.trim()
      ? Number(deliveryPrice.replace(",", ".")) || 0
      : 0;
  const montagePriceNum =
    montageEnabled && montagePrice.trim()
      ? Number(montagePrice.replace(",", ".")) || 0
      : 0;
  const demontagePriceNum =
    demontageEnabled && demontagePrice.trim()
      ? Number(demontagePrice.replace(",", ".")) || 0
      : 0;
  const totalWithServices =
    totalForPeriodAfterDiscount + deliveryPriceNum + montagePriceNum + demontagePriceNum;
  const activeServicesCount = [deliveryEnabled, montageEnabled, demontageEnabled].filter(Boolean).length;
  const clientTaxRate = isWarehouse && clientPaymentMethod === "CASH" ? 0 : ORDER_TAX_RATE;
  const taxAmount = Math.round(totalWithServices * clientTaxRate);
  const totalWithTax = Math.round(totalWithServices + taxAmount);
  const checkoutReadyByDate =
    isWarehouse && startDate
      ? (() => {
          const warehouseReadyByDate = addDays(startDate, -1);
          const min = todayDateOnly();
          return warehouseReadyByDate >= min ? warehouseReadyByDate : min;
        })()
      : readyByDate;

  const canCheckoutGreenwich =
    isGreenwich && cart.length > 0 && canSubmitCustomer;
  const canCheckoutWarehouse =
    isWarehouse &&
    cart.length > 0 &&
    canSubmitCustomer &&
    (isProjectCart || orderType !== "greenwich" || Boolean(greenwichUserId));
  const canCheckout = isProjectDemoCart
    ? cart.length > 0 && Boolean(projectContext)
    : isQuickSupplement
      ? cart.length > 0 && Boolean(startDate && endDate && readyByDate)
      : (canCheckoutGreenwich || canCheckoutWarehouse) && Boolean(startDate && endDate && checkoutReadyByDate);

  async function submit() {
    if (couponBlocked) return;
    if (isProjectDemoCart && projectContext) {
      setError(null);
      setSubmitting(true);
      try {
        const res = await fetch(`/api/projects/${projectContext.id}/draft-order`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            estimateVersionId: estimateVersionId ?? undefined,
            title: eventName.trim() || projectContext.title,
            comment: comment.trim() || null,
            lines: cart.map((l, index) => {
              const item = itemMap.get(l.itemId);
              const meta = draftLineMetaByItemId[l.itemId];
              return {
                ...(meta?.id ? { id: meta.id } : {}),
                itemId: l.itemId,
                itemName: item?.name ?? l.itemId,
                qty: l.qty,
                plannedDays: Math.max(1, meta?.plannedDays ?? 1),
                comment: meta?.comment ?? null,
                periodGroup: meta?.periodGroup ?? null,
                pricePerDaySnapshot:
                  l.pricePerDay ?? (item ? Number(item.pricePerDay) : null),
                sortOrder: index,
              };
            }),
          }),
        });
        const data = (await res.json().catch(() => null)) as DraftOrderResponse | null;
        if (!res.ok) {
          setError(data?.error?.message ?? "Не удалось сохранить demo-черновик");
          return;
        }
        router.replace(`/projects/${projectContext.id}`);
        return;
      } catch (e) {
        console.error("project demo save failed", e);
        setError(e instanceof Error ? e.message : "Не удалось сохранить demo-черновик");
        return;
      } finally {
        setSubmitting(false);
      }
    }
    if (!startDate || !endDate || !checkoutReadyByDate) return;
    if (isProjectCart && !projectContext) {
      setError("Не загружены данные проекта");
      return;
    }
    if (!isQuickSupplement && !isProjectCart && !customerInputTrim) return;
    if (canUseManualOrderDiscount) {
      const discountError = getOrderDiscountError({
        type: rentalDiscountType,
        percent: rentalDiscountPercent,
        amount: rentalDiscountAmount,
        rentalSubtotal: totalForPeriod,
      });
      if (discountError) {
        setError(discountError);
        return;
      }
    }
    const match = customers.find((c) => c.name.localeCompare(customerInputTrim, undefined, { sensitivity: "accent" }) === 0);
    setError(null);
    setSubmitting(true);
    try {
      if (isQuickSupplement && quickParentId) {
        const endpoint =
          state.status === "authenticated" && state.user.role === "WOWSTORG"
            ? `/api/orders/${quickParentId}/quick-supplement/warehouse`
            : `/api/orders/${quickParentId}/quick-supplement/greenwich`;

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            lines: cart.map((l) => ({ itemId: l.itemId, qty: l.qty })),
            deliveryEnabled,
            deliveryComment: deliveryEnabled ? deliveryComment.trim() || undefined : undefined,
            montageEnabled,
            montageComment: montageEnabled ? montageComment.trim() || undefined : undefined,
            demontageEnabled,
            demontageComment: demontageEnabled ? demontageComment.trim() || undefined : undefined,
            ...(isWarehouse
              ? {
                  deliveryPrice:
                    deliveryEnabled && deliveryPrice.trim()
                      ? Number(deliveryPrice.replace(",", "."))
                      : undefined,
                  deliveryInternalCost:
                    deliveryEnabled && deliveryInternalCost.trim()
                      ? Number(deliveryInternalCost.replace(",", "."))
                      : deliveryEnabled
                        ? null
                        : undefined,
                  deliveryInternalPaymentMethod: deliveryEnabled
                    ? deliveryInternalPaymentMethod
                    : undefined,
                  montagePrice:
                    montageEnabled && montagePrice.trim()
                      ? Number(montagePrice.replace(",", "."))
                      : undefined,
                  montageInternalCost:
                    montageEnabled && montageInternalCost.trim()
                      ? Number(montageInternalCost.replace(",", "."))
                      : montageEnabled
                        ? null
                        : undefined,
                  montageInternalPaymentMethod: montageEnabled
                    ? montageInternalPaymentMethod
                    : undefined,
                  demontagePrice:
                    demontageEnabled && demontagePrice.trim()
                      ? Number(demontagePrice.replace(",", "."))
                      : undefined,
                  demontageInternalCost:
                    demontageEnabled && demontageInternalCost.trim()
                      ? Number(demontageInternalCost.replace(",", "."))
                      : demontageEnabled
                        ? null
                        : undefined,
                  demontageInternalPaymentMethod: demontageEnabled
                    ? demontageInternalPaymentMethod
                    : undefined,
                }
              : {}),
          }),
        });

        const data = (await res.json().catch(() => null)) as
          | { orderId?: string; error?: { message?: string } }
          | null;
        if (!res.ok) {
          setError(data?.error?.message ?? "Не удалось создать быструю доп.-выдачу");
          return;
        }

        clearCart(cartScope);
        setCart([]);
        router.replace(`/orders/${data?.orderId ?? ""}`);
        return;
      }

      const payload: Record<string, unknown> = isProjectCart && projectContext
        ? {
            customerId: projectContext.customerId,
            projectId: projectContext.id,
            targetEstimateVersionId: estimateVersionId ?? undefined,
            readyByDate: checkoutReadyByDate,
            startDate,
            endDate,
            rentalStartPartOfDay,
            rentalEndPartOfDay,
            eventName: eventName.trim() || undefined,
            comment: comment.trim() || undefined,
            deliveryEnabled,
            deliveryComment: deliveryEnabled ? deliveryComment.trim() || undefined : undefined,
            montageEnabled,
            montageComment: montageEnabled ? montageComment.trim() || undefined : undefined,
            demontageEnabled,
            demontageComment: demontageEnabled ? demontageComment.trim() || undefined : undefined,
            lines: cart.map((l) => ({ itemId: l.itemId, qty: l.qty })),
          }
        : {
            ...(match ? { customerId: match.id } : { customerName: customerInputTrim }),
            readyByDate: checkoutReadyByDate,
            startDate,
            endDate,
            rentalStartPartOfDay,
            rentalEndPartOfDay,
            eventName: eventName.trim() || undefined,
            comment: comment.trim() || undefined,
            deliveryEnabled,
            deliveryComment: deliveryEnabled ? deliveryComment.trim() || undefined : undefined,
            montageEnabled,
            montageComment: montageEnabled ? montageComment.trim() || undefined : undefined,
            demontageEnabled,
            demontageComment: demontageEnabled ? demontageComment.trim() || undefined : undefined,
            lines: cart.map((l) => ({ itemId: l.itemId, qty: l.qty })),
          };
      if (isWarehouse && !isProjectCart) {
        payload.source = orderType === "greenwich" ? "GREENWICH_INTERNAL" : "WOWSTORG_EXTERNAL";
        if (orderType === "greenwich" && greenwichUserId)
          payload.greenwichUserId = greenwichUserId;
      }
      if (isWarehouse) {
        const dp = deliveryPrice.trim() ? Number(deliveryPrice.replace(",", ".")) : undefined;
        const mp = montagePrice.trim() ? Number(montagePrice.replace(",", ".")) : undefined;
        const dmp = demontagePrice.trim() ? Number(demontagePrice.replace(",", ".")) : undefined;
        if (deliveryEnabled && dp != null && !Number.isNaN(dp)) payload.deliveryPrice = dp;
        if (montageEnabled && mp != null && !Number.isNaN(mp)) payload.montagePrice = mp;
        if (demontageEnabled && dmp != null && !Number.isNaN(dmp)) payload.demontagePrice = dmp;
        const di = deliveryInternalCost.trim() ? Number(deliveryInternalCost.replace(",", ".")) : undefined;
        const mi = montageInternalCost.trim() ? Number(montageInternalCost.replace(",", ".")) : undefined;
        const dmi = demontageInternalCost.trim() ? Number(demontageInternalCost.replace(",", ".")) : undefined;
        if (deliveryEnabled && di != null && !Number.isNaN(di)) payload.deliveryInternalCost = di;
        if (deliveryEnabled) payload.deliveryInternalPaymentMethod = deliveryInternalPaymentMethod;
        if (montageEnabled && mi != null && !Number.isNaN(mi)) payload.montageInternalCost = mi;
        if (montageEnabled) payload.montageInternalPaymentMethod = montageInternalPaymentMethod;
        if (demontageEnabled && dmi != null && !Number.isNaN(dmi)) payload.demontageInternalCost = dmi;
        if (demontageEnabled) payload.demontageInternalPaymentMethod = demontageInternalPaymentMethod;
        payload.clientPaymentMethod = clientPaymentMethod;
        payload.rentalDiscountType = canUseManualOrderDiscount ? rentalDiscountType : "NONE";
        payload.rentalDiscountPercent =
          canUseManualOrderDiscount && rentalDiscountType === "PERCENT" && rentalDiscountPercent !== ""
            ? Number(rentalDiscountPercent)
            : null;
        payload.rentalDiscountAmount =
          canUseManualOrderDiscount && rentalDiscountType === "AMOUNT" && rentalDiscountAmount !== ""
            ? Number(rentalDiscountAmount)
            : null;
      }
      if (selectedMonthlyBonus && canApplyMonthlyBonus) {
        payload.greenwichMonthlyBonusId = selectedMonthlyBonus.id;
      }
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as
        | {
            orderId?: string;
            notification?: { queued?: boolean; sent?: boolean; message?: string };
            error?: { message?: string };
          }
        | null;
      if (!res.ok) {
        if (isGreenwich && selectedMonthlyBonus && res.status===409) {
          void refreshBonus();
        }
        setError(data?.error?.message ?? "Не удалось создать заявку");
        return;
      }
      const n = data?.notification;
      if (n && !n.queued && "sent" in n && n.sent === false && n.message) {
        alert(`Заявка создана.\n\n⚠️ ${n.message}`);
      }
      clearCart(cartScope);
      setCart([]);
      const createdOrderId = data?.orderId ?? "";
      router.replace(
        isProjectCart && projectId
          ? `/orders/${createdOrderId}?from=project&returnTo=${encodeURIComponent(returnTo ?? `/projects/${projectId}`)}`
          : `/orders/${createdOrderId}`,
      );
    } catch (e) {
      console.error("cart submit failed", e);
      setError(e instanceof Error ? e.message : "Не удалось отправить заявку");
    } finally {
      setSubmitting(false);
    }
  }

  const catalogParams = new URLSearchParams();
  if (isQuickSupplement && quickParentId) {
    catalogParams.set("quickParentId", quickParentId);
  } else if (isProjectCart && projectId) {
    catalogParams.set("projectId", projectId);
    if (projectMode === "demo") catalogParams.set("projectMode", "demo");
    if (estimateVersionId?.trim()) catalogParams.set("estimateVersionId", estimateVersionId.trim());
    if (returnTo?.trim()) catalogParams.set("returnTo", returnTo.trim());
  }
  const catalogHref = catalogParams.size ? `/catalog?${catalogParams}` : "/catalog";

  const [removal,setRemoval] = React.useState<{id:string;name:string}|"all"|null>(null);
  const [details,setDetails] = React.useState(()=> window.location.hash === "#checkout");
  const sending = React.useRef(false);
  const alertRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(()=>{
    const sync = () => setDetails(window.location.hash === "#checkout");
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate",sync);
  },[]);
  React.useEffect(()=>{
    if(error) alertRef.current?.focus();
  },[error]);

  function step(next:boolean) {
    if(submitting || details===next)return;
    const url=new URL(window.location.href);
    url.hash=next?"checkout":"";
    if(next) history.pushState({checkout:true},"",url);
    else if(history.state?.checkout) history.back();
    else history.replaceState(null,"",url);
    setDetails(next);
    document.scrollingElement?.scrollTo?.({top:0,behavior:"instant"});
  }

  const services:Service[]=[
    {name:"Доставка",enabled:deliveryEnabled,price:deliveryPrice,cost:deliveryInternalCost,method:deliveryInternalPaymentMethod,comment:deliveryComment},
    {name:"Монтаж",enabled:montageEnabled,price:montagePrice,cost:montageInternalCost,method:montageInternalPaymentMethod,comment:montageComment},
    {name:"Демонтаж",enabled:demontageEnabled,price:demontagePrice,cost:demontageInternalCost,method:demontageInternalPaymentMethod,comment:demontageComment},
  ];
  function saveServices([d,m,r]:Service[]) {
    setDeliveryEnabled(d.enabled);setDeliveryPrice(d.price);setDeliveryInternalCost(d.cost);
    setDeliveryInternalPaymentMethod(d.method);setDeliveryComment(d.comment);
    setMontageEnabled(m.enabled);setMontagePrice(m.price);setMontageInternalCost(m.cost);
    setMontageInternalPaymentMethod(m.method);setMontageComment(m.comment);
    setDemontageEnabled(r.enabled);setDemontagePrice(r.price);setDemontageInternalCost(r.cost);
    setDemontageInternalPaymentMethod(r.method);setDemontageComment(r.comment);
  }
  const discount={type:rentalDiscountType,percent:rentalDiscountPercent,amount:rentalDiscountAmount};
  const rows:[string,string,"coupon"?][]=[["Аренда",formatMoneyRub(totalForPeriod+(chosen?.saving??0))]];
  if(chosen)rows.push([couponNames[chosen.kind],choiceEffect(chosen),"coupon"]);
  if(rentalDiscountValue) rows.push(["Скидка","−"+formatMoneyRub(rentalDiscountValue)]);
  services.forEach((s,i)=>{
    if(s.enabled)rows.push([s.name,isWarehouse?formatMoneyRub([deliveryPriceNum,montagePriceNum,demontagePriceNum][i]):"По согласованию"]);
  });
  if(taxAmount) rows.push(["Надбавка "+Math.round(clientTaxRate*100)+"%",formatMoneyRub(taxAmount)]);
  const message = error || projectCartError || itemsRead.error;
  const needsEmployee = isWarehouse && !isProjectCart && !isQuickSupplement && orderType==="greenwich" && !greenwichUserId;
  const missing = lines.length !== cart.length ? "Не все позиции доступны. Проверьте состав корзины." :
    !isProjectDemoCart && (!startDate||!endDate||!checkoutReadyByDate) ? "Ожидаем даты аренды" :
    details && needsEmployee ? "Выберите сотрудника Grinvich" :
    details && !canSubmitCustomer ? isProjectCart ? "Загружаем данные проекта" : "Укажите заказчика" : "";
  const canEditFinance = details && isWarehouse && !isQuickSupplement && !isProjectDemoCart;
  const label = !details?"К оформлению":submitting?"Сохраняем…":isProjectDemoCart?"Сохранить подборку":isQuickSupplement?"Оформить доп. выдачу":"Создать заявку";

  return (
    <AppShell title="Корзина" backHref={isProjectCart && projectId ? (returnTo ?? `/projects/${projectId}`) : undefined}>
      <section className="cf-flow">
        <CheckoutHeader details={details && cart.length>0} back={()=>step(false)} href={catalogHref}/>
        {message && <div role="alert" ref={alertRef} tabIndex={-1}>{message}
          {itemsRead.error && <button onClick={()=>void itemsRead.refresh()}>Повторить</button>}</div>}
        {loading ? <CartSkeleton/> : !lines.length ? (
          <section className="cf-card cf-empty">
            <Icon name="bag" size={40}/><h2>{cart.length?"Позиции недоступны":"Корзина пуста"}</h2>
            <Link href={catalogHref} className="cf-primary">Выбрать реквизит</Link>
          </section>
        ) : <div className="cf-grid">
          <div className="cf-column" key={String(details)}>
            {isProjectDemoCart?<p>Подборка для проекта без бронирования</p>:
            <Period checkout partner={isGreenwich} disabled={isQuickSupplement}
              value={{startDate:startDate??todayDateOnly(),endDate:endDate??todayDateOnly(),readyByDate:readyByDate??todayDateOnly(),rentalStartPartOfDay,rentalEndPartOfDay}}
              onApply={async (n,signal)=>{
                const params=new URLSearchParams(itemParams);
                params.set("startDate",n.startDate);params.set("endDate",n.endDate);
                params.set("rentalStartPartOfDay",n.rentalStartPartOfDay);params.set("rentalEndPartOfDay",n.rentalEndPartOfDay);
                const url="/api/catalog/items?"+params;
                if(url!==itemsUrl)await confirmDates([url],signal);
                if(signal.aborted)return;
                setStartDate(n.startDate);setEndDate(n.endDate);setReadyByDate(n.readyByDate);
                setRentalStartPartOfDay(n.rentalStartPartOfDay);setRentalEndPartOfDay(n.rentalEndPartOfDay);
                localStorage.setItem("catalog_startDate",n.startDate);
                localStorage.setItem("catalog_endDate",n.endDate);
                localStorage.setItem("catalog_readyByDate",n.readyByDate);
                localStorage.setItem("catalog_rentalStartPart",n.rentalStartPartOfDay);
                localStorage.setItem("catalog_rentalEndPart",n.rentalEndPartOfDay);
              }}/>}
            {!details ? <>
              <CartComposition count={lines.length} clear={()=>setRemoval("all")}>
                {lines.map(({item,line})=>{
                  const price=getDisplayPrice(item);
                  const maxAvail=maxQtyForItem(item.id)??0;
                  const canInc=line.qty<maxAvail;
                  return <li className="cf-item" key={item.id}>
                    <button className="cf-product" onClick={()=>setSelectedItemId(item.id)}>
                      <i>{item.photo1Key ?
                        <Image unoptimized width={76} height={76} alt="" src={"/api/inventory/positions/"+item.id+"/photo?w=160"}/>:
                        <Icon name="image" size={26}/>}</i>
                      <span>{item.name}<small>{formatMoneyRub(price)} / сутки · {rentalDays||1} дн.</small></span>
                    </button>
                    <div className="cf-actions">
                      <strong>{formatMoneyRub(price*line.qty*(rentalDays||1))}</strong>
                      <div className="cf-qty" aria-label="Количество">
                        <button
                          type="button"
                          onClick={() => setQty(item.id, line.qty - 1)}
                          aria-label="Уменьшить" disabled={line.qty<=1}
                        >
                          −
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={qtyDrafts[item.id] ?? String(line.qty)}
                          onChange={(e) => {
                            let next = e.target.value.replace(/\D+/g, "");
                            if (next !== "" && maxAvail > 0) {
                              const n = Number.parseInt(next, 10);
                              if (Number.isFinite(n) && n > maxAvail) next = String(maxAvail);
                            }
                            setQtyDrafts((prev) => ({ ...prev, [item.id]: next }));
                          }}
                          onBlur={() => commitQtyDraft(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              commitQtyDraft(item.id);
                              (e.currentTarget as HTMLInputElement).blur();
                            }
                          }}
                          aria-label="Количество"
                        />
                        <button
                          type="button"
                          onClick={() => setQty(item.id, line.qty + 1)}
                          aria-label="Увеличить"
                          disabled={!canInc}
                          title={!canInc ? "Достигнут максимум по складу на выбранные даты" : undefined}
                        >
                          +
                        </button>
                      </div>
                      <button className="cf-remove" aria-label={"Удалить "+item.name}
                        onClick={()=>setRemoval({id:item.id,name:item.name})}>
                        <Icon name="trash" size={18}/></button>
                    </div>
                  </li>;
                })}
              </CartComposition>
              <Link className="cf-add" href={catalogHref}><Icon name="plus" size={19}/>Добавить реквизит</Link>
              <CartRelatedSuggestions
              cartScope={cartScope}
              itemIds={cart.map((l) => l.itemId)}
              qtys={cart.map((l) => l.qty)}
              startDate={startDate}
              endDate={endDate}
              rentalStartPartOfDay={rentalStartPartOfDay}
              rentalEndPartOfDay={rentalEndPartOfDay}
              excludeOrderId={quickParentId}
              disabled={isProjectDemoCart}
              displayMultiplier={displayMultiplier}
              onAdd={(itemId, qty, _pricePerDay, maxAvail) => {
                const existing = cart.find((l) => l.itemId === itemId);
                const cap = maxQtyForItem(itemId);
                const max = cap !== null && cap > 0 ? cap : maxAvail;
                const nextQty =
                  max <= 0 ? 0 : Math.min((existing?.qty ?? 0) + qty, max);
                setQty(itemId, nextQty);
              }}
            />
            </> : <>
              {isQuickSupplement ? <p>Дополнительная выдача · получатель и даты из основной заявки</p> :
              <CheckoutDetails title="Получатель">
                {isWarehouse && !isProjectCart && <div className="cf-segment">
                  <button aria-pressed={orderType==="greenwich"} onClick={()=>setOrderType("greenwich")}>Grinvich</button>
                  <button aria-pressed={orderType==="external"} onClick={()=>setOrderType("external")}>Сторонний заказчик</button>
                </div>}
                {isWarehouse && orderType==="greenwich" && !isProjectCart &&
                  <EditRow icon="people" title={selectedGreenwichUser?.displayName??"Выбрать сотрудника"} panelTitle="Сотрудник Grinvich"
                    hint={selectedGreenwichUser?"Рейтинг "+selectedGreenwichUser.ratingScore+" · скидка "+activeTierDiscount+"%":undefined}
                    value={greenwichUserId} onSave={setGreenwichUserId}>
                    {(id,set)=><PeoplePicker choices={greenwichUsers.map(u=>({id:u.id,name:u.displayName,hint:u.tierName+" · рейтинг "+u.ratingScore+" · скидка "+u.discountPercent+"%"}))} value={id} onChange={set}/>}
                  </EditRow>}
                <EditRow icon="people" title={customerInputTrim || "Выбрать заказчика"} panelTitle="Заказчик"
                  hint={isProjectCart?"Из карточки проекта":customerInputTrim&&!matchedCustomer?"Новый заказчик":undefined}
                  disabled={isProjectCart} value={customerInput} onSave={v=>setCustomerInput(v.trim())}>
                  {(name,set)=><PeoplePicker choices={customers} value={name} onChange={set} allowNew/>}
                </EditRow>
                <label className="cf-field">Название мероприятия
                  <input value={eventName} onChange={e=>setEventName(e.target.value)}/>
                </label>
                <EditRow icon="edit" title="Комментарий" value={comment} hint={comment||"Необязательно"} onSave={setComment}>
                  {(v,set)=><textarea rows={5} aria-label="Комментарий" value={v} onChange={e=>set(e.target.value)} placeholder="Площадка, задача или важные детали"/>}
                </EditRow>
              </CheckoutDetails>}
              {isGreenwich&&!isQuickSupplement&&!isProjectCart&&<BonusPicker items={options} selected={chosen} invalidReason={invalidCoupon}
                select={setSelectedMonthlyBonusId} loading={bonusLoading} error={bonusError} retry={refreshBonus} busy={submitting}/>}
              {!isProjectDemoCart && <CheckoutDetails title="Дополнительные услуги">
                <EditRow icon="truck" title={activeServicesCount?"Изменить услуги":"Добавить услуги"} panelTitle="Дополнительные услуги"
                  hint={activeServicesCount?services.filter(s=>s.enabled).map(s=>s.name).join(", "):"Доставка, монтаж, демонтаж"}
                  value={services} onSave={saveServices}
                  validate={list=>list.some(s=>s.enabled && [s.price,s.cost].some(x=>x.trim() && !/^\d+([.,]\d{1,2})?$/.test(x.trim())))?"Введите неотрицательную сумму с точностью до копеек":null}>
                  {(v,set)=><Services staff={isWarehouse} value={v} onChange={set}/>}
                </EditRow>
              </CheckoutDetails>}
            </>}
          </div>
          <aside className="cf-column">
            <PriceSummary rows={rows} caption={cart.reduce((n,l)=>n+l.qty,0)+" шт. · "+(isProjectDemoCart?"без резерва":rentalDays+" дн.")}>
              {canEditFinance && canUseManualOrderDiscount &&
                <EditRow title="Скидка" icon="spark" hint={rentalDiscountValue?formatMoneyRub(rentalDiscountValue):"Не применяется"}
                  value={discount} onSave={v=>{setRentalDiscountType(v.type);setRentalDiscountPercent(v.percent);setRentalDiscountAmount(v.amount)}}
                  validate={v=>getOrderDiscountError({...v,rentalSubtotal:totalForPeriod})}>
                  {(v,set)=><CompactOrderDiscountControl {...v} expanded rentalSubtotal={totalForPeriod} rentalDays={rentalDays}
                    onTypeChange={type=>set(prev=>({...prev,type}))} onPercentChange={percent=>set(prev=>({...prev,percent}))} onAmountChange={amount=>set(prev=>({...prev,amount}))}/>}
                </EditRow>}
              {details && !isGreenwich && canApplyMonthlyBonus &&
                <EditRow title="Бонус месяца" icon="spark" value={selectedMonthlyBonusId} onSave={setSelectedMonthlyBonusId}
                  hint={selectedMonthlyBonus?selectedMonthlyBonus.code+" · "+selectedMonthlyBonus.discountPercent+"%":"Не применяется"}>
                  {(v,set)=><div className="cf-options">
                    <button aria-pressed={!v} onClick={()=>set("")}>Без бонуса</button>
                    {activeCheckoutBonuses.map(b=><button key={b.id} aria-pressed={v===b.id} onClick={()=>set(b.id)}>
                      {b.code} · +{b.discountPercent}% до {formatDateRu(b.validUntil.slice(0,10))}</button>)}
                  </div>}
                </EditRow>}
              {canEditFinance &&
                <EditRow title="Способ оплаты" icon="doc" value={clientPaymentMethod} onSave={setClientPaymentMethod}
                  hint={clientPaymentMethod==="CASH"?"Наличные":"Безнал"}>
                  {(v,set)=><div className="cf-segment">
                    <button aria-pressed={v==="NON_CASH"} onClick={()=>set("NON_CASH")}>Безнал</button>
                    <button aria-pressed={v==="CASH"} onClick={()=>set("CASH")}>Наличные</button>
                  </div>}
                </EditRow>}
            </PriceSummary>
            <div className="cf-winter">Праздники уже близко!</div>
            {missing && <p role="status">{missing}</p>}
            <ResponsiveAction total={formatMoneyRub(totalWithTax)} pending={submitting} label={label}
              disabled={submitting || !!missing || !!projectCartError || (details && (!canCheckout || couponBlocked))}
              action={async()=>{
                if(!details){step(true);return;}
                if(sending.current)return;
                sending.current=true;
                try{await submit()}finally{sending.current=false}
              }}/>
          </aside>
        </div>}
        {selectedItemId ? (() => {
          const selectedItem = items.find((item) => item.id === selectedItemId);
          const selectedLine = cart.find((line) => line.itemId === selectedItemId);
          if (!selectedItem) return null;
          return (
            <ItemModal
              item={selectedItem}
              qtyInCart={selectedLine?.qty ?? 0}
              availableForDates={selectedItem.availability.availableForDates}
              onClose={() => setSelectedItemId(null)}
              onAdd={() => setQty(selectedItem.id, 1)}
              onInc={() => setQty(selectedItem.id, (selectedLine?.qty ?? 0) + 1)}
              onDec={() => setQty(selectedItem.id, (selectedLine?.qty ?? 0) - 1)}
              onSetQty={(qty) => setQty(selectedItem.id, qty)}
            />
          );
        })() : null}
      </section>
      {removal && <Sheet centered title={removal==="all"?"Очистить корзину?":"Убрать из корзины?"} onClose={()=>setRemoval(null)}>
        <div className="grid gap-4">
          <p className="wrap-anywhere">{removal==="all"?"Будут удалены все позиции из этой подборки.":removal.name}</p>
          <button type="button" className="min-h-12 rounded-2xl bg-rose-700 font-semibold text-white" onClick={()=>{
            if(removal==="all"){clearCart(cartScope);setCart([])}else remove(removal.id);
            setRemoval(null);
          }}>{removal==="all"?"Очистить корзину":"Удалить позицию"}</button>
          <button type="button" className="min-h-11" onClick={()=>setRemoval(null)}>Оставить</button>
        </div>
      </Sheet>}
    </AppShell>
  );
}
