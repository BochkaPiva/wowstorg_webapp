// Cosmetic rewards only. Never use the pet wallet for discounts or payments.
export const rewardStart = "2026-12-21T10:10:00+06:00";
export const bands = [
  [0, 3],
  [5000, 4],
  [10000, 5],
  [25000, 6],
  [50000, 7],
] as const;
export const perfectBonus = 2;
export const reviewBonus = 1;

export function rentalCoins(rubles: number) {
  if (!Number.isFinite(rubles) || rubles < 0) return 0;
  let coins = 0;
  for (const [from, value] of bands) if (rubles >= from) coins = value;
  return coins;
}
export type OrderReward = {
  id: string;
  closedAt?: number;
  base: number;
  perfect: boolean;
  review: boolean;
};
export type Rewards = { userId: string; orders: OrderReward[] };
export const day = (now: number) => Math.floor((now + 21600000) / 86400000);
export const visitsKey = (user: string) => "wow:dino:visits:" + user;
export const visitEvent = "wow:dino-visit";

export function visits(user: string) {
  const raw = localStorage.getItem(visitsKey(user));
  if (raw) {
    const [last, total] = raw.split(":").map(Number);
    if (Number.isSafeInteger(last) && Number.isSafeInteger(total) && total >= 0)
      return { last, total };
  }
  return { last: -1, total: 0 };
}

export function recordVisit(user: string, now = Date.now()) {
  try {
    const today = day(now);
    const { last, total } = visits(user);
    if (last >= today) return;
    localStorage.setItem(visitsKey(user), today + ":" + (total + 1));
    window.dispatchEvent(new Event(visitEvent));
  } catch {
    // Blocked storage cannot prevent access to the workspace.
  }
}
