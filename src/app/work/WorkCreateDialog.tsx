"use client";

import { Sheet } from "../_ui/Mobile";
import Link from "next/link";
import React from "react";
import { WORK_CREATE, type WorkCreateKind } from "@/lib/work-create";

export function WorkCreateDialog({ kind, title, onTitle, customerField, customerValid, busy, error, onSubmit, onClose }: {
  kind: WorkCreateKind; title: string; onTitle: (title: string) => void; customerField: React.ReactNode;
  customerValid: boolean; busy: boolean; error: string | null; onSubmit: React.FormEventHandler<HTMLFormElement>; onClose: () => void;
}) {
  const config = WORK_CREATE[kind];
  return <Sheet centered title={config.title} onClose={onClose} beforeClose={() => !busy}>
    <div className="work-createDialog">
      <form onSubmit={onSubmit} aria-busy={busy}>
        <p>{config.description}</p>
        <label className="work-createDialog__field"><span>Название мероприятия</span><input data-desktop-focus required minLength={2} maxLength={200} value={title} onChange={event => onTitle(event.target.value)} placeholder="Например, осенний корпоратив" disabled={busy} /></label>
        {customerField}
        <small>{kind === "project" ? "Ответственный — вы. Дату и участников можно указать в карточке." : "Даты и подробности можно уточнить позже. Черновик сохраняется отдельно."}</small>
        {error ? <div className="work-createDialog__error" role="alert">{error} <Link href={config.list}>Открыть список</Link></div> : null}
        <div className="work-createDialog__actions"><button type="button" disabled={busy} onClick={onClose}>Отмена</button><button type="submit" className="work-launch__button work-launch__button--primary" disabled={busy || title.trim().length < 2 || !customerValid}>{busy ? "Создаём…" : config.submit}</button></div>
      </form>
    </div>
  </Sheet>;
}
