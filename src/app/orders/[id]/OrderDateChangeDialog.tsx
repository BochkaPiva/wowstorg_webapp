"use client";

import React from "react";
import { Sheet } from "@/app/_ui/Mobile";
import layout from "./order-detail-layout.module.css";

import type { RentalPartOfDay } from "@/lib/rental-days";

type DateDraft = {
  readyByDate: string;
  startDate: string;
  endDate: string;
  rentalStartPartOfDay: RentalPartOfDay;
  rentalEndPartOfDay: RentalPartOfDay;
};

type Conflict = {
  itemId: string;
  name: string;
  photo1Key: string | null;
  requestedQty: number;
  availableQty: number;
  shortageQty: number;
};

type Props = {
  open: boolean;
  orderId: string;
  allowPastDates?: boolean;
  initialValue: DateDraft;
  onClose: () => void;
  onApplied: () => Promise<void> | void;
};

type Phase = "editing" | "checking" | "available" | "conflicts" | "applying";

export function OrderDateChangeDialog(props: Props) {
  if (!props.open) return null;
  const { initialValue: value } = props;
  const key = JSON.stringify([props.orderId, value.readyByDate, value.startDate, value.endDate, value.rentalStartPartOfDay, value.rentalEndPartOfDay]);
  return <OpenOrderDateChangeDialog key={key} {...props} />;
}

function OpenOrderDateChangeDialog({ open, orderId, allowPastDates = false, initialValue, onClose, onApplied }: Props) {
  const [draft, setDraft] = React.useState<DateDraft>(initialValue);
  const [phase, setPhase] = React.useState<Phase>("editing");
  const [conflicts, setConflicts] = React.useState<Conflict[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  function update<K extends keyof DateDraft>(key: K, value: DateDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setPhase("editing");
    setConflicts([]);
    setError(null);
  }

  async function request(method: "POST" | "PATCH", conflictResolution?: "REJECT" | "REMOVE_UNAVAILABLE") {
    setError(null);
    const response = await fetch(`/api/orders/${orderId}/dates`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...draft, ...(conflictResolution ? { conflictResolution } : {}) }),
    });
    const payload = (await response.json().catch(() => null)) as
      | {
          available?: boolean;
          conflicts?: Conflict[];
          error?: { message?: string; details?: { conflicts?: Conflict[] } };
        }
      | null;
    if (!response.ok) {
      const nextConflicts = payload?.error?.details?.conflicts ?? [];
      if (nextConflicts.length) {
        setConflicts(nextConflicts);
        setPhase("conflicts");
      } else {
        setPhase("editing");
      }
      throw new Error(payload?.error?.message ?? "Не удалось выполнить проверку");
    }
    return payload;
  }

  async function check() {
    setPhase("checking");
    try {
      const payload = await request("POST");
      const next = payload?.conflicts ?? [];
      setConflicts(next);
      if (!next.length && !payload?.available) throw new Error("Склад не подтвердил доступность. Повторите проверку.");
      setPhase(next.length ? "conflicts" : "available");
    } catch (nextError) {
      setPhase(current => current === "conflicts" ? current : "editing");
      setError(nextError instanceof Error ? nextError.message : "Не удалось выполнить проверку");
    }
  }

  async function apply(conflictResolution: "REJECT" | "REMOVE_UNAVAILABLE") {
    setPhase("applying");
    try {
      await request("PATCH", conflictResolution);
      await onApplied();
      onClose();
    } catch (nextError) {
      setPhase(current => current === "conflicts" ? current : "editing");
      setError(nextError instanceof Error ? nextError.message : "Не удалось изменить даты");
    }
  }

  if (!open || typeof document === "undefined") return null;

  const busy = phase==="checking" || phase==="applying";
  return (
    <Sheet centered title="Изменить даты заявки" onClose={onClose} beforeClose={()=>phase!=="applying"}>
      <div className={layout.dates}>
        <fieldset disabled={busy}>
          <label>Собрать к
            <input type="date" value={draft.readyByDate} onChange={e=>update("readyByDate",e.target.value)}/>
          </label>
          {(["startDate","endDate"] as const).map(key=>{
            const label = key==="startDate"?"Выдача":"Возврат";
            const part = key==="startDate"?"rentalStartPartOfDay":"rentalEndPartOfDay";
            return <div key={key}>
              <label>{label}<input type="date" value={draft[key]} onChange={e=>update(key,e.target.value)}/></label>
              <div role="group" aria-label={label}>
                {(["MORNING","EVENING"] as const).map(time=>
                  <button type="button" key={time} aria-pressed={draft[part]===time} onClick={()=>update(part,time)}>
                    {time==="MORNING"?"Утро":"Вечер"}
                  </button>)}
              </div>
            </div>
          })}
        </fieldset>
        {phase==="editing" && <p>Проверим остатки на новые даты. Стоимость изменится после подтверждения.{allowPastDates?" Можно выбрать прошедшие даты.":""}</p>}
        {phase==="available" && <p role="status">Весь реквизит доступен на выбранные даты.</p>}
        {conflicts.length>0 && <section>
          <b>Недостаточно реквизита</b>
          {conflicts.map(item=><p key={item.itemId}><strong>{item.name}</strong><br/>Доступно {item.availableQty} из {item.requestedQty}</p>)}
          <p>Выберите другие даты или удалите перечисленные позиции целиком.</p>
        </section>}
        {error && <p role="alert">{error}</p>}
        <button className="pr-primary" type="button" disabled={busy || !draft.startDate || !draft.endDate || !draft.readyByDate}
          onClick={()=>phase==="available"?void apply("REJECT"):phase==="conflicts"?void apply("REMOVE_UNAVAILABLE"):void check()}>
          {phase==="available"?"Применить новые даты":phase==="conflicts"?"Перенести и удалить позиции":phase==="checking"?"Проверяем…":phase==="applying"?"Сохраняем…":"Проверить доступность"}
        </button>
        <button type="button" disabled={phase==="applying"} onClick={onClose}>Оставить даты как есть</button>
      </div>
    </Sheet>
  );
}
