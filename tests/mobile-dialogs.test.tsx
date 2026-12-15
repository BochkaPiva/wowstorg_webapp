// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { InAppNotifications } from "@/app/_ui/InAppNotifications";
import { openDialog, Sheet } from "@/app/_ui/Mobile";

let root: Root;
let host: HTMLElement;
const button = (label: string) => document.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
const center = () => document.querySelector<HTMLDialogElement>('dialog[aria-label="Центр уведомлений"]');

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  host = document.createElement("header");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  document.body.style.overflow = "";
  vi.unstubAllGlobals();
});

it("opens outside the sticky header, switches views and reopens after a backdrop tap", async () => {
  vi.stubGlobal("fetch", async (url: string) => Response.json({
    unreadCount: 1,
    rows: [{ id: "1", title: url.includes("view=history") ? "Историческое событие" : "Текущая заявка", createdAt: "2026-12-15T12:00:00Z" }],
  }));
  await act(async () => root.render(<InAppNotifications enabled />));
  await act(async () => button("Открыть уведомления").click());
  expect(center()?.open).toBe(true);
  expect(center()?.parentElement).toBe(document.body);
  expect(center()?.textContent).toContain("Текущая заявка");
  act(() => button("Настройки уведомлений").click());
  expect(center()?.textContent).toContain("Уведомления браузера");
  await act(async () => center()!.querySelectorAll<HTMLButtonElement>("[aria-pressed]")[1].click());
  expect(center()?.textContent).toContain("Историческое событие");
  act(() => center()!.click());
  expect(center()).toBeNull();
  await act(async () => button("Открыть уведомления").click());
  expect(center()?.textContent).toContain("Текущая заявка");
  act(() => center()!.dispatchEvent(new Event("cancel", { cancelable: true })));
  expect(document.body.style.overflow).toBe("");
  expect(center()).toBeNull();
});

it("shows a retry instead of an empty inbox after failed requests", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  await act(async () => root.render(<InAppNotifications enabled />));
  await act(async () => button("Открыть уведомления").click());
  expect(center()?.textContent).not.toContain("Всё просмотрено");
  vi.stubGlobal("fetch", async () => Response.json({ rows: [], unreadCount: 0 }));
  await act(async () => center()!.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
  expect(center()?.textContent).toContain("Всё просмотрено");
});

it("focuses the stationary viewport on entry and restores scrolling after the last dialog", () => {
  document.body.style.overflow = "auto";
  const start = () => {
    const node = document.createElement("dialog");
    node.className = "pr-sheet";
    node.showModal = () => {
      expect(node.hasAttribute("autofocus")).toBe(true);
      node.open = true;
    };
    node.close = () => { node.open = false; };
    document.body.append(node);
    return openDialog(node);
  };
  const first = start();
  const second = start();
  first();
  expect(document.body.style.overflow).toBe("hidden");
  second();
  expect(document.body.style.overflow).toBe("auto");
});

it("keeps a busy sheet usable when dismissal is refused", () => {
  const close = vi.fn();
  const render = (busy: boolean) => act(() => root.render(
    <Sheet title="Заказчик" beforeClose={() => !busy} onClose={close}>Форма</Sheet>
  ));
  render(true);
  act(() => button("Закрыть").click());
  expect(close).not.toHaveBeenCalled();
  expect(document.querySelector("dialog[data-closing]")).toBeNull();
  render(false);
  act(() => button("Закрыть").click());
  expect(close).toHaveBeenCalledOnce();
});
