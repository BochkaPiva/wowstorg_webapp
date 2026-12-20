import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/dashboard/greenwich/route";
import { omskDate } from "@/lib/control-calendar";
import { reviewYears } from "@/lib/year-review";

const mocks = vi.hoisted(()=>({user:{id:"my-user",role:"GREENWICH"},orders:vi.fn()}));
vi.mock("@/server/auth/require",()=>({requireUser:async()=>({ok:true,user:mocks.user})}));
vi.mock("@/server/db",()=>({prisma:{order:{findMany:mocks.orders}}}));
vi.mock("@/server/runtime-cache",()=>({getOrSetRuntimeCache:(_key:string,_ttl:number,load:()=>unknown)=>load()}));

vi.mock("@/lib/control-calendar",()=>({omskDate:vi.fn(()=>"2027-01-01")}));
const current = 2027;
const request = (year:number)=>GET(new Request("http://localhost/api/dashboard/greenwich?year="+year));
afterEach(()=>{mocks.user.role="GREENWICH";mocks.orders.mockReset()});

it("only offers years since launch and keeps the previous season in January",()=>{
  expect(reviewYears(2026)).toEqual([2026]);
  expect(reviewYears(2027)).toEqual([2026,2027]);
  expect(reviewYears(2028)).toEqual([2027,2028]);
});

it("scopes year review to the authenticated Grinvich employee, primary orders and calendar year",async()=>{
  mocks.orders.mockResolvedValue([]);
  const response = await request(current-1);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({year:current-1,count:0,popular:[]});
  expect(mocks.orders.mock.calls[0][0].where).toEqual({
    greenwichUserId:"my-user",source:"GREENWICH_INTERNAL",status:"CLOSED",parentOrderId:null,
    startDate:{gte:new Date(Date.UTC(current-1,0,1)),lt:new Date(Date.UTC(current,0,1))},
  });
});
it("rejects unsupported years and other roles before reading orders",async()=>{
  vi.mocked(omskDate).mockReturnValueOnce("2026-12-20");
  expect((await request(2025)).status).toBe(400);
  expect((await request(current+1)).status).toBe(400);
  mocks.user.role="WOWSTORG";
  expect((await request(current)).status).toBe(403);
  expect(mocks.orders).not.toHaveBeenCalled();
});
