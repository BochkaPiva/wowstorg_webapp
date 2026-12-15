import Link from "next/link";
import type { ReactNode } from "react";

const icons = {
  logout: <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m5-13 5 5-5 5M8 12h12"/>,
  truck: <><path d="M3 17V5h12v12H9m6-8h4l3 5v3h-2"/><circle cx="7" cy="17" r="2"/><circle cx="18" cy="17" r="2"/></>,
  edit: <path d="m3 17 14-14 4 4L7 21H3ZM14 6l4 4"/>,

  menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
  alert: <><path d="M12 3 2 21h20L12 3Zm0 6v5m0 3v.2"/></>,
  chart: <path d="M4 3v17h17M8 15v-4m5 4V6m5 9V9"/>,
  people: <><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2m1-17a4 4 0 0 1 0 8m1 3q4 1 4 6"/></>,
  trash: <path d="M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7"/>,
  send: <path d="M2 10 22 3l-7 19-4-8-9-4Zm9 4L22 3"/> ,
  search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/></>,
  bag: <><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
  home: <><path d="m3 11 9-8 9 8v9h-6v-6H9v6H3Z"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
  doc: <><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6M9 12h6M9 16h4"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  chev: <><path d="m9 6 6 6-6 6"/></>,
  down: <><path d="m6 9 6 6 6-6"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  minus: <><path d="M5 12h14"/></>,
  close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  filter: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="white"/><circle cx="15" cy="17" r="2.5" fill="white"/></>,
  spark: <><path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10C16 12 12 8 12 2Z"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  check: <><path d="m5 12 4 4L19 6"/></>,
  back: <><path d="m12 5-7 7 7 7M5 12h15"/></>,
  arrow: <><path d="M5 12h14m-7-7 7 7-7 7"/></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 17 6-6 5 5 3-3 4 4"/><circle cx="16" cy="8" r="1.5"/></>,
};

export function Icon({name, size = 22}: {name: keyof typeof icons; size?: number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

export function Wordmark({partner=false}:{partner?:boolean}) {
  return <span className="pr-brand"><i aria-hidden="true" />{partner?"Grinvich":"ВАУСТОРГ"}</span>;
}

export function Launch({ label }: { label: string }) {
  return (
    <main className="pr-launch" role="status">
      <Wordmark />
      <div className="pr-ride" aria-hidden="true" />
      <span>{label}</span>
      <i aria-hidden="true" />
    </main>
  );
}

export function Feature({art, title, description, children}: {art: "wheel" | "cubes" | "jenga"; title: ReactNode; description?: ReactNode; children?: ReactNode}) {
  return <div className={"pr-feature pr-" + art}>
    <strong>{title}</strong>
    {description && <p>{description}</p>}
    {children}
  </div>;
}

export function Tile({href, title, icon}: {href: string; title: string; icon: keyof typeof icons}) {
  return <Link className="pr-tile" href={href}><Icon name={icon}/><span>{title}</span></Link>;
}
