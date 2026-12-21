"use client";
import {Mascot, Snow} from "../_ui/Festive";

import { YearButton } from "./MyYear";
import { DayHeader, Week } from "./Week";

import Image from "next/image";
import { DinoTile } from "../dino/Tile";
import {Sheet} from "../_ui/Mobile";
import {achievementImageSrc,levelLabel} from "@/lib/achievements-display";
import Link from "next/link";
import React from "react";

import { AppShell } from "@/app/_ui/AppShell";
import { ListSkeleton, PartnerSkeleton, Skeleton } from "@/app/_ui/Skeleton";
import { OrderStatusStepper, orderStatusLabelRu } from "@/app/_ui/OrderStatusStepper";
import { PendingOrderFeedbackCard } from "@/app/_ui/OrderServiceFeedback";
import { Icon, Tile } from "../_ui/Playroom";
import type { OrderStatus } from "@/app/_ui/OrderStatusStepper";
import { useAuth } from "@/app/providers";
import { readJsonSafe } from "@/lib/fetchJson";
import { useJsonResource } from "@/lib/use-json-resource";
import { formatRentalPeriodRangeRu, type RentalPartOfDay } from "@/lib/rental-days";

import { IssuanceCalendar } from "./IssuanceCalendar";
import "./dashboard.css";
import "./tiles.css";

const BTN_PRIMARY =
  "inline-flex items-center rounded-lg border border-zinc-950 bg-zinc-950 px-3 py-1.5 text-sm font-semibold text-white transition hover:border-yellow-400 hover:bg-yellow-400 hover:text-zinc-950";
const BTN_WARM =
  "inline-flex items-center rounded-lg border border-yellow-400 bg-yellow-400 px-3 py-1.5 text-sm font-semibold text-zinc-950 transition hover:bg-yellow-300";
const LINK_SUBTLE = "hd-action";

function RatingDial({score,delta}:{score:number;delta:number}) {
  const turn = Math.max(0, Math.min(100, score)) * 1.8;
  return <span className="gv-dial">
    <svg viewBox="0 0 124 72" aria-hidden="true">
      <path d="M7 62a55 55 0 0 1 110 0" fill="none" stroke="#e9c07a" strokeWidth="10" strokeLinecap="round"/>
      <path className="gv-fill" pathLength="100" d="M7 62a55 55 0 0 1 110 0" fill="none"
        stroke="#7440c9" strokeWidth="10" strokeLinecap="round" strokeDasharray="100" strokeDashoffset={100-score}/>
      <g className="gv-hand" style={{transform:"rotate("+turn+"deg)"}}>
        <path d="M0 62l18-6v12z" fill="#452453" stroke="#452453" strokeLinejoin="round" strokeWidth="2"/>
      </g>
    </svg>
    <strong>{score}</strong>
    {delta!==0 && <span aria-label={"Изменение за месяц "+delta} title="За месяц">
      {delta>0?"↑":"↓"} {Math.abs(delta)}
    </span>}
  </span>;
}

function ratingMessage(score: number) {
  if (score >= 100) return "Максимальная скидка действует во всём каталоге";
  if (score >= 90) return "Вы в премиум-уровне";
  if (score >= 75) return "Стабильная и аккуратная работа";
  if (score >= 60) return "Хорошая основа для роста";
  return "Следующие заявки помогут восстановить рейтинг";
}

type GreenwichRatingSnapshot = {
  score: number;
  level?: {
    name: string;
    minScore: number;
    discountPercent: number;
    next: { name: string; minScore: number; discountPercent: number; pointsNeeded: number } | null;
  };
  breakdown?: { activeEventDelta: number; recovering: number };
  month?: {
    position: number | null;
    delta: number;
    activeParticipants: number;
    leader: { displayName: string; monthlyDelta: number } | null;
  };
  rules?: { reminderHourOmsk: number };
  activeOffers?: Array<{
    id: string;
    title: string;
    description: string | null;
    discountPercent: number;
    endsAt: string;
    itemCount: number;
    items: Array<{ id: string; name: string; photo1Key: string | null }>;
  }>;
  recentEvents?: Array<{
    id: string;
    type: string;
    delta: number;
    originalDelta: number;
    reason: string;
    createdAt: string;
    recoveryEndsAt: string | null;
  }>;
};

function GreenwichRatingCard() {
  const {data:snapshot,loading,error,refresh}=useJsonResource<GreenwichRatingSnapshot>("/api/greenwich/rating","Не удалось загрузить рейтинг");
  const [showInfo,setShowInfo]=React.useState(false);
  if(loading)return <div className="gv-discount"><PartnerSkeleton kind="rating"/></div>;
  if(error||typeof snapshot?.score!=="number")return <div className="gv-discount" role="status">Рейтинг недоступен. <button onClick={()=>void refresh()}>Повторить</button></div>;
  const {level,score,month,activeOffers}=snapshot;
  const offer=activeOffers?.[0];
  return <section className="gv-discount">
    <button className="gv-pass" type="button" onClick={()=>setShowInfo(true)} aria-haspopup="dialog">
      <span className="hd-label">Рейтинг <Icon name="chev" size={18}/></span>
      <RatingDial score={score} delta={month?.delta ?? 0}/>
    </button>
    <Link href="/bonuses" title={offer?.title ?? "Мои бонусы"}>
      <span>{level ? "Скидка "+level.discountPercent+"%" : "Мои бонусы"}</span>
      {level && <span className="sr-only">Мои бонусы</span>}
      <Icon name="arrow" size={17}/>
    </Link>
    {showInfo && <Sheet centered title="Условия рейтинга" onClose={()=>setShowInfo(false)}>
      <div className="space-y-3">
        <h3>{score} из 100{level && " · "+level.name}</h3>
        <p>{ratingMessage(score)}</p>
        {level?.next && <p>До уровня «{level.next.name}» осталось {level.next.pointsNeeded} баллов</p>}
        {month && <p>{month.position?"Место за месяц №"+month.position:"Пока без места"} · Изменение за месяц {month.delta>0?"+":""}{month.delta}</p>}
                  <div className="text-sm font-bold">Что влияет на рейтинг</div>
                  <div className="mt-2 space-y-1.5 text-sm leading-5 text-zinc-700">
                    <div>Возвраты вовремя и без повреждений повышают результат.</div>
                    <div>Перед организационным штрафом бот обязательно присылает предупреждение.</div>
                    <div>Расходники не участвуют в оценке состояния.</div>
                  </div>
                  {snapshot?.breakdown?.recovering ? (
                    <div className="mt-3 border-t border-zinc-200 pt-3 text-xs text-zinc-500">
                      Сейчас восстанавливается событий: {snapshot.breakdown.recovering}.
                    </div>
                  ) : null}
        {activeOffers?.map(o=><div key={o.id}><strong>{o.title} · {o.discountPercent}%</strong>
          <p>{o.description}</p><small>До {fmtDateRu(o.endsAt)} · {o.itemCount} поз.</small></div>)}
        <Link className="cc-link" href="/bonuses">Мои бонусы</Link>
      </div>
    </Sheet>}
  </section>;
}

type AchievementLevel = "NONE" | "BRONZE" | "SILVER" | "GOLD";
type AchievementCardData = {
  code: string;
  title: string;
  description: string;
  value: number;
  level: AchievementLevel;
  nextLevel: AchievementLevel | null;
  nextThreshold: number | null;
  progressPercentToNext: number | null;
  thresholds: { bronze: number; silver: number; gold: number };
};

type AchievementSnapshot = {
  cards: AchievementCardData[];
  unreadNotifications: number;
};


function GreenwichAchievementsStrip({ isGreenwich }: { isGreenwich: boolean }) {
  const { data, loading, error, refresh } = useJsonResource<AchievementSnapshot>(isGreenwich ? "/api/greenwich/achievements" : null, "Ошибка загрузки достижений");
  const sortedCards = React.useMemo(() => {
    const cards = data?.cards ?? [];
    return [...cards].sort((a, b) => {
      const aUnlocked = a.level === "NONE" ? 0 : 1;
      const bUnlocked = b.level === "NONE" ? 0 : 1;
      if (aUnlocked !== bUnlocked) return bUnlocked - aUnlocked;
      return a.title.localeCompare(b.title, "ru");
    });
  }, [data?.cards]);

  return <section className="gv-panel gv-awards">
    <header><h2>Достижения</h2><Link href="/achievements">Все награды</Link></header>
    {loading?<PartnerSkeleton kind="medals"/>:error?<p role="alert">{error} <button onClick={()=>void refresh()}>Повторить загрузку</button></p>:
      !sortedCards.length ? <p>Здесь появятся ваши награды</p> : <div className="gv-preview">{sortedCards.slice(0,6).map(card=>
        <Link key={card.code} href="/achievements" title={card.title+" · "+levelLabel(card.level)}>
          <Image unoptimized width={62} height={62} src={achievementImageSrc(card.code,card.level)} alt={card.title} className={card.level==="NONE"?"grayscale opacity-50":""}/>
        </Link>)}</div>}
  </section>;
}

function fmtDateRu(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yy = d.getUTCFullYear();
  return `${dd}.${mm}.${yy}`;
}

function periodLineHomeDash(o: {
  startDate: string;
  endDate: string;
  rentalStartPartOfDay?: RentalPartOfDay | null;
  rentalEndPartOfDay?: RentalPartOfDay | null;
}): string {
  return formatRentalPeriodRangeRu({
    startDateIso: o.startDate.slice(0, 10),
    endDateIso: o.endDate.slice(0, 10),
    startDateFormatted: fmtDateRu(o.startDate),
    endDateFormatted: fmtDateRu(o.endDate),
    rentalStartPartOfDay: o.rentalStartPartOfDay ?? undefined,
    rentalEndPartOfDay: o.rentalEndPartOfDay ?? undefined,
  });
}

type GreenwichDashboardOrder = {
  id: string;
  status: OrderStatus;
  parentOrderId?: string | null;
  eventName?: string|null;
  customerName: string;
  readyByDate: string;
  startDate: string;
  endDate: string;
  rentalStartPartOfDay?: RentalPartOfDay | null;
  rentalEndPartOfDay?: RentalPartOfDay | null;
  totalAmount: number;
};

type GreenwichDashboardData = {
  activeCount: number;
  completedCount: number;
  nearest: GreenwichDashboardOrder | null;
};

function GreenwichDashboardBlock({ isGreenwich }: { isGreenwich: boolean }) {
  const {data,loading,error,refresh}=useJsonResource<GreenwichDashboardData>(isGreenwich?"/api/dashboard/greenwich":null,"Не удалось загрузить заявки");
  const [show,setShow]=React.useState(false);
  const order=data?.nearest;
  return <section className="gv-panel gv-nearest">
    <header><h2>Ближайшая заявка</h2><Link href="/orders">Все заявки</Link></header>
    {loading?<PartnerSkeleton kind="nearest"/>:error?<p role="alert">{error} <button onClick={()=>void refresh()}>Повторить загрузку</button></p>:order?
      <button className="gv-order" type="button" onClick={()=>setShow(true)}>
        <span className="gv-stub" aria-label={"Начало аренды "+fmtDateRu(order.startDate)}>
          <b>{Number(order.startDate.slice(8,10))}</b>
          {new Date(order.startDate).toLocaleDateString("ru-RU",{month:"short",timeZone:"UTC"}).replace(".","")}
        </span>
        <span className="gv-order-copy">
          <strong>{order.eventName || order.customerName}</strong>
          <small>{orderStatusLabelRu[order.status]}{order.eventName && " · "+order.customerName}</small>
        </span>
        <Icon name="chev" size={20}/>
      </button>:<Link href="/orders" className="gv-no-order"><Icon name="doc"/>Активных заявок пока нет<Icon name="chev" size={16}/></Link>}
    {show && data?.nearest && <Sheet centered title="Ближайшая заявка" onClose={()=>setShow(false)}>
      <div className="space-y-3">
        <small>В работе {data.activeCount} · Завершено {data.completedCount}</small>
        <h3 className="gv-name">{data.nearest.eventName || data.nearest.customerName}</h3>
        {data.nearest.eventName && <p>{data.nearest.customerName}</p>}
        <p>Готовность {fmtDateRu(data.nearest.readyByDate)}</p>
        <p>Аренда {periodLineHomeDash(data.nearest)}</p>
        <OrderStatusStepper status={data.nearest.status} density="compact" compactWindow={4}/>
        <strong>{data.nearest.totalAmount.toLocaleString("ru-RU")} ₽</strong>
        <div className="flex flex-wrap gap-3">
          <Link className="greenwich-nearest__open" href={`/orders/${data.nearest.id}?from=dashboard`}>Открыть заявку
                </Link>
                {data.nearest.status === "ISSUED" && !data.nearest.parentOrderId ? (
                  <Link href={`/catalog?quickParentId=${data.nearest.id}`} className="greenwich-nearest__quick">
                    Добавить реквизит к выдаче
                  </Link>
                ) : null}
        </div>
      </div>
    </Sheet>}
  </section>;
}

type WowstorgDashboardEndedPosition = { id: string; name: string };
type WowstorgDashboardData = {
  activeCount: number;
  completedCount: number;
  nearest: null | {
    id: string;
    status: OrderStatus;
    parentOrderId?: string | null;
    customerName: string;
    greenwichUser: null | { displayName: string; ratingScore: number };
    readyByDate: string;
    startDate: string;
    endDate: string;
    rentalStartPartOfDay?: RentalPartOfDay | null;
    rentalEndPartOfDay?: RentalPartOfDay | null;
    totalAmount: number;
  };
  activeOrders: Array<{
    id: string;
    status: OrderStatus;
    parentOrderId?: string | null;
    customerName: string;
    greenwichUser: null | { displayName: string; ratingScore: number };
    readyByDate: string;
    startDate: string;
    endDate: string;
    rentalStartPartOfDay?: RentalPartOfDay | null;
    rentalEndPartOfDay?: RentalPartOfDay | null;
    totalAmount: number;
  }>;
  equipment: {
    brokenQty: number;
    lostQty: number;
    inRepairQty: number;
    positionsInStockCount: number;
    rentedPositionsCount: number;
    rentedUnitsTotal: number;
    nearestReleaseDate: string | null;
    endedPositions: WowstorgDashboardEndedPosition[];
  };
  projectAttention: Array<{
    projectId: string;
    title: string;
    status: string;
    severity: "warning" | "critical";
    reasons: string[];
    primaryReason: string;
    daysSinceActivity: number;
  }>;
};

type OperationsEvent = {
  id: string;
  kind:
    | "task_due"
    | "task_overdue"
    | "order_ready"
    | "order_start"
    | "order_end"
    | "project_event"
    | "project_signal";
  title: string;
  subtitle?: string;
  date: string;
  urgency: "normal" | "soon" | "today" | "overdue" | "critical";
  href: string;
  isAssignedToMe?: boolean;
};

type OperationsSignal = {
  id: string;
  type: string;
  severity: "info" | "warning" | "critical";
  title: string;
  reason: string;
  href: string;
  projectId?: string;
  orderId?: string;
  entityKind: "task" | "project" | "order";
  canSnooze: boolean;
};

type OperationsDashboardData = {
  today: OperationsEvent[];
  upcomingDays: Array<{ date: string; label: string; events: OperationsEvent[] }>;
  signals: OperationsSignal[];
  summary: {
    todayCount: number;
    overdueCount: number;
    signalCount: number;
    nearestOrderTitle: string | null;
  };
};

function overdueSignal(signal: OperationsSignal) {
  return signal.type === "TASK_OVERDUE" || (signal.type === "ORDER_STAGE_STALE" && signal.severity === "critical");
}

function operationKindLabel(kind: OperationsEvent["kind"]): string {
  if (kind === "task_overdue") return "Просрочено";
  if (kind === "task_due") return "Задача";
  if (kind === "order_ready") return "Готовность";
  if (kind === "order_start") return "Выдача";
  if (kind === "order_end") return "Возврат";
  if (kind === "project_event") return "Проект";
  return "Сигнал";
}

function operationPillClass(urgency: OperationsEvent["urgency"]) {
  if (urgency === "critical" || urgency === "overdue") return "border-rose-200/80 bg-rose-50/85 text-rose-800 shadow-rose-950/5";
  if (urgency === "today") return "border-violet-200/80 bg-violet-50/85 text-violet-800 shadow-violet-950/5";
  if (urgency === "soon") return "border-amber-200/90 bg-amber-50/85 text-amber-900 shadow-amber-950/5";
  return "border-zinc-200/80 bg-white/75 text-zinc-700 shadow-zinc-950/5";
}

function signalClass(severity: OperationsSignal["severity"]) {
  if (severity === "critical") return "border-rose-300 bg-rose-50 text-rose-950";
  if (severity === "warning") return "border-amber-300 bg-amber-50 text-amber-950";
  return "border-sky-300 bg-sky-50 text-sky-950";
}

function signalEntityLabel(kind: OperationsSignal["entityKind"]) {
  if (kind === "order") return "Заявка";
  if (kind === "project") return "Проект";
  return "Задача";
}

function OperationEventCard({ event, compact = false }: { event: OperationsEvent; compact?: boolean }) {
  const isPersonalTask = event.isAssignedToMe === true && (event.kind === "task_due" || event.kind === "task_overdue");
  return (
    <Link
      href={event.href}
      className="operation-card"
      title={event.title}
      data-urgency={event.urgency}
      data-personal={isPersonalTask ? "true" : undefined}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-1.5">
            {isPersonalTask ? (
              <span className="mt-0.5 shrink-0 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-amber-900">
                Моя
              </span>
            ) : null}
            <div className="min-w-0 text-sm font-semibold leading-snug text-zinc-950">{event.title}</div>
          </div>
          {event.subtitle ? <div className="mt-0.5 truncate text-xs text-zinc-500">{event.subtitle}</div> : null}
        </div>
        <span className={["operation-card__kind", operationPillClass(event.urgency)].join(" ")}>
          {operationKindLabel(event.kind)}
        </span>
      </div>
      {!compact ? <div className="mt-2 text-xs font-medium text-zinc-500">{fmtDateRu(event.date)}</div> : null}
    </Link>
  );
}

function OperationsDashboardBlock({ isWowstorg }: { isWowstorg: boolean }) {
  const [data, setData] = React.useState<OperationsDashboardData | null>(null);
  const [loaded, setLoaded] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [planOpen,setPlanOpen]=React.useState(false);
  const [overdueOnly,setOverdueOnly]=React.useState(false);
  const [snoozingSignalId, setSnoozingSignalId] = React.useState<string | null>(null);
  const sequence = React.useRef(0);
  const loading = isWowstorg && !loaded;

  const loadOperations = React.useCallback((signal?: AbortSignal) => {
    if (!isWowstorg) return;
    const request = ++sequence.current;
    const current = () => !signal?.aborted && request === sequence.current;
    return fetch("/api/dashboard/wowstorg/operations", { cache: "no-store", signal }).then(async response => {
      const json = await readJsonSafe<OperationsDashboardData>(response);
      if (!response.ok || !json) throw new Error("Не удалось загрузить план");
      if (!current()) return;
      setData(json);
      setError(null);
    }).catch((e: unknown) => {
      if (current()) setError(e instanceof Error ? e.message : "Ошибка загрузки");
    }).finally(() => { if (current()) setLoaded(true); });
  }, [isWowstorg]);

  React.useEffect(() => {
    if (!isWowstorg) return;
    const controller = new AbortController();
    void loadOperations(controller.signal);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadOperations();
    }, 45_000);
    const refreshWhenActive = () => {
      if (document.visibilityState === "visible") void loadOperations();
    };
    window.addEventListener("focus", refreshWhenActive);
    document.addEventListener("visibilitychange", refreshWhenActive);
    return () => {
      controller.abort();
      sequence.current += 1;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshWhenActive);
      document.removeEventListener("visibilitychange", refreshWhenActive);
    };
  }, [isWowstorg, loadOperations]);

  const snoozeSignal = React.useCallback(async (signal: OperationsSignal) => {
    if (!signal.canSnooze) return;
    setSnoozingSignalId(signal.id);
    try {
      const endpoint = signal.orderId
        ? "/api/dashboard/wowstorg/order-attention"
        : signal.projectId
          ? "/api/dashboard/wowstorg/project-attention"
          : null;
      if (!endpoint) return;

      const body = signal.orderId
        ? { orderId: signal.orderId, days: 7 }
        : { projectId: signal.projectId, days: 7 };

      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error("Не удалось отложить сигнал");
      // A poll started before this acknowledgement cannot restore the dismissed signal.
      sequence.current += 1;
      setData((current) =>
        current
          ? {
              ...current,
              signals: current.signals.filter((item) => item.id !== signal.id),
              summary: {
                ...current.summary,
                signalCount: Math.max(0, current.summary.signalCount - 1),
                overdueCount: Math.max(0, current.summary.overdueCount - Number(overdueSignal(signal))),
              },
            }
          : current,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка обновления сигнала");
    } finally {
      setSnoozingSignalId(null);
    }
  }, []);

  const visibleSignals = (data?.signals ?? []).filter(signal => !overdueOnly || overdueSignal(signal));

  return (
    <div className="ops-dashboard cc-operations">
      <Week summary={<>
        <div className="hd-today">
          <Snow/>
          <button type="button" aria-haspopup="dialog" disabled={!data} onClick={()=>setPlanOpen(true)}>
            <span className="hd-label">План дня</span>
            <strong>{loading ? <Skeleton/> : data?.summary.todayCount ?? "—"}</strong>
            <Icon name="arrow"/>
          </button>
          <Mascot/>
        </div>
        <div className="hd-alerts">
          <a className="ops-metric" data-tone="attention" href="#hd-signals" onClick={()=>setOverdueOnly(false)}><span>Сигналы</span><strong>{loading ? <Skeleton/> : data?.summary.signalCount ?? "—"}</strong></a>
          <a href="#hd-signals" onClick={()=>setOverdueOnly(true)}><span>Просрочено</span><strong>{loading ? <Skeleton/> : data?.summary.overdueCount ?? "—"}</strong></a>
        </div>
      </>}>
      <section className="ops-workspace" aria-label="Рабочий фокус">
        <div className="ops-pane">
          <div className="ops-pane__header"><h2>Срочные события</h2><Link href="/tasks" className={LINK_SUBTLE}>Задачи</Link></div>
          <div className="ops-pane__body ops-pane__body--events">
            {!loading && !error && data?.today.every(e=>e.urgency!=="overdue" && e.urgency!=="critical") ? <div className="ops-empty">Срочных событий нет</div> : null}
            {(data?.today ?? []).filter(e=>e.urgency==="overdue" || e.urgency==="critical").map((event) => <OperationEventCard key={event.id} event={event} />)}
          </div>
        </div>
        <div className="ops-pane" id="hd-signals" tabIndex={-1}>
          <div className="ops-pane__header"><h2>{overdueOnly ? "Просрочено" : "Сигналы"}</h2>{overdueOnly ? <button className={LINK_SUBTLE} onClick={()=>setOverdueOnly(false)}>Все сигналы</button> : <div className="flex gap-2"><Link href="/warehouse/queue" className={LINK_SUBTLE}>Заявки</Link><Link href="/projects" className={LINK_SUBTLE}>Проекты</Link></div>}</div>
          <div className="ops-pane__body">
            {!loading && !error && !visibleSignals.length ? <div className="ops-empty">{overdueOnly ? "Среди последних сигналов нет просрочек" : "Нет новых сигналов"}</div> : null}
            {visibleSignals.map((signal) => (
              <div key={signal.id} className={["ops-signal", signalClass(signal.severity)].join(" ")} data-severity={signal.severity}>
                <div className="flex items-start justify-between gap-2">
                  <Link href={signal.href} className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="text-[10px] font-black uppercase tracking-wide">{signalEntityLabel(signal.entityKind)}</span><div className="truncate text-sm font-bold">{signal.title}</div></div><div className="mt-0.5 line-clamp-2 text-xs opacity-80">{signal.reason}</div></Link>
                  {signal.canSnooze && (signal.projectId || signal.orderId) ? <button type="button" onClick={() => void snoozeSignal(signal)} disabled={snoozingSignalId === signal.id} className="shrink-0 border border-current/20 bg-white/70 px-2 py-1 text-[10px] font-bold hover:bg-white disabled:opacity-60" title="Отложить на 7 дней">{snoozingSignalId === signal.id ? "…" : "+7д"}</button> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      </Week>
      {planOpen && <Sheet centered title="План дня" onClose={()=>setPlanOpen(false)}>
        {data?.today.length ? data.today.map(event=><OperationEventCard key={event.id} event={event}/>) : <p>На сегодня событий нет</p>}
      </Sheet>}
      {error && <div role="alert">{error} <button className="cc-link" onClick={()=>void loadOperations()}>Повторить</button></div>}
    </div>
  );
}

function CollapsibleIssuanceCalendar() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="home-calendar-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-zinc-900">Календарь загрузки</div>
          <div className="mt-1 text-xs text-zinc-500">Выдача реквизита за год</div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={LINK_SUBTLE}
          aria-expanded={open}
        >
          {open ? "Свернуть" : "Развернуть"}
        </button>
      </div>
      {open ? <IssuanceCalendar className="mt-3 border-0 p-0 shadow-none" /> : null}
    </div>
  );
}

function WowstorgDashboardBlock({ isWowstorg }: { isWowstorg: boolean }) {
  const { data, loading, error } = useJsonResource<WowstorgDashboardData>(isWowstorg ? "/api/dashboard/wowstorg" : null, "Ошибка загрузки");

  return (
    <div className="wow-dashboard">
      <div className="wow-dashboard__grid">
      <div className="orders-board">
        <div className="orders-board__header">
          <div><h2>Заявки</h2>
            <p>{data ? "В работе "+data.activeCount+" · Завершено "+data.completedCount : "Активные и завершённые"}</p>
          </div>
          <Link className="cc-link" href="/warehouse/queue">Все заявки <Icon name="arrow" size={17}/></Link>
        </div>

        {loading && !data ? <ListSkeleton className="mt-4" rows={4} /> : null}
        {error ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {!loading && !error ? (
          <div className="orders-board__content">
            {data?.nearest ? (
              <div className="orders-board__stack">
                <div className="orders-focus">
                  <div className="orders-focus__progress">
                    <OrderStatusStepper status={data.nearest.status} />
                  </div>
                  <div className="orders-focus__body">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-zinc-900">
                        {data.nearest.customerName}
                        {data.nearest.greenwichUser
                          ? ` · ${data.nearest.greenwichUser.displayName} · рейтинг ${data.nearest.greenwichUser.ratingScore}`
                          : ""}
                      </div>
                      <div className="shrink-0">
                        <span className="rounded-md bg-violet-100 px-2 py-1 text-xs font-bold text-violet-800">
                          {data.nearest.totalAmount.toLocaleString("ru-RU")} ₽
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 text-sm text-zinc-600">
                      Готовность: <span className="font-semibold">{fmtDateRu(data.nearest.readyByDate)}</span> · Период:{" "}
                      <span className="font-semibold">{periodLineHomeDash(data.nearest)}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href={`/orders/${data.nearest.id}?from=dashboard`}
                        className={BTN_PRIMARY}
                      >
                        Открыть ближайшую
                      </Link>
                      {data.nearest.status === "ISSUED" &&
                      !data.nearest.parentOrderId &&
                      data.nearest.greenwichUser ? (
                        <Link
                          href={`/catalog?quickParentId=${data.nearest.id}`}
                          className={BTN_WARM}
                        >
                          Быстрая доп.-выдача
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>

                {data.activeOrders.length > 1 ? (
                  <div className="orders-active">
                    <div className="orders-active__title">
                      Остальные активные заявки
                    </div>
                    <div className="orders-active__list">
                      {data.activeOrders
                        .filter((o) => o.id !== data.nearest?.id)
                        .map((o) => (
                          <div
                            key={o.id}
                            className="orders-active__row"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-zinc-900">{o.customerName}</div>
                              <div className="text-xs text-zinc-600">
                                До {fmtDateRu(o.readyByDate)} · {periodLineHomeDash(o)}
                              </div>
                            </div>
                            <div className="shrink-0 flex items-center gap-2">
                              <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-700">
                                {o.totalAmount.toLocaleString("ru-RU")} ₽
                              </span>
                              <Link
                                href={`/orders/${o.id}?from=dashboard`}
                                className="text-xs font-medium text-violet-700 hover:text-violet-900"
                              >
                                Открыть
                              </Link>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="mt-2 space-y-3">
                <div className="text-sm text-zinc-600">Пока нет активных заявок.</div>

              </div>
            )}
          </div>
        ) : null}
      </div>

      <div className="warehouse-board">
        <div className="warehouse-board__header">
          <div><h2>Склад</h2><Link className="cc-link" href="/admin/inventory-audit">Аудит</Link></div>
          <Link href="/inventory/warehouse-items" className={LINK_SUBTLE}>Открыть склад</Link>
        </div>

        {loading && !data ? <ListSkeleton className="m-4" rows={5} /> : null}
        {!loading && !error && data ? (
          <>
            <div className="warehouse-board__body">
              <div className="warehouse-issues">
                <Link href="/inventory/repair?condition=NEEDS_REPAIR" className="warehouse-row"><span>Требует ремонта</span><strong>{data.equipment.inRepairQty}</strong><i>→</i></Link>
                <Link href="/inventory/repair?condition=BROKEN" className="warehouse-row"><span>Сломано</span><strong>{data.equipment.brokenQty}</strong><i>→</i></Link>
                <Link href="/inventory/losses" className="warehouse-row"><span>Потеряно</span><strong>{data.equipment.lostQty}</strong><i>→</i></Link>
              </div>
              <div className="warehouse-capacity">
                <Link href="/inventory/in-rent" className="warehouse-capacity__primary">
                  <span>Сейчас в аренде</span>
                  <strong>{data.equipment.rentedUnitsTotal} шт. · {data.equipment.rentedPositionsCount} поз.</strong>
                  <small>Освобождение: {data.equipment.nearestReleaseDate ? fmtDateRu(data.equipment.nearestReleaseDate) : "—"} →</small>
                </Link>
                <div className="warehouse-capacity__stats">
                  <Link href="/inventory/positions" className="warehouse-capacity__stat"><span>В наличии</span><strong>{data.equipment.positionsInStockCount}</strong></Link>
                  <Link href="/inventory/warehouse-items" className="warehouse-capacity__stat"><span>Закончились</span><strong>{data.equipment.endedPositions.length}</strong></Link>
                </div>
              </div>
            </div>

            {data.equipment.endedPositions.length > 0 ? (
              <div className="border-t border-red-200 bg-red-50 px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-2"><span className="text-xs font-black uppercase tracking-wide text-red-900">Нужно пополнить</span><span className="text-xs text-red-700">{data.equipment.endedPositions.length}</span></div>
                <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                  {data.equipment.endedPositions.slice(0, 6).map((position) => <Link key={position.id} href={`/inventory/warehouse-items/${position.id}`} className="truncate py-1 text-xs font-semibold text-red-900 hover:underline">{position.name} →</Link>)}
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      </div>
    </div>
  );
}

export default function HomeDashboardPage() {
  const { state } = useAuth();

  const isWowstorg =
    state.status === "authenticated" && state.user.role === "WOWSTORG";
  const isGreenwich =
    state.status === "authenticated" && state.user.role === "GREENWICH";

  return (
    <AppShell title="Главная">
      <div className="relative space-y-6">
        <div className="relative z-10 space-y-6">
          {isWowstorg ? <div className="cc-page hd-staff"><DayHeader/><OperationsDashboardBlock isWowstorg={isWowstorg} /></div> : isGreenwich ? <div className="gv-home">
            <h1 className="sr-only">Главная Grinvich</h1>
            <div className="gv-recap">
              <Snow/>
              <YearButton compact/>
              <Mascot scene="snowman"/>
            </div>
            <Link href="/catalog" className="gv-catalog">
              <span className="hd-label">Каталог</span>
              <Icon name="arrow"/>
            </Link>
            <GreenwichRatingCard/>
            <GreenwichDashboardBlock isGreenwich/>
            <div className="gv-personal">
              <GreenwichAchievementsStrip isGreenwich/>
              {state.status==="authenticated" && <DinoTile key={state.user.id} user={state.user.id}/>}
            </div>
            <div className="gv-feedback"><PendingOrderFeedbackCard enabled/></div>
          </div> : null}

        {isWowstorg ? (
          <div className="warehouse-home">
            <div className="space-y-6">
              <WowstorgDashboardBlock isWowstorg={isWowstorg} />
              <CollapsibleIssuanceCalendar />
            </div>
          </div>
        ) : null}

        {!isGreenwich && <section>
          <h2 className="pr-sub">Рабочее пространство</h2>
          <div className={isWowstorg ? "pr-tiles hd-workspace" : "pr-tiles"}>
            {isWowstorg ? <>
              <Tile href="/projects" title="Проекты" icon="calendar"/>
              <Tile href="/inventory/items" title="Склад" icon="bag"/>
              <Tile href="/tasks" title="Задачи" icon="check"/>
              <Tile href="/warehouse/queue" title="Заявки" icon="doc"/>
              <Tile href="/admin" title="Управление" icon="filter"/>
              {state.status==="authenticated" && <DinoTile user={state.user.id}/>}
            </> : <Tile href="/orders" title="Мои заявки" icon="doc"/>}
            <Tile href="/catalog" title="Каталог" icon="grid"/>
          </div>
        </section>}
        </div>
      </div>
    </AppShell>
  );
}

