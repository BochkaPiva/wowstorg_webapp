"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Sheet } from "../_ui/Mobile";
import { QueueModes } from "../_ui/QueueParts";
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
  return <header className="cc-page">
    <div className="cc-head">
      <div><h1>Рабочая очередь</h1>
      {metrics && <div className="cc-muted">{metrics.map(m=><span key={m.label}>{m.value} {m.label} </span>)}</div>}</div>
      <button className="cc-btn cc-primary" type="button" onClick={()=>setChoosing(true)}>+ Создать</button>
    </div>
    <QueueModes/>
    {choosing && <Sheet title="Создать работу" onClose={()=>setChoosing(false)}>
      <button className="pr-primary" type="button" onClick={()=>choose("proposal")}><WorkEntityIcon kind="PROPOSAL"/>Составить КП</button>
      <button type="button" onClick={()=>choose("estimate")}><WorkEntityIcon kind="ESTIMATE"/>Составить смету</button>
      <button type="button" onClick={()=>choose("project")}><WorkEntityIcon kind="PROJECT"/>Начать проект</button>
      <Link href="/proposals">Все КП</Link>
    </Sheet>}
  </header>;
}
