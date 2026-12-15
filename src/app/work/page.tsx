"use client";
import { QueueSteps, QueueNote, QueuePhoto } from "../_ui/QueueParts";

import { ArchiveControls } from "@/components/archive/ArchiveControls";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React from "react";

import { AppShell } from "@/app/_ui/AppShell";
import { Sheet } from "../_ui/Mobile";
import { FilterSelect } from "@/app/_ui/FilterSelect";
import { SearchIcon } from "@/app/_ui/SearchIcon";
import {

  orderStatusLabelRu,
  type OrderStatus,
} from "@/app/_ui/OrderStatusStepper";
import { WorkQueueSkeleton } from "@/app/_ui/Skeleton";
import { CustomerMark } from "@/app/_ui/WorkEntityIcon";
import { useAuth } from "@/app/providers";
import { useJsonResource } from "@/lib/use-json-resource";
import { useLocalStorageText } from "@/lib/use-local-storage-text";
import { withDetailReturn } from "@/lib/detail-return";
import { PROJECT_WIDGET_REGISTRY } from "@/lib/projects/project-widget-registry";
import { WORK_CREATE, workCreateBody, workCreatedHref, type WorkCreateKind } from "@/lib/work-create";
import { Icon, Tile } from "../_ui/Playroom";
import { WorkQueueHeader } from "./WorkQueueHeader";
import { WorkCreateDialog } from "./WorkCreateDialog";

import "./work.css";

type Phase =
  | "NEW"
  | "ESTIMATING"
  | "WAITING_CLIENT"
  | "APPROVED"
  | "PREPARING"
  | "IN_PROGRESS"
  | "CLOSING"
  | "DONE"
  | "PAUSED"
  | "CANCELLED";

type ProjectStatus =
  | "LEAD"
  | "BRIEFING"
  | "INTERNAL_PREP"
  | "PROPOSAL_SENT"
  | "PROPOSAL_REVISION"
  | "CONTRACT_PREP"
  | "CONTRACT_SENT"
  | "CONTRACT_SIGNED"
  | "PREPRODUCTION"
  | "AWAITING_CLIENT_INPUT"
  | "AWAITING_VENDOR"
  | "READY_TO_RUN"
  | "LIVE"
  | "WRAP_UP"
  | "COMPLETED"
  | "ON_HOLD"
  | "CANCELLED";

type WorkOrder = {
  id: string;
  status: OrderStatus;
  phase: Phase;
  source: "GREENWICH_INTERNAL" | "WOWSTORG_EXTERNAL";
  title: string;
  readyByDate: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  note?: string | null;
  services?: string[];
  lines: Array<{ id: string; photoId?: string|null; name: string; requestedQty: number; approvedQty: number | null; issuedQty: number | null }>;
  linesCount: number;
};

type WorkItem = {
  key: string;
  id: string;
  kind: "PROJECT" | "STANDALONE_ORDER" | "STANDALONE_ESTIMATE";
  title: string;
  phase: Phase;
  status: string;
  ball: string;
  customer: { id: string; name: string; logoUrl: string | null } | null;
  customerFallback: string | null;
  owner: { id: string; displayName: string };
  startDate: string | null;
  endDate: string | null;
  readyByDate?: string | null;
  dateConfirmed: boolean;
  blockers: string | null;
  summary: string | null;
  estimate: { id: string; versionNumber: number; title: string | null } | null;
  orders: WorkOrder[];
  ordersCount: number;
  tasksCount: number;
  totalAmount: number;
  groupDate: string | null;
  updatedAt: string;
};

type QueuePayload = {
  items: WorkItem[];
  meta: {
    total: number;
    projects: number;
    standaloneOrders: number;
    estimates: number;
    undated: number;
    from: string;
    to: string;
  };
};

type ProjectPreview = {
  id: string;
  status: ProjectStatus;
  archived: boolean;
  counts: {
    contacts: number;
    tasks: number;
    orders: number;
    projectFiles: number;
    scheduleDays: number;
    workspaceItems: number;
  };
  widgets: Array<{ type: string; width: number; sortOrder: number }>;
  contacts: Array<{
    id: string;
    fullName: string;
    phone: string | null;
    email: string | null;
    category: string;
    roleNote: string | null;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    priority: string;
    dueDate: string | null;
    completedAt: string | null;
    assignee: { displayName: string } | null;
    column: { title: string; isDone: boolean };
  }>;
  estimate: {
    id: string;
    versionNumber: number;
    title: string;
    financials: {
      revenueTotal: number;
      internalSubtotal: number;
      marginAfterTax: number;
      marginAfterTaxPct: number;
    };
  } | null;
};

type SavedView = {
  id: string;
  name: string;
  view: (typeof VIEW_OPTIONS)[number]["value"];
  kind: "all" | "project" | "order" | "estimate";
  phase: "all" | Phase;
  from: string;
  to: string;
  sort: SortMode;
};

type SortMode = "priority" | "date" | "updated" | "amount";

type CustomerOption = {
  id: string;
  name: string;
  logoUrl: string | null;
};

const VIEW_OPTIONS = [
  { value: "attention", label: "Вся активная работа" },
  { value: "month", label: "Текущий месяц" },
  { value: "undated", label: "Без даты" },
  { value: "estimates", label: "Расчёты" },
  { value: "warehouse", label: "Склад" },
  { value: "all", label: "Период" },
  { value: "archive", label: "Архив" },
] as const;

const PHASE_LABEL: Record<Phase, string> = {
  NEW: "Новая работа",
  ESTIMATING: "Считаем",
  WAITING_CLIENT: "Ждём клиента",
  APPROVED: "Согласовано",
  PREPARING: "Подготовка",
  IN_PROGRESS: "На площадке",
  CLOSING: "Закрываем",
  DONE: "Завершено",
  PAUSED: "Пауза",
  CANCELLED: "Отменено",
};

function isSavedView(entry: unknown): entry is SavedView {
  if (!entry || typeof entry !== "object") return false;
  const value = entry as Record<string, unknown>;
  return typeof value.id === "string" && typeof value.name === "string" &&
    typeof value.from === "string" && typeof value.to === "string" &&
    VIEW_OPTIONS.some(option => option.value === value.view) &&
    ["all", "project", "order", "estimate"].some(kind => kind === value.kind) &&
    (value.phase === "all" || Object.hasOwn(PHASE_LABEL, String(value.phase))) &&
    ["priority", "date", "updated", "amount"].some(sort => sort === value.sort);
}

const KIND_LABEL: Record<WorkItem["kind"], string> = {
  PROJECT: "Проект",
  STANDALONE_ORDER: "Заявка",
  STANDALONE_ESTIMATE: "Смета",
};

const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  LEAD: "Лид / первичный запрос",
  BRIEFING: "Сбор брифа",
  INTERNAL_PREP: "Внутренняя подготовка",
  PROPOSAL_SENT: "Смета отправлена",
  PROPOSAL_REVISION: "Правки сметы",
  CONTRACT_PREP: "Подготовка договора",
  CONTRACT_SENT: "Договор отправлен",
  CONTRACT_SIGNED: "Договор подписан",
  PREPRODUCTION: "Предпродакшн",
  AWAITING_CLIENT_INPUT: "Ждём клиента",
  AWAITING_VENDOR: "Ждём подрядчика",
  READY_TO_RUN: "Готово к проведению",
  LIVE: "На площадке",
  WRAP_UP: "Закрытие",
  COMPLETED: "Завершён",
  ON_HOLD: "Пауза",
  CANCELLED: "Отменён",
};

const PROJECT_STATUS_OPTIONS = Object.keys(PROJECT_STATUS_LABEL) as ProjectStatus[];

function money(value: number) {
  return `${Math.round(value).toLocaleString("ru-RU")} ₽`;
}

function dateRu(value: string | null | undefined) {
  if (!value) return "Без даты";
  const [year, month, day] = value.split("-");
  return `${day}.${month}.${year}`;
}

function period(item: WorkItem) {
  if (!item.startDate) return "Дата не назначена";
  if (!item.endDate || item.endDate === item.startDate) return dateRu(item.startDate);
  return `${dateRu(item.startDate)} — ${dateRu(item.endDate)}`;
}

const PROJECT_WIDGET_BY_TYPE = new Map<string, (typeof PROJECT_WIDGET_REGISTRY)[number]>(
  PROJECT_WIDGET_REGISTRY.map((definition) => [definition.type, definition]),
);

function projectWidgetAnchor(type: string) {
  return `project-widget-${type.toLowerCase().replaceAll("_", "-")}`;
}

function ProjectModulePreview({
  href,
  item,
  preview,
  widget,
}: {
  href: string;
  item: WorkItem;
  preview: ProjectPreview;
  widget: ProjectPreview["widgets"][number];
}) {
  const definition = PROJECT_WIDGET_BY_TYPE.get(widget.type);
  const title = definition?.title ?? "Рабочий блок";
  const eyebrow = definition?.eyebrow ?? "Проект";
  const span = widget.width === 6 || widget.width === 8 || widget.width === 12 ? widget.width : 4;
  const openTasks = preview.tasks.filter((task) => !task.completedAt && !task.column.isDone).slice(0, 3);

  let body: React.ReactNode;
  if (widget.type === "ESTIMATE") {
    body = preview.estimate ? (
      <dl className="work-projectModule__metrics">
        <div><dt>Клиенту</dt><dd>{money(preview.estimate.financials.revenueTotal)}</dd></div>
        <div><dt>Затраты</dt><dd>{money(preview.estimate.financials.internalSubtotal)}</dd></div>
        <div><dt>Маржа</dt><dd>{money(preview.estimate.financials.marginAfterTax)} · {Math.round(preview.estimate.financials.marginAfterTaxPct)}%</dd></div>
      </dl>
    ) : <p>Основная смета ещё не создана.</p>;
  } else if (widget.type === "TASKS") {
    body = openTasks.length ? (
      <ul className="work-projectModule__list">
        {openTasks.map((task) => (
          <li key={task.id}>
            <span>{task.title}</span>
            <small>{task.column.title}{task.dueDate ? ` · до ${dateRu(task.dueDate)}` : ""}</small>
          </li>
        ))}
      </ul>
    ) : <p>Открытых задач нет.</p>;
  } else if (widget.type === "CONTACTS") {
    body = preview.contacts.length ? (
      <ul className="work-projectModule__list">
        {preview.contacts.slice(0, 3).map((contact) => (
          <li key={contact.id}>
            <span>{contact.fullName}</span>
            <small>{contact.roleNote || contact.phone || contact.email || "Без примечания"}</small>
          </li>
        ))}
      </ul>
    ) : <p>Контакты ещё не добавлены.</p>;
  } else if (widget.type === "NOTES") {
    body = (
      <div className="work-projectModule__notes">
        <p>{item.summary || "Внутреннее резюме пока не заполнено."}</p>
        {item.blockers ? <strong>Блокер: {item.blockers}</strong> : <small>Критичных блокеров нет</small>}
      </div>
    );
  } else if (widget.type === "ORDERS") {
    body = <p><strong>{preview.counts.orders}</strong> {preview.counts.orders === 1 ? "связанная заявка" : "связанных заявок"}</p>;
  } else if (widget.type === "SCHEDULE") {
    body = <p><strong>{preview.counts.scheduleDays}</strong> {preview.counts.scheduleDays === 1 ? "день в тайминге" : "дней в тайминге"}<small>{period(item)}</small></p>;
  } else if (widget.type === "FILES") {
    body = <p><strong>{preview.counts.projectFiles}</strong> {preview.counts.projectFiles === 1 ? "рабочий файл" : "рабочих файлов"}</p>;
  } else if (widget.type === "FREE_BOARD") {
    body = <p><strong>{preview.counts.workspaceItems}</strong> {preview.counts.workspaceItems === 1 ? "элемент на доске" : "элементов на доске"}</p>;
  } else if (widget.type === "HISTORY") {
    body = <p>Последнее обновление<small>{dateRu(item.updatedAt.slice(0, 10))}</small></p>;
  } else {
    body = <p>Откройте блок в полной карточке проекта.</p>;
  }

  return (
    <Link
      href={`${href}#${projectWidgetAnchor(widget.type)}`}
      className={`work-projectModule work-projectModule--span${span}`}
    >
      <header>
        <span><small>{eyebrow}</small><strong>{title}</strong></span>
        <i aria-hidden="true">→</i>
      </header>
      {body}
    </Link>
  );
}

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("ru"))
    .join("");
}

function lineQuantity(line: WorkOrder["lines"][number]) {
  return line.issuedQty ?? line.approvedQty ?? line.requestedQty;
}

function orderSourceLabel(source: WorkOrder["source"]) {
  return source === "WOWSTORG_EXTERNAL" ? "Внешняя заявка" : "Greenwich";
}

function quickAction(order: WorkOrder) {
  if (order.status === "SUBMITTED" || order.status === "CHANGES_REQUESTED") {
    return {
      endpoint: "send-estimate",
      label: "Отправить смету",
      confirm: "Сформировать и отправить смету клиенту?",
    };
  }
  if (order.status === "APPROVED_BY_GREENWICH") {
    return {
      endpoint: "start-picking",
      label: "Начать сборку",
      confirm: "Перевести заявку на этап сборки?",
    };
  }
  if (order.status === "PICKING") {
    return {
      endpoint: "issue",
      label: "Выдать",
      confirm: "Подтвердить выдачу всех согласованных позиций?",
    };
  }
  if (order.status === "ISSUED" && order.source === "WOWSTORG_EXTERNAL") {
    return {
      endpoint: "return-declared",
      label: "На приёмку",
      confirm: "Перевести заявку на этап приёмки?",
    };
  }
  return null;
}

async function responseMessage(response: Response) {
  const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  return data?.error?.message ?? `Ошибка ${response.status}`;
}

function CustomerCombobox({
  id,
  value,
  onChange,
  customers,
  autoFocus,
  required,
  placeholder,
  newCustomerHint = "Нового заказчика создадим с этим названием.",
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  customers: CustomerOption[];
  autoFocus?: boolean;
  required?: boolean;
  placeholder: string;
  newCustomerHint?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const listId = `${id}-options`;
  const normalized = value.trim().toLocaleLowerCase("ru");
  const options = customers
    .filter((customer) => !normalized || customer.name.toLocaleLowerCase("ru").includes(normalized))
    .slice(0, 8);
  const exactMatch = customers.some(
    (customer) => customer.name.localeCompare(value.trim(), "ru", { sensitivity: "accent" }) === 0,
  );

  const [activeSource, setActiveSource] = React.useState(value);
  if (activeSource !== value) { setActiveSource(value); setActiveIndex(-1); }

  function selectCustomer(customer: CustomerOption) {
    onChange(customer.name);
    setOpen(false);
    setActiveIndex(-1);
  }

  return (
    <div className="work-customerPicker">
      <input
        id={id}
        autoFocus={autoFocus}
        autoComplete="off"
        maxLength={200}
        required={required}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            setActiveIndex((current) => Math.min(current + 1, options.length - 1));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((current) => Math.max(current - 1, 0));
          } else if (event.key === "Enter" && open && activeIndex >= 0 && options[activeIndex]) {
            event.preventDefault();
            selectCustomer(options[activeIndex]);
          } else if (event.key === "Escape" && open) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          }
        }}
        placeholder={placeholder}
      />
      {open ? (
        <div id={listId} className="work-customerPicker__options" role="listbox">
          {options.length ? (
            options.map((customer, index) => (
              <button
                id={`${listId}-${index}`}
                key={customer.id}
                type="button"
                role="option"
                aria-selected={activeIndex === index}
                className={activeIndex === index ? "is-active" : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectCustomer(customer)}
              >
                <span className="work-customerPicker__mark">
                  {customer.logoUrl ? (
                    // The authenticated logo endpoint must receive the current session cookie.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={customer.logoUrl} alt="" />
                  ) : (
                    initials(customer.name)
                  )}
                </span>
                <span>
                  <strong>{customer.name}</strong>
                  <small>Выбрать существующего заказчика</small>
                </span>
              </button>
            ))
          ) : (
            <div className="work-customerPicker__empty">Совпадений нет. {newCustomerHint}</div>
          )}
        </div>
      ) : null}
      {value.trim() && !exactMatch ? (
        <small className="work-customerPicker__hint">{newCustomerHint}</small>
      ) : null}
    </div>
  );
}

export default function WorkQueuePage() {
  const router = useRouter();
  const { state } = useAuth();
  const forbidden = state.status === "authenticated" && state.user.role !== "WOWSTORG";
  const [actionError, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [view, setView] = React.useState<(typeof VIEW_OPTIONS)[number]["value"]>("attention");
  const [queryInput, setQueryInput] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [kind, setKind] = React.useState<"all" | "project" | "order" | "estimate">("all");
  const [phase, setPhase] = React.useState<"all" | Phase>("all");
  const [from, setFrom] = React.useState(() => `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-01`);
  const [to, setTo] = React.useState(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()).padStart(2, "0")}`;
  });
  const [sort, setSort] = React.useState<SortMode>("priority");
  const [showCancelled, setShowCancelled] = React.useState(false);
  const [savedViewsText, writeSavedViews] = useLocalStorageText("wowstorg.work.saved-views.v1");
  const savedViews = React.useMemo<SavedView[]>(() => {
    try { const parsed = JSON.parse(savedViewsText ?? "[]") as unknown; return Array.isArray(parsed) ? parsed.filter(isSavedView).slice(0, 8) : []; }
    catch { return []; }
  }, [savedViewsText]);
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set());
  const [previews, setPreviews] = React.useState<Record<string, ProjectPreview>>({});
  const [previewBusy, setPreviewBusy] = React.useState<string | null>(null);
  const [createKind, setCreateKind] = React.useState<WorkCreateKind | null>(() => {
    if (typeof window==="undefined") return null;
    const create=new URLSearchParams(location.search).get("create");
    return create==="project" || create==="estimate" || create==="proposal" ? create : null;
  });
  React.useEffect(()=>{
    const url=new URL(location.href);
    if(url.searchParams.has("create")){
      url.searchParams.delete("create");
      window.history.replaceState(window.history.state,"",url);
    }
  },[]);
  const [createError, setCreateError] = React.useState<string | null>(null);
  const createFlight = React.useRef(false);
  const [createTitle, setCreateTitle] = React.useState("");
  const [createCustomer, setCreateCustomer] = React.useState("");
  const [convertItem, setConvertItem] = React.useState<WorkItem | null>(null);
  const [convertCustomer, setConvertCustomer] = React.useState("");
  const [deleteEstimateItem, setDeleteEstimateItem] = React.useState<WorkItem | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [confirmOrder, setConfirmOrder] = React.useState<WorkOrder | null>(null);
  const [projectAction, setProjectAction] = React.useState<WorkItem | null>(null);
  const [projectStatus, setProjectStatus] = React.useState<ProjectStatus>("LEAD");
  const [projectArchiveNote, setProjectArchiveNote] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => setQuery(queryInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  const allowed = state.status === "authenticated" && !forbidden;
  const customerResource = useJsonResource<{ customers?: CustomerOption[] }>(allowed ? "/api/customers" : null, "Не удалось загрузить заказчиков");
  const customers = Array.isArray(customerResource.data?.customers) ? customerResource.data.customers : [];
    const params = new URLSearchParams({ view, kind });
    if (query) params.set("q", query);
    if (phase !== "all") params.set("phase", phase);
    if (view === "all" || view === "month" || view === "warehouse" || view === "archive") {
      params.set("from", from);
      params.set("to", to);
    }
    if (view === "archive" && showCancelled) params.set("includeCancelled", "true");
  const { data: payload, loading, error: loadError, refresh } = useJsonResource<QueuePayload>(allowed ? `/api/work-queue?${params}` : null, "Не удалось загрузить очередь");
  const error = actionError ?? loadError;
  const load = React.useCallback(async () => { setError(null); await refresh(); }, [refresh]);

  async function loadPreview(item: WorkItem) {
    if (item.kind !== "PROJECT" || previews[item.id]) return;
    setPreviewBusy(item.id);
    try {
      const response = await fetch(`/api/work-queue/projects/${item.id}/preview`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      const data = (await response.json()) as { project: ProjectPreview };
      setPreviews((current) => ({ ...current, [item.id]: data.project }));
    } catch (previewError) {
      setError(
        previewError instanceof Error
          ? previewError.message
          : "Не удалось загрузить быстрый просмотр проекта",
      );
    } finally {
      setPreviewBusy((current) => (current === item.id ? null : current));
    }
  }

  function toggle(item: WorkItem) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(item.key)) next.delete(item.key);
      else next.add(item.key);
      return next;
    });
    setConfirmOrder(null);
    if (!expanded.has(item.key)) void loadPreview(item);
  }

  function toggleFromCardBody(event: React.MouseEvent<HTMLElement>, item: WorkItem) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("a, button, input, select, textarea, [role='button'], .work-card__revealInner")) return;
    if (window.getSelection()?.toString()) return;
    toggle(item);
  }

  function persistSavedViews(next: SavedView[]) {
    writeSavedViews(JSON.stringify(next));
  }

  function saveCurrentView() {
    const fallback = `Вид ${savedViews.length + 1}`;
    const name = window.prompt("Название сохранённого вида", fallback)?.trim();
    if (!name) return;
    const next: SavedView = {
      id: `${Date.now()}`,
      name,
      view,
      kind,
      phase,
      from,
      to,
      sort,
    };
    persistSavedViews([next, ...savedViews].slice(0, 8));
  }

  function applySavedView(saved: SavedView) {
    setView(saved.view);
    setKind(saved.kind);
    setPhase(saved.phase);
    setFrom(saved.from);
    setTo(saved.to);
    setSort(saved.sort);
  }

  async function updateProject(event: React.FormEvent) {
    event.preventDefault();
    if (!projectAction) return;
    const terminal = projectStatus === "COMPLETED" || projectStatus === "CANCELLED";
    setBusy(`project:${projectAction.id}`);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectAction.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: projectStatus,
          ...(terminal
            ? {
                archive: true,
                archiveNote: projectArchiveNote.trim() || null,
              }
            : {}),
        }),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      setNotice(
        terminal
          ? `Проект «${projectAction.title}» переведён в «${PROJECT_STATUS_LABEL[projectStatus]}» и убран в архив.`
          : `Проект «${projectAction.title}»: ${PROJECT_STATUS_LABEL[projectStatus]}.`,
      );
      setProjectAction(null);
      setProjectArchiveNote("");
      setPreviews((current) => {
        const next = { ...current };
        delete next[projectAction.id];
        return next;
      });
      await load();
    } catch (projectError) {
      setError(
        projectError instanceof Error ? projectError.message : "Не удалось изменить статус проекта",
      );
    } finally {
      setBusy(null);
    }
  }

  async function createWork(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!createKind || createFlight.current || createTitle.trim().length < 2 || (createCustomer.trim() && createCustomer.trim().length < 2) || (createKind === "project" && !createCustomer.trim())) return;
    const kind = createKind;
    createFlight.current = true;
    setBusy("create");
    setCreateError(null);
    try {
      const response = await fetch(WORK_CREATE[kind].endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workCreateBody(createTitle, createCustomer, customers)),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      const href = workCreatedHref(kind, await response.json());
      setCreateTitle("");
      setCreateCustomer("");
      setCreateKind(null);
      router.push(withDetailReturn(href, "work", "/work"));
    } catch (createError) {
      setCreateError(createError instanceof TypeError ? "Ответ сервера не получен. Проверьте список перед повторным созданием." : createError instanceof Error ? createError.message : "Не удалось создать. Проверьте список перед повтором.");
    } finally {
      createFlight.current = false;
      setBusy(null);
    }
  }

  async function runOrderAction(order: WorkOrder) {
    const action = quickAction(order);
    if (!action) return;
    setBusy(order.id);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${order.id}/${action.endpoint}`, { method: "POST" });
      if (!response.ok) throw new Error(await responseMessage(response));
      setNotice(`Заявка «${order.title}»: ${action.label.toLocaleLowerCase("ru")}.`);
      setConfirmOrder(null);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Действие не выполнено");
    } finally {
      setBusy(null);
    }
  }

  async function convertEstimate(event: React.FormEvent) {
    event.preventDefault();
    if (!convertItem || !convertCustomer.trim()) return;
    setBusy(`convert:${convertItem.id}`);
    setError(null);
    try {
      const response = await fetch(`/api/standalone-estimates/${convertItem.id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerName: convertCustomer.trim() }),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      setNotice(`«${convertItem.title}» преобразован в полноценный проект. Смета и история сохранены.`);
      setConvertItem(null);
      setConvertCustomer("");
      await load();
    } catch (convertError) {
      setError(convertError instanceof Error ? convertError.message : "Не удалось преобразовать расчёт");
    } finally {
      setBusy(null);
    }
  }

  async function deleteEstimate() {
    if (!deleteEstimateItem) return;
    const item = deleteEstimateItem;
    setBusy(`delete:${item.id}`);
    setError(null);
    try {
      const response = await fetch(`/api/standalone-estimates/${item.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error(await responseMessage(response));

      setDeleteEstimateItem(null);
      setExpanded((current) => {
        const next = new Set(current);
        next.delete(item.key);
        return next;
      });
      setNotice(`Смета «${item.title}» удалена.`);
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Не удалось удалить смету");
    } finally {
      setBusy(null);
    }
  }

  const confirmAction = confirmOrder ? quickAction(confirmOrder) : null;
  const groupedItems = React.useMemo(() => {
    const source = [...(payload?.items ?? [])];
    if (sort === "date") {
      source.sort((a, b) => (a.startDate ?? "9999-12-31").localeCompare(b.startDate ?? "9999-12-31"));
    } else if (sort === "updated") {
      source.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } else if (sort === "amount") {
      source.sort((a, b) => b.totalAmount - a.totalAmount);
    } else if (view === "archive") {
      source.sort((a, b) => (b.groupDate ?? "").localeCompare(a.groupDate ?? ""));
    }

    const groups = new Map<string, WorkItem[]>();
    for (const item of source) {
      const key = (view === "archive" ? item.groupDate : item.startDate)?.slice(0, 7) ?? "undated";
      const rows = groups.get(key) ?? [];
      rows.push(item);
      groups.set(key, rows);
    }
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const orderedGroups = [...groups.entries()].sort(([left], [right]) => {
      if (view === "archive") {
        if (left === "undated") return 1;
        if (right === "undated") return -1;
        return right.localeCompare(left);
      }
      if (view === "attention") {
        const rank = (key: string) => {
          if (key === currentMonthKey) return 0;
          if (key === "undated") return 1;
          if (key > currentMonthKey) return 2;
          return 3;
        };
        const rankDiff = rank(left) - rank(right);
        if (rankDiff !== 0) return rankDiff;
        return rank(left) === 3
          ? right.localeCompare(left)
          : left.localeCompare(right);
      }
      if (left === "undated") return 1;
      if (right === "undated") return -1;
      return left.localeCompare(right);
    });
    return orderedGroups.map(([key, items]) => ({
      key,
      title:
        key === "undated"
          ? "Без подтверждённой даты"
          : new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(
              new Date(`${key}-01T00:00:00`),
            ),
      items,
    }));
  }, [payload, sort, view]);

  return (
    <AppShell title="Рабочая очередь">
      {forbidden ? (
        <div className="work-empty">Раздел доступен только команде Wowstorg.</div>
      ) : (
        <div className="work-page">
          <WorkQueueHeader onCreate={kind => { setCreateError(null); setCreateKind(kind); }}
            metrics={payload && !loading && !error ? [{ label: "проектов в выборке", value: payload.meta.projects }, { label: "заявок", value: payload.meta.standaloneOrders }, { label: "расчётов", value: payload.meta.estimates }] : undefined} />

          <section className="work-controls" aria-label="Фильтры рабочей очереди">
            <div className="pr-workSearch">
              <label className="work-search ui-search-field">
                <SearchIcon />
                <span className="sr-only">Поиск</span>
                <input
                  type="search"
                  value={queryInput}
                  onChange={(event) => setQueryInput(event.target.value)}
                  placeholder="Поиск по очереди"
                  aria-label="Найти клиента, проект или заявку"
                />
              </label>
              <button type="button" aria-label="Фильтры" aria-haspopup="dialog" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(!filtersOpen)}
                data-active={kind!=="all" || phase!=="all" || sort!=="priority" || undefined}><Icon name="filter"/></button>
            </div>
            <div className="work-presets pr-tabs" role="group" aria-label="Виды очереди">
              {VIEW_OPTIONS.map((option) => (
                <button key={option.value} type="button" aria-pressed={view === option.value}
                  hidden={view !== option.value && ["month","undated","all"].includes(option.value)}
                  onClick={() => setView(option.value)}>
                  {option.value==="attention" ? "Активные" : option.label}{option.value==="estimates" && view==="estimates" && payload && !loading && !error ? " · "+payload.meta.estimates : null}
                </button>
              ))}
            </div>
            {savedViews.length ? (
              <div className="work-savedViews">
                <span>Сохранённые виды</span>
                {savedViews.map((saved) => (
                  <span key={saved.id} className="work-savedView">
                    <button type="button" onClick={() => applySavedView(saved)}>{saved.name}</button>
                    <button
                      type="button"
                      aria-label={`Удалить вид ${saved.name}`}
                      onClick={() => persistSavedViews(savedViews.filter((item) => item.id !== saved.id))}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            ) : null}

            <Sheet title="Фильтры очереди" open={filtersOpen} onClose={() => setFiltersOpen(false)} done="Готово">
              <div className="work-filters">
                <FilterSelect<typeof view> label="Вид очереди" caption="Вид очереди" value={view} options={VIEW_OPTIONS} onChange={setView} />
                <FilterSelect<typeof kind> label="Тип работы" caption="Тип" value={kind} onChange={setKind} options={[
                  { value: "all", label: "Вся работа" },
                  { value: "project", label: "Проекты" },
                  { value: "order", label: "Заявки" },
                  { value: "estimate", label: "Расчёты" },
                ]} />
                <FilterSelect<typeof phase> className="work-stageFilter" label="Этап" caption="Этап" value={phase} onChange={setPhase} options={[
                  { value: "all", label: "Все этапы" },
                  ...(Object.keys(PHASE_LABEL) as Phase[]).map((value) => ({ value, label: PHASE_LABEL[value] })),
                ]} />
                <FilterSelect<SortMode> className="work-sortFilter" label="Сортировка" caption="Сортировка" value={sort} onChange={setSort} options={[
                  { value: "priority", label: view === "archive" ? "Сначала новые" : "По этапу и дате" },
                  { value: "date", label: "По дате события" },
                  { value: "updated", label: "По последнему изменению" },
                  { value: "amount", label: "По сумме" },
                ]} />
                <button type="button" className="work-saveView" onClick={saveCurrentView} aria-label="Сохранить текущий вид" title="Сохранить текущий вид">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M5.5 3.5h9v13L10 13.8l-4.5 2.7v-13Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  </svg>
                  Сохранить вид
                </button>
                {(view === "all" || view === "month" || view === "warehouse" || view === "archive") ? (
                  <div className="work-dateFilters">
                    <label className="ui-search-field"><span>С</span><input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
                    <label className="ui-search-field"><span>По</span><input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
                  </div>
                ) : null}
              </div>
            </Sheet>
            {view === "archive" ? (
              <div className="work-archiveOptions">
                <div>
                  <strong>Завершённые работы</strong>
                  <span>Сгруппированы по месяцу проведения — удобно сверять с финансовой таблицей.</span>
                </div>
                <label className="work-check">
                  <input
                    type="checkbox"
                    checked={showCancelled}
                    onChange={(event) => setShowCancelled(event.target.checked)}
                  />
                  <span>Показывать отменённые</span>
                </label>
              </div>
            ) : null}
          </section>

          <div className="pr-queueLayout">
          <div>
          {notice ? <div className="work-notice" role="status">{notice}<button type="button" onClick={() => setNotice(null)}>×</button></div> : null}
          {error ? <div className="work-error" role="alert">{error}<button type="button" onClick={() => void load()}>Повторить</button></div> : null}

          {loading ? (
            <WorkQueueSkeleton />
          ) : payload?.items.length ? (
            <div className="work-list">
              {groupedItems.map((group) => (
                <section key={group.key} className="work-monthGroup">
                  <header className="work-monthGroup__header">
                    <h2>{group.title}</h2>
                    <span>{group.items.length}</span>
                  </header>
                  {group.items.map((item) => {
                const isExpanded = expanded.has(item.key);
                const customerName = item.customer?.name ?? item.customerFallback ?? "Заказчик не указан";
                const href = item.kind === "STANDALONE_ORDER"
                  ? withDetailReturn(`/orders/${item.id}`, "work", "/work")
                  : item.kind === "STANDALONE_ESTIMATE"
                    ? `/estimates/${item.id}`
                    : withDetailReturn(`/projects/${item.id}`, "work", "/work");
                const preview = previews[item.id] ?? null;
                return (
                  <article
                    key={item.key}
                    className="work-card"
                    data-kind={item.kind}
                    data-phase={item.phase}
                    data-expanded={isExpanded || undefined}
                    onClick={(event) => toggleFromCardBody(event, item)}
                  >
                    <div className="work-card__summary">
                      <span className="work-customerMark">
                        <CustomerMark
                          logoUrl={item.customer?.logoUrl}
                          kind={item.kind === "STANDALONE_ORDER" ? "ORDER" : item.kind === "STANDALONE_ESTIMATE" ? "ESTIMATE" : "PROJECT"}
                        />
                      </span>
                      <span className="work-card__identity">
                        <span className="work-card__overline">{KIND_LABEL[item.kind]} · {item.id.slice(0,6)} · {customerName}</span>
                        <strong>{item.title}</strong>
                        <small>{item.owner.displayName} · {period(item)}{!item.dateConfirmed && item.startDate ? " · ориентировочно" : ""}</small>
                      </span>
                      <span className="work-card__state">
                        <b data-ball={item.ball}>{item.kind==="STANDALONE_ORDER" && item.orders[0] ? orderStatusLabelRu[item.orders[0].status] : PHASE_LABEL[item.phase]}</b>
                        <small>{period(item)}{!item.dateConfirmed && item.startDate ? " · ориентировочно" : ""}</small>
                      </span>
                      <span className="work-card__numbers">
                        <strong>{money(item.totalAmount)}</strong>
                        <small>{item.ordersCount} заявок · {item.tasksCount} задач</small>
                      </span>
                      {item.kind!=="STANDALONE_ESTIMATE" && <div className="cc-progress">
                        {item.kind==="PROJECT" ? <QueueSteps phase={item.phase}/> : <QueueSteps status={item.orders[0]?.status}/>}
                      </div>}
                      <span className="work-card__actions">
                        {item.orders.length === 1 && item.kind === "STANDALONE_ORDER" && quickAction(item.orders[0]) ? (
                          <button
                            type="button"
                            className="work-action work-action--accent"
                            disabled={busy === item.orders[0].id}
                            onClick={() => setConfirmOrder(item.orders[0])}
                          >
                            {quickAction(item.orders[0])?.label}
                          </button>
                        ) : null}
                        {item.kind === "PROJECT" && view !== "archive" ? (
                          <button
                            type="button"
                            className="work-action"
                            onClick={() => {
                              setProjectAction(item);
                              setProjectStatus(item.status as ProjectStatus);
                              setProjectArchiveNote("");
                            }}
                          >
                            Сменить статус
                          </button>
                        ) : null}
                        {item.kind === "STANDALONE_ESTIMATE" ? (
                          <button
                            type="button"
                            className="work-action work-action--danger-quiet"
                            disabled={busy === `delete:${item.id}`}
                            onClick={() => setDeleteEstimateItem(item)}
                          >
                            {busy === `delete:${item.id}` ? "Удаляем…" : "Удалить"}
                          </button>
                        ) : null}
                        {item.kind === "PROJECT" || item.kind === "STANDALONE_ORDER" ? (
                          <a
                            className="work-action"
                            href={item.kind === "PROJECT"
                              ? `/api/projects/${item.id}/estimate/checklist`
                              : `/api/orders/${item.id}/estimate/checklist`}
                            title="Скачать складской чек-лист в Word"
                          >
                            Чек-лист
                          </a>
                        ) : null}
                        <Link className="work-action work-action--dark" href={href}>Открыть</Link>
                        <button
                          type="button"
                          className="work-card__expand"
                          onClick={() => toggle(item)}
                          aria-expanded={isExpanded}
                          aria-controls={`work-preview-${item.key.replace(":", "-")}`}
                        >
                          <Icon name="chev" size={16}/><span>{isExpanded ? "Свернуть" : "Сводка"}</span>

                        </button>
                      </span>
                    </div>

                    {item.orders.length && item.kind==="PROJECT" && isExpanded ? (
                      <div
                        className="work-card__progress"
                        data-substeps={item.kind === "PROJECT" || undefined}
                        aria-label={item.kind === "PROJECT" ? "Связанные заявки проекта" : "Прогресс заявки"}
                      >
                        {item.kind === "PROJECT" ? (
                          <header className="work-linkedOrders__header">
                            <span className="work-linkedOrders__branch" aria-hidden="true">↳</span>
                            <span>
                              <strong>Заявки внутри проекта</strong>
                              <small>
                                {item.orders.length} {item.orders.length === 1 ? "заявка" : "заявки"} · складской прогресс
                              </small>
                            </span>
                          </header>
                        ) : null}
                        {item.orders.map((order, orderIndex) => (
                          <section
                            key={order.id}
                            className="work-progressRow"
                            data-substep={item.kind === "PROJECT" || undefined}
                            data-order-status={order.status}
                          >
                            <header className="work-progressRow__head">
                              <span>
                                <b>
                                  {`Заявка ${orderIndex + 1} из ${item.orders.length}`}
                                </b>
                                <strong>{order.title}</strong>
                                {item.kind === "PROJECT" ? (
                                  <em data-status={order.status}>{orderStatusLabelRu[order.status]}</em>
                                ) : null}
                              </span>
                              <span className="work-progressRow__meta">
                                <span>Готовность {dateRu(order.readyByDate)}</span>
                                <span>{money(order.totalAmount)}</span>
                                {quickAction(order) && item.kind === "PROJECT" ? (
                                  <button type="button" disabled={busy === order.id} onClick={() => setConfirmOrder(order)}>
                                    {quickAction(order)?.label}
                                  </button>
                                ) : null}
                                {item.kind === "PROJECT" ? (
                                  <Link href={withDetailReturn(`/orders/${order.id}`, "work", "/work")}>Открыть заявку</Link>
                                ) : null}
                              </span>
                            </header>
                            <QueueSteps status={order.status}/>
                            {view === "archive" && item.kind === "PROJECT" && (order.status === "CLOSED" || order.status === "CANCELLED") ? <ArchiveControls kind="order" id={order.id} /> : null}
                          </section>
                        ))}
                      </div>
                    ) : null}

                    <div
                      id={`work-preview-${item.key.replace(":", "-")}`}
                      className="work-card__reveal"
                      inert={!isExpanded} aria-hidden={!isExpanded}
                    >
                      <div className="work-card__clip">
                      <div className="work-card__revealInner">
                        {item.kind === "STANDALONE_ORDER" && item.orders[0] ? (
                          <div className="work-orderPreview">
                            <section className="work-orderPreview__main">
                              <header className="work-orderPreview__heading">
                                <div>
                                  <h3>Состав заявки</h3>
                                  <p>
                                    {item.orders[0].linesCount
                                      ? `${item.orders[0].linesCount} позиций`
                                      : "Позиции пока не добавлены"}
                                  </p>
                                </div>
                                <span>ID {item.orders[0].id.slice(0, 8)}</span>
                              </header>

                              {item.orders[0].lines.length ? (
                                <div className="work-orderLines">
                                  {item.orders[0].lines.map((line) => (
                                    <div key={line.id} className="work-orderLine">
                                      <span className="cc-row">{isExpanded && <QueuePhoto id={line.photoId}/>}{line.name}</span>
                                      <strong>× {lineQuantity(line)}</strong>
                                    </div>
                                  ))}
                                  {item.orders[0].linesCount > item.orders[0].lines.length ? (
                                    <div className="work-orderLines__more">
                                      Ещё {item.orders[0].linesCount - item.orders[0].lines.length} — в полной карточке
                                    </div>
                                  ) : null}
                                </div>
                              ) : (
                                <p className="work-orderPreview__empty">
                                  Откройте полную карточку, чтобы посмотреть или изменить состав.
                                </p>
                              )}
                            </section>

                            <aside className="work-orderPreview__aside">
                              <dl className="work-orderFacts">
                                <div>
                                  <dt>Готовность</dt>
                                  <dd>{dateRu(item.orders[0].readyByDate)}</dd>
                                </div>
                                <div>
                                  <dt>Период аренды</dt>
                                  <dd>{period(item)}</dd>
                                </div>
                                <div>
                                  <dt>Ответственный</dt>
                                  <dd>{item.owner.displayName}</dd>
                                </div>
                                <div>
                                  <dt>Источник</dt>
                                  <dd>{orderSourceLabel(item.orders[0].source)}</dd>
                                </div>
                              </dl>

                              {item.orders[0].services?.length ? <p>{item.orders[0].services.join(" · ")}</p> : null}
                              <QueueNote id={item.orders[0].id} note={item.orders[0].note} refresh={refresh}/>
                            </aside>
                          </div>
                        ) : item.kind === "PROJECT" ? (
                          <div className="work-projectPulse">
                            <span>Сейчас в работе</span>
                            <strong>{PHASE_LABEL[item.phase]}</strong>
                            <small>{item.ball === "CLIENT" ? "Мяч у клиента" : item.ball === "WOWSTORG" ? "Мяч у Wowstorg" : "Контроль команды"}</small>
                            {item.blockers ? <em>Есть блокер</em> : null}
                          </div>
                        ) : (
                          <div className="work-estimatePreview">
                            <section>
                              <span className="work-estimatePreview__eyebrow">Быстрая смета</span>
                              <h3>Расчёт готов к работе</h3>
                              <p>Независимая смета без проектной карточки, задач и блокеров.</p>
                            </section>
                            <dl>
                              <div>
                                <dt>Заказчик</dt>
                                <dd>{customerName}</dd>
                              </div>
                              <div>
                                <dt>Версия</dt>
                                <dd>{item.estimate ? `№${item.estimate.versionNumber}` : "Не создана"}</dd>
                              </div>
                              <div>
                                <dt>Сумма клиенту</dt>
                                <dd>{money(item.totalAmount)}</dd>
                              </div>
                            </dl>
                          </div>
                        )}

                        {item.kind === "PROJECT" ? (
                          previewBusy === item.id && !preview ? (
                            <div className="work-previewSkeleton" aria-label="Загрузка деталей проекта">
                              <span />
                              <span />
                              <span />
                            </div>
                          ) : preview ? (
                            <div className="work-projectPreview">
                              <nav className="work-projectPreview__nav" aria-label="Активные блоки проекта">
                                <span>Активные блоки</span>
                                <div>
                                  {(preview.widgets.length ? preview.widgets : [
                                    { type: "ESTIMATE", width: 12, sortOrder: 0 },
                                    { type: "ORDERS", width: 4, sortOrder: 1 },
                                  ]).map((widget) => (
                                    <Link key={widget.type} href={`${href}#${projectWidgetAnchor(widget.type)}`}>
                                      {PROJECT_WIDGET_BY_TYPE.get(widget.type)?.title ?? widget.type}
                                    </Link>
                                  ))}
                                </div>
                              </nav>
                              <div className="work-projectPreview__grid">
                                {(preview.widgets.length ? preview.widgets : [
                                  { type: "ESTIMATE", width: 12, sortOrder: 0 },
                                  { type: "ORDERS", width: 4, sortOrder: 1 },
                                ]).map((widget) => (
                                  <ProjectModulePreview
                                    key={widget.type}
                                    href={href}
                                    item={item}
                                    preview={preview}
                                    widget={widget}
                                  />
                                ))}
                              </div>
                            </div>
                          ) : null
                        ) : null}

                        <div className="work-revealActions">
                          {item.kind === "STANDALONE_ESTIMATE" ? (
                            <button
                              type="button"
                              className="work-action work-action--accent"
                              onClick={() => {
                                setConvertItem(item);
                                setConvertCustomer(item.customerFallback ?? "");
                              }}
                            >
                              Превратить в проект
                            </button>
                          ) : null}
                          <Link className="work-action work-action--dark" href={href}>
                            {item.kind === "STANDALONE_ESTIMATE" ? "Открыть смету" : "Открыть полную карточку"}
                          </Link>
                        </div>
                      </div>
                      </div>
                    </div>
                    {view === "archive" && (item.kind === "PROJECT" || item.kind === "STANDALONE_ORDER") ? <ArchiveControls kind={item.kind === "PROJECT" ? "project" : "order"} id={item.id} /> : null}
                  </article>
                );
                })}
                </section>
              ))}
            </div>
          ) : (
            <div className="work-empty"><strong>В этой выборке пока пусто</strong><span>Измените период или фильтр.</span></div>
          )}

          </div>
          <aside className="pr-queueLinks">
            <h2 className="pr-sub">Рабочее пространство</h2>
            <div className="pr-tiles">
              <Tile href="/projects" title="Проекты" icon="calendar"/>
              <Tile href="/warehouse/queue" title="Заявки" icon="bag"/>
              <Tile href="/proposals" title="Все КП" icon="doc"/>
              <Tile href="/contractors" title="Подрядчики" icon="spark"/>
            </div>
          </aside>
          </div>

          {createKind ? (
            <WorkCreateDialog kind={createKind} title={createTitle} onTitle={setCreateTitle} customerValid={!createCustomer.trim() ? createKind !== "project" : createCustomer.trim().length >= 2} busy={busy === "create"} error={createError} onSubmit={createWork} onClose={() => { if (!createFlight.current) setCreateKind(null); }} customerField={<div className="work-createDialog__field">
                  <label htmlFor="create-work-customer">{createKind === "project" ? "Заказчик" : "Заказчик, если известен"}</label>
                  <CustomerCombobox
                    id="create-work-customer"
                    required={createKind === "project"}
                    newCustomerHint={createKind === "project" ? "Нового заказчика создадим с этим названием." : "Сохраним название в черновике; заказчика можно связать позже."}
                    value={createCustomer}
                    onChange={setCreateCustomer}
                    customers={customers}
                    placeholder="Начните вводить название"
                  />
                </div>} />
          ) : null}

          {convertItem ? (
            <div className="work-modal" role="dialog" aria-modal="true" aria-labelledby="convert-modal-title">
              <button type="button" className="work-modal__backdrop" aria-label="Закрыть" onClick={() => setConvertItem(null)} />
              <form className="work-modal__panel" onSubmit={convertEstimate}>
                <span className="work-eyebrow">Без потери сметы и истории</span>
                <h2 id="convert-modal-title">Превратить в проект</h2>
                <p>Укажите заказчика. Если такого названия ещё нет, заказчик будет создан автоматически.</p>
                <div className="work-modalField">
                  <label htmlFor="convert-estimate-customer">Заказчик</label>
                  <CustomerCombobox
                    id="convert-estimate-customer"
                    autoFocus
                    required
                    value={convertCustomer}
                    onChange={setConvertCustomer}
                    customers={customers}
                    placeholder="Начните вводить название"
                  />
                </div>
                <div className="work-modal__actions">
                  <button type="button" onClick={() => setConvertItem(null)}>Отмена</button>
                  <button type="submit" className="work-primary" disabled={busy === `convert:${convertItem.id}` || !convertCustomer.trim()}>
                    {busy === `convert:${convertItem.id}` ? "Преобразуем…" : "Создать полноценный проект"}
                  </button>
                </div>
              </form>
            </div>
          ) : null}

          {deleteEstimateItem ? (
            <div className="work-modal" role="dialog" aria-modal="true" aria-labelledby="delete-estimate-modal-title">
              <button
                type="button"
                className="work-modal__backdrop"
                aria-label="Закрыть"
                disabled={busy === `delete:${deleteEstimateItem.id}`}
                onClick={() => setDeleteEstimateItem(null)}
              />
              <div className="work-modal__panel work-modal__panel--compact">
                <span className="work-eyebrow">Необратимое действие</span>
                <h2 id="delete-estimate-modal-title">Удалить смету?</h2>
                <strong className="work-modal__orderTitle">{deleteEstimateItem.title}</strong>
                <p>Смета, её разделы и строки будут удалены. Это действие нельзя отменить.</p>
                <div className="work-modal__actions">
                  <button
                    type="button"
                    disabled={busy === `delete:${deleteEstimateItem.id}`}
                    onClick={() => setDeleteEstimateItem(null)}
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    className="work-danger"
                    disabled={busy === `delete:${deleteEstimateItem.id}`}
                    onClick={() => void deleteEstimate()}
                  >
                    {busy === `delete:${deleteEstimateItem.id}` ? "Удаляем…" : "Удалить смету"}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {projectAction ? (
            <div className="work-modal" role="dialog" aria-modal="true" aria-labelledby="project-status-modal-title">
              <button type="button" className="work-modal__backdrop" aria-label="Закрыть" onClick={() => setProjectAction(null)} />
              <form className="work-modal__panel" onSubmit={updateProject}>
                <span className="work-eyebrow">Управление без перехода в карточку</span>
                <h2 id="project-status-modal-title">Статус проекта</h2>
                <strong className="work-modal__orderTitle">{projectAction.title}</strong>
                <label>
                  <span>Новый статус</span>
                  <select value={projectStatus} onChange={(event) => setProjectStatus(event.target.value as ProjectStatus)}>
                    {PROJECT_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>{PROJECT_STATUS_LABEL[status]}</option>
                    ))}
                  </select>
                </label>
                {projectStatus === "COMPLETED" || projectStatus === "CANCELLED" ? (
                  <>
                    <p className="work-modal__warning">
                      Терминальный статус сразу уберёт проект из активной очереди и перенесёт его в архив.
                      Если есть незавершённые заявки, система безопасно остановит действие.
                    </p>
                    <label>
                      <span>Комментарий к завершению</span>
                      <input
                        value={projectArchiveNote}
                        onChange={(event) => setProjectArchiveNote(event.target.value)}
                        placeholder="Итог, причина отмены или важная пометка"
                      />
                    </label>
                  </>
                ) : null}
                <div className="work-modal__actions">
                  <button type="button" onClick={() => setProjectAction(null)}>Отмена</button>
                  <button type="submit" className="work-primary" disabled={busy === `project:${projectAction.id}`}>
                    {busy === `project:${projectAction.id}` ? "Сохраняем…" : "Сохранить статус"}
                  </button>
                </div>
              </form>
            </div>
          ) : null}

          {confirmOrder && confirmAction ? (
            <div className="work-modal" role="dialog" aria-modal="true" aria-labelledby="quick-action-modal-title">
              <button type="button" className="work-modal__backdrop" aria-label="Закрыть" onClick={() => setConfirmOrder(null)} />
              <div className="work-modal__panel work-modal__panel--compact">
                <span className="work-eyebrow">Быстрое действие</span>
                <h2 id="quick-action-modal-title">{confirmAction.label}</h2>
                <p>{confirmAction.confirm}</p>
                <strong className="work-modal__orderTitle">{confirmOrder.title}</strong>
                <div className="work-modal__actions">
                  <button type="button" onClick={() => setConfirmOrder(null)}>Отмена</button>
                  <button
                    type="button"
                    className="work-primary"
                    disabled={busy === confirmOrder.id}
                    onClick={() => void runOrderAction(confirmOrder)}
                  >
                    {busy === confirmOrder.id ? "Выполняем…" : "Подтвердить"}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
