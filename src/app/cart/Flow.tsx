"use client";

import Link from "next/link";
import {useEffect,useRef,useState,type ReactNode,type Dispatch,type SetStateAction,type ComponentProps} from "react";
import {Sheet} from "../_ui/Mobile";
import {Icon} from "../_ui/Playroom";
import type {OrderServicePaymentMethod} from "@/lib/order-service-internal-costs";

type SymbolName=ComponentProps<typeof Icon>["name"];

export function CheckoutHeader({details,back,href}:{details:boolean;back:()=>void;href:string}) {
  return <header className="cf-header">
    {details ? <button onClick={back}><Icon name="back" size={17}/>Корзина</button> :
      <Link href={href}><Icon name="back" size={17}/>В каталог</Link>}
    <h1>{details?"Оформление заявки":"Корзина"}</h1>
    <nav aria-label="Этапы оформления">
      <button onClick={back} disabled={!details} aria-current={details?undefined:"step"}>
        <b>{details?<Icon name="check" size={15}/>:1}</b> Состав</button>
      <i/><span aria-current={details?"step":undefined}><b>2</b> Оформление</span>
    </nav>
  </header>;
}

export function ResponsiveAction({total,disabled,label,action,pending}:{
  total:string;disabled:boolean;label:string;action:()=>void;pending:boolean;
}) {
  return <div className="cf-action">
    <div><small>Итого</small><strong key={total} aria-live="polite">{total}</strong></div>
    <button className="cf-primary" onClick={action} disabled={disabled} aria-busy={pending}>{label}</button>
  </div>;
}

export function PriceSummary({rows,children,caption}:{rows:[string,string,"coupon"?][];children:ReactNode;caption:string}) {
  return <section className="cf-card cf-summary">
    <h2>Ваша корзина</h2>
    <dl aria-live="polite">{rows.map(([label,value,kind])=><div key={label} data-dino={kind}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {children}
    <p>{caption}</p>
  </section>;
}

export function CartComposition({count,clear,children}:{count:number;clear:()=>void;children:ReactNode}) {
  return <section className="cf-card cf-composition" aria-labelledby="cf-composition-title">
    <header><h2 id="cf-composition-title">Реквизит <small> · {count} поз.</small></h2>
      {count>1 && <button onClick={clear}>Очистить</button>}</header>
    <ul>{children}</ul>
  </section>;
}

export function CheckoutDetails({title,children}:{title:string;children:ReactNode}) {
  return <section className="cf-card cf-details"><h2>{title}</h2>{children}</section>;
}

type EditProps<T> = {
  title:string;panelTitle?:string;icon:SymbolName;value:T;hint?:string;onSave:(value:T)=>void;
  validate?:(draft:T)=>string|null|undefined;disabled?:boolean;variant?:string;
  children:(draft:T,set:Dispatch<SetStateAction<T>>)=>ReactNode;
};

function Editor<T>({title,value,onSave,validate,children,close}:EditProps<T>&{close:()=>void}) {
  const [draft,setDraft]=useState<T>(()=>value);
  const [initial]=useState(()=>JSON.stringify(value));
  const error=validate?.(draft);
  const dirty=JSON.stringify(draft)!==initial;
  const [cancel,setCancel]=useState(false);
  const confirmExit=useRef(false);
  const done=useRef(false);
  const finish=(save:boolean)=>{
    if(done.current) return;
    if(!save && dirty && !confirmExit.current){setCancel(true);return;}
    if(save && error)return;
    done.current=true;
    if(save) onSave(draft);
    if(history.state?.cartSheet===title) history.back();
    close();
  };
  useEffect(()=>{
    if(history.state?.cartSheet!==title)history.pushState({cartSheet:title},"",location.href);
    const back=()=>{
      if(done.current)return;
      if(dirty) { history.pushState({cartSheet:title},"",location.href);setCancel(true); }
      else close();
    };
    window.addEventListener("popstate",back);
    return ()=>window.removeEventListener("popstate",back);
  },[close,dirty,title]);
  return <Sheet title={title} beforeClose={()=>{
    if(!dirty)return true;
    setCancel(true);
    return false;
  }} onClose={()=>finish(false)}>
    <div className="cf-editor">
      {children(draft,setDraft)}
      {error && <div role="alert">{error}</div>}

      <footer>
        {cancel?<><strong>Отменить несохранённые изменения?</strong><button onClick={()=>{confirmExit.current=true;finish(false)}}>Отменить изменения</button>
          <button className="cf-primary" onClick={()=>setCancel(false)}>Продолжить</button></>:
          <><button onClick={()=>finish(false)}>Отмена</button>
          <button className="cf-primary" disabled={Boolean(error)} onClick={()=>finish(true)}>Сохранить</button></>}
      </footer>
    </div>
  </Sheet>;
}

export function EditRow<T>(props: EditProps<T>) {
  const [open,setOpen]=useState(false);
  const {title,icon,hint,disabled,variant}=props;
  return <>
    <button className={"cf-edit "+(variant??"")} type="button" onClick={()=>setOpen(true)} disabled={disabled} aria-haspopup="dialog">
      <i><Icon name={icon} size={19}/></i>
      <span>{title}{hint && <small>{hint}</small>}</span>
      {!disabled && <Icon name="chev" size={16}/>}
    </button>
    {open && <Editor {...props} title={props.panelTitle??title} close={()=>setOpen(false)}/>}
  </>;
}

export type Service={name:string;enabled:boolean;price:string;cost:string;method:OrderServicePaymentMethod;comment:string};
export function Services({value,onChange,staff}:{value:Service[];onChange:(services:Service[])=>void;staff:boolean}) {
  return value.map((s,i)=>{
    const patch=(change:Partial<Service>)=>onChange(value.map((item,k)=>k===i?{...item,...change}:item));
    return <section key={s.name} className="cf-service">
      <label><input type="checkbox" checked={s.enabled} onChange={e=>patch({enabled:e.target.checked})}/>{s.name}</label>
      {s.enabled && <div>
        {staff && <>
          <label>Стоимость, ₽<input inputMode="decimal" value={s.price} placeholder="0" onChange={e=>patch({price:e.target.value})}/></label>
          <label>Внутренние расходы, ₽<input inputMode="decimal" value={s.cost} placeholder="Необязательно" onChange={e=>patch({cost:e.target.value})}/></label>
          <label>Оплата расходов<select value={s.method} onChange={e=>patch({method:e.target.value as OrderServicePaymentMethod})}><option value="NON_CASH">Безнал</option><option value="CASH">Наличные</option></select></label>
        </>}
        <label>Комментарий<input value={s.comment} onChange={e=>patch({comment:e.target.value})}/></label>
      </div>}
    </section>;
  });
}

export function PeoplePicker({choices,value,onChange,allowNew=false}:{
  choices:{id:string;name:string;hint?:string}[];value:string;onChange:(v:string)=>void;allowNew?:boolean;
}){
  const [query,setQuery]=useState(allowNew?value:"");
  const matches=choices.filter(c=>c.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <input type="search" aria-label="Поиск" placeholder={allowNew?"Поиск или новое название":"Поиск сотрудника"} value={query}
      onChange={e=>{setQuery(e.target.value);if(allowNew)onChange(e.target.value)}}/>
    <div className="cf-options">
      {matches.map(c=><button key={c.id} aria-pressed={value===(allowNew?c.name:c.id)}
        onClick={()=>{onChange(allowNew?c.name:c.id);if(allowNew)setQuery(c.name)}}>
        {c.name}{c.hint && <small>{c.hint}</small>}
      </button>)}
      {!matches.length && <p>{allowNew && query.trim()?"Будет создан новый заказчик":"Ничего не найдено"}</p>}
    </div>
  </>;
}
