"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useJsonResource } from "@/lib/use-json-resource";
import { Icon } from "./Playroom";

type Audit = {severity:"OK"|"WARNING"|"FAILED"|"CRITICAL"; finishedAt:string|null; startedAt:string};
type Telegram = {configured:boolean; warehouse:boolean; webhook:boolean; checkedAt:string};
const tones = ["green","gray","amber","red"];
const labels = ["Проверки пройдены","Есть непроверенные данные","Есть замечания","Требуется внимание"];
const when = (date?:string|null) => date ? new Date(date).toLocaleString("ru-RU", {
  timeZone:"Asia/Omsk", day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"
}) : "Не проверено";

export function SystemHealth({detail=false,compact=false}:{detail?:boolean;compact?:boolean}) {
  const audit = useJsonResource<{status:Audit|null}>("/api/admin/inventory-audit/status","Аудит недоступен");
  const bot = useJsonResource<Telegram>("/api/admin/telegram?summary=1","Нет данных Telegram");
  const [now,setNow] = useState(Date.now);
  const a = audit.data?.status, t = bot.data;
  const refresh = () => { void audit.refresh(); void bot.refresh(); };
  useEffect(()=>{
    const tick = () => {setNow(Date.now()); if (!document.hidden) {void audit.refresh(); void bot.refresh();}};
    const timer = window.setInterval(tick, 300000);
    document.addEventListener("visibilitychange",tick);
    return () => {window.clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
  },[audit.refresh,bot.refresh]);
  // Daily 00:10 UTC inventory cron. Allow an hour for the run to finish.
  const stale = (date:string|null|undefined, hours:number) => !date || !(now-Date.parse(date)<hours*3600000);
  const inv = audit.error ? 1 : a?.severity==="CRITICAL" || a?.severity==="FAILED" ? 3 :
    stale(a?.finishedAt,25) ? 1 : a?.severity==="WARNING" ? 2 : 0;
  const tg = bot.error || !t || stale(t.checkedAt,1) ? 1 : t.configured && t.warehouse && t.webhook ? 0 : 2;
  const loading = audit.loading || bot.loading;
  const worst = Math.max(inv,tg);
  const checks = [
    {href:"/admin/inventory-audit", title:"Аудит инвентаря", tone:inv, label:audit.error || (inv===1 ? a?.finishedAt ? "Устарело" : "Нет результата" : ["В норме","","Расхождения","Проверить"][inv]), date:a?.finishedAt,
     info:"Последний запуск · " + when(a?.startedAt)},
    {href:"/admin/telegram",title:"Telegram",tone:tg,label:bot.error || ["Настроен","Нет данных","Проверить"][tg],date:t?.checkedAt,
     info:t ? [!t.configured && "Нет токена",!t.warehouse && "Нет чата склада",!t.webhook && "Проверьте webhook"].filter(Boolean).join(" · ") || "Настройки заполнены. Доставка проверяется отдельно." : "Конфигурация неизвестна"},
  ];
  const head = <div className="cc-healthmain">
    <i className={"cc-healthorb cc-"+tones[worst]}><Icon name={worst===0?"check":worst===1?"more":"alert"}/></i>
    <div><strong>{loading && !audit.data && !bot.data ? "Проверяем…" : labels[worst]}</strong>
      <p className="cc-muted">{loading ? "Обновляется" : checks.filter(c=>c.tone).map(c=>c.title).join(" · ") || when(t?.checkedAt)}</p>
    </div>
  </div>;
  if (compact) return <Link className="cc-card cc-module cc-span3 cc-healthMini" href="/admin/health"><h2>Состояние системы</h2>{head}</Link>;
  if (!detail) return <Link href="/admin/health" className="cc-card cc-health">
    <h2 className="cc-cardhead">Состояние системы<Icon name="chev" size={16}/></h2>{head}
    <div className="cc-healthchecks">{checks.map(c=><div key={c.href} className="cc-spread">{c.title}<span className={"cc-tag cc-"+tones[c.tone]}>{c.label}</span></div>)}</div>
  </Link>;
  return <div className="cc-stack">
    <section className="cc-card cc-spread">{head}<button type="button" className="cc-btn" onClick={refresh} disabled={loading}>Обновить</button></section>
    {checks.map(c=><section className="cc-card" key={c.href}>
      <div className="cc-cardhead"><h2>{c.title}</h2><span className={"cc-tag cc-"+tones[c.tone]}>{c.label}</span></div>
      <p>{c.info}</p><p className="cc-muted">Результат · {when(c.date)}</p>
      <Link href={c.href} className="cc-link">Открыть раздел<Icon name="chev"/></Link>
    </section>)}
    <small>Время Омска. Учитываем аудит за последние 25 часов и текущие настройки Telegram. Обновление не запускает аудит и не отправляет сообщения.</small>
  </div>;
}
