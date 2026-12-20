import { describe, expect, it } from "vitest";
import { agendaRank, orderAgenda } from "@/lib/order-agenda";
import { yearReview } from "@/lib/year-review";

const entry = {
  eventName:" VHL ", project:{title:"Хоккей"}, customer:{name:"Авангард"},
  parentOrderId:null, source:"WOWSTORG_EXTERNAL",
  rentalStartPartOfDay:"MORNING", rentalEndPartOfDay:"EVENING",
};
describe("calendar identification",()=>{
  it("distinguishes event, client, project and part of day",()=>{
    expect(orderAgenda(entry,"order_start")).toEqual({title:"VHL",subtitle:"Хоккей · Авангард",part:"Утро"});
    expect(orderAgenda(entry,"order_end").part).toBe("Вечер");
    expect(orderAgenda(entry,"order_ready").part).toBeUndefined();
    expect(orderAgenda({...entry,source:"GREENWICH_INTERNAL",greenwichUser:{displayName:"Анна"}})).toMatchObject({partner:"Grinvich",subtitle:"Хоккей · Авангард · Grinvich · Анна"});
    expect(orderAgenda({...entry,eventName:" "}).title).toBe("Хоккей");
    expect(orderAgenda({...entry,eventName:null,project:null,source:"GREENWICH_INTERNAL",parentOrderId:"parent"})).toMatchObject({title:"Авангард",subtitle:"Grinvich · Доп. выдача"});
  });
  it("sorts simultaneous steps in preparation, issue, return order",()=>{
    expect(["order_end","order_ready","order_start"].sort((a,b)=>agendaRank({kind:a})-agendaRank({kind:b}))).toEqual(["order_ready","order_start","order_end"]);
  });
});

it("counts each issued item once per primary order, including split kit lines",()=>{
  const ball = {itemId:"ball",issuedQty:4,item:{name:"Мяч"}};
  const year = yearReview([
    {startDate:new Date("2026-01-01"),lines:[ball,ball,{...ball,itemId:"skipped",issuedQty:null}]},
    {startDate:new Date("2026-12-31"),lines:[ball]},
  ],2026);
  expect(year).toEqual({year:2026,count:2,distinct:1,first:"2026-01-01",months:[1,0,0,0,0,0,0,0,0,0,0,1],popular:[{name:"Мяч",count:2}],
    units:12,largest:{date:"2026-01-01",distinct:1,units:8},weekdays:[0,0,0,2,0,0,0],rank:null,suggestion:null});
});

it("orders largest selections by distinct items, then unit count, then first rental date",()=>{
  const first = {itemId:"first",issuedQty:1,item:{name:"Сцена"}};
  const other = {itemId:"second",issuedQty:2,item:{name:"Свет"}};
  const year = yearReview([
    {startDate:new Date("2026-01-04"), lines:[first,other]},
    {startDate:new Date("2026-01-05"), lines:[{...first,issuedQty:30}]},
    {startDate:new Date("2026-01-03"), lines:[first,other]},
    {startDate:new Date("2026-01-01"), lines:[first,{...other,issuedQty:1}]},
  ],2026);
  expect(year.largest).toEqual({date:"2026-01-03",distinct:2,units:3});
  expect(year.weekdays).toEqual([1,0,0,1,0,1,1]);
  expect(year.units).toBe(38);
});
