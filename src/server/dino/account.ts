import { awardWheelCoupon } from "@/server/ratings/greenwich-bonuses";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db";
import {
  advance,
  initial,
  petName,
  payForCare,
  purchase,
  collect,
  remember,
  validLook,
  prices,
  moments,
  prize,
  type Pet,
  type MemoryId,
} from "@/app/dino/pet";
import { day, rewardStart, type OrderReward } from "@/lib/dino-rewards";
import {
  wheelOutcomes,
  medals,
  addPrize,
  matchingPrizes,
  wornPrizes,
  saveGear,
  storyChapter,
  level,
  finaleLevel,
  track,
  deliver,
  takeGift,
  spinWheel,
  seasonBonus,
  award,
  calendar,
  describe,
  newProgress,
  unlock,
  type Progress,
  type Result,
} from "@/lib/park";
import { dinoOrders } from "./orders";

const look = z.array(z.number().int().nonnegative()).length(6).refine(validLook);
const stat = z.number().int().min(0).max(100);
const ids = z.array(z.number().int().min(0).max(100)).max(100);
const festivalSave = z.object({
  marks: ids.length(3),
  trail: stat,
  day: z.number().int(),
  wins: stat,
  found: z.boolean(),
  met: ids,
  shelf: ids,
  best: stat,
  chosen: stat,
  places: ids,
});
const time = z.number().int().nonnegative().max(8640000000000000);
const old = z.object({
  character: z.enum(["boy", "girl"]).nullable(),
  name: z.string().max(30),
  born: time,
  cycles: time,
  lastMeal: time,
  sat: stat,
  excess: stat,
  heavy: z.boolean(),
  energy: stat,
  mood: stat,
  clean: stat,
  trust: stat,
  receipts: z.array(z.object({ id: z.string().max(128), review: z.boolean() })).optional(),
  coins: time,
  visits: time,
  time,
  today: time,
  daily: z.array(z.enum(["meal", "pet", "bath", "nap", "walk", "growth"])).max(6),
  outfit: look,
  owned: z.array(z.string().max(8)).max(120),
  album: z
    .array(
      z.object({
        id: z.custom<MemoryId>((v) => moments.some(([id]) => id === v)),
        at: time,
        age: z.number().int().min(0).max(2),
        look,
      }),
    )
    .max(8),
});
export const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("open"), legacy: old.optional(), last: z.number().int().optional() }),
  z.object({
    op: z.literal("claim"),
    tier: z.union([z.number().int().min(1).max(track.length-1), z.literal("all")]),
    month: z.string().regex(/^\d{4}-\d{2}$/),
  }),
  z.object({ op: z.literal("spin"), serial: z.number().int().nonnegative() }),
  z.object({ op: z.literal("room"), theme: z.enum(["", "blue", "mint", "amber", "fir"]) }),
  z.object({ op: z.literal("visit") }),
  z.object({ op: z.literal("readStory"), month:z.string().regex(/^\d{4}-\d{2}$/), chapter:z.number().int().min(0).max(5), welcome:z.boolean().optional() }),
  z.object({
    op: z.literal("name"),
    character: z.enum(["boy", "girl"]).optional(),
    name: z
      .string()
      .max(30)
      .refine((v) => !!petName(v)),
  }),
  z.object({
    op: z.literal("care"),
    action: z.enum(["apple", "soup", "berry", "nap", "pet", "walk", "bath"]),
    step: z.number().int().min(1).max(5).optional(),
    zone: z.enum(["head", "nose", "belly", "tail"]).optional(),
  }),
  z.object({ op: z.literal("buy"), look, storeOnly: z.boolean().optional() }),
  z.object({ op: z.literal("dress"), look, item: z.number().int().min(-1).max(medals.length - 1).optional(),
    gear: z.array(z.number().int().min(0).max(medals.length - 1)).max(9).optional() }),
  z.object({
    op: z.literal("wear"),
    slot: z.enum(["bird", "item", "title"]),
    index: z.number().int().min(-1).max(medals.length - 1),
  }),
  z.object({
    op: z.literal("festival"),
    data: z
      .string()
      .max(3500)
      .transform((s, ctx) => {
        try {
          const f = festivalSave.safeParse(JSON.parse(s));
          if (f.success) return JSON.stringify(f.data);
        } catch {}
        ctx.addIssue({ code: "custom", message: "Неверный формат" });
        return z.NEVER;
      }),
  }),
]);
type Input = z.infer<typeof command>;
type User = { id: string; role: string };
const json = (data: unknown) => data as Prisma.InputJsonValue;
function restore(p: z.infer<typeof old>, orders: OrderReward[], now: number, unlimited: boolean): Pet {
  const today = day(now);
  const days = Math.max(0, today - day(Date.parse(rewardStart)) + 1);
  const owned = [
    ...new Set(
      p.owned.filter((code) => prices.some((row, i) => row.some((_, j) => code === i + "-" + j))),
    ),
  ];
  const album = p.album.filter((v, i) => p.album.findIndex((s) => s.id === v.id) === i && v.at <= now);
  if (album.length !== 8 && owned.includes(prize)) owned.splice(owned.indexOf(prize), 1);
  const paid = owned.reduce((sum, item) => {
    const [i, j] = item.split("-").map(Number);
    return sum + prices[i][j];
  }, 0);
  // Replay only receipts already present in the browser. Newly closed orders
  // and later reviews are credited by the normal collect() after import.
  const seen = new Map(p.receipts?.map((r) => [r.id, r.review]));
  const previous = orders
    .filter((r) => seen.has(r.id))
    .map((r) => ({
      ...r,
      review: r.review && !!seen.get(r.id),
    }));
  const verified = collect(initial(now), Math.min(p.visits, days), previous);
  return advance(
    {
      ...p,
      name: petName(p.name) || "Дино",
      time: Math.min(p.time, now),
      today: Math.min(today, p.today),
      born: Math.min(p.born, now),
      lastMeal: Math.min(p.lastMeal, now),
      cycles: Math.min(p.cycles, days),
      album,
      owned,
      outfit: p.outfit.map((v, i) => (owned.includes(i + "-" + v) ? v : 0)),
      visits: verified.visits,
      receipts: verified.receipts,
      coins: Math.max(0, Math.min(p.coins, verified.coins + days - (unlimited ? 0 : paid))),
    },
    now,
  );
}
export async function change(
  user: User,
  key: string,
  input: Input | { op: "result"; result: Result } | { op: "aurora"; month: string; keeper: boolean }
    | { op: "deliver"; place: number; day: number; x: number; y: number },
  transaction?: Prisma.TransactionClient,
) {
  const userId = user.id;
  const orders =
    input.op === "open" && user.role === "GREENWICH" ? (await dinoOrders(userId)).orders : [];
  const apply = async (tx: Prisma.TransactionClient) => {
    // Serialize the first import, purchases and rewards from overlapping devices.
    await tx.$queryRaw`SELECT 1 FROM "User" WHERE id=${userId} FOR UPDATE`;
    const row = await tx.dinoProfile.findUnique({ where: { userId } });
    const now = Date.now(),
      d = day(now);
    let p = advance(row ? (row.pet as unknown as Pet) : initial(now), now);
    const g = row ? (row.progress as unknown as Progress) : newProgress();
    const balance = p.coins;
    const parkBalance = g.coins;
    calendar(g, now);
    p.coins += g.coins - parkBalance;
    if (row && (await tx.dinoEvent.findUnique({ where: { userId_key: { userId, key } } })))
      return { pet: p, progress: g, number: row.number };

    const unlimited = user.role === "WOWSTORG";
    if (input.op === "open" && input.legacy && !p.character && input.legacy.character) {
      const imported = restore(input.legacy, orders, now, unlimited);
      const visits = Math.max(imported.visits, p.visits);
      const extra = Math.max(0, p.visits - Number(g.visit === d && input.last === d));
      p = { ...imported, visits, coins: imported.coins + extra + g.coins };
      if (input.last === d) g.visit = d;
    }
    if (g.visit < d) {
      g.visit = d;
      p = collect(p, p.visits + 1, []);
    }
    if (input.op === "open") {
      if (orders.some((o) => o.closedAt && day(o.closedAt) === d)) seasonBonus(g);
      p = collect(p, p.visits, orders);
    }
    if (input.op === "claim" || input.op === "spin") {
      const before = g.coins;
      if (input.op === "claim" && input.month === g.month) {
        if (input.tier === "all") {
          for (let i = 1; i <= describe(g).level; i++) takeGift(g, i);
        } else takeGift(g, input.tier);
      }
      if (input.op === "spin" && spinWheel(g, input.serial, () => randomInt(wheelOutcomes))
        && user.role === "GREENWICH" && g.artifact >= 0) {
        await awardWheelCoupon(tx, userId, g.spins, g.artifact, new Date(now));
      }
      p.coins += g.coins - before;
    }
    if (input.op === "room" && (!input.theme || g.rooms.includes(input.theme))) g.theme = input.theme;
    if (input.op === "readStory" && g.month === input.month && input.chapter <= storyChapter(g)) {
      g.readChapter = Math.max(g.readChapter ?? -1,input.chapter);
      if (input.welcome) g.welcomed=true;
    }
    if (input.op === "name")
      p = { ...p, name: petName(input.name), character: p.character ?? input.character ?? null };
    if (input.op === "buy" && p.character) {
      const next = purchase(p, input.look, unlimited, input.storeOnly);
      saveGear(g, matchingPrizes(wornPrizes(g), p.outfit, next.outfit));
      p = next;
    }
    if (input.op === "dress" && input.look.every((v,i) => v === 0 || p.owned.includes(i + "-" + v))) {
      const previous = matchingPrizes(wornPrizes(g), p.outfit, input.look);
      const gear = input.gear ?? (input.item === -1 ? previous.filter(i => i !== g.item)
        : input.item === undefined ? previous : addPrize(previous, input.item));
      if (saveGear(g,gear)) p = {...p, outfit: input.look};
    }
    if (input.op === "care" && p.character) {
      const a = input.action;
      const next = payForCare(p, a, now, input.step, unlimited);
      const memory =
        a === "pet"
          ? (input.zone ?? "head")
          : a === "apple" || a === "soup" || a === "berry"
            ? "meal"
            : a;
      if (next !== p) p = remember(next, memory, now);
    }
    if (input.op === "deliver" && (input.day !== d || !deliver(g, p, input.place, input.x, input.y)))
      return { pet: p, progress: g, number: row?.number ?? 0 };
    if (input.op === "aurora") {
      if (input.month !== g.month) throw Error("Season rolled over");
      if (input.keeper && level(g.xp) !== finaleLevel) throw Error("Finale locked");
      if (!g.signalGift) p.coins += 3;
      if (input.keeper && !g.signalHero) p.coins += 7;
      g.signalGift = true;
      if (input.keeper) {
        g.signalHero = true;
        g.auroraFinal = true;
      }
    }
    if (input.op === "result") {
      const result = input.result;
      p.coins += award(g, result, now, p);
      // Count each match once, even in cooperative play.
      if (result.team)
        await tx.dinoFestival.update({
          where: { id: 1 },
          data: { games: { increment: 1 }, cups: { increment: result.cup && result.teamWin ? 1 : 0 } },
        });
    }
    if (input.op === "festival") {
      const parsed = JSON.parse(input.data);
      const prev = JSON.parse(g.festival || "{}");
      const merge = (k: string) => [...new Set([...(prev[k] || []), ...(parsed[k] || [])])];
      g.festival = JSON.stringify({
        ...parsed,
        best: Math.max(prev.best || 0, parsed.best || 0),
        marks: [0, 1, 2].map((i) => Math.max(prev.marks?.[i] || 0, parsed.marks?.[i] || 0)),
        shelf: merge("shelf"),
        met: merge("met"),
        places: merge("places"),
        wins: parsed.wins | (prev.day === parsed.day ? prev.wins : 0),
        found: parsed.found || (prev.day === parsed.day && prev.found),
      });
    }
    if (input.op === "wear") {
      const { slot, index } = input;
      if (slot === "item") {
        const gear = wornPrizes(g);
        saveGear(g, index === -1 ? gear.filter(i => i !== g.item) : addPrize(gear, index));
      } else if (index === -1 || (slot === "bird" ? describe(g).birds[index] : g.unlocked.includes(index)))
        g[slot] = index;
    }
    if ((await tx.dinoFestival.findUnique({ where: { id: 1 } }))?.opened) unlock(g, 10);
    const data = { pet: json(p), progress: json(g) };
    const saved = await tx.dinoProfile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
    if ((input.op !== "open" && input.op !== "visit") || balance !== p.coins)
      await tx.dinoEvent.create({ data: { userId, key, kind: input.op, coins: p.coins - balance } });
    return { pet: p, progress: g, number: saved.number };
  };
  return transaction ? apply(transaction) : prisma.$transaction(apply);
}
export async function festival() {
  const team = await prisma.dinoFestival.findUniqueOrThrow({ where: { id: 1 } });
  const orders = await prisma.order.count({
    where: {
      source: "GREENWICH_INTERNAL",
      parentOrderId: null,
      status: "CLOSED",
      closedAt: { gte: team.startedAt },
      greenwichRatingOverdueDelta: { gte: 0 },
      greenwichRatingEvents: { some: { type: "PERFECT_RETURN" }, none: { type: "RETURN_OVERDUE" } },
    },
  });
  if (!team.opened && team.games >= 100 && team.cups >= 30 && orders >= 15) {
    await prisma.dinoFestival.update({ where: { id: 1 }, data: { opened: true } });
    team.opened = true;
  }
  return { games: team.games, cups: team.cups, orders, opened: team.opened };
}
