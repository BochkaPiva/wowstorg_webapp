"use client";

import {useEffect, useRef, useState, type RefObject} from "react";
import {addDays, normalizeCatalogDates, todayDateOnly} from "@/lib/catalogDates";
import {billableRentalDaysFromDateOnly, type RentalPartOfDay} from "@/lib/rental-days";
import {Icon} from "../_ui/Playroom";
import {EditionPanel} from "./EditionPanel";

export type RentalDates = ReturnType<typeof normalizeCatalogDates>;
type Props = {
  value: RentalDates;
  partner: boolean;
  onApply:(dates:RentalDates,signal:AbortSignal)=>Promise<void>;
  checkout?:boolean;
  disabled?:boolean;
};
const format = new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long"});
const short = new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short"});
const monthFormat = new Intl.DateTimeFormat("ru-RU",{month:"long",year:"numeric"});
function date(iso:string){return new Date(iso+"T12:00:00");}
function range(start:string,end:string){
  if(!end)return format.format(date(start))+" …";
  if(start>end)return "Выберите период";
  return format.formatRange(date(start),date(end)).replace(/\s*–\s*/g,"–");
}
function first(iso:string){return iso.slice(0,7)+"-01";}
function next(iso:string){return first(addDays(iso,32));}
function readyFor(start:string){const day=addDays(start,-1);return day<todayDateOnly()?todayDateOnly():day;}

export function Period({value,partner,onApply,checkout,disabled}:Props) {
  const [open,setOpen]=useState(false);
  const anchor=useRef<HTMLButtonElement>(null);
  const {startDate:a,endDate:b,readyByDate,rentalStartPartOfDay:start,rentalEndPartOfDay:end}=value;
  return <>
    <button ref={anchor} type="button" className={"ed-period"+(checkout?" cf-date":"")} disabled={disabled}
      aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>
      <i><Icon name="calendar" size={18}/></i>
      <span><small>Период аренды</small><strong>{range(a,b)}</strong>
        <small>Выдача {start==="MORNING"?"утром":"вечером"} · возврат {end==="MORNING"?"утром":"вечером"}</small>
      </span>
      {(partner||checkout) && <span className="ed-ready"><small>Готовность</small>{short.format(date(partner||disabled?readyByDate:readyFor(a)))}</span>}
      {!disabled && <span aria-hidden>›</span>}
    </button>
    {open && <Editor anchor={anchor} value={value} partner={partner} onApply={onApply} onClose={()=>setOpen(false)}/>}
  </>;
}

function Editor({value,partner,onApply,anchor,onClose}:Props & {anchor:RefObject<HTMLButtonElement|null>;onClose:()=>void}){
  const today=todayDateOnly();
  const [draft,setDraft]=useState(value);
  const [month,setMonth]=useState(first(value.startDate<today?today:value.startDate));
  const [ready,setReady]=useState(false);
  const [hover,setHover]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const request=useRef<AbortController|null>(null);
  useEffect(()=>()=>request.current?.abort(),[]);
  const {startDate:a,endDate:b,readyByDate:r}=draft;
  const conflict=partner && (r>a || r<today);
  const days=b && b>=a?billableRentalDaysFromDateOnly(draft):0;
  const preview=!b && !ready?hover:"";
  const lo=preview && preview<a?preview:a, hi=preview && preview>a?preview:b||a;

  function pick(day:string){
    setError("");setHover("");
    if(ready){setDraft({...draft,readyByDate:day});setReady(false);return;}
    if(b){setDraft({...draft,startDate:day,endDate:""});return;}
    const [startDate,endDate]=[a,day].sort();
    setDraft({...draft,startDate,endDate,...(startDate===endDate?{rentalStartPartOfDay:"MORNING",rentalEndPartOfDay:"EVENING"} as const:{})});
  }
  async function apply(){
    if(!b||conflict||busy||ready||a<today)return;
    const controller=new AbortController();
    request.current=controller;setBusy(true);setError("");
    try{
      await onApply(normalizeCatalogDates({...draft,readyByDate:partner?r:readyFor(a)}),controller.signal);
      if(!controller.signal.aborted)onClose();
    }catch(cause){
      if(!controller.signal.aborted){
        setError(cause instanceof Error?cause.message:"Не удалось проверить доступность");
        setBusy(false);
      }
    }
  }
  function time(label:string,key:"rentalStartPartOfDay"|"rentalEndPartOfDay",day:string){
    return <label><span>{label} <small>{day?short.format(date(day)):""}</small></span>
      <select aria-label={label} disabled={a===b||busy} value={draft[key]}
        onChange={e=>setDraft({...draft,[key]:e.target.value as RentalPartOfDay})}>
        <option value="MORNING">Утро</option><option value="EVENING">Вечер</option>
      </select>
    </label>;
  }
  return <EditionPanel calendar title="Выберите период" anchor={anchor} onClose={onClose} onDismiss={()=>request.current?.abort()}>
    <div className="pr-grip"/>
    <header><h2>{ready?"Готовность к дате":"Выберите период"}</h2><button data-dismiss type="button" aria-label="Закрыть"><Icon name="close"/></button></header>
    <div className="ed-scroll">
      <div className="ed-choice" aria-live="polite"><strong>{ready?format.format(date(r)):range(a,b)}</strong>
        {!!days && !ready && <span>{days} {({one:"день",few:"дня",many:"дней"} as Record<string,string>)[new Intl.PluralRules("ru").select(days)]??"дн."}</span>}
      </div>
      <p>{ready?"Выберите дату не позже начала аренды":b?"Выберите первый и последний день. Для суток нажмите дважды на одну дату.":"Теперь выберите последний день аренды"}</p>
      <div className="ed-body">
        <div className="ed-months" onMouseLeave={()=>setHover("")}>
          <button type="button" aria-label="Предыдущий месяц" disabled={month<=first(today)} onClick={()=>setMonth(first(addDays(month,-1)))}>‹</button>
          <button type="button" aria-label="Следующий месяц" disabled={ready&&next(month)>a} onClick={()=>setMonth(next(month))}>›</button>
          {[month,next(month)].map(m=><div key={m} className="ed-month">
            <h3>{monthFormat.format(date(m)).replace(" г.","")}</h3>
            <div className="ed-days">
              {["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(d=><small key={d}>{d}</small>)}
              {Array.from({length:date(addDays(next(m),-1)).getDate()},(_,i)=>{
                const d=addDays(m,i);
                return <button type="button" key={d} aria-label={d} aria-current={d===today?"date":undefined}
                  aria-pressed={ready?d===r:d===a||d===b} data-range={!ready&&d>=lo&&d<=hi}
                  data-start={d===lo} data-end={d===hi} data-ready={partner&&d===r}
                  style={i===0?{gridColumnStart:(date(m).getDay()+6)%7+1}:undefined}
                  disabled={busy||d<today||(ready&&d>a)}
                  onPointerEnter={e=>{if(!b && e.pointerType==="mouse")setHover(d);}}
                  onClick={()=>pick(d)}><span>{i+1}</span></button>;
              })}
            </div>
          </div>)}
        </div>
        <aside>
          {partner && <button type="button" aria-pressed={ready} disabled={busy} onClick={()=>{
            setReady(!ready);setMonth(first(ready?a:conflict?a:r));
          }}>Готовность <b>{ready?"Отмена":short.format(date(r))}</b></button>}
          {conflict && <p role="alert">Укажите готовность от сегодняшней даты до начала аренды.</p>}
          {time("Выдача","rentalStartPartOfDay",a)}
          {time("Возврат","rentalEndPartOfDay",b)}
        </aside>
      </div>
    </div>
    <footer><small role="status">{error||"Доступность уточняется после применения"}</small>
      <button type="button" disabled={!b||busy||conflict||ready||a<today} onClick={apply}>{busy?"Проверяем…":"Применить"}</button></footer>
  </EditionPanel>;
}
