export function omskDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone:"Asia/Omsk", year:"numeric",month:"2-digit",day:"2-digit" }).format(now);
}

export function shiftDay(day:string, by:number) {
  const d = new Date(day);
  d.setUTCDate(d.getUTCDate()+by);
  return d.toISOString().slice(0,10);
}

export function mondayOf(day:string) {
  return shiftDay(day,-((new Date(day).getUTCDay()+6)%7));
}
