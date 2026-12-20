"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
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

// Cancelling a filled animation before React commits the close can flash
// the fully open panel for one frame. Release it only after the dialog hides.
const exitAnimations = new WeakMap<HTMLElement, () => void>();

function releaseExit(node: HTMLElement) {
  exitAnimations.get(node)?.();
  exitAnimations.delete(node);
}

// Dialogs may overlap while a picker hands off to an editor. Restore the
// previous body style only once, after the last dialog has gone away.
let lockCount = 0;
let previousOverflow = "";
function lockScroll() {
  if (lockCount++ === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  return () => {
    if (--lockCount === 0) document.body.style.overflow = previousOverflow;
  };
}

// Older embedded browsers may implement <dialog> without showModal.
export function openDialog(node: HTMLDialogElement) {
  if (typeof node.showModal === "function") {
    // Let the stationary viewport take focus first. Focusing a child during
    // its slide-in scrolls the dialog itself to follow the moving button.
    const viewport = node.matches(".app-drawer,.pr-sheet,.pr-itemDialog,.ed-modal");
    const auto = node.hasAttribute("autofocus");
    if (viewport) node.setAttribute("autofocus", "");
    node.showModal();
    const unlock = lockScroll();
    if (viewport) {
      if (!auto) node.removeAttribute("autofocus");
      if (!window.matchMedia?.("(pointer: coarse)").matches) {
        const field = window.innerWidth > 760 ? node.querySelector<HTMLElement>("[data-desktop-focus]") : null;
        const close = node.querySelector<HTMLElement>('button[aria-label^="Закрыть"]:not([tabindex="-1"])');
        (field ?? close)?.focus({preventScroll:true});
      }
    }
    return () => {
      node.close();
      releaseExit(node);
      unlock();
    };
  }
  const unlock = lockScroll();
  node.setAttribute("open", "");
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") node.dispatchEvent(new Event("cancel", {cancelable:true}));
  };
  window.addEventListener("keydown", onKey);
  return () => {
    node.removeAttribute("open");
    releaseExit(node);
    window.removeEventListener("keydown", onKey);
    unlock();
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
    const mobile = window.innerWidth <= (node.querySelector(".cf-editor") ? 820 : 760);
    const centered = !mobile && (node.classList.contains("pr-itemDialog") || node.classList.contains("pr-centered") || !!node.querySelector(".cf-editor"));
    const destination = mobile ? "translateY(100%)" : centered ? "translateY(10px)" : "translateX(100%)";
    const slide = panel?.animate([
      { transform: getComputedStyle(panel).transform },
      { transform: destination },
    ], { duration: 220, easing: "cubic-bezier(.4,0,.8,.6)", fill: "forwards" });
    const backdrop = node.querySelector<HTMLElement>(".app-drawer__backdrop,.pr-sheet-shade") ?? node;
    const surface = centered ? node : backdrop;
    const fade = surface.animate([{ opacity: getComputedStyle(surface).opacity }, { opacity: 0 }], { duration: 220, fill: "forwards" });
    exitAnimations.set(node, () => {
      fade.onfinish = null;
      delete node.dataset.closing;
      slide?.cancel();
      fade.cancel();
      if (panel) panel.style.transform = "";
    });
    fade.onfinish = () => {
      if (ref.current === node) latest.current();
    };
  }, [ref]);
}

// A passive pointer handler alone loses touches to native scrolling on iOS.
// Only claim a downward drag that starts at the top of the scrollable surface.
export function useDragDismiss(close: () => void) {
  return useCallback((panel: HTMLElement | null) => {
    if (!panel) return;
    let start: { x: number; y: number; time: number } | null = null;
    let distance = 0;
    let active = false;
    let offset = 0;
    const begin = (target: EventTarget | null, x: number, y: number) => {
      if (window.innerWidth > (panel.querySelector(".cf-editor")?820:760) || !(target instanceof Element) || panel.closest("[data-closing]")) return;
      if (target.closest("input,textarea,select,[contenteditable=true],[role=slider],[popover]")) return;
      const handle = target.closest(".app-drawer__head,.pr-grip,.pr-sheet-body>header");
      for (let el: Element | null = target; el && el !== panel.parentElement; el = el.parentElement) {
        if (!handle && el.scrollTop > 0) return;
      }
      start = { x, y, time: performance.now() };
    };
    const move = (event: Event, x: number, y: number) => {
      if (!start) return;
      const dy = y - start.y;
      if (!active) {
        if (Math.max(Math.abs(dy), Math.abs(x - start.x)) < 6) return;
        if (dy <= Math.abs(x - start.x) || !event.cancelable) {
          start = null;
          return;
        }
        active = true;
        const transform = getComputedStyle(panel).transform;
        offset = !transform || transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
        panel.getAnimations?.().forEach(animation => animation.cancel());
      }
      if (event.cancelable) event.preventDefault();
      distance = Math.max(0, dy);
      panel.style.transform = "translate3d(0," + (distance + offset) + "px,0)";
    };
    const finish = (cancelled: boolean) => {
      const elapsed = start ? performance.now() - start.time : 0;
      start = null;
      if (!active) return;
      active = false;
      if (!cancelled && (distance >= 70 || (distance > 28 && distance / elapsed > .55))) {
        close();
        return;
      }
      const from = panel.style.transform;
      panel.style.transform = "";
      if (panel.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        panel.animate([{ transform: from }, { transform: "translateY(0)" }], {
          duration: 190, easing: "cubic-bezier(.22,.8,.25,1)",
        });
      }
    };
    const controller = new AbortController();
    const { signal } = controller;
    panel.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return finish(true);
      begin(e.target, e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true, signal });
    panel.addEventListener("touchmove", e => {
      if (e.touches.length === 1) move(e, e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false, signal });
    panel.addEventListener("touchend", e => {
      if (active && e.cancelable) e.preventDefault();
      finish(false);
    }, { passive: false, signal });
    panel.addEventListener("touchcancel", () => finish(true), { signal });
    panel.addEventListener("pointerdown", e => {
      if (e.pointerType === "touch" || e.button !== 0 || !(e.target instanceof Element)) return;
      if (!e.target.closest(".app-drawer__head,.pr-grip,.pr-sheet-body>header") || e.target.closest("button,a")) return;
      begin(e.target, e.clientX, e.clientY);
      if (start) panel.setPointerCapture(e.pointerId);
    }, { signal });
    panel.addEventListener("pointermove", e => {
      if (e.pointerType !== "touch") move(e, e.clientX, e.clientY);
    }, { signal });
    panel.addEventListener("lostpointercapture", e => {
      if (e.pointerType !== "touch") finish(false);
    }, { signal });
    return () => controller.abort();
  }, [close]);
}

export function Dock({staff, open, onMore}: {staff:boolean;open:boolean;onMore:()=>void}) {
  const path = usePathname();
  const count = useBasket();
  const tabs = staff
    ? [["/home","home","Главная"],["/work","doc","Очередь"],["/admin/analytics","chart","Аналитика"],["/admin","filter","Управление"]] as const
    : [["/home","home","Главная"],["/catalog","grid","Каталог"],["/cart","bag","Корзина"],["/orders","doc","Заявки"]] as const;
  const tabIndex = staff && path==="/warehouse/queue" ? 1 : tabs.findIndex(([href]) => path === href || path.startsWith(href + "/"));
  const active = open && !staff ? tabs.length : tabIndex;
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
  return <nav className="pr-dock" data-staff={staff || undefined} aria-label="Быстрый доступ" inert={open}>
    <span ref={marker} className="pr-marker" hidden={active<0} style={{width:100/(tabs.length+(staff?0:1))+"%",transform:"translateX("+active*100+"%)"}} />
    {tabs.map(([href,icon,label],i) => <Link key={href} href={href} aria-current={active === i ? "page" : undefined}>
      <Icon name={icon} /><span>{label}</span>
      {href === "/cart" && count > 0 && <b key={count}>{count>99 ? "99+" : count}</b>}
    </Link>)}
    {!staff && <button type="button" aria-expanded={open} onClick={onMore}><Icon name="more" />Ещё</button>}
  </nav>;
}

export function MobileRuntime() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      void navigator.serviceWorker.register("/browser-push-sw.js", {scope:"/", updateViaCache:"none"}).catch(() => undefined);
    const viewport = window.visualViewport;
    const root = document.documentElement;
    const measure = () => {
      if (viewport?.scale && viewport.scale !== 1) return;
      const height = viewport?.height ?? window.innerHeight;
      const keyboard = window.innerHeight - height > 130 &&
        (root.hasAttribute("data-keyboard") || !!document.activeElement?.matches("textarea,input,[contenteditable=true]"));
      root.toggleAttribute("data-keyboard",keyboard);
      root.style.setProperty("--visible-height", Math.round(height) + "px");
      root.style.setProperty("--keyboard-inset", keyboard ? Math.max(0, window.innerHeight - height - (viewport?.offsetTop ?? 0)) + "px" : "0px");
    };
    const online = () => root.toggleAttribute("data-offline",!navigator.onLine);
    measure(); online();
    window.addEventListener("resize",measure);
    viewport?.addEventListener("resize",measure);
    viewport?.addEventListener("scroll",measure);
    document.addEventListener("focusin",measure);
    document.addEventListener("focusout",measure);
    window.addEventListener("online",online);
    window.addEventListener("offline",online);
    return () => {
      window.removeEventListener("resize",measure);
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
export function Sheet({title,children,onClose,open=true,done,beforeClose,centered=false}: {
  centered?: boolean;
  title:string; children:ReactNode; onClose:()=>void; open?:boolean; done?:string; beforeClose?:()=>boolean;
}) {
  const [host,setHost] = useState<HTMLDivElement | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const exit = useExit(ref,onClose);
  const close = useCallback(()=>{
    if(beforeClose && !beforeClose()){
      const panel=ref.current?.querySelector<HTMLElement>(".pr-sheet-body");
      if(panel)panel.style.transform="";
      return;
    }
    exit();
  },[beforeClose,exit]);
  const drag = useDragDismiss(close);
  useLayoutEffect(() => {
    if (!open) return;
    return openDialog(ref.current!);
  }, [open]);
  return <dialog ref={ref} className={centered ? "pr-sheet pr-centered" : "pr-sheet"} aria-label={title} onCancel={e=>{ e.preventDefault(); close(); }} onClick={e=>{ if(e.target === e.currentTarget) close(); }}>
    <div aria-hidden="true" className="pr-sheet-shade"/>
    <section key={String(open)} ref={drag} className="pr-sheet-body">
      <header>
        <h2>{title}</h2><button aria-label="Закрыть" type="button" onClick={close}><Icon name="close"/></button>
      </header>
      <div className="pr-sheet-content"><SheetHost.Provider value={host}>{children}</SheetHost.Provider></div>
      {done && <footer><button type="button" className="pr-primary" onClick={close}>{done}</button></footer>}
    </section>
    <div ref={setHost}/>
  </dialog>;
}
