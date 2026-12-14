"use client";

import { useLayoutEffect, useState } from "react";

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

export function WinterSwitch() {
  const [active, setActive] = useState(() => document.documentElement.hasAttribute("data-winter"));
  return <button className="pr-winter-toggle" type="button" role="switch" aria-checked={active}
    onClick={() => {
      setActive(!active);
      apply(!active);
      try {
        localStorage.setItem(key, active ? "off" : "on");
      } catch { /* Keep the preference for this page. */ }
    }}>
    <span aria-hidden="true">❄︎</span> Зимнее оформление
    <i aria-hidden="true" />
  </button>;
}
