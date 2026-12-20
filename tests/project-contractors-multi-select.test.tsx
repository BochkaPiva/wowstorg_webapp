// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/app/contractors/catalog-ui", () => ({ catalogRequest: api, ContractorPhoto: () => null }));
vi.mock("next/link", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
import { ProjectContractorsPanel } from "@/app/projects/[id]/ProjectContractorsPanel";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.body.replaceChildren(); });

it("retains remaining choices and retries the same request after a partial failure", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  const cards = ["a", "b"].map((id) => ({ id, name: id, shortDescription: "Услуга", photoUrl: null, offers: [] }));
  let fail = true;
  const posts: { id: string; contractorId: string }[] = [];
  api.mockImplementation(async (url: string, init?: RequestInit) => {
    if (url === "/api/projects/p/contractors" && init?.method === "POST") {
      const body = JSON.parse(String(init.body)); posts.push(body);
      if (body.contractorId === "b" && fail) { fail = false; throw new Error("Ошибка сети"); }
      return { added: 1, skipped: 0 };
    }
    if (url === "/api/projects/p/contractors") return { assignments: [], scheduleSlots: [], proposal: null };
    if (url.startsWith("/api/contractors?")) return { contractors: cards };
    if (url.startsWith("/api/contractors/")) return { contractor: { contacts: [], offers: [] } };
    throw new Error(url);
  });
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  await act(async () => { root.render(<ProjectContractorsPanel projectId="p" readOnly={false} />); });
  const button = (text: string) => [...host.querySelectorAll("button")].find((el) => el.textContent?.trim() === text)!;
  await act(async () => { button("+ Подрядчик").click(); });
  await act(async () => { vi.advanceTimersByTime(250); });
  const boxes = host.querySelectorAll<HTMLInputElement>('.pickerOption input[type="checkbox"]');
  // CSS module class names are transformed by the test runner; select by type instead.
  const choices = boxes.length ? boxes : host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
  await act(async () => { choices[0].click(); choices[1].click(); });
  expect(host.textContent).toContain("Выбрано: 2");
  await act(async () => { button("Добавить · 2").click(); });
  expect(host.textContent).toContain("Добавлено: 1");
  expect(host.textContent).toContain("Выбрано: 1");
  await act(async () => { button("Добавить · 1").click(); });
  expect(posts.map((post) => post.contractorId)).toEqual(["a", "b", "b"]);
  expect(posts[1].id).toBe(posts[2].id);
  await act(async () => root.unmount());
});

it.each(["manual", "catalog"])("preserves the %s draft across steps and only writes on save", async (source) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  const posts: Record<string, unknown>[] = [];
  api.mockImplementation(async (url: string, init?: RequestInit) => {
    if (url === "/api/projects/p/contractors" && init?.method === "POST") {
      posts.push(JSON.parse(String(init.body)));
      return { added: 1, skipped: 0 };
    }
    if (url === "/api/projects/p/contractors") return { assignments: [], scheduleSlots: [], proposal: null };
    if (url.startsWith("/api/contractors?")) return { contractors: [
      { id:"x", name:"Студия", shortDescription:"Звук", photoUrl:null, offers:[] }
    ] };
    if (url === "/api/contractors/x") return { contractor: { contacts:[{ phone:"1234" }], offers:[] } };
    throw new Error(url);
  });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const click = async (label: string) => act(async () => {
    const button = [...host.querySelectorAll("button")].find((el)=>el.textContent?.trim() === label);
    expect(button, label).toBeDefined();
    button!.click();
  });
  const field = (label:string) => host.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[aria-label="${label}"]`)!;
  const fill = async (label:string,value:string) => act(async () => {
    const element = field(label);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")!.set!.call(element,value);
    element.dispatchEvent(new Event("input",{bubbles:true}));
  });
  try {
    await act(async () => { root.render(<ProjectContractorsPanel projectId="p" readOnly={false} />); });
    await click("+ Подрядчик");
    if (source==="manual") {
      await click("Вне каталога");
      await fill("Подрядчик", "Студия");
    } else {
      await act(async () => { vi.advanceTimersByTime(250); });
      await act(async () => { host.querySelector<HTMLInputElement>('[type="checkbox"]')!.click(); });
      await click("Уточнить роль");
      expect(field("Подрядчик").value).toBe("Студия");
    }
    await fill("За что отвечает", "Монтаж");
    await click("Дальше");
    if (source==="catalog") expect(field("Телефон").value).toBe("1234");
    await fill("Телефон", "7890");
    await click("Дальше");
    await fill("Когда и куда прибыть", "К 11:00");
    await click("Назад");
    expect(field("Телефон").value).toBe("7890");
    await click("Назад");
    expect(field("За что отвечает").value).toBe("Монтаж");
    expect(posts).toHaveLength(0);
    await click("Сохранить");
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({
      action:"ADD", contractorId:source==="manual" ? null : "x", name:"Студия",
      responsibility:"Монтаж", phone:"7890", arrivalNote:"К 11:00", status:"PENDING",
    });
  } finally { await act(async () => root.unmount()); }
});
