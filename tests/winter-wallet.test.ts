import {it,expect} from "vitest";
import {prices,groups,initial,advance,payForCare,collect,DAY} from "@/app/dino/pet";
import {games,newProgress,describe,calendar,award,takeGift,photoTrail,photoTask,deliver} from "@/lib/park";

const start = Date.parse("2026-12-25T12:00:00+06:00");
function run(visits:number, matches:number, wins:number, mail:boolean, soup:boolean) {
  let pet=initial(start);
  const p=newProgress(), log:number[]=[];
  let first=0, gifts=0;
  for(let d=0;d<38;d++) {
    if(![0,3,5,1,2,4,6].slice(0,visits).includes(d%7)) continue;
    const time=start+d*DAY;
    calendar(p,time);
    pet=payForCare(collect(advance(pet,time),log.length+1,[]),"pet",time);
    if(soup) pet=payForCare(pet,"soup",time);
    for(let j=0;j<matches;j++){
      const kind=games[(describe(p).target+j)%6];
      pet.coins+=award(p,{kind,key:kind,win:j<wins,score:3},time,pet);
    }
    if(mail) {
      const [place,u,v]=photoTrail[photoTask(p).index];
      expect(deliver(p,pet,place,u*16,v*16)).toBe(true);
    }
    const before=p.coins;
    for(let i=1;i<=describe(p).level;i++) takeGift(p,i);
    gifts+=p.coins-before;
    pet.coins+=p.coins-before;
    log.push(pet.coins);
    if(!first && p.xp===1000) first=log.length;
  }
  return {visits:log.length, coins:pet.coins, gifts, xp:p.xp, first, tickets:p.tickets,
    buys:[25,45,80,90,180].map(n=>log.findIndex(v=>v>=n)+1)};
}
it("projects the winter wallet at different visit frequencies",()=>{
  const rows=[run(2,1,0,true,false),run(2,3,0,true,false),run(2,3,0,true,true),run(2,3,1,true,false),run(3,3,1,true,false),run(7,3,0,true,false),run(7,3,3,true,false)];
  expect(rows.map(r=>r.coins)).toEqual([76,116,94,181,242,259,738]);
  expect(rows.map(r=>r.tickets)).toEqual([0,0,0,0,0,1,1]);
  expect(rows[1]).toMatchObject({visits:11, first:10, gifts:61, buys:[3,5,8,9,0]});
  expect(rows[3].buys).toEqual([2,3,6,6,11]);
  const catalog=prices.flatMap((list,i)=>list.slice(1).map((v,j)=>[v,groups[i][j+2]] as const)).sort((a,b)=>a[0]-b[0]);
  expect(catalog[0][0]).toBe(25);
  expect(catalog[Math.floor(catalog.length/2)][0]).toBe(80);
  expect(catalog.at(-1)).toEqual([180,"Корона"]);
});
