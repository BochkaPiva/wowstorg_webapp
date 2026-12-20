export function reviewYears(current: number) {
  return [current - 1, current].filter(year => year >= 2026);
}

type Order = {
  startDate: Date;
  lines: {itemId: string; issuedQty: number|null; item: {name:string}}[];
};

type CatalogItem = {id:string; name:string};
type Context = {
  rank: {place:number; total:number} | null;
  suggestion: (CatalogItem & {pairedWith:string|null}) | null;
};

type YearData = {
  userId: string;
  team: {greenwichUserId:string|null; lines:{itemId:string}[]}[];
  candidates: CatalogItem[];
};

function recordPeer(table: Map<string,Set<string>>, itemId:string, peer:string) {
  const peers = table.get(itemId);
  if (peers) peers.add(peer);
  else table.set(itemId, new Set([peer]));
}

// Only the viewer's place and a single public catalogue item leave the server.
function teamContext({userId,team,candidates}: YearData, count:number, favourite?:CatalogItem): Context {
  const counts = new Map<string, number>();
  const popularity = new Map<string, Set<string>>();
  const pairs = new Map<string, Set<string>>();
  const eligible = new Set(candidates.map(item => item.id));
  for (const {greenwichUserId:peer,lines} of team) {
    if (!peer || peer === userId) continue;
    counts.set(peer, (counts.get(peer) ?? 0) + 1);
    const paired = favourite && lines.some(line => line.itemId === favourite.id);
    for (const {itemId} of lines) {
      if (!eligible.has(itemId)) continue;
      recordPeer(popularity,itemId,peer);
      if (paired) recordPeer(pairs,itemId,peer);
    }
  }
  const total = counts.size + 1;
  const rank = count > 0 && total >= 5
    ? {place: 1 + [...counts.values()].filter(n => n > count).length, total}
    : null;

  // Count distinct colleagues, not orders or kit lines. Suppress small cohorts.
  const score = (table: Map<string,Set<string>>, id:string) => {
    const n = table.get(id)?.size ?? 0;
    return n >= 3 ? n : 0;
  };
  const [best] = [...candidates].sort((a,b) =>
    score(pairs,b.id) - score(pairs,a.id) ||
    score(popularity,b.id) - score(popularity,a.id) ||
    a.name.localeCompare(b.name,"ru") || a.id.localeCompare(b.id)
  );
  return {
    rank,
    suggestion: best ? {
      id:best.id, name:best.name, pairedWith:favourite && score(pairs,best.id) ? favourite.name : null
    } : null,
  };
}

export function yearReview(orders: Order[], year: number, data?: YearData) {
  const months = Array<number>(12).fill(0);
  const weekdays = Array<number>(7).fill(0);
  let units = 0;
  let largest: {date:string; distinct:number; units:number} | null = null;
  const items = new Map<string, {name:string;count:number}>();
  for (const order of orders) {
    months[order.startDate.getUTCMonth()]++;
    weekdays[(order.startDate.getUTCDay()+6)%7]++;
    const seen = new Set<string>();
    let orderUnits = 0;
    for (const line of order.lines) {
      if (!line.issuedQty || line.issuedQty < 1) continue;
      orderUnits += line.issuedQty;
      if (seen.has(line.itemId)) continue;
      seen.add(line.itemId);
      const item = items.get(line.itemId) ?? {name:line.item.name,count:0};
      item.count++;
      items.set(line.itemId,item);
    }
    units += orderUnits;
    if (!orderUnits) continue;
    const date = order.startDate.toISOString().slice(0,10);
    if (!largest || seen.size > largest.distinct || (seen.size === largest.distinct &&
      (orderUnits > largest.units || (orderUnits === largest.units && date < largest.date)))) {
      largest = {date,distinct:seen.size,units:orderUnits};
    }
  }
  const top = [...items].sort(([idA,a],[idB,b])=>b.count-a.count || a.name.localeCompare(b.name,"ru") || idA.localeCompare(idB)).slice(0,3);
  const popular = top.map(([,item])=>item);
  const favourite = top.length ? {id:top[0][0],name:top[0][1].name} : undefined;
  const context = data ? teamContext(data,orders.length,favourite) : {rank:null,suggestion:null};
  const first = orders.reduce((date: Date | null, order) => !date || date > order.startDate ? order.startDate : date, null);
  return {year, count:orders.length, months, popular, distinct:items.size, first:first?.toISOString().slice(0,10) ?? null,
    units, largest, weekdays, ...context};
}
export type YearReview = ReturnType<typeof yearReview>;
