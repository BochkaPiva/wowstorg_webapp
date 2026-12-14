import {useCallback, useRef} from "react";
import {useReadResource} from "@/lib/use-json-resource";

type Results<T> = {items:T[]; pagination?:{page:number;pageSize:number;total:number;totalPages:number}|null};
async function request<T>(url:string, signal?:AbortSignal):Promise<Results<T>> {
  const response=await fetch(url,{cache:"no-store",signal});
  const data=await response.json().catch(()=>null);
  if(!response.ok || !Array.isArray(data?.items)) throw new Error(data?.error?.message || "Не удалось проверить доступность. Попробуйте ещё раз.");
  return data;
}

// Keep the applied dates and stock intact until every affected query succeeds.
// The next resource read consumes the confirmed response exactly once.
export function useAvailability<T>() {
  const pending=useRef(new Map<string, Results<T>>());
  const confirm=useCallback(async (urls:(string|null)[],signal:AbortSignal)=>{
    const unique=Array.from(new Set(urls.filter((url):url is string=>!!url)));
    const replies=await Promise.all(unique.map(url=>request<T>(url,signal)));
    if(!signal.aborted) pending.current=new Map(unique.map((url,i)=>[url,replies[i]]));
  },[]);
  const read=useCallback(async (url:string,signal?:AbortSignal)=>{
    const hit=pending.current.get(url);
    if(!hit)return request<T>(url,signal);
    pending.current.delete(url);
    return hit;
  },[]);
  return {confirm,read};
}

export function useItems<T>(url:string|null,read:ReturnType<typeof useAvailability<T>>["read"]){
  const reader=useCallback((signal?:AbortSignal)=>read(url!,signal),[url,read]);
  return useReadResource(url,reader,"Не удалось загрузить реквизит");
}
