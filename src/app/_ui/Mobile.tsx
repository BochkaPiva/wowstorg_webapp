"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject, type PointerEvent } from "react";
import { loadCart } from "@/lib/cart";
import { Icon } from "./Playroom";

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("wow:cart", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("wow:cart", update);
  };
}
function quantity() {
  try { return loadCart().reduce((n, row) => n + row.qty, 0); } catch { return 0; }
}
export function useBasket() { return useSyncExternalStore(subscribe, quantity, () => 0); }

// Older embedded browsers may implement <dialog> without showModal.
export function openDialog(node: HTMLDialogElement) {
  if (typeof node.showModal === "function") {
    node.showModal();
    return () => node.close();
  }
  node.setAttribute("open", "");
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") node.dispatchEvent(new Event("cancel", {cancelable:true}));
  };
  window.addEventListener("keydown", onKey);
  return () => {
    node.removeAttribute("open");
    window.removeEventListener("keydown", onKey);
  };
}

export function useExit(ref: RefObject<HTMLElement | null>, close: () => void) {
  const latest = useRef(close);
  useLayoutEffect(() => { latest.current = close; });
  return useCallback(() => {
    const node = ref.current;
    if (!node || !node.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      latest.current();
      return;
    }
    if (node.dataset.closing) return;
    node.dataset.closing = "true";
    const panel = node.querySelector<HTMLElement>(".app-drawer__panel, .pr-sheet-body, .mk-modal");
    const slide = panel?.animate([{ transform: getComputedStyle(panel).transform }, { transform: window.innerWidth <= 760 ? "translateY(100%)" : "translateX(100%)" }], {duration:220, easing:"ease-in", fill:"forwards"});
    const fade = node.animate([{opacity:1},{opacity:0}],{duration:240,fill:"forwards"});
    fade.onfinish = () => {
      if (ref.current !== node) return;
      latest.current();
      delete node.dataset.closing;
      slide?.cancel();
      fade.cancel();
    };
  }, [ref]);
}

export function useDragDismiss(close: () => void) {
  const start = useRef<number | null>(null);
  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (window.innerWidth>760 || !e.isPrimary || (e.target as Element).closest("a,button,input")) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current=e.clientY;
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if(start.current===null || !e.isPrimary) return;
      e.currentTarget.parentElement!.style.translate="0 "+Math.max(0,e.clientY-start.current)+"px";
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      if(start.current===null || !e.isPrimary) return;
      const panel=e.currentTarget.parentElement!;
      const distance=e.clientY-start.current;
      start.current=null;
      if(distance>80) { close(); return; }
      panel.style.translate="";
      if(distance>0 && panel.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        panel.animate([{translate:"0 "+distance+"px"},{translate:"0 0"}],{duration:180,easing:"ease-out"});
    },
    onPointerCancel(e: PointerEvent<HTMLElement>) {
      start.current=null;
      e.currentTarget.parentElement!.style.translate="";
    },
  };
}

export function Dock({staff, open, onMore}: {staff:boolean;open:boolean;onMore:()=>void}) {
  const path = usePathname();
  const count = useBasket();
  const tabs = staff
    ? [["/work","home","Очередь"],["/catalog","grid","Каталог"],["/tasks","check","Задачи"]] as const
    : [["/home","home","Главная"],["/catalog","grid","Каталог"],["/cart","bag","Корзина"],["/orders","doc","Заявки"]] as const;
  const active = open ? tabs.length : tabs.findIndex(([href]) => path === href || path.startsWith(href + "/"));
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = marker.current;
    if (!node || active < 0 || !node.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const previous = document.documentElement.dataset.lastTab;
    if (previous && previous !== String(active)) {
      node.animate([{transform:"translateX(" + Number(previous) * 100 + "%)"},{transform:"translateX(" + active * 100 + "%)"}],
        {duration:260,easing:"cubic-bezier(.2,.8,.2,1)"});
    }
    document.documentElement.dataset.lastTab = String(active);
  }, [active]);
  return <nav className="pr-dock" aria-label="Быстрый доступ" inert={open}>
    <span ref={marker} className="pr-marker" hidden={active<0} style={{width:100/(tabs.length+1)+"%",transform:"translateX("+active*100+"%)"}} />
    {tabs.map(([href,icon,label],i) => <Link key={href} href={href} aria-current={active === i ? "page" : undefined}>
      <Icon name={icon} /><span>{label}</span>
      {href === "/cart" && count > 0 && <b key={count}>{count>99 ? "99+" : count}</b>}
    </Link>)}
    <button type="button" aria-expanded={open} onClick={onMore}><Icon name="more" />Ещё</button>
  </nav>;
}

export function MobileRuntime() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      void navigator.serviceWorker.register("/browser-push-sw.js", {scope:"/", updateViaCache:"none"}).catch(() => undefined);
    const viewport = window.visualViewport;
    const root = document.documentElement;
    const measure = () => {
      const height = viewport?.height ?? window.innerHeight;
      const keyboard = !!document.activeElement?.matches("textarea,input,[contenteditable=true]") && window.innerHeight - height > 130;
      root.toggleAttribute("data-keyboard",keyboard);
      root.style.setProperty("--visible-height", height + "px");
      root.style.setProperty("--keyboard-inset", keyboard ? Math.max(0, window.innerHeight - height - (viewport?.offsetTop ?? 0)) + "px" : "0px");
    };
    const online = () => root.toggleAttribute("data-offline",!navigator.onLine);
    measure(); online();
    viewport?.addEventListener("resize",measure);
    viewport?.addEventListener("scroll",measure);
    document.addEventListener("focusin",measure);
    document.addEventListener("focusout",measure);
    window.addEventListener("online",online);
    window.addEventListener("offline",online);
    return () => {
      viewport?.removeEventListener("resize",measure);
      viewport?.removeEventListener("scroll",measure);
      document.removeEventListener("focusin",measure);
      document.removeEventListener("focusout",measure);
      window.removeEventListener("online",online);
      window.removeEventListener("offline",online);
    };
  }, []);
  return <div className="pr-offline" role="status">Нет связи · изменения могут не сохраниться</div>;
}

const SheetHost = createContext<HTMLElement | null>(null);
export const useSheetHost = () => useContext(SheetHost);

// Native modal dialogs keep focus, browser Back and Escape scoped to the top layer.
export function Sheet({title,children,onClose,open=true,done}: {
  title:string; children:ReactNode; onClose:()=>void; open?:boolean; done?:string;
}) {
  const [host,setHost] = useState<HTMLDivElement | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const close = useExit(ref,onClose);
  const drag = useDragDismiss(close);
  useLayoutEffect(() => {
    if (!open) return;
    return openDialog(ref.current!);
  }, [open]);
  return <dialog ref={ref} className="pr-sheet" aria-label={title} onCancel={e=>{ e.preventDefault(); close(); }} onClick={e=>{ if(e.target === e.currentTarget) close(); }}>
    <section key={String(open)} className="pr-sheet-body">
      <header {...drag}>
        <h2>{title}</h2><button aria-label="Закрыть" type="button" onClick={close}><Icon name="close"/></button>
      </header>
      <div className="pr-sheet-content"><SheetHost.Provider value={host}>{children}</SheetHost.Provider></div>
      {done && <footer><button type="button" className="pr-primary" onClick={close}>{done}</button></footer>}
    </section>
    <div ref={setHost}/>
  </dialog>;
}
