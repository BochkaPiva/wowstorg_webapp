import { describe, it, expect, vi } from "vitest";
import {
  stages,
  groups,
  prices,
  petName,
  remember,
  moments,
  prize,
  loadPet,
  initial,
  day,
  DAY,
  ageAt,
  advance,
  care,
  stage,
  purchase,
  cost,
} from "../src/app/dino/pet";
import { begin, choices, play, type Round } from "../src/app/dino/round";
import { reactTo } from "../src/app/dino/reactions";
const start = Date.UTC(2026, 0, 1, 6);
describe("Дино", () => {
  it("переносит старый гардероб и баланс до выбора персонажа", () => {
    const saved = {
      ...initial(Date.now()),
      character: undefined,
      name: undefined,
      album: undefined,
      coins: 42,
      owned: ["1-2"],
      outfit: [0, 2, 0, 0],
    };
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(saved) });
    try {
      const pet = loadPet("old");
      expect(pet.character).toBeNull();
      expect(pet.name).toBe("Дино");
      expect(pet.coins).toBe(42);
      expect(pet.album).toEqual([]);
      expect(pet.outfit).toEqual([0, 2, 0, 0, 0, 0]);
      expect(cost(pet, pet.outfit)).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("проверяет имя и убирает случайные пробелы", () => {
    expect(petName("  Луна  Ли ")).toBe("Луна Ли");
    expect(petName("Рекс-2")).toBe("Рекс-2");
    for (const invalid of [null, " ", "<b>Дино", "123", "🍏", "я".repeat(13)])
      expect(petName(invalid)).toBe("");
  });
  it("безлимит не подменяет сохранённый баланс, свитер остаётся наградой", () => {
    const p = initial(start),
      look = [1, 17, 12, 4, 3, 17];
    expect(cost(p, look)).toBeGreaterThan(0);
    expect(purchase(p, look)).toBe(p);
    expect(cost(p, look, true)).toBe(0);
    const q = purchase(p, look, true);
    expect(q.outfit).toEqual(look);
    expect(q.owned).toContain("5-17");
    expect(q.coins).toBe(0);
    expect(purchase(q, [0, 0, 0, 0, 0, 12], true)).toBe(q);
    expect(purchase(q, [0, 22, 0, 0, 0, 0], true)).toBe(q);
    expect(cost(q, [0, 1, 0, 0, 0, 0])).toBe(60);
  });
  it("покупка в магазине добавляет вещь в инвентарь без переодевания", () => {
    const p = { ...initial(start), coins: 200 };
    const look = [0, 1, 0, 0, 0, 0];
    const bought = purchase(p, look, false, true);
    expect(bought.outfit).toEqual(p.outfit);
    expect(bought.owned).toContain("1-1");
    expect(bought.coins).toBe(140);
    expect(cost(bought, look)).toBe(0);
  });
  it("у каждой вещи есть цена, некорректный набор не списывает монеты", () => {
    const p = initial(start);
    expect(groups.length).toBe(prices.length);
    groups.forEach((g, i) => {
      expect(prices[i]).toHaveLength(g.length - 1);
      expect(prices[i][0]).toBe(0);
      expect(
        prices[i].slice(1).every((n) => Number.isInteger(n) && n > 0),
      ).toBe(true);
    });
    expect(purchase(p, [0, 1, 0, 0, 55])).toBe(p);
    expect(purchase(p, [1])).toBe(p);
  });
  it("в альбоме сохраняется первый наряд, награда выдаётся один раз", () => {
    const first = remember({ ...initial(start), coins: 60 }, "head", start);
    let p = purchase(first, [0, 1, 0, 0, 0, 0]);
    for (const [id] of moments) p = remember(p, id, start + DAY);
    expect(p.album).toHaveLength(8);
    expect(p.album[0].look[1]).toBe(0);
    expect(p.album[1].look[1]).toBe(1);
    expect(p.owned).toContain(prize);
    expect(remember(p, "head", start + DAY)).toBe(p);
    expect(cost(p, [0, 0, 0, 0, 0, 12])).toBe(0);
  });
  it("не продаёт свитер до завершения альбома даже при избытке монет", () => {
    const rich = { ...initial(start), coins: 5000 };
    expect(purchase(rich, [0, 0, 0, 0, 0, 12])).toBe(rich);
    expect(purchase(rich, [0, 0, 0, 0, 0, 11]).coins).toBe(4890);
  });
  it("сохраняет новый наряд и выбирает реакции по вещам, старые номера не меняются", () => {
    const p = { ...initial(start), coins: 200, character: "girl" as const };
    const look = [0, 17, 12, 0, 0, 15];
    expect(stages(p)[0]).toBe("Малышка");
    expect(p.outfit).toEqual([0, 0, 0, 0, 0, 0]);
    const q = purchase(p, look);
    expect(q.coins).toBe(45);
    expect(q.outfit).toEqual(look);
    expect(cost(q, look)).toBe(0);
    expect(groups[5][13]).toBe("Звездопад");
    expect(groups[1][17]).toBe("Моряк");
    expect(reactTo("head", "", q)[0]).toBe("sneeze");
    expect(reactTo("belly", "", q)[0]).toBe("dance");
    expect(remember(q, "head", start).album[0].look).toEqual(look);
  });
  it("отличает касания и меняет жест при повторе", () => {
    const p = initial(start);
    expect(
      (["head", "nose", "belly", "tail"] as const).map(
        (zone) => reactTo(zone, "", p)[0],
      ),
    ).toEqual(["wave", "sneeze", "giggle", "wag"]);
    const music = { ...p, outfit: [1, 0, 7, 0, 0, 0] };
    expect(reactTo("head", "", music)[0]).toBe("dance");
    expect(reactTo("head", "dance", music)[0]).not.toBe("dance");
    expect(reactTo("head", "", { ...p, outfit: [0, 2, 0, 0, 0, 0] })[0]).toBe(
      "bow",
    );
    expect(reactTo("belly", "", { ...p, sat: 15 })[0]).toBe("peek");
  });
  it.each([
    [0, 120],
    [1, 80],
    [2, 96],
    [7, 112],
  ])("взросление при интервале %i дн.", (interval, expected) => {
    let p = initial(start),
      days = 0;
    for (; days < 125; days++) {
      const t = start + days * DAY;
      p = advance(p, t);
      if (interval && days % interval === 0) p = care(p, "soup", t);
      if (stage(ageAt(p, t)) === 2) break;
    }
    expect(days).toBe(expected);
  });
  it("сброс наград по Омску не сбрасывает таймер роста", () => {
    const t = Date.UTC(2026, 1, 3, 17, 59);
    const p = care(initial(t), "apple", t),
      q = advance(p, t + 120000);
    expect(day(t)).not.toBe(day(t + 120000));
    expect(q.daily).toEqual([]);
    expect(care({ ...q, sat: 45 }, "apple", t + 120000).cycles).toBe(1);
    expect(care({ ...q, sat: 60 }, "apple", t + DAY).cycles).toBe(2);
    expect(care({ ...q, sat: 61 }, "apple", t + DAY).cycles).toBe(1);
  });
  it("не платит за повтор ухода, не забирает монеты и рост за перерыв", () => {
    let p = initial(start);
    expect(p.coins).toBe(0);
    p = care(care(p, "soup", start), "pet", start);
    expect(p.coins).toBe(1);
    p = care(p, "soup", start);
    expect(p.sat).toBe(100);
    expect(p.cycles).toBe(1);
    expect(care(p, "soup", start).sat).toBe(100);
    expect(p.heavy).toBe(false);
    const q = advance(p, start + 60 * DAY);
    expect(q.coins).toBe(1);
    expect(q.cycles).toBe(1);
    expect(q.sat).toBe(10);
    expect(stage(ageAt(q, start + 60 * DAY))).toBe(1);
  });
  it("сохраняет прогресс из демо и начисляет бонус за уход после старой игры", () => {
    const now = Date.now();
    const saved = {
      ...initial(now),
      daily: ["game"],
      plays: 1,
      trust: 23,
      coins: 81,
    };
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(saved) });
    try {
      const p = loadPet("legacy");
      expect(p).toMatchObject({ daily: [], trust: 23, coins: 81 });
      expect(care(p, "pet", now)).toMatchObject({
        daily: ["pet"],
        trust: 24,
        coins: 82,
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("доверие растёт один раз за каждый из пяти видов заботы", () => {
    let p = initial(start);
    for (const a of [
      "apple",
      "berry",
      "soup",
      "nap",
      "walk",
      "bath",
      "pet",
    ] as const)
      p = care(p, a, start);
    expect(p.trust).toBe(17);
    expect(care(p, "pet", start).trust).toBe(17);
    expect(care(advance(p, start + DAY), "pet", start + DAY).trust).toBe(18);
    expect(care({ ...initial(start), trust: 100 }, "pet", start).trust).toBe(
      100,
    );
  });
  it("предел сытости и накопленный перекорм учитываются раздельно", () => {
    let p = { ...initial(start), sat: 100 };
    expect(p.heavy).toBe(false);
    for (let i = 0; i < 3; i++) p = care(p, "soup", start);
    expect(p.sat).toBe(100);
    expect(p.excess).toBe(96);
    expect(p.heavy).toBe(false);
    p = care(p, "apple", start);
    expect(p.heavy).toBe(true);
    expect(p.energy).toBe(85);
    expect(care(p, "soup", start)).toBe(p);
    expect(advance(p, start + 3 * 3600000).heavy).toBe(true);
    expect(advance(p, start + 4 * 3600000).heavy).toBe(false);
    expect(advance(p, start + 11 * 3600000).sat).toBe(98);
    expect(care(p, "walk", start).heavy).toBe(false);
    const later = advance(p, start + DAY);
    expect(advance(advance(p, start + 5 * 3600000), start + DAY)).toEqual(
      later,
    );
    expect(advance(p, start + 60 * 3600000).sat).toBe(10);
  });
  it("еда помогает разным показателям", () => {
    const p = { ...initial(start), energy: 44, mood: 43 };
    expect(care(p, "apple", start)).toMatchObject({
      sat: 78,
      energy: 59,
      mood: 43,
    });
    expect(care(p, "berry", start)).toMatchObject({
      sat: 60,
      mood: 45,
      energy: 44,
    });
    expect(care(p, "soup", start)).toMatchObject({
      sat: 90,
      energy: 44,
      mood: 55,
      heavy: false,
    });
    expect(care({ ...p, sat: 100 }, "berry", start).mood).toBe(43);
  });
  it("прибавки за отдельные действия суммируются без лишних наград", () => {
    for (const a of ["walk", "bath"] as const) {
      const p = { ...initial(start), clean: 32, energy: 14 };
      let pet = p;
      for (let i = 1; i <= (a === "walk" ? 4 : 5); i++)
        pet = care(pet, a, start, i);
      expect(pet).toEqual(care(p, a, start));
      expect(pet.coins).toBe(1);
      expect(pet.trust).toBe(13);
    }
    const p = { ...initial(start), excess: 100, sat: 100, heavy: true };
    let walked = p;
    for (let i = 1; i <= 4; i++) walked = care(walked, "walk", start, i);
    expect(walked).toEqual(care(p, "walk", start));
    expect(walked.heavy).toBe(false);
    expect(care({ ...p, clean: 99 }, "bath", start, 1).clean).toBe(100);
  });
  it("покупка набора целиком, повторное надевание бесплатно", () => {
    const p = { ...initial(start), coins: 60 },
      hat = [0, 1, 0, 0, 0, 0];
    expect(purchase(p, [1, 1, 1, 1, 1, 1])).toBe(p);
    const q = purchase(p, hat);
    expect(q.coins).toBe(0);
    expect(cost(q, hat)).toBe(0);
    expect(purchase(q, [0, 0, 0, 0, 0, 0]).coins).toBe(0);
  });
  it("для каждой площадки и варианта задач есть выигрышная ветка", () => {
    function solve(g: Round): boolean {
      return (
        g.k === 3 ||
        choices(g).options.some((x, i) => x.enabled && solve(play(g, i)))
      );
    }
    for (let v = 0; v < 3; v++)
      for (let b = 0; b < 3; b++) expect(solve(begin(v, b))).toBe(true);
    const g = play(begin(0, 1), 1);
    expect(play(g, 1)).toBe(g);
    expect(solve(g)).toBe(false);
  });
});
