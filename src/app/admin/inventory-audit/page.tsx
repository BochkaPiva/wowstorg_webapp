"use client";

import React from "react";

import { AppShell } from "@/app/_ui/AppShell";
import { AdminHeader } from "../AdminHeader";
import { useAuth } from "@/app/providers";
import { useJsonResource } from "@/lib/use-json-resource";

type AuditSeverity = "OK" | "WARNING" | "CRITICAL" | "FAILED";

type AuditRun = {
  id: string;
  kind: "AUTO" | "MANUAL";
  severity: AuditSeverity;
  startedAt: string;
  finishedAt: string | null;
  summaryJson: null | {
    totalItems?: number;
    okCount?: number;
    warningCount?: number;
    criticalCount?: number;
  };
  errorText: string | null;
};

type AuditItemResult = {
  id: string;
  itemId: string;
  severity: AuditSeverity;
  expectedJson: Record<string, unknown>;
  actualJson: Record<string, unknown>;
  deltaJson: Record<string, unknown>;
  explanationJson: { messages?: string[]; itemName?: string } | null;
  item: { name: string };
};

function fmtDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Omsk",
  }).format(d);
}

function severityPillClass(severity: AuditSeverity) {
  if (severity === "OK") return "border-emerald-200 bg-emerald-50 text-emerald-800";
  if (severity === "WARNING") return "border-amber-200 bg-amber-50 text-amber-900";
  if (severity === "CRITICAL") return "border-red-200 bg-red-50 text-red-900";
  return "border-zinc-300 bg-zinc-100 text-zinc-800";
}

const severityLabels = {OK:"В норме", WARNING:"Замечание", CRITICAL:"Критично", FAILED:"Ошибка"};

function AuditResult({item}: {item: AuditItemResult}) {
  const {actualJson:a,expectedJson:e,deltaJson:d}=item;
  const rows = [
    ["В ремонте",a.inRepair,e.inRepairMin,d.inRepairVsOpen],
    ["Сломано",a.broken,e.brokenMin,d.brokenVsOpen],
    ["Утеряно",a.missing,e.missingMin,d.missingVsOpen],
    ["До резерва",a.baseAvailable,e.baseAvailableFormula,null],
  ] as const;
  const value = (v:unknown,sign=false)=>typeof v==="number"?(sign && v>0?"+":"")+v:"—";
  return <article className="cc-auditItem">
    <header><strong>{item.item.name}</strong>
      <span className={severityPillClass(item.severity)}>{severityLabels[item.severity]}</span>
    </header>
    <p>Всего {value(a.total)} · В резерве {value(e.reservedNow)} · Доступно {value(a.availableNow)}</p>
    <table>
      <thead><tr><th>Состояние</th><th>Факт</th><th>Ожид.</th><th>Разница</th></tr></thead>
      <tbody>{rows.map(([name,actual,expected,delta])=>
        <tr key={name}><th scope="row">{name}</th><td>{value(actual)}</td><td>{value(expected)}</td>
          <td className={typeof delta==="number" && delta<0?"text-red-700":""}>{value(delta,true)}</td></tr>
      )}</tbody>
    </table>
    <p>Остаток без ремонта, поломок и потерь {value(d.totalVsBuckets,true)}</p>
    {item.explanationJson?.messages?.map((message,i)=><p key={i}>{message}</p>)}
  </article>;
}

export default function InventoryAuditAdminPage() {
  const { state } = useAuth();
  const forbidden = state.status === "authenticated" && state.user.role !== "WOWSTORG";
  const [running, setRunning] = React.useState(false);
  const allowed = state.status === "authenticated" && !forbidden;
  const runs = useJsonResource<{ rows?: AuditRun[] }>(allowed ? "/api/admin/inventory-audit/runs?limit=25" : null, "Не удалось загрузить аудиты");
  const rows = runs.data?.rows ?? [];
  const loading = runs.loading;
  const [chosenRunId, setSelectedRunId] = React.useState<string | null>(null);
  const selectedRunId = chosenRunId ?? rows[0]?.id ?? null;
  const details = useJsonResource<{ run?: { itemResults?: AuditItemResult[] } }>(allowed && selectedRunId ? `/api/admin/inventory-audit/runs/${selectedRunId}` : null, "Не удалось загрузить результат аудита");
  const selectedItems = details.data?.run?.itemResults ?? [];
  const [actionError, setError] = React.useState<string | null>(null);
  const error = actionError ?? runs.error;
  async function loadRuns() { setError(null); await runs.refresh(); }

  async function runManualAudit() {
    setRunning(true);
    setError(null);
    try {
      const r = await fetch("/api/admin/inventory-audit/run", { method: "POST" });
      const j = (await r.json()) as { error?: string };
      if (!r.ok) throw new Error(j.error ?? "Не удалось запустить аудит");
      await loadRuns();
      setSelectedRunId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка запуска");
    } finally {
      setRunning(false);
    }
  }

  return (
    <AppShell title="Аудит инвентаря">
      {forbidden ? (
        <div className="text-sm text-zinc-600">Этот раздел доступен только Wowstorg.</div>
      ) : (
        <div className="space-y-4">
          <AdminHeader title="Аудит инвентаря" mascot="inventory" description="Проверка остатков и история расхождений. Автопроверка выполняется ежедневно; ручную можно запустить здесь." actions={
              <button
                type="button"
                onClick={runManualAudit}
                disabled={!allowed || running}
                className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-800 hover:bg-violet-100 disabled:opacity-60"
              >
                {running ? "Запуск…" : "Запустить проверку"}
              </button>
            }>
            {error ? (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </div>
            ) : null}
          </AdminHeader>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4 rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm">
              <div className="mb-2 text-sm font-semibold text-zinc-900">История запусков</div>
              {loading ? <div className="text-sm text-zinc-600">Загрузка…</div> : null}
              {!loading && !runs.error && !rows.length && <p className="text-sm text-zinc-600">Запусков пока нет</p>}
              {runs.error && <button className="cc-btn" onClick={()=>void loadRuns()}>Обновить</button>}
              <div className="max-h-[65vh] space-y-2 overflow-y-auto pr-1">
                {rows.map((r) => (
                  <button
                    key={r.id} aria-pressed={selectedRunId===r.id}
                    type="button"
                    onClick={() => setSelectedRunId(r.id)}
                    className={[
                      "w-full rounded-xl border px-3 py-2 text-left transition",
                      selectedRunId === r.id
                        ? "border-violet-300 bg-violet-50"
                        : "border-zinc-200 bg-white hover:bg-zinc-50",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-zinc-600">{r.kind === "AUTO" ? "Автоматический" : "Ручной"}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${severityPillClass(r.severity)}`}>
                        {severityLabels[r.severity]}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-zinc-600">{fmtDateTime(r.startedAt)}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm">
              <div className="mb-2 text-sm font-semibold text-zinc-900">Детализация по позициям</div>
              {selectedRunId && <p className="text-xs text-zinc-600">Ожидание по ремонту, поломкам и потерям — минимум по открытым записям. Проверка не меняет остатки.</p>}
              {rows.find(row=>row.id===selectedRunId)?.errorText && <p role="alert">{rows.find(row=>row.id===selectedRunId)?.errorText}</p>}
              {details.loading ? <p role="status">Загружаем результат…</p> :
                details.error ? <p role="alert">{details.error} <button className="cc-btn" onClick={()=>void details.refresh()}>Повторить</button></p> :
                !selectedRunId ? <p className="text-sm text-zinc-600">Выберите запуск в истории</p> :
                !selectedItems.length ? <p className="text-sm text-zinc-600">Нет позиций в этом запуске</p> :
                <div className="cc-auditResults">{selectedItems.map(item=><AuditResult key={item.id} item={item}/>)}</div>}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

