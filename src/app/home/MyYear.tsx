"use client";

import { createContext, useContext, useState } from "react";
import { omskDate } from "@/lib/control-calendar";
import { useJsonResource } from "@/lib/use-json-resource";
import type { YearReview } from "@/lib/year-review";
import { Sheet } from "../_ui/Mobile";
import { Skeleton } from "../_ui/Skeleton";
import "./year.css";

export const YearContext = createContext<(open:boolean)=>void>(()=>{});

function Ornament() {
  return <svg viewBox="0 0 48 56" width="44" height="52" aria-hidden="true">
    <path d="M25 0v13" stroke="#78669f" strokeWidth="1.4"/>
    <path fill="#b77b1a" d="M20 13h10v7H20z"/>
    <circle cx="25" cy="33" r="16" fill="#5227ac"/>
    <circle cx="23" cy="31" r="14" fill="#7347dc"/>
    <path fill="#ffdf66" d="M25 21q0 10 10 11-10 1-10 11-1-10-10-11 9-1 10-11"/>
    <path d="M14 28q1-4 5-5" stroke="#e8d7ff" strokeWidth="2.4" strokeLinecap="round" fill="none"/>
  </svg>;
}

export function YearButton({compact,onOpen}:{compact?:boolean;onOpen?:()=>void}) {
  const show = useContext(YearContext);
  return <button className={compact ? "yr-entry yr-mobile" : "yr-entry"} type="button" aria-haspopup="dialog"
    onClick={()=>{onOpen?.();show(true)}}>
    <Ornament/>Итоги года
  </button>;
}

const months = "Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(" ");
const plurals = new Intl.PluralRules("ru");
function units(n:number, one:string, few:string, many:string) {
  const form = plurals.select(n);
  return n+" "+(form==="one"?one:form==="few"?few:many);
}
const orders = (n:number) => units(n,"заявка","заявки","заявок");

export function YearStory({name,onClose}:{name:string;onClose:()=>void}) {
  const current = Number(omskDate().slice(0,4));
  const [year,select] = useState(current);
  const {data,error,refresh} = useJsonResource<YearReview>(
    "/api/dashboard/greenwich?year="+year, "Не удалось собрать итоги"
  );
  return <Sheet centered title="Итоги года" onClose={onClose}>
    <section className="yr-story">
      <div className="yr-years" role="group" aria-label="Год">
        {[current-1,current].map(y=><button type="button" key={y} aria-pressed={year===y} onClick={()=>select(y)}>{y}</button>)}
      </div>
      {error ? <div role="alert">{error} <button onClick={()=>void refresh()}>Повторить</button></div>
        : data?.year===year ? <Story key={year} review={data} name={name.trim()} onClose={onClose}/>
        : <div role="status" aria-label="Собираем итоги" className="yr-wait"><Skeleton/><Skeleton/><Skeleton/></div>}
    </section>
  </Sheet>;
}

function wish({count,months:activity,year}:YearReview, name:string) {
  const active = activity.filter(Boolean).length;
  const messages = count===0 ? [
    "Пусть в новом году найдётся повод собрать за одним столом всех, по кому вы успели соскучиться.",
    "Желаем в новом году почаще оказываться среди гостей, отдыхать и встречаться с друзьями."
  ] : count===1 ? [
    "Пусть в новом году у вас будет повод сказать «Давайте повторим!» и возможность собрать тех же людей ещё раз.",
    "Желаем, чтобы в новом году за столом всегда оставалось место для старого друга и для кого-то нового."
  ] : active>=9 ? [
    "Пусть в новом году в календаре останутся свободные выходные. И пусть кто-нибудь устроит праздник специально для вас.",
    "Желаем, чтобы среди всех дат нового года были и такие, когда за организацию отвечают другие, а вам остаётся только прийти."
  ] : count>=10 ? [
    "Желаем, чтобы в новом году всё нужное приезжало вовремя, техника работала с первой попытки, а на общее фото успевала вся команда.",
    "Пусть в новом году монтаж заканчивается пораньше, кофе остаётся горячим, а гости просят ещё один танец."
  ] : [
    "Пусть в новом году даже самые смелые идеи встречают в команде короткое «Давайте попробуем!».",
    "Желаем в новом году больше встреч, после которых ещё неделю пересматриваешь фотографии и улыбаешься."
  ];
  const seed = Array.from(name).reduce((s,letter)=>s+letter.charCodeAt(0),year);
  return messages[seed % messages.length];
}

function Story({review, name, onClose}:{review:YearReview; name:string; onClose:()=>void}) {
  const {year,count,months:activity,popular,first,distinct} = review;
  const peak = Math.max(...activity,1);
  const active = activity.filter(Boolean).length;
  const [month,setMonth] = useState(Math.max(0,activity.indexOf(peak)));
  const [step,setStep] = useState(0);
  const start = first ? new Date(first).toLocaleDateString("ru-RU",{day:"numeric",month:"long",timeZone:"UTC"}) : null;
  const scenes = ["cover", ...(count>1?["calendar"]:[]), ...(popular.length?["props"]:[]), "card"];
  const scene = scenes[step];
  const end = step===scenes.length-1;
  const next = ()=>end ? onClose() : setStep(step+1);
  return <>
    <div className="yr-progress" aria-hidden>{scenes.map((s,i)=><i key={s} data-on={i<=step}/>)}</div>
    <div className="yr-frame" key={scene} data-scene={scene} aria-live="polite">
      {scene==="cover" && <>
        <p>{name || "Grinvich"}</p>
        <h3>{count===0 ? "Вам открытка!" : count===1 ? "Одна заявка" : orders(count)}</h3>
        <p>{count===0 ? "Команда ВАУСТОРГ приготовила для вас новогоднее пожелание."
          : count===1 ? (start ? "Начало аренды — "+start+"." : "За "+year+" год.") + " Спасибо, что выбрали наш реквизит!"
          : (start ? "Первая аренда — "+start+". " : "") + (active===12?"Заявки были каждый месяц.":active===1?"Все заявки пришлись на один месяц.":"Активных месяцев — "+active+".")}</p>
        <div aria-hidden="true" className="yr-big">{year}</div><div className="yr-art" aria-hidden/>
      </>}
      {scene==="calendar" && <>
        <p>Начало аренды по месяцам</p>
        <h3>{months[month]}</h3>
        <p>{orders(activity[month])}{activity[month]===peak?" · максимум за год":""}</p>
        <div className="yr-bars">{activity.map((n,i)=>
          <button key={i} type="button" aria-pressed={month===i} aria-label={months[i]+", "+orders(n)} onClick={()=>setMonth(i)}>
            <i style={{height:Math.max(3,140*n/peak),animationDelay:i*22+"ms"}}/>{months[i][0]}
          </button>)}</div>
      </>}
      {scene==="props" && <>
        <p>{distinct ? units(distinct,"вид","вида","видов")+" реквизита за год" : "Grinvich"}</p>
        <h3>{count===1?"В вашей заявке":popular[0].count===1?"В подборках года":"Брали чаще всего"}</h3>
        <ol>{popular.map((item,i)=><li key={i}>
          <b>{i+1}</b><span>{item.name}</span>{count>1 && <strong>{orders(item.count)}</strong>}
        </li>)}</ol>
        {distinct>popular.length && <p>И ещё {units(distinct-popular.length,"вид","вида","видов")} реквизита.</p>}
      </>}
      {scene==="card" && <>
        <p>{name ? "Grinvich · "+name : "От команды ВАУСТОРГ"}</p>
        <h3>С Новым годом!</h3>
        <p>{wish(review,name)}</p>
        <div aria-hidden="true" className="yr-art"/>
      </>}
    </div>
    <div className="yr-controls">
      {step>0 && <button type="button" onClick={()=>setStep(step-1)}>Назад</button>}
      <button type="button" onClick={next}>{end?"Готово":scenes[step+1]==="card"?"Прочитать пожелание":"Дальше"}</button>
    </div>
    <details><summary>Как мы считали</summary>Закрытые заявки за {year} год по дате начала аренды, без дополнительных выдач. Каждый вид выданного реквизита считаем один раз за заявку.</details>
  </>;
}
