"use client";
import { syncDino } from "./account";
import { wornPrizes } from "@/lib/park";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Dino } from "./Dino";
import { loadPet, ageAt, stage, wish, type Pet } from "./pet";
import "./art.css";

const gestures = {
  happy: ["wave", "hop", "wink", "nod", "hop", "tilt"],
  calm: ["wave", "tilt", "wink", "nod"],
  hungry: ["tilt", "tummy", "nod", "tummy"],
  tired: ["nod", "doze", "tilt", "doze"],
  sad: ["tilt", "nod", "tilt", "doze"],
  full: ["nod", "tummy", "doze", "tummy"],
  dirty: ["wave", "shake", "tilt", "shake"],
} as const;

function disposition(p: Pet) {
  if (p.heavy) return "full";
  if (p.energy < 30) return "tired";
  if (p.mood < 40) return "sad";
  if (p.sat < 25) return "hungry";
  if (p.clean < 45) return "dirty";
  return p.mood < 70 ? "calm" : "happy";
}

export function DinoTile({ user }: { user: string }) {
  const [gear, wear] = useState<number[]>([]);
  const ref = useRef<HTMLAnchorElement>(null);
  const [state, set] = useState<(Pet & { age: number }) | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const key = "wow:pet:v1:" + user;
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;
    let sequence: readonly string[] = [];
    let index = 0;
    function sync() {
      const p = loadPet(key);
      sequence = gestures[disposition(p)];
      set({ ...p, age: stage(ageAt(p, Date.now())) });
    }
    function perform() {
      if (!node || !visible || document.hidden || motion?.matches) return;
      window.clearTimeout(timer);
      node.dataset.gesture = sequence[index++ % sequence.length];
      timer = window.setTimeout(perform, 3700 + Math.random() * 2400);
    }
    function activate() {
      if (!node) return;
      window.clearTimeout(timer);
      delete node.dataset.gesture;
      node.dataset.live = String(visible && !document.hidden);
      if (visible && !document.hidden) {
        sync();
        index = 0;
        timer = window.setTimeout(perform, 240);
      }
    }
    function greet() {
      if (index > 0) perform();
    }
    function storage(e: StorageEvent) {
      if (e.key === key || !e.key) sync();
    }
    let alive = true;
    function cloud() {
      void syncDino(user)
        .then((s) => {
          if (alive) {
            wear(wornPrizes(s.progress));
            sequence = gestures[disposition(s.pet)];
            set({ ...s.pet, age: stage(ageAt(s.pet, Date.now())) });
          }
        })
        .catch(() => {});
    }
    sync();
    cloud();
    window.addEventListener("pageshow", cloud);
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              visible = entry.intersectionRatio >= 0.5;
              activate();
            },
            { threshold: 0.5 },
          )
        : null;
    if (observer) observer.observe(node);
    else {
      visible = true;
      activate();
    }
    const clock = window.setInterval(() => {
      if (visible && !document.hidden) sync();
    }, 60000);
    node.addEventListener("mouseenter", greet);
    node.addEventListener("focus", greet);
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", activate);
    document.addEventListener("visibilitychange", activate);
    motion?.addEventListener("change", activate);
    return () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      window.clearInterval(clock);
      alive = false;
      window.removeEventListener("pageshow", cloud);
      node.removeEventListener("mouseenter", greet);
      node.removeEventListener("focus", greet);
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", activate);
      document.removeEventListener("visibilitychange", activate);
      motion?.removeEventListener("change", activate);
    };
  }, [user]);

  return (
    <Link
      href="/dino"
      ref={ref}
      className="dn-tile"
      data-hat={!!state?.outfit[1] || undefined}
      aria-label={
        state?.character
          ? state.name + ". " + wish(state)
          : "Мой Дино. Начать дружбу"
      }
    >
      {state && (
        <Dino
          character={state.character}
          age={state.age}
          sat={state.sat}
          heavy={state.heavy}
          mood={state.mood}
          look={state.outfit}
          gear={gear}
        />
      )}
    </Link>
  );
}
