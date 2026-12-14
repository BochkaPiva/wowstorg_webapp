"use client";

import {useLayoutEffect, useRef} from "react";


import {Snow} from "../_ui/Festive";

function art(category:{id:string|null;name:string;slug?:string}) {
  if(!category.id)return "packs";
  const label=[category.id,category.slug,category.name].join(" ");
  if (/крафт|craft/i.test(label))return "craft";
  if (/технич|оборуд|sound|tech/i.test(label))return "tech";
  if (/игр|розыгр|колес|games/i.test(label))return "games";
  return "festive";
}

export function CategoryRail({categories,value,onChange}:{
  categories: {id:string;name:string;slug?:string}[];
  value:string|null;
  onChange:(value:string|null)=>void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<{x:number;scroll:number} | null>(null);
  const moved = useRef(false);
  useLayoutEffect(()=>{
    if (!categories.length) return;
    const rail = ref.current!;
    try { rail.scrollLeft = Number(sessionStorage.getItem("wow:category-x")) || 0; } catch {}
    return () => { try { sessionStorage.setItem("wow:category-x", String(rail.scrollLeft)); } catch {} };
  },[categories.length]);
  return <div key={categories.length} ref={ref} className="pr-rail" role="group" aria-label="Категории"
    onPointerDown={e=>{
      moved.current=false;
      if(e.pointerType==="mouse" && e.button===0) start.current={x:e.clientX,scroll:e.currentTarget.scrollLeft};
    }}
    onPointerMove={e=>{
      if(!start.current || !e.buttons) return;
      const delta=e.clientX-start.current.x;
      if(!moved.current && Math.abs(delta)<5) return;
      if(!moved.current) e.currentTarget.setPointerCapture(e.pointerId);
      moved.current=true;
      e.currentTarget.scrollLeft=start.current.scroll-delta;
    }}
    onLostPointerCapture={()=>{start.current=null;}}
    onPointerUp={()=>{start.current=null;}}
    onPointerCancel={()=>{start.current=null;}}
    onKeyDown={e=>{
      if(!["ArrowRight","ArrowLeft"].includes(e.key)) return;
      e.preventDefault();
      const items=Array.from(e.currentTarget.querySelectorAll("button"));
      items[items.indexOf(e.target as HTMLButtonElement)+(e.key==="ArrowRight"?1:-1)]?.focus();
    }}>
    {[...categories,{id:null,name:"Пакеты"}].map(c=>
      <button key={c.id??"packages"} type="button" className="pr-rail-item" aria-pressed={value===c.id}
        title={c.name} onClick={e=>{if(!moved.current || e.detail===0) onChange(c.id);}}
        data-art={art(c)}>
        <span>{c.name}</span><Snow/>
      </button>)}
  </div>;
}
