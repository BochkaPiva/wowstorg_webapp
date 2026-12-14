"use client";

import {useRef,useState} from "react";
import {EditionPanel} from "./EditionPanel";
import {Icon} from "../_ui/Playroom";

const sorting = {default:"По умолчанию",price:"Сначала дешевле",name:"По названию"};
export type Listing = {sort:keyof typeof sorting;available:boolean;type:string};
export const initialListing:Listing={sort:"default",available:false,type:""};

export function Filters({value,categories,onChange}:{value:Listing;categories:{id:string;name:string}[];onChange:(next:Listing)=>void}){
  const [open,setOpen]=useState(false);
  const [types,setTypes]=useState(false);
  const anchor=useRef<HTMLButtonElement>(null);
  const options=[{id:"",name:"Все позиции"},{id:"kits",name:"Пакеты"},...categories];
  const change=(patch:Partial<Listing>)=>onChange({...value,...patch});
  const filtered=value.type||value.available||value.sort!=="default";
  return <>
    <button ref={anchor} type="button" className="ed-filter" aria-label="Настроить каталог"
      aria-haspopup="dialog" aria-expanded={open} data-active={!!filtered} onClick={()=>{setTypes(false);setOpen(true);}}>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6"><path d="M2 5h16M5 10h10M8 15h4"/></svg>
    </button>
    {open && <EditionPanel title="Фильтры" anchor={anchor} onClose={()=>setOpen(false)}>
      {types?<><button type="button" onClick={()=>setTypes(false)}>‹ Все фильтры</button><hr/>
        {options.map(o=><button type="button" key={o.id} aria-pressed={value.type===o.id} data-dismiss onClick={()=>change({type:o.id})}>{o.name}{value.type===o.id&&<Icon name="check"/>}</button>)}
      </>:<>
        <button type="button" role="switch" aria-checked={value.available} onClick={()=>change({available:!value.available})}>В наличии<i/></button>
        <hr/><small>Сортировка</small>
        {(Object.keys(sorting) as Listing["sort"][]).map(key=><button key={key} type="button" data-dismiss aria-pressed={key===value.sort} onClick={()=>change({sort:key})}>
          {sorting[key]}{value.sort===key && <Icon name="check"/>}</button>)}
        <hr/><button type="button" onClick={()=>setTypes(true)}>Тип выдачи <span>›</span></button>
      </>}
    </EditionPanel>}
    {filtered && <div className="ed-tags">
      {value.type && <button type="button" onClick={()=>change({type:""})}>{options.find(o=>o.id===value.type)?.name} ×</button>}
      {value.available && <button type="button" onClick={()=>change({available:false})}>В наличии ×</button>}
      {value.sort!=="default" && <button type="button" onClick={()=>change({sort:"default"})}>{sorting[value.sort]} ×</button>}
    </div>}
  </>;
}
