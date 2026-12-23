import { day, visits } from "@/lib/dino-rewards";
import { loadPet, type Pet } from "./pet";
import type { Progress } from "@/lib/park";

type Snapshot = { pet: Pet; progress: Progress; number: number };
type Action = { op: string; [key: string]: unknown };
const chains = new Map<string, Promise<unknown>>();
const checked = new Map<string, number>();
const restored = new Set<string>();
export function syncDino(user: string, action: Action = { op: "open" }): Promise<Snapshot> {
  const id = crypto.randomUUID();
  const cache = "wow:pet:v1:" + user;
  const pending = "wow:pet:pending:" + user + ":";
  const change = action.op !== "open" && action.op !== "visit";
  if (change)
    try {
      localStorage.setItem(pending + id, JSON.stringify(action));
    } catch {}
  async function send(key: string, cmd: Action) {
    const res = await fetch("/api/dino", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user, id: key, action: cmd }),
      keepalive: true,
    });
    if (res.status === 400 || res.status === 413) {
      try {
        localStorage.removeItem(pending + key);
      } catch {}
    }
    if (!res.ok) throw Error("Не удалось сохранить Дино");
    const data: Snapshot = await res.json();
    try {
      if (data.pet.character) {
        restored.add(user);
        localStorage.setItem(cache, JSON.stringify(data.pet));
      }
      localStorage.removeItem(pending + key);
    } catch {}
    return data;
  }
  async function run() {
    if (!change) {
      let keys: string[] = [];
      try {
        keys = Object.keys(localStorage).filter((k) => k.startsWith(pending));
      } catch {}
      for (const k of keys) {
        const raw = localStorage.getItem(k);
        if (raw) await send(k.slice(pending.length), JSON.parse(raw));
      }
    }
    if (action.op === "open" && !restored.has(user)) {
      const prev = loadPet(cache);
      if (prev.character) {
        let last = -1;
        try {
          last = visits(user).last;
        } catch {}
        action = {
          ...action,
          legacy: { ...prev, receipts: prev.receipts.map(({ id, review }) => ({ id, review })) },
          last,
        };
      }
    }
    return send(id, action);
  }
  const work = (chains.get(user) ?? Promise.resolve()).then(run, run);
  chains.set(user, work);
  return work;
}
export function accountVisit(user: string) {
  const today = day(Date.now());
  if (checked.get(user) === today) return;
  checked.set(user, today);
  void syncDino(user, { op: "visit" }).catch(() => checked.delete(user));
}
