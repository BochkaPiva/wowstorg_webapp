"use client";

import {useEffect, useRef, useState, type ReactNode} from "react";
import Link from "next/link";
import {Sheet} from "../_ui/Mobile";
import {Icon} from "../_ui/Playroom";
import {LoadingRegion, Skeleton} from "../_ui/Skeleton";
import {SystemHealth} from "../_ui/SystemHealth";
import {mondayOf,omskDate,shiftDay} from "@/lib/control-calendar";
import {useJsonResource} from "@/lib/use-json-resource";
import type {operationsWeek} from "@/server/dashboard/operations";

type WeekData = Awaited<ReturnType<typeof operationsWeek>>;
type Entry = WeekData["events"][number];
const names = ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
const labels = {task_due:"Задача",task_overdue:"Просрочено",project_event:"Проект",project_signal:"Сигнал",order_ready:"Собрать",order_start:"Выдача",order_end:"Возврат"};
const dateLabel = (day:string) => new Date(day).toLocaleDateString("ru-RU",{day:"numeric",month:"long",timeZone:"UTC"});
const time = (item:Entry) => item.minutes == null ? item.part ?? "" : [Math.floor(item.minutes/60),item.minutes%60].map(n=>String(n).padStart(2,"0")).join(":");
const tone = (item:Entry) => item.kind==="order_end"?"cc-mint":item.kind.startsWith("order")?"cc-peach":"cc-lav";

export function DayHeader() {
  const [create,setCreate] = useState(false);
  return <>
    <div className="cc-head">
      <div><p className="cc-eyebrow">{new Date().toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long",timeZone:"Asia/Omsk"})}</p>
      <h1>Рабочий день</h1></div>
      <button className="cc-btn cc-primary" onClick={()=>setCreate(true)}><Icon name="plus" size={17}/>Создать</button>
    </div>
    {create && <Sheet centered title="Создать" onClose={()=>setCreate(false)}>
      <Link href="/work?create=project">Проект</Link><Link href="/work?create=estimate">Смету</Link>
      <Link href="/work?create=proposal">Коммерческое предложение</Link><Link href="/catalog">Заявку из каталога</Link>
    </Sheet>}
  </>;
}

export function Week({summary,children}:{summary:ReactNode;children:ReactNode}) {
  const calendar = useRef<HTMLElement>(null);
  const [today,setToday] = useState(()=>omskDate());
  const [pinned,pin] = useState<string|null>(null);
  const [sheet,setSheet] = useState<"week"|Entry|null>(null);
  const selected = pinned ?? today;
  const monday = mondayOf(selected);
  const {data,loading,error,refresh} = useJsonResource<WeekData>("/api/dashboard/wowstorg/operations?week="+monday,"Не удалось получить расписание");
  useEffect(()=>{
    const tick=()=>{ if (!document.hidden) {setToday(omskDate());void refresh();} };
    const timer=setInterval(tick,60000);
    window.addEventListener("focus",tick);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",tick);};
  },[refresh]);
  const days=names.map((name,i)=>{
    const date=shiftDay(monday,i);
    return {name,date,items:data?.events?.filter(item=>item.date===date)??[]};
  });
  const active=days.find(day=>day.date===selected)!;
  const title=new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).formatRange(new Date(monday),new Date(days[6].date)).replace(/\s*г\.$/,"");
  const peak=Math.max(1,...days.map(day=>day.items.length));
  const ready=data?.monday===monday;
  const message=error ? <div role="alert">{error} <button className="cc-link" onClick={()=>void refresh()}>Повторить</button></div>
    : !ready && loading ? <LoadingRegion className="sk-stack" label="Загрузка расписания">
      <div className="sk-facts"><Skeleton/><Skeleton/><Skeleton/></div>
      <Skeleton className="sk-caption"/>
    </LoadingRegion> : !ready ? <div role="status">Расписание недоступно</div> : null;
  const renderRows=(items:Entry[])=>items.length?items.map(item=>
    <button className="cc-taskrow cc-eventRow" key={item.id} onClick={()=>setSheet(item)}>
      <span className={"cc-phase "+tone(item)}>{labels[item.kind]}</span>
      <span className="cc-event"><strong>{item.title}</strong>{item.subtitle && <small>{item.subtitle}</small>}</span>
      <span className="cc-time">{time(item)}</span>
    </button>):<p className="cc-muted">На этот день ничего не запланировано</p>;
  const move=(by:number)=>pin(shiftDay(selected,by));
  const controls=<div className="cc-spread cc-week-controls">
    <strong>{title}</strong>
    <div className="cc-row">
      <button aria-label="Предыдущая неделя" disabled={monday<"2000-01-10"} onClick={()=>move(-7)}><Icon name="back" size={17}/></button>
      <button onClick={()=>{setToday(omskDate());pin(null)}}>Сегодня</button>
      <button aria-label="Следующая неделя" disabled={monday>"2099-12-24"} onClick={()=>move(7)}><Icon name="chev" size={17}/></button>
    </div>
  </div>;
  return <>
    <section className="hd-overview" aria-label="Оперативная сводка">
      {summary}
      <section className="hd-week">
        <h2 className="hd-label">Нагрузка за неделю</h2>
        {message || <div className="cc-bargrid">{days.map(day=>
          <button key={day.date} aria-label={dateLabel(day.date)+", событий "+day.items.length} aria-pressed={day===active}
            onClick={()=>{
              pin(day.date);
              const panel=calendar.current;
              if(panel && panel.getBoundingClientRect().top>window.innerHeight-340) panel.scrollIntoView({block:"start"});
            }} className={day===active?"cc-selected":""}>
            {day.items.length}<span><b style={{height:(day.items.length/peak*100)+"%"}}/></span><em>{day.name}<small>{Number(day.date.slice(-2))}</small></em>
          </button>)}</div>}
      </section>
    </section>
    <div className="cc-grid cc-dashgrid">
    <section ref={calendar} className="cc-card cc-calendarCard">
      <div className="cc-cardhead"><h2>Расписание</h2><button className="cc-link" onClick={()=>setSheet("week")}><Icon name="calendar"/>Календарь</button></div>
      {controls}
      <div className="cc-week">{days.map(day=><button key={day.date} aria-label={dateLabel(day.date)} aria-pressed={day===active}
        className={"cc-day"+(day===active?" cc-selected":"")+(day.date===today?" cc-today":"")} onClick={()=>pin(day.date)}>
        <small>{day.name}</small><strong>{Number(day.date.slice(-2))}</strong><small>{ready?day.items.length:"—"}</small>
      </button>)}</div>
      {ready && <div className="cc-weekagenda">{days.map(day=><button key={day.date} onClick={()=>pin(day.date)} aria-label={[dateLabel(day.date),...day.items.map(item=>[item.title,labels[item.kind],time(item),item.partner].join(" "))].join(", ")} className={"cc-agendaDay"+(day===active?" cc-current":"")}>
        {day.items.slice(0,3).map(item=><span key={item.id} className={"cc-agTask "+tone(item)}><strong>{item.title}</strong><small>{labels[item.kind]}</small>
          {time(item) && <small>{time(item)}</small>}
          {item.partner && <small>{item.partner}</small>}</span>)}
        {day.items.length>3 && <small>Ещё {day.items.length-3}</small>}
      </button>)}</div>}
      <div className="cc-daydetail" aria-live="polite">
        <div className="cc-spread"><h3>{dateLabel(selected)}{selected===today?" · Сегодня":""}</h3><Link href="/tasks" className="cc-link">Все задачи</Link></div>
        {message || renderRows(active.items)}
      </div>
    </section>
    <div className="cc-stack">
      {children}
      <SystemHealth/>
    </div>
    {sheet && <Sheet centered title={sheet==="week"?"Календарь недели":sheet.kind==="order_ready"?"Срок готовности":labels[sheet.kind]} onClose={()=>setSheet(null)}>
      <div className="cc-agenda">
        {sheet==="week"?<>{controls}{message || days.map(day=><section key={day.date}>
          <h3>{day.name} · {dateLabel(day.date)}</h3>{renderRows(day.items)}</section>)}</>:
          <div className="cc-stack"><h2>{sheet.title}</h2><p>{sheet.subtitle}</p>
            <strong>{dateLabel(sheet.date)} {time(sheet)}</strong>
            <Link href={sheet.href} className="pr-primary">{sheet.kind.startsWith("order_")?"Открыть заявку":sheet.href.startsWith("/projects/")?"Открыть проект":"К задачам"}</Link>
            <button onClick={()=>setSheet("week")} className="cc-link">Вся неделя</button>
          </div>}
      </div>
    </Sheet>}
  </div>
  </>;
}
