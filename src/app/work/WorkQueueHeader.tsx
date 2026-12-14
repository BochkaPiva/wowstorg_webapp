"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Sheet } from "../_ui/Mobile";
import { Icon } from "../_ui/Playroom";
import { WorkEntityIcon } from "@/app/_ui/WorkEntityIcon";
import type { WorkCreateKind } from "@/lib/work-create";

export function WorkQueueHeader({ onCreate, metrics }: {
  onCreate: (kind: WorkCreateKind) => void;
  metrics?: Array<{ label: string; value: ReactNode }>;
}) {
  const [choosing, setChoosing] = useState(false);
  function choose(kind: WorkCreateKind) {
    setChoosing(false);
    onCreate(kind);
  }
  return <header className="pr-workHead">
    <h1 className="pr-title">Рабочая очередь</h1>
    <p className="pr-lead">Главное сегодня — без лишних переходов.</p>
    <div className="pr-tiles" aria-label="Сводка по выборке">
      <div className="pr-tile"><Icon name="spark"/><span>Проекты · {metrics?.[0].value ?? "—"}</span></div>
      <div className="pr-tile"><Icon name="calendar"/><span>Заявки · {metrics?.[1].value ?? "—"}</span></div>
    </div>
    <button className="pr-primary" type="button" onClick={()=>setChoosing(true)}>Создать работу</button>
    {choosing && <Sheet title="Создать работу" onClose={()=>setChoosing(false)}>
      <button className="pr-primary" type="button" onClick={()=>choose("proposal")}><WorkEntityIcon kind="PROPOSAL"/>Составить КП</button>
      <button type="button" onClick={()=>choose("estimate")}><WorkEntityIcon kind="ESTIMATE"/>Составить смету</button>
      <button type="button" onClick={()=>choose("project")}><WorkEntityIcon kind="PROJECT"/>Начать проект</button>
      <Link href="/proposals">Все КП</Link>
    </Sheet>}
  </header>;
}
