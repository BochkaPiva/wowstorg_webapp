"use client";

import { ArchiveControls } from "@/components/archive/ArchiveControls";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { Suspense } from "react";
import { Sheet } from "../_ui/Mobile";
import { Icon } from "../_ui/Playroom";
import { CustomerMark } from "../_ui/WorkEntityIcon";
import "./project-list.css";

import { AppShell } from "@/app/_ui/AppShell";
import { FilterSelect } from "@/app/_ui/FilterSelect";
import { SectionHeader } from "@/app/_ui/SectionHeader";
import { ProjectListSkeleton } from "@/app/_ui/Skeleton";
import {
  PROJECT_BALL_LABEL,
  PROJECT_STATUS_GROUP_LABEL,
  PROJECT_STATUS_LABEL,
} from "@/lib/project-ui-labels";
import { useAuth } from "@/app/providers";
import { withDetailReturn } from "@/lib/detail-return";
import { useJsonResource, useReadResource } from "@/lib/use-json-resource";
import {
  normalizeProjectWidgetTypes,
  PROJECT_WIDGET_REGISTRY,
  type ProjectWidgetType,
} from "@/lib/projects/project-widget-registry";
import type { ProjectBall, ProjectStatus } from "@prisma/client";
import type { ProjectWorkspaceWidgetInput } from "@/lib/projects/project-workspace";

type ProjectCard = {
  id: string;
  title: string;
  mode: "FULL" | "ESTIMATE_ONLY";
  leadCustomerName: string | null;
  status: ProjectStatus;
  ball: ProjectBall;
  archivedAt: string | null;
  archiveNote: string | null;
  eventStartDate: string | null;
  eventEndDate: string | null;
  eventDateConfirmed: boolean;
  updatedAt: string;
  createdAt: string;
  customer: { id: string; name: string; logoUrl?: string | null } | null;
  owner: { id: string; displayName: string };
  _count: { orders: number };
  finance: {
    revenueTotal: number;
    marginAfterTax: number;
    marginAfterTaxPct: number;
  };
};

const PROJECT_SORT_OPTIONS = [
  { value: "updated_desc", label: "Новые изменения" },
  { value: "updated_asc", label: "Старые изменения" },
  { value: "created_desc", label: "Новые проекты" },
  { value: "created_asc", label: "Старые проекты" },
  { value: "title_asc", label: "А → Я" },
] as const;

const PROJECT_BALL_FILTERS: Array<{ value: "all" | ProjectBall; label: string }> = [
  { value: "all", label: "Все мячи" },
  ...(Object.keys(PROJECT_BALL_LABEL) as ProjectBall[]).map((b) => ({
    value: b,
    label: PROJECT_BALL_LABEL[b],
  })),
];

type ProjectStageFilter = "all" | "preparation" | "execution" | "completion";

const PROJECT_STAGE_FILTERS: Array<{ value: ProjectStageFilter; label: string }> = [
  { value: "all", label: "Все этапы" },
  { value: "preparation", label: PROJECT_STATUS_GROUP_LABEL.preparation },
  { value: "execution", label: PROJECT_STATUS_GROUP_LABEL.execution },
  { value: "completion", label: PROJECT_STATUS_GROUP_LABEL.completion },
];

function buildProjectsListQuery(args: {
  tab: "active" | "archive";
  sort: string;
  q: string;
  stage: string;
  ball: string;
}): string {
  const p = new URLSearchParams();
  if (args.tab === "archive") p.set("archive", "1");
  if (args.sort && args.sort !== "updated_desc") p.set("sort", args.sort);
  const q = args.q.trim();
  if (q) p.set("q", q);
  if (args.stage !== "all") p.set("stage", args.stage);
  if (args.ball !== "all") p.set("ball", args.ball);
  return p.toString();
}

function buildProjectsPageQuery(args: {
  tab: "active" | "archive";
  sort: string;
  q: string;
  stage: string;
  ball: string;
}): string {
  const p = new URLSearchParams();
  if (args.tab === "archive") p.set("tab", "archive");
  if (args.sort && args.sort !== "updated_desc") p.set("sort", args.sort);
  const q = args.q.trim();
  if (q) p.set("q", q);
  if (args.stage !== "all") p.set("stage", args.stage);
  if (args.ball !== "all") p.set("ball", args.ball);
  return p.toString();
}

type CustomerOpt = { id: string; name: string };
const EMPTY_CUSTOMERS: CustomerOpt[] = [];
type ProjectUserOpt = { id: string; displayName: string };
type ProjectWorkspaceTemplateOpt = {
  id: string;
  name: string;
  widgets: ProjectWorkspaceWidgetInput[];
  updatedAt: string;
};

function tabFromSearchParams(sp: { get: (k: string) => string | null }): "active" | "archive" {
  const t = sp.get("tab");
  if (t === "archive" || sp.get("archive") === "1") return "archive";
  return "active";
}

function parseStageFilter(raw: string | null): ProjectStageFilter {
  if (raw === "preparation" || raw === "execution" || raw === "completion") return raw;
  return "all";
}

function parseBallFilter(raw: string | null): "all" | ProjectBall {
  if (!raw || raw === "all") return "all";
  if (raw in PROJECT_BALL_LABEL) return raw as ProjectBall;
  return "all";
}

function fmtDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatMoney(value: number): string {
  return `${Math.round(value).toLocaleString("ru-RU")} ₽`;
}

function projectDateLine(project: ProjectCard): string | null {
  if (!project.eventStartDate && !project.eventEndDate) return null;
  if (project.eventStartDate && project.eventEndDate && project.eventStartDate.slice(0, 10) !== project.eventEndDate.slice(0, 10)) {
    return `${fmtDate(project.eventStartDate)} — ${fmtDate(project.eventEndDate)}`;
  }
  return fmtDate(project.eventStartDate ?? project.eventEndDate ?? "");
}

function ProjectsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { state } = useAuth();
  const role = state.status === "authenticated" ? state.user.role : null;
  const forbidden = state.status === "authenticated" && role !== "WOWSTORG";

  const [tab, setTab] = React.useState<"active" | "archive">(() => tabFromSearchParams(searchParams));
  const returnTo = `${pathname}${searchParams.size ? `?${searchParams.toString()}` : ""}`;
  const detailSource = tab === "archive" ? "projects-archive" : "projects";

  const [filtersVisible, setFiltersVisible] = React.useState(false);
  const [sort, setSort] = React.useState(() => searchParams.get("sort") || "updated_desc");
  const [qInput, setQInput] = React.useState(() => searchParams.get("q") ?? "");
  const [qDebounced, setQDebounced] = React.useState(() => searchParams.get("q") ?? "");
  const [stageFilter, setStageFilter] = React.useState<ProjectStageFilter>(() =>
    parseStageFilter(searchParams.get("stage")),
  );
  const [ballFilter, setBallFilter] = React.useState<"all" | ProjectBall>(() => parseBallFilter(searchParams.get("ball")));
  const hasFilters = Boolean(qDebounced.trim()) || stageFilter !== "all" || ballFilter !== "all";

  React.useEffect(() => {
    const t = window.setTimeout(() => setQDebounced(qInput), 320);
    return () => window.clearTimeout(t);
  }, [qInput]);

  const filterSource = JSON.stringify([
    tabFromSearchParams(searchParams), searchParams.get("sort") || "updated_desc",
    (searchParams.get("q") ?? "").trim(), parseStageFilter(searchParams.get("stage")),
    parseBallFilter(searchParams.get("ball")),
  ]);
  const [appliedFilterSource, setAppliedFilterSource] = React.useState(filterSource);
  if (appliedFilterSource !== filterSource) {
    setAppliedFilterSource(filterSource);
    const ownScope = JSON.stringify([tab, sort, qDebounced.trim(), stageFilter, ballFilter]);
    // An acknowledgement of our URL must not erase text typed after the debounce.
    if (filterSource !== ownScope) {
      setTab(tabFromSearchParams(searchParams));
      setSort(searchParams.get("sort") || "updated_desc");
      setQInput(searchParams.get("q") ?? "");
      setQDebounced(searchParams.get("q") ?? "");
      setStageFilter(parseStageFilter(searchParams.get("stage")));
      setBallFilter(parseBallFilter(searchParams.get("ball")));
    }
  }

  const [projects, setProjects] = React.useState<ProjectCard[]>([]);
  const allowed = state.status === "authenticated" && role === "WOWSTORG";
  const ownerKey = allowed ? state.user.id : null;
  const qs = buildProjectsListQuery({ tab, sort, q: qDebounced, stage: stageFilter, ball: ballFilter });
  const projectsUrl = `/api/projects${qs ? `?${qs}` : ""}`;
  const readProjects = React.useCallback(async (signal?: AbortSignal): Promise<ProjectCard[]> => {
    let response: Response;
    try { response = await fetch(projectsUrl, { cache: "no-store", signal }); }
    catch { throw new Error("Сеть или сервер недоступны. Проверьте подключение и попробуйте снова."); }
    const data = (await response.json().catch(() => null)) as
      | { projects?: ProjectCard[]; error?: { message?: string } } | null;
    if (!response.ok) throw new Error(data?.error?.message ?? `Не удалось загрузить проекты (${response.status})`);
    return data?.projects ?? [];
  }, [projectsUrl]);
  const projectsRead = useReadResource(ownerKey ? JSON.stringify([ownerKey, projectsUrl]) : null, readProjects, "Не удалось загрузить проекты");
  const loading = projectsRead.loading;
  const listError = projectsRead.error;
  const loadProjects = projectsRead.refresh;
  const [projectsSource, setProjectsSource] = React.useState(projectsRead.data);
  if (projectsSource !== projectsRead.data) {
    setProjectsSource(projectsRead.data);
    setProjects(projectsRead.data ?? []);
  }
  const customersRead = useJsonResource<{ customers: CustomerOpt[] }>(allowed ? "/api/customers?all=true" : null, "Не удалось загрузить заказчиков");
  const customers = customersRead.data?.customers ?? EMPTY_CUSTOMERS;
  const [actions, setActions] = React.useState<ProjectCard | null>(null);
  const [archiveProject, setArchiveProject] = React.useState<ProjectCard | null>(null);
  const [archiveStatus, setArchiveStatus] = React.useState<"COMPLETED" | "CANCELLED">("COMPLETED");
  const [archiveNote, setArchiveNote] = React.useState("");
  const [projectActionBusyId, setProjectActionBusyId] = React.useState<string | null>(null);
  const [projectActionError, setProjectActionError] = React.useState<string | null>(null);
  const [createBusy, setCreateBusy] = React.useState(false);
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [customerId, setCustomerId] = React.useState("");
  const [customerInput, setCustomerInput] = React.useState("");
  const [customerDropdownOpen, setCustomerDropdownOpen] = React.useState(false);
  const customerInputRef = React.useRef<HTMLDivElement | null>(null);
  const [projectUsers, setProjectUsers] = React.useState<ProjectUserOpt[]>([]);
  const [currentProjectUserId, setCurrentProjectUserId] = React.useState("");
  const [ownerUserId, setOwnerUserId] = React.useState("");
  const [memberUserIds, setMemberUserIds] = React.useState<string[]>([]);
  const [workspaceTemplates, setWorkspaceTemplates] = React.useState<ProjectWorkspaceTemplateOpt[]>([]);
  const [selectedWorkspaceTemplateId, setSelectedWorkspaceTemplateId] = React.useState("");
  const [selectedWidgetTypes, setSelectedWidgetTypes] = React.useState<ProjectWidgetType[]>(() =>
    normalizeProjectWidgetTypes(),
  );

  const customerInputTrim = customerInput.trim();
  const customerFiltered = React.useMemo(() => {
    if (!customerInputTrim) return customers.slice(0, 12);
    const q = customerInputTrim.toLocaleLowerCase("ru");
    return customers.filter((c) => c.name.toLocaleLowerCase("ru").includes(q)).slice(0, 12);
  }, [customers, customerInputTrim]);
  const matchedCustomer = React.useMemo(
    () =>
      customerInputTrim
        ? customers.find((c) => c.name.localeCompare(customerInputTrim, undefined, { sensitivity: "accent" }) === 0)
        : null,
    [customers, customerInputTrim],
  );

  React.useEffect(() => {
    if (state.status !== "authenticated" || role !== "WOWSTORG") return;
    const pageQs = buildProjectsPageQuery({
      tab,
      sort,
      q: qDebounced,
      stage: stageFilter,
      ball: ballFilter,
    });
    router.replace(pageQs ? `${pathname}?${pageQs}` : pathname, { scroll: false });
  }, [state.status, role, tab, sort, qDebounced, stageFilter, ballFilter, pathname, router]);

  React.useEffect(() => {
    if (state.status !== "authenticated" || role !== "WOWSTORG") return;
    fetch("/api/projects/meta", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as
          | { users?: ProjectUserOpt[]; currentUserId?: string; templates?: ProjectWorkspaceTemplateOpt[] }
          | null;
        if (!response.ok) return;
        const users = data?.users ?? [];
        const currentUserId = data?.currentUserId ?? "";
        setProjectUsers(users);
        setCurrentProjectUserId(currentUserId);
        setWorkspaceTemplates(data?.templates ?? []);
        setOwnerUserId((current) => current || currentUserId || users[0]?.id || "");
        setMemberUserIds((current) =>
          current.length > 0 ? current : currentUserId ? [currentUserId] : users[0]?.id ? [users[0].id] : [],
        );
      })
      .catch(() => setProjectUsers([]));
  }, [state.status, role]);

  React.useEffect(() => {
    if (!customerDropdownOpen) return;
    function dismissOutside(event: Event) {
      if (customerInputRef.current && !event.composedPath().includes(customerInputRef.current)) setCustomerDropdownOpen(false);
    }
    document.addEventListener("pointerdown", dismissOutside, true);
    document.addEventListener("focusin", dismissOutside, true);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside, true);
      document.removeEventListener("focusin", dismissOutside, true);
    };
  }, [customerDropdownOpen]);

  function openCreateModal() {
    setCustomerDropdownOpen(false);
    setCreateError(null);
    const initialOwner = ownerUserId || currentProjectUserId || projectUsers[0]?.id || "";
    if (initialOwner) {
      setOwnerUserId(initialOwner);
      setMemberUserIds((current) => Array.from(new Set([initialOwner, ...current])));
    }
    setCreateModalOpen(true);
  }

  function closeCreateModal() {
    setCustomerDropdownOpen(false);
    setCreateModalOpen(false);
  }

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !customerInputTrim || !ownerUserId) return;
    setCreateError(null);
    setCreateBusy(true);
    try {
      const match =
        matchedCustomer ??
        customers.find((c) => c.id === customerId);
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          ...(match ? { customerId: match.id } : { customerName: customerInputTrim }),
          ownerUserId,
          memberUserIds: Array.from(new Set([ownerUserId, ...memberUserIds])),
          ...(selectedWorkspaceTemplateId
            ? { workspaceTemplateId: selectedWorkspaceTemplateId }
            : { widgetTypes: selectedWidgetTypes }),
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.project?.id) {
        setTitle("");
        setCustomerId("");
        setCustomerInput("");
        const defaultOwner = currentProjectUserId || projectUsers[0]?.id || "";
        setOwnerUserId(defaultOwner);
        setMemberUserIds(defaultOwner ? [defaultOwner] : []);
        setSelectedWidgetTypes(normalizeProjectWidgetTypes());
        setSelectedWorkspaceTemplateId("");
        closeCreateModal();
        router.push(withDetailReturn(`/projects/${data.project.id}`, "projects", returnTo));
        return;
      }
      setCreateError(data?.error?.message ?? `Не удалось создать проект (${res.status})`);
    } catch {
      setCreateError("Сеть или сервер недоступны. Попробуйте ещё раз.");
    } finally {
      setCreateBusy(false);
    }
  }

  function toggleProjectMember(userId: string) {
    if (userId === ownerUserId) return;
    setMemberUserIds((current) =>
      current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId],
    );
  }

  function toggleProjectWidget(type: ProjectWidgetType) {
    const definition = PROJECT_WIDGET_REGISTRY.find((item) => item.type === type);
    if (definition?.mandatory) return;
    setSelectedWorkspaceTemplateId("");
    setSelectedWidgetTypes((current) =>
      normalizeProjectWidgetTypes(
        current.includes(type) ? current.filter((item) => item !== type) : [...current, type],
      ),
    );
  }

  function selectWorkspaceTemplate(template: ProjectWorkspaceTemplateOpt | null) {
    setSelectedWorkspaceTemplateId(template?.id ?? "");
    setSelectedWidgetTypes(
      template
        ? normalizeProjectWidgetTypes(template.widgets.filter((widget) => widget.isVisible).map((widget) => widget.type))
        : normalizeProjectWidgetTypes(),
    );
  }

  function openArchiveModal(project: ProjectCard) {
    setProjectActionError(null);
    setArchiveProject(project);
    setArchiveStatus(project.status === "CANCELLED" ? "CANCELLED" : "COMPLETED");
    setArchiveNote(project.archiveNote ?? "");
  }

  function closeArchiveModal() {
    if (projectActionBusyId) return;
    setArchiveProject(null);
    setArchiveNote("");
    setProjectActionError(null);
  }

  async function archiveSelectedProject() {
    if (!archiveProject) return;
    const project = archiveProject;
    setProjectActionBusyId(project.id);
    setProjectActionError(null);
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: archiveStatus,
          archive: true,
          archiveNote: archiveNote.trim() || null,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) throw new Error(data?.error?.message ?? `Ошибка ${response.status}`);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      setArchiveProject(null);
      setArchiveNote("");
    } catch (error) {
      setProjectActionError(error instanceof Error ? error.message : "Не удалось закрыть проект");
    } finally {
      setProjectActionBusyId(null);
    }
  }

  return (
    <AppShell title="Проекты">
      {forbidden ? (
        <div className="text-sm text-zinc-600">Этот раздел доступен только Wowstorg (склад).</div>
      ) : (
        <div className="space-y-5">
          <SectionHeader title="Проекты" mascot="projects" actions={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="rounded-lg border border-yellow-400 bg-yellow-400 px-4 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-yellow-300"
                >
                  Создать проект
                </button>
              </div>
            } tabs={
                <div
                  className="inline-flex shrink-0 items-center rounded-lg border border-zinc-200 bg-zinc-50 p-1"
                  role="group"
                  aria-label="Область проектов"
                >
                  <button
                    type="button"
                    aria-pressed={tab === "active"}
                    onClick={() => {
                      setTab("active");
                      setSort("updated_desc");
                    }}
                    className={[
                      "rounded-md px-4 py-2.5 text-sm font-black transition-colors",
                      tab === "active"
                        ? "bg-violet-100 text-violet-800"
                        : "text-zinc-700 hover:bg-white/80 hover:text-zinc-950",
                    ].join(" ")}
                  >
                    Активные
                  </button>
                  <button
                    type="button"
                    aria-pressed={tab === "archive"}
                    onClick={() => {
                      setTab("archive");
                      setSort("updated_desc");
                    }}
                    className={[
                      "rounded-md px-4 py-2.5 text-sm font-black transition-colors",
                      tab === "archive"
                        ? "bg-violet-100 text-violet-800"
                        : "text-zinc-700 hover:bg-white/80 hover:text-zinc-950",
                    ].join(" ")}
                  >
                    Архив
                  </button>
                </div>
            }>
            <div>
              <div className="pr-projectFilters" data-open={filtersVisible}>
                <input
                  type="search"
                  value={qInput}
                  onChange={(e) => setQInput(e.target.value)}
                  placeholder="Найти проект"
                  className="h-11 rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-violet-700 focus:ring-2 focus:ring-violet-100"
                  aria-label="Найти проект"
                />
                <button className="pr-filterToggle" type="button" aria-expanded={filtersVisible} onClick={()=>setFiltersVisible(!filtersVisible)}>
                  Фильтры{stageFilter!=="all" || ballFilter!=="all" || sort!=="updated_desc" ? " •" : ""}
                </button>
                <FilterSelect value={sort} onChange={setSort} label="Сортировка" options={PROJECT_SORT_OPTIONS} />
                <FilterSelect value={stageFilter} onChange={(value) => setStageFilter(parseStageFilter(value))} label="Статус" options={PROJECT_STAGE_FILTERS} />
                <FilterSelect value={ballFilter} onChange={(value) => setBallFilter(parseBallFilter(value))} label="Мяч" options={PROJECT_BALL_FILTERS} />
              </div>
            </div>
          </SectionHeader>

          {listError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <div className="font-semibold">Не удалось загрузить список</div>
              <p className="mt-1 text-red-800">{listError}</p>
              <button type="button" onClick={() => void loadProjects()} className="mt-2 font-bold underline">Повторить</button>
            </div>
          ) : null}

          {projectActionError ? (
            <div className="flex items-center justify-between gap-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <span>{projectActionError}</span>
              <button type="button" className="font-bold underline" onClick={() => setProjectActionError(null)}>
                Закрыть
              </button>
            </div>
          ) : null}

          {loading ? (
            <ProjectListSkeleton />
          ) : !listError && projects.length === 0 ? (
            <div className="ui-list-empty">
              <strong>{hasFilters ? "Проекты не найдены" : tab === "archive" ? "В архиве пока нет проектов" : "Пока нет активных проектов"}</strong>
              {hasFilters ? (
                <button type="button" onClick={() => {
                  setQInput("");
                  setQDebounced("");
                  setStageFilter("all");
                  setBallFilter("all");
                }}>Сбросить фильтры</button>
              ) : tab === "active" ? <button type="button" onClick={openCreateModal}>Создать проект</button> : null}
            </div>
          ) : !listError ? (
            <ul className="project-list">
              {projects.map(p => {
                const date = projectDateLine(p);
                const client = p.customer?.name ?? p.leadCustomerName;
                return (
                  <li key={p.id} className="project-row">
                    <Link href={withDetailReturn(`/projects/${p.id}`, detailSource, returnTo)} className="project-link">
                      <div className="project-who">
                        <span className="project-mark"><CustomerMark kind="PROJECT" logoUrl={p.customer?.logoUrl}/></span>
                        <div><h2>{p.title}</h2><span>{client || "Заказчик не указан"} · {p.owner.displayName}</span></div>
                      </div>
                      <div className="project-dates">
                        <strong><Icon name="calendar" size={16}/>{date ?? "Дата не назначена"}</strong>
                        <span>{date && !p.eventDateConfirmed ? "Предварительно · " : ""}Заявок {p._count.orders}</span>
                      </div>
                      <div className="project-state">
                        <strong>{PROJECT_STATUS_LABEL[p.status]}</strong>
                        <span>{tab === "active" ? PROJECT_BALL_LABEL[p.ball] : "Обновлён " + fmtDate(p.updatedAt)}</span>
                      </div>
                      <div className="project-sums">
                        <strong>Выручка {formatMoney(p.finance.revenueTotal)}</strong>
                        <span data-loss={p.finance.marginAfterTax<0}>Прибыль {formatMoney(p.finance.marginAfterTax)} · {Math.round(p.finance.marginAfterTaxPct).toLocaleString("ru-RU")}%</span>
                      </div>
                    </Link>
                    {tab === "active" ? <button type="button" className="project-menu" aria-label={"Действия · " + p.title} onClick={()=>setActions(p)}><Icon name="more"/></button> :
                      <div className="project-archive">{p.archiveNote?.trim() && <p>{p.archiveNote}</p>}<ArchiveControls kind="project" id={p.id}/></div>}
                  </li>
                );
              })}
            </ul>
          ) : null}

          {actions && <Sheet centered title="Действия с проектом" onClose={()=>setActions(null)}>
            <div className="project-actions">
              <h3>{actions.title}</h3><small>Обновлён {fmtDate(actions.updatedAt)}</small>
              <Link href={withDetailReturn("/projects/"+actions.id,detailSource,returnTo)}><Icon name="grid"/>Открыть проект</Link>
              <a href={"/api/projects/"+actions.id+"/estimate/checklist"}><Icon name="doc"/>Скачать чек-лист склада</a>
              <button onClick={()=>{setActions(null);openArchiveModal(actions)}}><Icon name="check"/>Завершить или отменить</button>
            </div>
          </Sheet>}

          {archiveProject && <Sheet centered title="Закрыть проект" onClose={closeArchiveModal} beforeClose={()=>!projectActionBusyId}>
            <div className="project-actions">
              <h3>{archiveProject.title}</h3>
              <p>Перед переносом в архив проверим связанные заявки.</p>
              <fieldset disabled={Boolean(projectActionBusyId)}>
                <legend className="sr-only">Итог проекта</legend>
                <label><input type="radio" name="outcome" checked={archiveStatus==="COMPLETED"} onChange={()=>setArchiveStatus("COMPLETED")}/>Завершён</label>
                <label><input type="radio" name="outcome" checked={archiveStatus==="CANCELLED"} onChange={()=>setArchiveStatus("CANCELLED")}/>Отменён</label>
              </fieldset>
              <label>Комментарий к архиву
                <textarea rows={3} maxLength={2000} placeholder="Необязательно" value={archiveNote} onChange={e=>setArchiveNote(e.target.value)}/>
              </label>
              {projectActionError && <p role="alert">{projectActionError}</p>}
              <button className="pr-primary" disabled={Boolean(projectActionBusyId)} onClick={()=>void archiveSelectedProject()}>
                {projectActionBusyId?"Проверяем…":archiveStatus==="COMPLETED"?"Завершить и в архив":"Отменить и в архив"}
              </button>
            </div>
          </Sheet>}

          {createModalOpen && <Sheet centered title="Новый проект" onClose={closeCreateModal} beforeClose={()=>!createBusy}>
            <form className="project-new" onSubmit={createProject}>
                <div>
                  <section aria-labelledby="project-basics-title">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 id="project-basics-title" className="text-base font-black text-zinc-950">Мероприятие</h3>
                      <span className="text-xs font-semibold text-zinc-400">01</span>
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-bold text-zinc-600">Название проекта</span>
                        <input
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          className="h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-sm font-bold text-zinc-950 outline-none transition-colors duration-200 placeholder:text-zinc-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                          maxLength={300}
                          placeholder="Например, презентация нового продукта"
                          required
                        />
                      </label>

                      <div className="relative" ref={customerInputRef} onKeyDown={(event) => {
                        if (event.key !== "Escape" || !customerDropdownOpen) return;
                        event.preventDefault();
                        event.stopPropagation();
                        event.currentTarget.querySelector("input")?.focus({ preventScroll: true });
                        setCustomerDropdownOpen(false);
                      }}>
                        <label htmlFor="project-customer" className="mb-1.5 block text-xs font-bold text-zinc-600">Заказчик</label>
                    <input
                      id="project-customer"
                      value={customerInput}
                      onChange={(e) => {
                        const value = e.target.value;
                        setCustomerInput(value);
                        const trimmed = value.trim();
                        const match =
                          trimmed &&
                          customers.find((c) => c.name.localeCompare(trimmed, undefined, { sensitivity: "accent" }) === 0);
                        setCustomerId(match ? match.id : "");
                        setCustomerDropdownOpen(true);
                      }}
                      onFocus={() => setCustomerDropdownOpen(true)}
                      aria-expanded={customerDropdownOpen}
                      aria-haspopup="listbox"
                      className="h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-sm font-bold text-zinc-950 outline-none transition-colors duration-200 placeholder:text-zinc-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                      placeholder="Выберите или введите нового"
                      autoComplete="off"
                      required
                    />
                    {customerDropdownOpen ? (
                      <div className="ui-popover absolute left-0 right-0 top-[calc(100%+8px)] z-20 max-h-60 overflow-y-auto" role="listbox" aria-label="Заказчики">
                        {customerFiltered.length === 0 ? (
                          <div className="px-4 py-3 text-sm font-medium text-zinc-500">
                            {customerInputTrim ? "Новый заказчик будет создан вместе с проектом" : "Список пуст"}
                          </div>
                        ) : (
                          customerFiltered.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              className="ui-popover-item"
                              role="option"
                              aria-selected={c.id === customerId}
                              onClick={() => {
                                customerInputRef.current?.querySelector("input")?.focus({ preventScroll: true });
                                setCustomerInput(c.name);
                                setCustomerId(c.id);
                                setCustomerDropdownOpen(false);
                              }}
                            >
                              {c.name}
                            </button>
                          ))
                        )}
                      </div>
                    ) : null}
                  </div>
                    </div>
                  </section>

                  <section aria-labelledby="project-team-title" className="mt-7 border-t border-zinc-200 pt-6">
                    <div className="flex items-baseline justify-between gap-3">
                      <div>
                        <h3 id="project-team-title" className="text-base font-black text-zinc-950">Команда</h3>
                        <p className="mt-1 text-sm text-zinc-500">Ответственный ведёт проект, участники получают к нему быстрый доступ.</p>
                      </div>
                      <span className="text-xs font-semibold text-zinc-400">02</span>
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <label className="block rounded-xl border border-zinc-200 bg-white p-3">
                        <span className="block text-[11px] font-black uppercase tracking-[0.14em] text-violet-700">Ответственный</span>
                        <select
                          value={ownerUserId}
                          onChange={(event) => {
                            const nextOwner = event.target.value;
                            setOwnerUserId(nextOwner);
                            setMemberUserIds((current) => Array.from(new Set([nextOwner, ...current])));
                          }}
                          className="mt-2 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-bold text-zinc-950 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                          required
                        >
                          {projectUsers.map((user) => <option key={user.id} value={user.id}>{user.displayName}</option>)}
                        </select>
                      </label>
                      <fieldset className="rounded-xl border border-zinc-200 bg-white p-3">
                        <legend className="px-1 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Участники</legend>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {projectUsers.map((user) => {
                            const selected = user.id === ownerUserId || memberUserIds.includes(user.id);
                            return (
                              <button
                                key={user.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => toggleProjectMember(user.id)}
                                className={`rounded-full border px-3 py-2 text-xs font-bold transition-colors duration-150 ${selected ? "border-violet-300 bg-violet-50 text-violet-800" : "border-zinc-200 bg-white text-zinc-500 hover:border-zinc-400"}`}
                              >
                                <span className="mr-1.5" aria-hidden="true">{selected ? "✓" : "+"}</span>{user.displayName}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                  </section>

                  <section aria-labelledby="project-modules-title" className="mt-7 border-t border-zinc-200 pt-6">
                    <div className="flex items-baseline justify-between gap-3">
                      <div>
                        <h3 id="project-modules-title" className="text-base font-black text-zinc-950">Рабочие блоки</h3>
                        <p className="mt-1 text-sm text-zinc-500">Оставьте только то, чем будете пользоваться в этом проекте.</p>
                      </div>
                      <span className="text-xs font-semibold text-zinc-400">03</span>
                    </div>
                    <div className="mt-3 rounded-xl border border-zinc-200 bg-white p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-black text-zinc-950">Быстрый старт</div>
                          <p className="mt-0.5 text-xs text-zinc-500">Шаблон переносит только порядок и размеры блоков — без данных проектов.</p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => selectWorkspaceTemplate(null)}
                            aria-pressed={!selectedWorkspaceTemplateId}
                            className={`min-h-9 rounded-lg border px-3 text-xs font-bold transition-colors ${!selectedWorkspaceTemplateId ? "border-zinc-950 bg-zinc-950 text-white" : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"}`}
                          >
                            Стандарт
                          </button>
                          {workspaceTemplates.map((template) => (
                            <button
                              key={template.id}
                              type="button"
                              onClick={() => selectWorkspaceTemplate(template)}
                              aria-pressed={selectedWorkspaceTemplateId === template.id}
                              className={`min-h-9 rounded-lg border px-3 text-xs font-bold transition-colors ${selectedWorkspaceTemplateId === template.id ? "border-violet-700 bg-violet-700 text-white" : "border-violet-200 bg-violet-50 text-violet-800 hover:border-violet-400"}`}
                            >
                              {template.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {PROJECT_WIDGET_REGISTRY.map((widget, index) => {
                        const selected = selectedWidgetTypes.includes(widget.type);
                        return (
                          <button
                            key={widget.type}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleProjectWidget(widget.type)}
                            className={`group min-h-32 rounded-xl border p-4 text-left transition-colors duration-200 ${selected ? "border-violet-300 bg-white text-zinc-950" : "border-zinc-200 bg-[#efeee9] text-zinc-500 hover:border-zinc-400"}`}
                          >
                            <span className="flex items-center justify-between gap-3">
                              <span className="text-[10px] font-black uppercase tracking-[0.16em] text-zinc-400">{String(index + 1).padStart(2, "0")} · {widget.eyebrow}</span>
                              <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-black ${selected ? "bg-violet-700 text-white" : "border border-zinc-300 bg-white text-zinc-400"}`}>{selected ? "✓" : "+"}</span>
                            </span>
                            <span className="mt-4 block text-sm font-black">{widget.title}</span>
                            <span className="mt-1 block text-xs leading-5 opacity-75">{widget.description}</span>
                            {widget.mandatory ? <span className="mt-3 block text-[10px] font-black uppercase tracking-[0.12em] text-violet-700">Всегда в проекте</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {createError ? <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">{createError}</div> : null}
                </div>

                <div className="project-submit">
                  <p className="text-xs font-semibold text-zinc-500">{selectedWidgetTypes.length} {selectedWidgetTypes.length === 1 ? "блок" : selectedWidgetTypes.length < 5 ? "блока" : "блоков"} · {new Set([ownerUserId, ...memberUserIds].filter(Boolean)).size} в команде</p>
                  <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeCreateModal}
                    className="rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm font-black text-zinc-700 transition-colors duration-200 hover:border-zinc-500"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={createBusy || !title.trim() || !customerInputTrim || !ownerUserId}
                    className="rounded-xl bg-zinc-950 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-violet-700 disabled:cursor-wait disabled:opacity-50"
                  >
                    {createBusy ? "Создаю..." : "Создать проект"}
                  </button>
                  </div>
                </div>
            </form>
          </Sheet>}
        </div>
      )}
    </AppShell>
  );
}

function ProjectsPageFallback() {
  return (
    <AppShell title="Проекты">
      <ProjectListSkeleton />
    </AppShell>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<ProjectsPageFallback />}>
      <ProjectsContent />
    </Suspense>
  );
}
