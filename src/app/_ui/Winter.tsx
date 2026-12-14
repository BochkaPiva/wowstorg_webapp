"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

const key = "wowstorg:winter";

export function winterSeason(date = new Date()) {
  const local = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Omsk", month: "numeric", day: "numeric",
  }).format(date);
  const [month, day] = local.split("/").map(Number);
  return month === 12 || (month === 1 && day <= 14);
}

function preference() {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "on" || saved === "off") return saved === "on";
  } catch { /* Storage is optional in private mode. */ }
  return winterSeason();
}

function apply(active: boolean) {
  document.documentElement.toggleAttribute("data-winter", active);
  window.dispatchEvent(new Event("winterchange"));
}

export function WinterRuntime() {
  useLayoutEffect(() => {
    const sync = () => apply(preference());
    sync();
    window.addEventListener("pageshow", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("storage", sync);
      apply(false);
    };
  }, []);
  return null;
}

function subscribe(update: () => void) {
  window.addEventListener("winterchange", update);
  return () => window.removeEventListener("winterchange", update);
}

export function WinterSwitch({compact = false}: {compact?: boolean}) {
  const active = useSyncExternalStore(subscribe, () => document.documentElement.hasAttribute("data-winter"), () => false);
  return <button className={compact ? "fest-switch" : "pr-winter-toggle"} type="button" role="switch" aria-checked={active}
    aria-label="Зимнее оформление" title="Зимнее оформление" onClick={() => {
      apply(!active);
      try {
        localStorage.setItem(key, active ? "off" : "on");
      } catch { /* Keep the preference for this page. */ }
    }}>
    <span aria-hidden="true">❄︎</span>
    {!compact && <>Зимнее оформление<i aria-hidden="true" /></>}
  </button>;
}
