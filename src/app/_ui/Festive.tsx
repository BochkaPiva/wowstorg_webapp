"use client";

import Link from "next/link";
import {useEffect,useRef,useState, type CSSProperties} from "react";

const colors=["#ffce57","#f3969a","#76dacc","#b098ff","#ffe99f"];
const storageKey="wowstorg:garland";
function lightPreference(){
  try{return localStorage.getItem(storageKey)!=="off"}catch{return true}
}

function GarlandWire({loops}:{loops:number}){
  const count=loops*5;
  return <svg className="fest-wire" viewBox={"0 0 "+loops*120+" 40"} preserveAspectRatio="none" aria-hidden>
    <path d={Array.from({length:loops},(_,i)=>"M"+i*120+" 4q60 32 120 0").join(" ")} fill="none" stroke="#506b59" strokeWidth="1.6"/>
    {Array.from({length:count},(_,i)=>{
      const x=10+i*24,t=(x%120)/120;
      return <g key={i} transform={"translate("+x+" "+(4+64*t*(1-t))+") rotate("+(t-.5)*36+")"}>
        <rect x="-2.2" y="-1" width="4.4" height="4.3" rx="1" fill="#435a4e"/>
        <ellipse cy="7" rx="2.7" ry="5" style={{"--lamp":colors[i%5],animationDelay:-i*.29+"s"} as CSSProperties}/>
      </g>
    })}
  </svg>
}

export function Garland(){
  const [lit,setLit]=useState(lightPreference);
  const handle=useRef<HTMLSpanElement>(null);
  const pull=useRef<{id:number;y:number;delta:number}|null>(null);
  const suppressClick=useRef(false);
  useEffect(()=>{
    const sync=()=>setLit(lightPreference());
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  function release(toggle:boolean,distance=0){
    pull.current=null;
    const node=handle.current;
    if(node){
      node.style.transform="";
      if(node.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches){
        node.getAnimations().forEach(a=>a.cancel());
        node.animate([distance,...(toggle?[Math.max(distance,18)]:[]),-3,2,0].map(y=>({transform:"translateY("+y+"px)"})),
          {duration:toggle?395:210,easing:"cubic-bezier(.27,.75,.32,1)"});
      }
    }
    if(!toggle)return;
    setLit(!lit);
    try{localStorage.setItem(storageKey,lit?"off":"on")}catch{}
  }
  return <div className="fest-garland" data-lit={lit}>
    <GarlandWire loops={3}/><GarlandWire loops={7}/>
    <button className="fest-pull" type="button" aria-pressed={lit} aria-label="Гирлянда" title="Потяните или нажмите"
      onPointerDown={e=>{
        if(e.button!==0||!e.isPrimary)return;
        suppressClick.current=false;
        e.currentTarget.setPointerCapture(e.pointerId);
        handle.current?.getAnimations?.().forEach(a=>a.cancel());
        pull.current={id:e.pointerId,y:e.clientY,delta:0};
      }}
      onPointerMove={e=>{
        const drag=pull.current;
        if(!drag||drag.id!==e.pointerId)return;
        drag.delta=Math.min(29,Math.max(0,e.clientY-drag.y));
        if(handle.current)handle.current.style.transform="translateY("+drag.delta+"px)";
      }}
      onPointerUp={e=>{
        const drag=pull.current;
        if(!drag||drag.id!==e.pointerId)return;
        suppressClick.current=true;
        release(drag.delta>12||Math.abs(e.clientY-drag.y)<6,drag.delta);
      }}
      onLostPointerCapture={()=>{if(pull.current)release(false,pull.current.delta)}}
      onClick={e=>{if(!suppressClick.current||e.detail===0)release(true);suppressClick.current=false}}>
      <span ref={handle}><i/></span>
    </button>
  </div>
}

export function Snow(){
  return <span aria-hidden className="fest-snow">{Array.from({length:22},(_,i)=>
    <i key={i} style={{left:((i*37+9)%100)+"%",animationDuration:(4.4+(i%6)*.8)+"s",animationDelay:-(i*1.77%7)+"s",top:(i*17%94)+"%"}}/>)}</span>
}

function Sprig(){
  return <svg className="fest-sprig" viewBox="0 0 124 76" aria-hidden>
    <path d="M37 9V34M81 4V19" stroke="#ffde94" strokeWidth="1.5"/>
    <circle cx="37" cy="47" r="13" fill="#ed6271"/><circle cx="33" cy="43" r="3" fill="#ffdbcb"/>
    <path d="M25 51q12 6 24 0" fill="none" stroke="#ffbf9b" strokeWidth="2"/>
    <circle cx="81" cy="28" r="9" fill="#ffd367"/><circle cx="78" cy="25" r="2" fill="#fff5c3"/>
    {[0,1,2].map(n=><g key={n} transform={"translate("+(n*32-5)+" -5) rotate("+(n===0?37:16)+")"} strokeLinecap="round" fill="none">
      <path d="M0 0L45 4" stroke="#215745" strokeWidth="3"/>
      {Array.from({length:11},(_,i)=><path key={i} transform={"translate("+i*3.4+" "+i*.3+")"} stroke={i%2?"#288266":"#45af89"} strokeWidth="3" d={"M10 -8L0 0L11 "+(12-i*.8)}/>)}
    </g>)}
  </svg>
}

export function Mascot({scene="ride"}:{scene?:"ride"|"snowman"}){
  const [throwing,setThrowing]=useState(false);
  useEffect(()=>{
    if(!throwing)return;
    const timer=setTimeout(()=>setThrowing(false),1900);
    return ()=>clearTimeout(timer);
  },[throwing]);
  return <button type="button" className="fest-mascot" data-scene={throwing?"snowball":scene}
    aria-label="Бросить снежок" onClick={()=>setThrowing(true)}/>
}

export function WinterBanner({partner=false}:{partner?:boolean}){
  return <div className={"fest-banner"+(partner?" fest-partner":"")}>
    <Snow/><Sprig/>
    <div><small>{new Date().toLocaleDateString("ru-RU",{month:"long",timeZone:"Asia/Omsk"})}</small>
      <strong>{partner?"Праздники уже близко":"Сезон больших праздников"}</strong>
      {partner && <Link href="/catalog">Открыть каталог</Link>}</div>
    <Mascot scene={partner?"snowman":"ride"}/>
  </div>
}
