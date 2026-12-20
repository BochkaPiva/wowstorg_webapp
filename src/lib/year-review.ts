type Order = {
  startDate: Date;
  lines: {itemId: string; issuedQty: number|null; item: {name:string}}[];
};

export function yearReview(orders: Order[], year: number) {
  const months = Array<number>(12).fill(0);
  const items = new Map<string, {name:string;count:number}>();
  for (const order of orders) {
    months[order.startDate.getUTCMonth()]++;
    const seen = new Set<string>();
    for (const line of order.lines) {
      if (!line.issuedQty || line.issuedQty < 1 || seen.has(line.itemId)) continue;
      seen.add(line.itemId);
      const item = items.get(line.itemId) ?? {name:line.item.name,count:0};
      item.count++;
      items.set(line.itemId,item);
    }
  }
  const popular = [...items.values()].sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,"ru")).slice(0,3);
  return {year, count:orders.length, months, popular};
}
export type YearReview = ReturnType<typeof yearReview>;
