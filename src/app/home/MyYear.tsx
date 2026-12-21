"use client";

import { createContext, useContext, useState } from "react";
import { omskDate } from "@/lib/control-calendar";
import { useJsonResource } from "@/lib/use-json-resource";
import { reviewYears, type YearReview } from "@/lib/year-review";
import { Icon } from "../_ui/Playroom";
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
    {compact ? <>
      <span>Итоги года</span>
      <strong>{omskDate().slice(0,4)}</strong>
      <span className="gv-watch">Смотреть <Icon name="arrow" size={18}/></span>
    </> : <><Ornament/>Итоги года</>}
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
  const years = reviewYears(current);
  const [year,select] = useState(current);
  const {data,error,refresh} = useJsonResource<YearReview>(
    "/api/dashboard/greenwich?year="+year, "Не удалось собрать итоги"
  );
  return <Sheet centered title="Итоги года" onClose={onClose}>
    <section className="yr-story">
      {years.length > 1 && <div className="yr-years" role="group" aria-label="Год">
        {years.map(y=><button type="button" key={y} aria-pressed={year===y} onClick={()=>select(y)}>{y}</button>)}
      </div>}
      {error ? <div role="alert">{error} <button onClick={()=>void refresh()}>Повторить</button></div>
        : data?.year===year ? <Story key={year} review={data} name={name.trim()} onClose={onClose}/>
        : <div role="status" aria-label="Собираем итоги" className="yr-wait"><Skeleton/><Skeleton/><Skeleton/></div>}
    </section>
  </Sheet>;
}

function wish({count,months:activity,year}:YearReview, name:string, variant=0) {
  const active = activity.filter(Boolean).length;
  const messages = count===0 ? [
    "Пусть в новом году найдётся повод собрать за одним столом всех, по кому вы успели соскучиться.",
    "Желаем почаще оказываться среди гостей. С готовым билетом, свободным вечером и без рации в кармане.",
    "Пусть в новом году у вас появится традиция, которую захочется сохранить лет на двадцать.",
    "Желаем однажды получить приглашение на собственный праздник. Кто-то уже всё придумал, вам осталось выбрать наряд."
  ] : count===1 ? [
    "Желаем ещё много раз услышать в конце вечера «А давайте повторим!» и, главное, найти для этого время.",
    "Пусть в новом году за столом всегда остаётся место для старого друга и для кого-то нового.",
    "Пусть одна случайная встреча в новом году обернётся большой дружбой или любимым проектом. А лучше и тем, и другим.",
    "Желаем, чтобы одна из тех идей, которые вы записали в заметки и отложили до лучших времён, наконец вышла на сцену."
  ] : active>=9 ? [
    "Пусть в новом году в календаре останутся свободные выходные. И пусть кто-нибудь устроит праздник специально для вас.",
    "Желаем хотя бы раз услышать «Мы всё взяли на себя» и с чистой совестью уйти танцевать.",
    "Пусть в новом году в расписании первым делом появится отпуск. С билетами, морем и выключенным рабочим чатом.",
    "Желаем, чтобы среди всех дат нового года были и такие, когда за организацию отвечают другие, а вам остаётся только прийти."
  ] : count>=10 ? [
    "Пусть монтаж заканчивается пораньше, кофе остаётся горячим, а гости просят ещё один танец.",
    "Желаем в разгар сезона получать только хорошие новости. Зал готов, звук проверили, курьер с пиццей уже у входа.",
    "Пусть всё нужное приезжает вовремя, техника работает с первой попытки, а на общее фото успевает вся команда.",
    "Желаем, чтобы в самый насыщенный месяц года в календаре осталось место для спонтанной поездки за город."
  ] : [
    "Пусть в новом году даже самые смелые идеи встречают в команде короткое «Давайте попробуем!».",
    "Желаем больше встреч, после которых ещё неделю пересматриваешь фотографии и улыбаешься.",
    "Пусть в новом году у вас будет проект, о котором захочется рассказать даже незнакомцу в поезде.",
    "Желаем чаще слышать прямо со сцены «А теперь аплодисменты тем, кто всё это придумал!»"
  ];
  const seed = Array.from(name).reduce((s,letter)=>s+letter.charCodeAt(0),year);
  return messages[(seed+variant) % messages.length];
}

const days = ["Понедельник","Вторник","Среда","Четверг","Пятница","Суббота","Воскресенье"];
const kinds = (n:number) => units(n,"вид","вида","видов")+" реквизита";
const pieces = (n:number) => units(n,"штука","штуки","штук");
const shortDate = (date:string) => new Date(date).toLocaleDateString("ru-RU",{day:"numeric",month:"long",timeZone:"UTC"});

const ideas = [
  {name:"Дженга", title:"Башня знакомств", text:"Перед каждым ходом игрок рассказывает один факт о себе. Кто из гостей первым найдёт три совпадения с другими игроками?", art:"jenga"},
  {name:"Кольцеброс", title:"Дружеский зачёт", text:"Раздайте гостям по кольцу. Для победы нужны три попадания подряд от трёх разных людей. Кто быстрее соберёт свою команду?", art:"rings"},
  {name:"Колесо", title:"Музыкальный финал", text:"Закрепите за каждым сектором хит одного десятилетия. Пусть именинники месяца по очереди крутят колесо и выбирают треки для танцпола.", art:"wheel"}
];

function Recommendation({item}:{item:NonNullable<YearReview["suggestion"]>}) {
  return <>
    <p>На следующую встречу</p>
    <h3>{item.name}</h3>
    <p>{item.pairedWith
      ? "В Grinvich этот реквизит брали вместе с «"+item.pairedWith+"». Попробуете такую пару?"
      : "Идея из каталога ВАУСТОРГ. В этом году вы ещё не брали эту позицию."}</p>
    <div className="yr-idea-art" data-art="snowball" aria-hidden/>
    <a className="yr-action" href={"/catalog?item=" + encodeURIComponent(item.id)}
      target="_blank" rel="noopener noreferrer">Посмотреть в каталоге</a>
  </>;
}

function Story({review, name, onClose}:{review:YearReview; name:string; onClose:()=>void}) {
  const {year,count,months:activity,popular,first,distinct,weekdays,units:issued,largest,rank,suggestion} = review;
  const peak = Math.max(...activity,1);
  const dayPeak = Math.max(...(weekdays ?? []),1);
  const active = activity.filter(Boolean).length;
  const [month,setMonth] = useState(Math.max(0,activity.indexOf(peak)));
  const [day,setDay] = useState(Math.max(0,weekdays?.indexOf(dayPeak) ?? 0));
  const [idea,setIdea] = useState(0);
  const [variant,setVariant] = useState(0);
  const [step,setStep] = useState(0);
  const scenes = [
    "cover", first && "first", count>1 && "calendar", count>1 && weekdays?.length && "weekday",
    issued>0 && "volume", count>1 && largest && "largest", popular.length && "props",
    count>1 && rank && "rank", suggestion && "suggestion", (count<2 || !suggestion) && "idea", "card"
  ].filter(Boolean);
  const current = Math.min(step,scenes.length-1);
  const scene = scenes[current];
  const end = current===scenes.length-1;
  const next = ()=>end ? onClose() : setStep(current+1);
  const prev = ()=>setStep(Math.max(0,current-1));
  return <>
    <div className="yr-progress" role="progressbar" aria-label="Страница итогов" aria-valuenow={current+1} aria-valuemin={1} aria-valuemax={scenes.length}>
      {scenes.map((s,i)=><i key={String(s)} data-on={i<=current}/>)}
    </div>
    <div aria-live="polite">
    <div className="yr-frame" key={String(scene)} data-scene={scene}
      onTouchStart={e=>{
        if(e.touches.length===1 && !(e.target as HTMLElement).closest("button,input,a")) {
          e.currentTarget.dataset.x=String(e.touches[0].clientX);
          e.currentTarget.dataset.y=String(e.touches[0].clientY);
        } else delete e.currentTarget.dataset.x;
      }}
      onTouchEnd={e=>{
        const {dataset}=e.currentTarget;
        const dx=e.changedTouches[0].clientX-Number(dataset.x);
        const dy=e.changedTouches[0].clientY-Number(dataset.y);
        delete dataset.x;
        if(Math.abs(dx)>Math.max(52,Math.abs(dy)*1.6)) {
          if(dx>0)prev(); else if(!end)next();
        }
      }}>
      {scene==="cover" && <>
        <p>{name || "Grinvich"}</p>
        <h3>{count===0 ? "Вам открытка!" : count===1 ? "Одна заявка" : orders(count)}</h3>
        <p>{count===0 ? "Мы собрали идеи для следующей встречи и приготовили вам новогоднее пожелание."
          : count===1 ? "Давайте вспомним вашу аренду и подберём идею для следующего праздника."
          : active===12 ? "В этом году у вас были заявки каждый месяц!" : active===1 ? "Все заявки пришлись на один месяц." : "Месяцев с заявками — "+active+" из 12."}</p>
        <div aria-hidden className="yr-big">{year}</div><div className="yr-art" aria-hidden/>
      </>}
      {scene==="first" && first && <>
        <p>{count===1?"Ваша аренда":"Первая аренда года"}</p>
        <h3>{shortDate(first)}</h3>
        <div className="yr-ticket">
          <span>Grinvich</span><span>{year}</span>
          <strong>{days[(new Date(first).getUTCDay()+6)%7]}</strong>
          <span>{name || "ВАУСТОРГ"}</span>
          <i aria-hidden/>
        </div>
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
      {scene==="weekday" && <>
        <p>В какие дни начиналась аренда</p>
        <h3>{days[day]}</h3>
        <p>{orders(weekdays[day])}{weekdays[day]===dayPeak?" · самый частый день":""}</p>
        <div className="yr-days">{weekdays.map((n,i)=>
          <button type="button" key={i} aria-pressed={day===i} aria-label={days[i]+", "+orders(n)} onClick={()=>setDay(i)}>
            <span>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"][i]}</span>
            <b style={{width:Math.max(5,100*n/dayPeak)+"%"}}>{n}</b>
          </button>)}</div>
      </>}
      {scene==="volume" && <>
        <p>Со склада за год</p>
        <h3>{pieces(issued)}</h3>
        <p>В ваших заявках — {kinds(distinct)}.</p>
        <div className="yr-idea-art" data-art="drum" aria-hidden/>
      </>}
      {scene==="largest" && largest && <>
        <p>{largest.distinct>1?"Самая разнообразная подборка":"Одна из ваших подборок"}</p>
        <h3>{shortDate(largest.date)}</h3>
        <dl className="yr-receipt">
          <div><dt>Видов реквизита</dt><dd>{largest.distinct}</dd></div>
          <div><dt>Всего штук</dt><dd>{largest.units}</dd></div>
        </dl>
      </>}
      {scene==="props" && <>
        <p>{kinds(distinct)} за год</p>
        <h3>{count===1?"В вашей заявке":popular[0].count===1?"В подборках года":"Брали чаще всего"}</h3>
        <ol>{popular.map((item,i)=><li key={i}>
          <b>{i+1}</b><span>{item.name}</span>{count>1 && <strong>{orders(item.count)}</strong>}
        </li>)}</ol>
        {distinct>popular.length && <p>И ещё {kinds(distinct-popular.length)}.</p>}
      </>}
      {scene==="rank" && rank && <>
        <p>По числу закрытых заявок</p>
        <h3>{rank.place}-е место</h3>
        <p>Среди сотрудников Grinvich с закрытыми заявками за год. Всего участников — {rank.total}.</p>
        <div aria-hidden className="yr-medal"><b>{rank.place}</b></div>
      </>}
      {scene==="suggestion" && suggestion && <Recommendation item={suggestion}/>}
      {scene==="idea" && <>
        <p>Игра для гостей</p>
        <div className="yr-tabs">{ideas.map(({name},i)=><button key={name} type="button" aria-pressed={idea===i} onClick={()=>setIdea(i)}>{name}</button>)}</div>
        <h3>{ideas[idea].title}</h3>
        <p>{ideas[idea].text}</p>
        <div className="yr-idea-art" data-art={ideas[idea].art} key={idea} aria-hidden/>
      </>}
      {scene==="card" && <>
        <p>{name || "От команды ВАУСТОРГ"}</p>
        <h3>С Новым годом!</h3>
        <p>{wish(review,name,variant)}</p>
        <button type="button" className="yr-another" onClick={()=>setVariant(variant+1)}>Ещё пожелание</button>
        <div className="yr-art" aria-hidden/>
      </>}
    </div>
    </div>
    <div className="yr-controls">
      {current>0 && <button type="button" onClick={prev}>Назад</button>}
      <button type="button" onClick={next}>{end?"Готово":scenes[current+1]==="card"?"Прочитать пожелание":"Дальше"}</button>
    </div>
  </>;
}
