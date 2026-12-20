import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/dashboard/greenwich/route";
import { omskDate } from "@/lib/control-calendar";
import { reviewYears } from "@/lib/year-review";

const mocks = vi.hoisted(()=>({user:{id:"my-user",role:"GREENWICH"},orders:vi.fn(),catalog:vi.fn()}));
vi.mock("@/server/auth/require",()=>({requireUser:async()=>({ok:true,user:mocks.user})}));
vi.mock("@/server/db",()=>({prisma:{order:{findMany:mocks.orders},item:{findMany:mocks.catalog}}}));
vi.mock("@/server/runtime-cache",()=>({getOrSetRuntimeCache:(_key:string,_ttl:number,load:()=>unknown)=>load()}));

vi.mock("@/lib/control-calendar",()=>({omskDate:vi.fn(()=>"2027-01-01")}));
const current = 2027;
const request = (year:number)=>GET(new Request("http://localhost/api/dashboard/greenwich?year="+year));
afterEach(()=>{mocks.user.role="GREENWICH";mocks.orders.mockReset();mocks.catalog.mockReset()});

it("only offers years since launch and keeps the previous season in January",()=>{
  expect(reviewYears(2026)).toEqual([2026]);
  expect(reviewYears(2027)).toEqual([2026,2027]);
  expect(reviewYears(2028)).toEqual([2027,2028]);
});

it("scopes year review to the authenticated Grinvich employee, primary orders and calendar year",async()=>{
  mocks.orders.mockResolvedValue([]);
  mocks.catalog.mockResolvedValue([]);
  const response = await request(current-1);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({year:current-1,count:0,popular:[],rank:null,largest:null,suggestion:null,units:0});
  expect(mocks.orders.mock.calls[0][0].where).toEqual({
    greenwichUserId:"my-user",source:"GREENWICH_INTERNAL",status:"CLOSED",parentOrderId:null,
    startDate:{gte:new Date(Date.UTC(current-1,0,1)),lt:new Date(Date.UTC(current,0,1))},
  });
  expect(mocks.orders.mock.calls[1][0].where).toEqual({
    greenwichUser:{role:"GREENWICH"},source:"GREENWICH_INTERNAL",status:"CLOSED",parentOrderId:null,
    startDate:{gte:new Date(Date.UTC(current-1,0,1)),lt:new Date(Date.UTC(current,0,1))},
  });
  expect(mocks.orders.mock.calls[1][0].select.lines.where).toEqual({issuedQty:{gt:0},item:{internalOnly:false}});
  expect(mocks.catalog.mock.calls[0][0].where).toMatchObject({
    isActive:true,internalOnly:false,type:{not:"CONSUMABLE"},
    orderLines:{none:{issuedQty:{gt:0},order:{greenwichUserId:"my-user"}}},
  });
});
it("rejects unsupported years and other roles before reading orders",async()=>{
  vi.mocked(omskDate).mockReturnValueOnce("2026-12-20");
  expect((await request(2025)).status).toBe(400);
  expect((await request(current+1)).status).toBe(400);
  mocks.user.role="WOWSTORG";
  expect((await request(current)).status).toBe(403);
  expect(mocks.orders).not.toHaveBeenCalled();
  expect(mocks.catalog).not.toHaveBeenCalled();
});

const rental = {startDate:new Date("2026-05-01"),lines:[{itemId:"tower",issuedQty:1,item:{name:"Дженга"}}]};
const peer = (greenwichUserId:string,...ids:string[])=>({greenwichUserId,lines:ids.map(itemId=>({itemId}))});
const stock = {total:2,broken:0,inRepair:0,missing:0};
const catalog = [
  {...stock,id:"a",name:"Арка"},
  {...stock,id:"b",name:"Барабан"},
  {...stock,id:"c",name:"Волан"},
  {...stock,id:"d",name:"Горка",broken:1,inRepair:1},
];
it("shares rank on a tie, recommends a popular pairing and never returns peer data or stock",async()=>{
  mocks.orders.mockResolvedValueOnce([rental,rental]).mockResolvedValueOnce([
    peer("my-user","tower"),peer("my-user","tower"),
    peer("peer1","tower","b","d"),peer("peer1","c"),peer("peer1","c"),
    peer("peer2","tower","b","d"),peer("peer2","c"),
    peer("peer3","tower","b","c","d"),peer("peer4","tower","d"),peer("peer4","c"),
  ]);
  mocks.catalog.mockResolvedValue(catalog);
  const response = await (await request(2026)).json();
  expect(response.rank).toEqual({place:2,total:5});
  expect(response.suggestion).toEqual({id:"b",name:"Барабан",pairedWith:"Дженга"});
  expect(JSON.stringify(response)).not.toContain("peer");
});
it("does not treat repeated orders from one colleague as a common combination",async()=>{
  mocks.orders.mockResolvedValueOnce([rental]).mockResolvedValueOnce([
    peer("1","tower","b"),peer("1","tower","b"),peer("1","tower","b"),peer("1","c"),
    peer("2","c"),peer("3","c"),
  ]);
  mocks.catalog.mockResolvedValue(catalog);
  expect(await (await request(2026)).json()).toMatchObject({
    rank:null,suggestion:{id:"c",name:"Волан",pairedWith:null},
  });
});
it("offers a public item to newcomers without assigning a place",async()=>{
  mocks.orders.mockResolvedValueOnce([]).mockResolvedValueOnce(["1","2","3","4","5"].map(id=>peer(id,"d")));
  mocks.catalog.mockResolvedValue(catalog);
  expect(await (await request(2026)).json()).toMatchObject({rank:null,suggestion:{id:"a",pairedWith:null}});
});
