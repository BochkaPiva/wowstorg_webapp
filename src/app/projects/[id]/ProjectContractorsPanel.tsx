"use client";
import React from "react";
import Link from "next/link";
import { ProjectModuleContentSkeleton } from "./ProjectModuleBoundary";
import Image from "next/image";
import { Sheet } from "@/app/_ui/Mobile";
import { FilterSelect } from "@/app/_ui/FilterSelect";
import { catalogRequest, type ContractorCard, type ContractorDetail } from "@/app/contractors/catalog-ui";
import { ProjectContractorFieldsSchema, groupProjectContractors, PROJECT_CONTRACTOR_STATUSES, PROJECT_CONTRACTOR_STATUS_LABEL, CONTRACTOR_COMMUNICATION_LABEL, type ProjectContractorFields, type ProjectContractorRow, type ProjectContractorsPayload } from "@/lib/projects/project-contractors";
import { ContractorCommunication, communicationDate } from "./ContractorCommunication";
import { ContextPopover } from "@/app/_ui/ContextPopover";
import styles from "./project-contractors.module.css";

const blank: ProjectContractorFields = { name: "", responsibility: "", categoryNames: [], contactName: null, phone: null, email: null, status: "PENDING", scheduleSlotId: null, arrivalNote: null, internalNotes: null };
export function fieldsOf(row: ProjectContractorRow): ProjectContractorFields {
  return Object.fromEntries(Object.keys(blank).map((key) => [key, row[key as keyof ProjectContractorFields]])) as ProjectContractorFields;
}
function Portrait({src, name}: {src: string | null; name:string}) {
  const [failed, setFailed] = React.useState(false);
  return <span className={styles.photo}>
    {src && !failed ? <Image alt={name} src={src} width={44} height={44} unoptimized onError={()=>setFailed(true)}/> :
      <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 6 0 0 1 15 0"/>
      </svg>}
  </span>;
}

const statusOptions = PROJECT_CONTRACTOR_STATUSES.map(value=>({value,label:PROJECT_CONTRACTOR_STATUS_LABEL[value]}));
const steps = ["Участие","Контакты","На площадке"];
const canClose = () => window.dispatchEvent(new Event("project-contractors:close", { cancelable: true }));

export function RosterForm({ initial, slots, submit, cancel, label, reload, adding = false, startAt = 0 }: {
  initial: ProjectContractorFields; slots: ProjectContractorsPayload["scheduleSlots"];
  submit: (fields: ProjectContractorFields) => Promise<void>; cancel: () => void; label: string; reload?: () => Promise<void>;
  adding?: boolean; startAt?: number;
}) {
  const [step, setStep] = React.useState(startAt);
  const [draft, setDraft] = React.useState(initial);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [categories, setCategories] = React.useState((initial.categoryNames ?? []).join(", "));
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const form = React.useRef<HTMLFormElement>(null);
  React.useEffect(() => {
    if (!dirty && !busy) return;
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty, busy]);
  React.useEffect(() => {
    const close = (event: Event) => { if (busy || (dirty && !window.confirm("Закрыть форму без сохранения изменений?"))) event.preventDefault(); };
    window.addEventListener("project-contractors:close", close);
    return () => window.removeEventListener("project-contractors:close", close);
  }, [dirty, busy]);
  const text = (key: "name" | "responsibility" | "contactName" | "phone" | "email" | "arrivalNote" | "internalNotes", title: string, multiline = false, max = 200) => (
    <label>{title}{multiline
      ? <textarea aria-label={title} rows={2} maxLength={max} value={draft[key] ?? ""} disabled={busy} required={key === "responsibility"} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
      : <input aria-label={title} type={key === "email" ? "email" : key === "phone" ? "tel" : "text"} maxLength={max} value={draft[key] ?? ""} disabled={busy} required={key === "name"} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />}</label>
  );
  function go(to: number) {
    if (busy || (to > step && !form.current?.reportValidity())) return;
    setError(null);
    setStep(to);
    const scroller = form.current?.closest(".pr-sheet-content");
    if (scroller) scroller.scrollTop = 0;
  }
  return <form className={styles.form} ref={form} aria-label={label} onSubmit={async (event) => {
    event.preventDefault();
    if (busy) return;
    const result = ProjectContractorFieldsSchema.safeParse(draft);
    if (!result.success) {
      const field = result.error.issues[0]?.path[0];
      setStep(field === "email" ? 1 : 0);
      setError(field === "email" ? "Проверьте адрес электронной почты." : field === "categoryNames"
        ? "Укажите до 12 категорий, до 80 символов в каждой." : "Укажите имя и обязанности подрядчика.");
      return;
    }
    setBusy(true); setError(null);
    try { await submit(result.data); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Не удалось сохранить"); }
    finally { setBusy(false); }
  }}>
    <div role="group" aria-label="Данные подрядчика" className={styles.steps}>
      {steps.map((title,i)=><button type="button" key={title} aria-current={step===i ? "step" : undefined} onClick={()=>go(i)} disabled={busy}>{title}</button>)}
    </div>
    <div className={styles.fields} key={step}>
      {step===0 && <>
        {text("name","Подрядчик")}
        {text("responsibility","За что отвечает",true,3000)}
        <label>Статус<select aria-label="Статус" value={draft.status} disabled={busy} onChange={(event) => setDraft({ ...draft, status: event.target.value as ProjectContractorFields["status"] })}>
          {statusOptions.map(({value,label})=><option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Категории<input aria-label="Категории" value={categories} disabled={busy} maxLength={970} placeholder="Например, Свет, Звук" onChange={(event) => {
          setCategories(event.target.value);
          setDraft({ ...draft, categoryNames: event.target.value.split(",").map((name) => name.trim()).filter(Boolean) });
        }}/><small>Через запятую. Первая категория задаёт группу.</small></label>
      </>}
      {step===1 && <>
        {text("contactName","Контактное лицо")}
        {text("phone","Телефон",false,80)}
        {text("email","Email")}
      </>}
      {step===2 && <>
        <label>Пункт тайминга<select aria-label="Пункт тайминга" value={draft.scheduleSlotId ?? ""} disabled={busy || (!slots.length && !draft.scheduleSlotId)} onChange={(event) => setDraft({ ...draft, scheduleSlotId: event.target.value || null })}>
          <option value="">Без привязки</option>{draft.scheduleSlotId && !slots.some((slot) => slot.id === draft.scheduleSlotId) ? <option value={draft.scheduleSlotId}>Пункт удалён — выберите другой</option> : null}
          {slots.map((slot) => <option value={slot.id} key={slot.id}>{slot.label}</option>)}
        </select>{!slots.length ? <small>Здесь появятся сохранённые пункты тайминга.</small> : null}</label>
        {text("arrivalNote","Когда и куда прибыть",true,1000)}
        {text("internalNotes","Договорённости для команды",true,5000)}
      </>}
    </div>
    {error ? <div className={styles.error} role="alert">{error}{reload ? <button type="button" className={styles.quiet} disabled={busy} onClick={() => void reload()}>Обновить список</button> : null}</div> : null}
    <div className={styles.formActions}>
      <button type="button" className={styles.quiet} disabled={busy} onClick={() => {
        if (adding && step>0) go(step-1);
        else if (!dirty || window.confirm("Закрыть без сохранения изменений?")) cancel();
      }}>{adding ? "Назад" : "Отмена"}</button>
      <button type="submit" className={adding && step<2 ? styles.secondary : styles.primary} disabled={busy}>{busy ? "Сохраняем…" : "Сохранить"}</button>
      {adding && step<2 && <button className={styles.primary} type="button" disabled={busy} onClick={()=>go(step+1)}>Дальше</button>}
    </div>
  </form>;
}
function Assignment({ row, slots, readOnly, refresh, projectId, boardEnabled, scheduleEnabled }: { row: ProjectContractorRow; slots: ProjectContractorsPayload["scheduleSlots"]; readOnly: boolean; refresh: () => Promise<void>; projectId: string; boardEnabled: boolean; scheduleEnabled: boolean }) {
  const [editing, setEditing] = React.useState(false);
  const [editSnapshot, setEditSnapshot] = React.useState(row);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [removing, setRemoving] = React.useState(false);
  const [journalOpen, setJournalOpen] = React.useState(false);
  const [actionsOpen, setActionsOpen] = React.useState(false);
  const [actionsAnchor, setActionsAnchor] = React.useState<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    const opened = (event: Event) => { if ((event as CustomEvent<string>).detail !== row.id) setEditing(false); };
    window.addEventListener("project-contractors:editor-open", opened);
    return () => window.removeEventListener("project-contractors:editor-open", opened);
  }, [row.id]);
  function edit() {
    if (!canClose()) return;
    setActionsOpen(false);
    window.dispatchEvent(new CustomEvent("project-contractors:editor-open", { detail: row.id }));
    setEditSnapshot(row);
    setEditing(true);
  }
  const changeStatus = async (status: ProjectContractorFields["status"]) => {
    if (busy) return;
    if (status === "CANCELLED" && !window.dispatchEvent(new Event("project-contractors:close", { cancelable: true }))) return;
    setBusy(true); setError(null);
    try {
      await catalogRequest(`/api/projects/${projectId}/contractors/${row.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fieldsOf(row), status, expectedRevision: row.revision }) });
      setRemoving(false); await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Не удалось изменить участие"); } finally { setBusy(false); }
  };
  return <article className={styles.row} data-cancelled={row.status === "CANCELLED" || undefined}>
    <div className={styles.profile}>
      <Portrait key={row.photoUrl} src={row.photoUrl} name={row.name}/>
      <div className={styles.personCopy}>
        <h3>{row.name}</h3>
        <p className={styles.responsibility}>{row.responsibility}</p>
        {row.categoryNames?.length ? <small>{row.categoryNames.join(" · ")}</small> : null}
      </div>
      <div className={styles.contacts}>
        {row.contactName && row.contactName !== row.name ? <span>{row.contactName}</span> : null}
        {row.phone ? <a href={`tel:${row.phone.replace(/[^+\d]/g, "")}`}>{row.phone}</a> : null}
        {row.email ? <a href={`mailto:${row.email}`}>{row.email}</a> : null}
        {!row.phone && !row.email && !readOnly ? <button className={styles.addContact} type="button" disabled={busy} onClick={edit}>Добавить контакт</button> : null}
      </div>
      <button type="button" className={styles.lastConversation} aria-expanded={journalOpen} aria-label={`Общение и договорённости: ${row.name}`} onClick={()=>setJournalOpen(true)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-5 3zM8 9h8m-8 4h5"/>
        </svg>
        <span className={styles.communicationStatus} data-status={row.latestEntry?.status}>{row.latestEntry ? CONTRACTOR_COMMUNICATION_LABEL[row.latestEntry.status] : "Журнал общения"}</span>
        {row.latestEntry && <span className={styles.lastBody} title={communicationDate(row.latestEntry.createdAt)}>{row.latestEntry.body}</span>}
      </button>
      <div className={styles.status} data-status={row.status}>
        {readOnly ? PROJECT_CONTRACTOR_STATUS_LABEL[row.status] :
          <FilterSelect label={`Статус: ${row.name}`} value={row.status} options={statusOptions} disabled={busy || editing} onChange={(value)=>void changeStatus(value)} />}
      </div>
      {!readOnly ? <div className={styles.rowActions}><button className={styles.iconButton} type="button" disabled={busy || editing} aria-label={`Действия: ${row.name}`} aria-expanded={actionsOpen} title="Действия с подрядчиком" onClick={(event) => { setActionsAnchor(event.currentTarget); setActionsOpen((value) => !value); }}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg></button></div> : null}
    </div>
    {row.scheduleLabel || row.arrivalNote || row.internalNotes ? <div className={styles.arrival}>
      {row.scheduleLabel && <strong>{row.scheduleLabel}</strong>}
      {row.arrivalNote && <span>{row.arrivalNote}</span>}
      {row.internalNotes && <details className={styles.notes}><summary>Условия и заметки команды</summary><p>{row.internalNotes}</p></details>}
    </div> : null}
    {actionsOpen && !readOnly ? <ContextPopover anchor={actionsAnchor} preferredWidth={240} preferredHeight={190} label={`Действия: ${row.name}`} className={styles.actionMenu} onClose={() => setActionsOpen(false)}>
      <button type="button" onClick={edit}>Изменить данные</button>
      {boardEnabled && row.status !== "CANCELLED" ? <button type="button" onClick={() => { setActionsOpen(false); const accepted = window.dispatchEvent(new CustomEvent("project-workspace:open", { cancelable: true, detail: { projectId, type: "FREE_BOARD", insert: { type: "CONTRACTOR", id: row.id } } })); if (!accepted) setError("Добавьте блок «Свободная доска» через настройки карточки проекта."); }}>На доску</button> : null}
      {scheduleEnabled && row.scheduleSlotId ? <button type="button" onClick={() => { setActionsOpen(false); window.dispatchEvent(new CustomEvent("project-workspace:open", { cancelable: true, detail: { projectId, type: "SCHEDULE" } })); }}>Открыть тайминг</button> : null}
      <button type="button" className={row.status === "CANCELLED" ? undefined : styles.dangerAction} onClick={() => { setActionsOpen(false); if (row.status === "CANCELLED") void changeStatus("PENDING"); else setRemoving(true); }}>{row.status === "CANCELLED" ? "Вернуть в состав" : "Убрать из состава"}</button>
    </ContextPopover> : null}
    {journalOpen ? <ContractorCommunication projectId={projectId} row={row} readOnly={readOnly} refresh={refresh} close={() => setJournalOpen(false)} /> : null}
    {removing ? <div className={styles.removeLine} role="group" aria-label={`Удаление из состава: ${row.name}`}><span>Убрать из активной команды? Контакт и договорённости сохранятся.</span><button type="button" className={styles.secondary} disabled={busy} onClick={() => setRemoving(false)}>Оставить</button><button type="button" className={styles.quiet} disabled={busy} onClick={() => void changeStatus("CANCELLED")}>{busy ? "Убираем…" : "Убрать"}</button></div> : null}
    {error ? <div role="alert" className={styles.error}>{error}<button type="button" className={styles.quiet} onClick={() => void refresh()}>Обновить</button></div> : null}
    {editing && !readOnly ? <Sheet centered title={`Редактирование: ${row.name}`} beforeClose={canClose} onClose={()=>setEditing(false)}>
      {editSnapshot.revision !== row.revision ? <p role="status" className={styles.error}>Коллега изменил эту запись. Закройте форму, сверьте актуальные данные и откройте её заново.</p> : null}
      <RosterForm startAt={1} initial={fieldsOf(editSnapshot)} slots={slots} label={`Изменить ${row.name}`} reload={refresh} cancel={() => setEditing(false)} submit={async (fields) => {
        await catalogRequest(`/api/projects/${projectId}/contractors/${row.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fields, expectedRevision: editSnapshot.revision }) });
        setEditing(false); await refresh();
      }} />
    </Sheet> : null}
  </article>;
}
function AddContractor({ projectId, slots, existingIds, done, refresh, cancel }: { projectId: string; slots: ProjectContractorsPayload["scheduleSlots"]; existingIds: Set<string>; done: () => Promise<void>; refresh: () => Promise<void>; cancel: () => void }) {
  const [query, setQuery] = React.useState("");
  const [cards, setCards] = React.useState<ContractorCard[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const [searchRetry, setSearchRetry] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [selection, setSelection] = React.useState<{ id: string | null; requestId: string; fields: ProjectContractorFields } | null>(null);
  const [requestId] = React.useState(() => crypto.randomUUID());
  const [selected, setSelected] = React.useState<ContractorCard[]>([]);
  const [saving, setSaving] = React.useState(false);
  const pending = React.useRef(new Map<string, { id: string; fields: ProjectContractorFields }>());
  const catalogFlight = React.useRef<AbortController | null>(null);
  const moreFlight = React.useRef(false);
  const searchCatalog = React.useCallback((signal: AbortSignal, cursor?: string) => {
    const params = new URLSearchParams({ paged: "1", limit: "12", search: query.trim() });
    if (cursor) params.set("cursor", cursor);
    return catalogRequest<{ contractors: ContractorCard[]; nextCursor?: string | null }>(`/api/contractors?${params}`, { signal });
  }, [query]);
  React.useEffect(() => {
    const guard = (event: Event) => { if (saving || (!selection && selected.length > 0 && !window.confirm("Закрыть выбор подрядчиков?"))) event.preventDefault(); };
    window.addEventListener("project-contractors:close", guard);
    return () => window.removeEventListener("project-contractors:close", guard);
  }, [saving, selected.length, selection]);
  React.useEffect(() => {
    if (selection) return;
    const controller = new AbortController();
    catalogFlight.current = controller;
    const timer = setTimeout(() => {
      void searchCatalog(controller.signal).then((data) => {
        if (controller.signal.aborted) return;
        setCards(data.contractors);
        setNextCursor(data.nextCursor ?? null);
      }).catch((cause: unknown) => {
        if (!controller.signal.aborted) setSearchError(cause instanceof Error ? cause.message : "Каталог не загрузился");
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); moreFlight.current = false; };
  }, [searchCatalog, searchRetry, selection]);
  function restartSearch() {
    setLoading(true);
    setLoadingMore(false);
    setSearchError(null);
    setCards([]);
    setNextCursor(null);
  }
  async function loadMore() {
    const signal = catalogFlight.current?.signal;
    if (!signal || !nextCursor || moreFlight.current || saving) return;
    moreFlight.current = true;
    setLoadingMore(true);
    setSearchError(null);
    try {
      const data = await searchCatalog(signal, nextCursor);
      if (signal.aborted) return;
      setCards((current) => {
        const ids = new Set(current.map(({ id }) => id));
        return [...current, ...data.contractors.filter(({ id }) => !ids.has(id))];
      });
      setNextCursor(data.nextCursor ?? null);
    } catch (cause) {
      if (!signal.aborted) setSearchError(cause instanceof Error ? cause.message : "Следующая страница не загрузилась");
    } finally {
      if (!signal.aborted) {
        moreFlight.current = false;
        setLoadingMore(false);
      }
    }
  }
  async function entryFor(card: ContractorCard) {
    const cached = pending.current.get(card.id);
    if (cached) return cached;
    const { contractor: detail } = await catalogRequest<{contractor: ContractorDetail}>(`/api/contractors/${card.id}`);
    const contact = detail.contacts[0];
    const fields = {
      ...blank,
      name: card.name,
      categoryNames: [...new Set(detail.offers.map(offer => offer.category.name))].slice(0,12),
      responsibility: card.shortDescription || card.offers.map(offer => offer.title).slice(0,3).join(", ") || "Обязанности уточняются",
      contactName: contact?.personName || null,
      phone: contact?.phone || null,
      email: contact?.email || null,
    };
    const entry = {id:crypto.randomUUID(), fields};
    pending.current.set(card.id,entry);
    return entry;
  }
  async function customize(card: ContractorCard) {
    setSaving(true);
    setError(null);
    try {
      const entry = await entryFor(card);
      setSelection({id: card.id, requestId: entry.id, fields:entry.fields});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось получить данные");
    } finally {setSaving(false);}
  }
  return <Sheet centered title={selection ? selection.id ? "Участие в проекте" : "Новый подрядчик" : "Добавить подрядчиков"}
    beforeClose={canClose} onClose={cancel}>
    {selection ? <RosterForm adding initial={selection.fields} slots={slots} label="Добавление подрядчика"
      cancel={()=>{setSelection(null);setLoadingMore(false);}} submit={async (fields) => {
        const id = selection.requestId;
        await catalogRequest(`/api/projects/${projectId}/contractors`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fields, id, contractorId: selection.id, action: "ADD" }) });
        await done();
      }}/> : <div className={styles.composer}>
    <div className={styles.searchLine}><input type="search" data-desktop-focus disabled={saving} placeholder="Имя или услуга" aria-label="Найти подрядчика для проекта" value={query} onChange={(event) => { restartSearch(); setQuery(event.target.value); }} /><button type="button" className={styles.secondary} disabled={saving || selected.length > 0} onClick={() => setSelection({ id: null, requestId, fields: blank })}>Вне каталога</button></div>
    {selected.length ? <div className={styles.selectedPeople} aria-label="Выбранные подрядчики">{selected.map((card) => <button type="button" key={card.id} disabled={saving} onClick={() => setSelected((previous) => previous.filter((item) => item.id !== card.id))} aria-label={`Убрать из выбора: ${card.name}`}><span>{card.name}</span><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="m4 4 8 8M12 4l-8 8" /></svg></button>)}</div> : null}
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    {searchError ? <div className={styles.error} role="alert">{searchError}{!nextCursor ? <button type="button" className={styles.quiet} onClick={() => { restartSearch(); setSearchRetry((previous) => previous + 1); }}>Повторить поиск</button> : null}</div> : null}
    {loading ? <ProjectModuleContentSkeleton /> : <div className={styles.picker}>{cards.map((card) => {
      const checked = selected.some((item) => item.id === card.id);
      const existing = existingIds.has(card.id) && !checked;
      return <label key={card.id} className={styles.pickerOption} data-selected={checked || undefined} data-existing={existing || undefined}><input type="checkbox" checked={checked} disabled={saving || existing} onChange={() => setSelected((previous) => checked ? previous.filter((item) => item.id !== card.id) : [...previous, card])} /><Portrait key={card.photoUrl} src={card.photoUrl} name={card.name}/><span className={styles.pickerCopy}><strong>{card.name}</strong><small>{existing ? "Уже в составе проекта" : card.offers.map((offer) => offer.title).slice(0, 2).join(" · ") || card.shortDescription || "Контакт из каталога"}</small></span></label>;
    })}{!cards.length && !searchError ? <p>Ничего не найдено. Измените поиск или добавьте контакт вне каталога.</p> : null}</div>}
    {nextCursor && !loading ? <button type="button" className={styles.loadMore} disabled={loadingMore || saving} onClick={() => void loadMore()}>{loadingMore ? "Загружаем…" : searchError ? "Повторить загрузку" : "Показать ещё подрядчиков"}</button> : null}
    <div className={styles.pickerFooter}><span aria-live="polite">Выбрано: {selected.length}</span>
      {selected.length===1 && <button className={styles.secondary} disabled={saving} type="button" onClick={()=>void customize(selected[0])}>Уточнить роль</button>}
      <button type="button" className={styles.primary} disabled={saving || !selected.length} onClick={async () => {
      setSaving(true); setError(null);
      let added = 0;
      try {
        for (const card of selected) {
          const entry = await entryFor(card);
          await catalogRequest(`/api/projects/${projectId}/contractors`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...entry.fields, id: entry.id, contractorId: card.id, action: "ADD" }) });
          pending.current.delete(card.id); added++;
          setSelected((previous) => previous.filter((item) => item.id !== card.id));
        }
        await done();
      } catch (cause) {
        setError(`${added ? `Добавлено: ${added}. ` : ""}${cause instanceof Error ? cause.message : "Не удалось добавить подрядчиков"}. Остальные остались в выборе — можно повторить.`);
        await refresh();
      } finally { setSaving(false); }
    }}>{saving ? "Добавляем…" : `Добавить${selected.length ? ` · ${selected.length}` : ""}`}</button></div>
    </div>}
  </Sheet>;
}
export function ProjectContractorsPanel({ projectId, readOnly, boardEnabled = false, scheduleEnabled = false, proposalEnabled = false }: { projectId: string; readOnly: boolean; boardEnabled?: boolean; scheduleEnabled?: boolean; proposalEnabled?: boolean }) {
  const instanceId = React.useId();
  const [data, setData] = React.useState<ProjectContractorsPayload | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<"add" | "import" | null>(null);
  const [variantId, setVariantId] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("");
  const refreshSequence = React.useRef(0);
  const invalidateRefresh = React.useCallback(() => { ++refreshSequence.current; }, []);
  const refresh = React.useCallback(() => {
    const sequence = ++refreshSequence.current;
    return catalogRequest<ProjectContractorsPayload>(`/api/projects/${projectId}/contractors`).then((result) => {
      if (sequence !== refreshSequence.current) return;
      setData(result); setError(null);
    }).catch((cause: unknown) => {
      if (sequence === refreshSequence.current) setError(cause instanceof Error ? cause.message : "Не удалось загрузить состав");
    });
  }, [projectId]);
  React.useEffect(() => {
    void refresh();
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ projectId?: string; source?: string }>).detail;
      if ((!detail?.projectId || detail.projectId === projectId) && detail?.source !== instanceId) void refresh();
    };
    window.addEventListener("project-contractors-changed", listener);
    window.addEventListener("project-activity-refresh", listener);
    return () => { invalidateRefresh(); window.removeEventListener("project-contractors-changed", listener); window.removeEventListener("project-activity-refresh", listener); };
  }, [refresh, projectId, instanceId, invalidateRefresh]);
  const publishChange = async () => { await refresh(); window.dispatchEvent(new CustomEvent("project-contractors-changed", { detail: { projectId, source: instanceId } })); window.dispatchEvent(new CustomEvent("project-activity-refresh", { detail: { projectId, source: instanceId, block: "contractors" } })); };
  const afterChange = async () => { setMode(null); await publishChange(); };
  if (!data && !error) return <ProjectModuleContentSkeleton />;
  const active = data?.assignments.filter((row) => row.status !== "CANCELLED") ?? [];
  const confirmed = active.filter((row) => row.status === "CONFIRMED" || row.status === "DONE").length;
  const variants = data?.proposal?.variants ?? [];
  const selected = variants.find((variant) => variant.id === variantId);
  const groups = groupProjectContractors(data?.assignments ?? []);
  const effectiveCategory = groups.some(([name]) => name === category) ? category : "";
  const matches = (row: ProjectContractorRow) => `${row.name} ${row.responsibility} ${row.phone ?? ""} ${row.email ?? ""} ${row.contactName ?? ""} ${row.latestEntry?.body ?? ""}`.toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru"));
  const cancelled = data?.assignments.filter((row) => row.status === "CANCELLED" && matches(row)) ?? [];
  return <section className={styles.panel} aria-label="Состав подрядчиков проекта">
    <div className={styles.toolbar}><p className={styles.summary}><strong>{active.length}</strong> в команде <span>·</span> <strong>{confirmed}</strong> подтверждено {active.some((row) => row.latestEntry?.status === "WAITING") ? <span>· ждём ответ: {active.filter((row) => row.latestEntry?.status === "WAITING").length}</span> : null}</p>
      {!readOnly && data ? <div className={styles.actions}>{variants.length ? <button className={styles.secondary} type="button" onClick={async () => { setVariantId(variants.find((variant) => variant.isRecommended)?.id || variants[0]?.id || ""); setMode("import"); await refresh(); }}>Из КП</button> : null}<button className={styles.primary} type="button" onClick={() => { setNotice(null); setMode("add"); }}>+ Подрядчик</button></div> : null}
    </div>
    {error ? <div className={styles.error} role="alert">{error}<button className={styles.quiet} type="button" onClick={() => void refresh()}>Обновить список</button></div> : null}
    {notice ? <p className={styles.notice} role="status">{notice}</p> : null}
    {!readOnly && mode === "add" && data ? <AddContractor projectId={projectId} slots={data.scheduleSlots} existingIds={new Set(data.assignments.flatMap((row) => row.contractorId ? [row.contractorId] : []))} done={afterChange} refresh={publishChange} cancel={() => setMode(null)} /> : null}
    {!readOnly && mode === "import" && data ? <div className={styles.composer}><div className={styles.toolbar}><h3>Состав из выбранного КП</h3><button type="button" className={styles.quiet} disabled={busy} onClick={() => setMode(null)}>Закрыть</button></div>
      {variants.length ? <><label className={styles.variant}>Вариант<select value={variantId} disabled={busy} onChange={(event) => setVariantId(event.target.value)}><option value="">Выберите вариант</option>{variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.title} · {variant.contractorCount} подрядчиков</option>)}</select></label><p className={styles.help}>Добавим только подрядчиков основных услуг со статусом «На согласовании». Существующие записи и договорённости не изменятся. Цены останутся в КП и смете.</p><button type="button" className={styles.primary} disabled={busy || !selected?.contractorCount} onClick={async () => {
        if (!data.proposal || !selected || busy) return; setBusy(true); setError(null);
        try { const result = await catalogRequest<{ added: number; skipped: number }>(`/api/projects/${projectId}/contractors`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "IMPORT_PROPOSAL", variantId, expectedProposalRevision: data.proposal.revision }) }); setNotice(`Добавлено: ${result.added}. Уже в составе: ${result.skipped}.`); await afterChange(); }
        catch (cause) { setError(cause instanceof Error ? cause.message : "Не удалось перенести состав"); } finally { setBusy(false); }
      }}>{busy ? "Добавляем…" : "Добавить состав"}</button></> : <p>Сначала соберите КП для этого проекта. {proposalEnabled ? <Link href={`/projects/${projectId}#project-widget-event-builder`}>К конструктору</Link> : "Конструктор можно подключить в настройках блоков."}</p>}
    </div> : null}
    {data?.assignments.length ? <><div className={styles.filters}><input type="search" aria-label="Поиск в команде" placeholder="Найти подрядчика" value={query} onChange={(event) => setQuery(event.target.value)} />
      <FilterSelect label="Категория подрядчика" value={effectiveCategory} onChange={setCategory}
        options={[{value:"",label:"Все категории"},...groups.map(([name,rows])=>({value:name,label:name+" · "+rows.length}))]}/>
    </div><div className={styles.groups}>{groups.filter(([name]) => !effectiveCategory || effectiveCategory === name).map(([name, rows]) => {
      const visible = rows.filter(matches);
      return visible.length ? <section key={name} className={styles.categoryGroup} aria-label={`Категория: ${name}`}><div className={styles.list}>{visible.map((row) => <Assignment key={row.id} row={row} projectId={projectId} slots={data.scheduleSlots} readOnly={readOnly} refresh={publishChange} boardEnabled={boardEnabled} scheduleEnabled={scheduleEnabled} />)}</div></section> : null;
    })}</div>{!groups.some(([name, rows]) => (!effectiveCategory || effectiveCategory === name) && rows.some(matches)) ? <p className={styles.help}>Нет активных подрядчиков по этим условиям.</p> : null}{cancelled.length ? <details className={styles.cancelled}><summary>Не участвуют · {cancelled.length}</summary><div className={styles.list}>{cancelled.map((row) => <Assignment key={row.id} row={row} projectId={projectId} slots={data.scheduleSlots} readOnly={readOnly} refresh={publishChange} boardEnabled={boardEnabled} scheduleEnabled={scheduleEnabled} />)}</div></details> : null}</> : null}
    {data && !data.assignments.length ? <div className={styles.empty}><div><strong>Соберите команду проекта</strong><p>Добавьте подрядчиков из каталога или перенесите состав из КП. Контакты и договорённости будут под рукой.</p></div></div> : null}
  </section>;
}
