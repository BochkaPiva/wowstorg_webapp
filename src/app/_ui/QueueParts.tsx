"use client";

import Link from "next/link";
import Image from "next/image";
import {useState} from "react";
import {Icon} from "./Playroom";
import {Sheet} from "./Mobile";
import {orderStatusLabelRu, type OrderStatus} from "./OrderStatusStepper";

export function QueueModes({warehouse=false}:{warehouse?:boolean}) {
  return <nav className="cc-tabs cc-modes" aria-label="Режим очереди">
    <Link href="/work" aria-current={!warehouse?"page":undefined}>Вся работа</Link>
    <Link href="/warehouse/queue" aria-current={warehouse?"page":undefined}>Заявки склада</Link>
  </nav>;
}

const stages = ["SUBMITTED","ESTIMATE_SENT","APPROVED_BY_GREENWICH","PICKING","ISSUED","RETURN_DECLARED","CLOSED"] as const;
const short = ["Новая","Смета","Соглас.","Сборка","Выдача","Приёмка","Закрыта"];
const phases = ["NEW","ESTIMATING","WAITING_CLIENT","APPROVED","PREPARING","IN_PROGRESS","CLOSING","DONE"];
const phaseNames = ["Старт","Расчёт","Клиент","Согласовано","Подгот.","Событие","Итоги","Готово"];
export function QueueSteps({status,phase}:{status?:OrderStatus;phase?:string}) {
  const change = status==="CHANGES_REQUESTED";
  const labels = status ? stages.map((s,i)=>change && i===1?"Правки":orderStatusLabelRu[s]) : phaseNames;
  const index = status ? stages.findIndex(s=>s===(change?"ESTIMATE_SENT":status)) : phases.indexOf(phase??"");
  if (index<0) return null;
  return <div className="cc-qstep" style={{gridTemplateColumns:"repeat("+labels.length+",minmax(0,1fr))"}} role="list" aria-label="Этапы">
    <div aria-hidden className="cc-qtrack" style={{left:50/labels.length+"%",right:50/labels.length+"%"}}>
      <i style={{width:index*100/(labels.length-1)+"%"}}/>
    </div>
    {labels.map((label,i)=><div key={i} role="listitem" aria-label={label} aria-current={index===i?"step":undefined}
      className={"cc-qnode "+(i===index?"cc-current":i<index?"cc-done":"")}>
      <b aria-hidden>{i<index?<Icon name="check" size={14}/>:i+1}</b>
      <small><span className="cc-qfull">{label}</span><span className="cc-qshort">{!status?["Старт","Цена","Клиент","Согл.","План","День","Итог","Готово"][i]:change&&i===1?label:short[i]}</span></small>
    </div>)}
  </div>;
}

export function QueuePhoto({id}:{id?:string|null}) {
  const [failed,setFailed]=useState(false);
  return <span className="cc-thumb">{id && !failed ?
    <Image unoptimized width={38} height={38} src={"/api/inventory/positions/"+id+"/photo?w=160"} alt="" onError={()=>setFailed(true)}/>
    :<Icon name="bag" size={18}/>}</span>;
}

export function QueueNote({id,note,refresh}:{id:string;note?:string|null;refresh:()=>void}) {
  const [draft,setDraft]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [saved,setSaved]=useState(false);
  async function save(){
    if (busy || draft==null) return;
    setBusy(true);
    try {
      const response=await fetch("/api/orders/"+id+"/internal-note",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({note:draft.trim()||null})});
      if(!response.ok) throw new Error();
      setDraft(null);setSaved(true);refresh();
    } catch {setError("Комментарий не сохранён. Повторите попытку.");}
    finally {setBusy(false);}
  }
  return <div className="cc-note">
    {note && <p>{note}</p>}
    <button className="cc-link" onClick={()=>{setDraft(note??"");setError("");setSaved(false)}}>{note?"Изменить комментарий":"Добавить комментарий"}</button>
    {saved && <small role="status">Сохранено</small>}
    {draft!==null && <Sheet centered title="Комментарий склада" beforeClose={() => !busy} onClose={() => setDraft(null)}>
      <textarea className="cc-textarea" maxLength={5000} aria-label="Комментарий" rows={5} value={draft} disabled={busy} onChange={event=>setDraft(event.target.value)}/>
      {error && <p role="alert">{error}</p>}
      <button className="pr-primary" disabled={busy} onClick={save}>{busy?"Сохраняем…":"Сохранить"}</button>
    </Sheet>}
  </div>;
}
