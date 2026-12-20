"use client";

import { useState } from "react";
import { omskDate } from "@/lib/control-calendar";
import { useJsonResource } from "@/lib/use-json-resource";
import type { YearReview } from "@/lib/year-review";
import { Sheet } from "../_ui/Mobile";
import { Icon } from "../_ui/Playroom";

const months = "Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(" ");
const plural = new Intl.PluralRules("ru");
function orders(count:number) {
  const suffix = plural.select(count);
  return count+" "+(suffix==="one"?"заявка":suffix==="few"?"заявки":"заявок");
}

export function MyYear() {
  const current = Number(omskDate().slice(0,4));
  const [year,select] = useState<number|null>(null);
  const {data,error,refresh} = useJsonResource<YearReview>(
    year ? "/api/dashboard/greenwich?year="+year : null, "Не удалось собрать итоги"
  );
  const review = data && data.year===year ? data : null;
  return <>
    <button className="gv-yearLink" onClick={()=>select(current)}><Icon name="chart" size={19}/>Мой год в Grinvich</button>
    {year && <Sheet title="Мой год в Grinvich" onClose={()=>select(null)}>
      <div className="gv-review">
        <div role="group" aria-label="Год">{[current-1,current].map(y=>
          <button key={y} aria-pressed={y===year} onClick={()=>select(y)}>{y}</button>)}</div>
        {error?<p role="alert">{error} <button onClick={()=>void refresh()}>Повторить</button></p>
          :!review?<p role="status">Собираем итоги…</p>
          :review.count===0?<p>За этот год пока нет закрытых основных заявок.</p>
          :<YearChart key={year} review={review}/>}
      </div>
    </Sheet>}
  </>;
}

function YearChart({review}: {review:YearReview}) {
  const peak = Math.max(...review.months,1);
  const [month,setMonth] = useState(review.months.indexOf(peak));
  return <>
    <div className="gv-yearScore">
      <span>За {review.year} год</span>
      <strong>{orders(review.count)}</strong>
    </div>
    <h3 aria-live="polite">{months[month]} · {orders(review.months[month])}</h3>
    <div className="gv-columns">{review.months.map((n,i)=>
      <button key={i} aria-pressed={month===i} aria-label={months[i]+", "+orders(n)} onClick={()=>setMonth(i)}>
        <i style={{height:Math.max(3,90*n/peak)}}/>{months[i][0]}
      </button>)}</div>
    {review.popular.length>0 && <>
      <h3>Что вы брали чаще всего</h3>
      {review.popular.map((item,i)=><div className="gv-rank" key={i}>
        <span>{item.name}</span><strong>{orders(item.count)}</strong>
      </div>)}
    </>}
    <p>Учитываем ваши закрытые заявки по дате начала аренды. Дополнительные выдачи исключены. Каждый выданный вид реквизита считаем один раз за заявку.</p>
  </>;
}
