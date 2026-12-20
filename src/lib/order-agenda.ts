type ScheduledOrder = {
  eventName: string | null;
  project: {title:string} | null;
  customer: {name:string};
  source: string;
  greenwichUser?: {displayName:string}|null;
  parentOrderId: string | null;
  rentalStartPartOfDay: string;
  rentalEndPartOfDay: string;
};

export function orderAgenda(order: ScheduledOrder, kind?: string) {
  const project = order.project?.title.trim();
  const client = order.customer.name.trim();
  const title = order.eventName?.trim() || project || client;
  const part = kind === "order_start" ? order.rentalStartPartOfDay :
    kind === "order_end" ? order.rentalEndPartOfDay : undefined;
  const partner = order.source === "GREENWICH_INTERNAL" ? "Grinvich" : undefined;
  const context = new Set([project,client,partner,partner && order.greenwichUser?.displayName,
    order.parentOrderId ? "Доп. выдача" : ""]);
  context.delete(title);
  return { title, partner, subtitle: [...context].filter(Boolean).join(" · "),
    part: part === "MORNING" ? "Утро" : part === "EVENING" ? "Вечер" : undefined };
}

export function agendaRank(event: {kind:string; part?:string}) {
  const phase = event.kind === "order_ready" ? 0 : event.kind === "order_start" ? 1 : 2;
  return (event.part === "Вечер" ? 3 : 0) + phase;
}
