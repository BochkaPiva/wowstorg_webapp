"use client";

import Link from "next/link";
import {AppShell} from "../_ui/AppShell";
import {Icon} from "../_ui/Playroom";
import {SystemHealth} from "../_ui/SystemHealth";
import {useAuth} from "../providers";
import {useJsonResource} from "@/lib/use-json-resource";
import {omskDate} from "@/lib/control-calendar";
import type {AdminAnalyticsData} from "@/server/admin-analytics";

const modules = [
  ["users","Пользователи","Учётные записи и роли","people","lav"],
  ["customers","Заказчики","Компании и дубли","people","mint"],
  ["loyalty","Лояльность","Рейтинг и скидки","spark","peach"],
  ["quality","Качество","Отзывы и оценки","check","mint"],
  ["inventory-audit","Аудит инвентаря","Остатки и расхождения","bag","lav"],
  ["telegram","Telegram","Бот и уведомления","send","lav"],
  ["order-cleanup","Очистка данных","Проверка связей и удаление","trash","red"],
] as const;

function Revenue() {
  const to=omskDate();
  const from=to.slice(0,8)+"01";
  const {data,error,refresh}=useJsonResource<AdminAnalyticsData>("/api/admin/analytics?from="+from+"&to="+to,"Нет данных");
  const value=data?.overview?.finance?.fact?.revenueTotal;
  return <section className="cc-adminhero cc-heroDark cc-card cc-span6">
    <div><span className="cc-pill">{new Date(to).toLocaleDateString("ru-RU",{month:"long",year:"numeric",timeZone:"UTC"})}</span></div>
    <div className="cc-content"><h2>Бизнес-аналитика</h2>
      <strong className="cc-big">{value==null?"—":value.toLocaleString("ru-RU",{maximumFractionDigits:2})+" ₽"}</strong>
      <small>{value!=null?"Фактическая выручка":error||"Загрузка…"}</small>
    </div>
    <div className="cc-heroactions"><Link className="cc-btn" href={"/admin/analytics?tab=overview&month="+to.slice(0,7)}>Открыть аналитику</Link>
      {error && <button className="cc-btn" onClick={()=>void refresh()}>Повторить</button>}</div>
    <svg aria-hidden className="cc-chartart" viewBox="0 0 200 130" fill="none">
      <path d="M10 128C45 10 69 155 108 70S170 100 195 9" stroke="#fff9" strokeWidth="2" strokeDasharray="3 5"/>
      <path d="M150 8q0 20 18 20-18 0-18 20 0-20-18-20 18 0 18-20Z" fill="#ffffff85"/>
    </svg>
  </section>;
}

export default function AdminIndexPage(){
  const {state}=useAuth();
  return <AppShell title="Администрирование">
    {state.status==="authenticated" && state.user.role==="WOWSTORG" ?
      <div className="cc-page">
        <h1 className="cc-head">Администрирование</h1>
        <div className="cc-grid cc-bento"><Revenue/><SystemHealth compact/>
          {modules.map(([path,title,hint,icon,tone])=>
            <Link key={path} href={"/admin/"+path} className={"cc-card cc-module cc-span3"+(tone==="red"?" cc-dangerzone":"")}>
              <span className={"cc-symbol cc-"+tone}><Icon name={icon}/></span>
              <span className="cc-arr"><Icon name="chev" size={16}/></span>
              <div><h2>{title}</h2><p>{hint}</p></div>
            </Link>)}
        </div>
      </div>:<p>Только для сотрудников ВАУСТОРГ</p>}
  </AppShell>;
}
