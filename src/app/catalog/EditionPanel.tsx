"use client";

import {useCallback, useLayoutEffect, useRef, type ReactNode, type RefObject} from "react";
import {openDialog, useDragDismiss} from "../_ui/Mobile";
import "./edition.css";

export function EditionPanel({anchor, title, calendar=false, onClose, onDismiss, children}: {
  anchor: RefObject<HTMLButtonElement|null>;
  title:string;
  calendar?:boolean;
  onClose:()=>void;
  onDismiss?:()=>void;
  children:ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useCallback(()=>{
    const dialog = ref.current;
    if (!dialog || dialog.dataset.closing) return;
    onDismiss?.();
    dialog.dataset.closing = "true";
    const panel = dialog.firstElementChild as HTMLElement;
    if (!panel.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onClose();
    const sheet = calendar && window.innerWidth <= 760;
    const animation = panel.animate([
      {transform:getComputedStyle(panel).transform,opacity:getComputedStyle(panel).opacity},
      {transform:sheet?"translateY(100%)":"scale(.97)",opacity:sheet?1:0}
    ],{duration:sheet?190:150,fill:"forwards",easing:"ease-in"});
    animation.onfinish = onClose;
  },[calendar,onClose,onDismiss]);
  const drag = useDragDismiss(close);
  useLayoutEffect(()=>{
    const node=ref.current!;
    const trigger=anchor.current!;
    const place=()=>{
      const rect=trigger.getBoundingClientRect();
      const width=Math.min(calendar?934:234,window.innerWidth-24);
      const above=rect.top-18, below=window.innerHeight-rect.bottom-18;
      const desired=calendar?506:276;
      const flip=below<desired && above>below;
      const room=flip?above:below;
      const center=calendar && room<410;
      node.dataset.flip=String(flip);
      node.style.setProperty("--pw",width+"px");
      node.style.setProperty("--px",Math.max(12,Math.min(window.innerWidth-width-12,rect.right-width))+"px");
      node.style.setProperty("--py",center?"12px":Math.max(12,flip?window.innerHeight-rect.top+8:rect.bottom+8)+"px");
      node.style.setProperty("--ph",Math.max(100,center?window.innerHeight-24:room)+"px");
    };
    place();
    // Native modal dialogs receive Escape and platform back as cancel events.
    const dispose=openDialog(node);
    window.addEventListener("resize",place);
    return ()=>{window.removeEventListener("resize",place);dispose();trigger.focus({preventScroll:true});};
  },[anchor,calendar]);
  return <dialog ref={ref} className={calendar?"ed-modal ed-range":"ed-modal"} aria-label={title}
    onCancel={e=>{e.preventDefault();close();}} onClick={e=>{
      if(e.target===e.currentTarget || (e.target as Element).closest("[data-dismiss]"))close();
    }}>
    <section ref={calendar?drag:undefined}>{children}</section>
  </dialog>;
}
