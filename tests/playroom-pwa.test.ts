import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import manifest from "@/app/manifest";
import { winterSeason } from "@/app/_ui/Winter";

describe("installed workspace", () => {
  it("uses Omsk midnight for both boundaries of the winter theme", () => {
    expect(winterSeason(new Date("2026-11-30T17:59Z"))).toBe(false);
    expect(winterSeason(new Date("2026-11-30T18:00Z"))).toBe(true);
    expect(winterSeason(new Date("2027-01-14T17:59Z"))).toBe(true);
    expect(winterSeason(new Date("2027-01-14T18:00Z"))).toBe(false);
  });

  it("uses a role-neutral entry and local standalone icons of the declared size", async () => {
    const app = manifest();
    expect(app.display).toBe("standalone");
    expect(app.start_url).toBe("/");
    expect(app.icons?.some(icon => icon.purpose === "maskable")).toBe(true);
    for (const icon of app.icons ?? []) {
      const { width, height } = await sharp("public" + new URL(icon.src, "https://example.test").pathname).metadata();
      expect(width + "x" + height).toBe(icon.sizes);
    }
  });

  it("only stores the public fallback and leaves APIs and writes to the network", async () => {
    const events = new Map<string, (event: unknown) => void>();
    const add = vi.fn();
    const offline = new Response("fallback");
    const fetch = vi.fn().mockRejectedValue(new Error("offline"));
    const origin = "https://example.test";
    runInNewContext(await readFile("public/browser-push-sw.js", "utf8"), {
      self: { location: { origin }, addEventListener: (name: string, fn: (event: unknown) => void) => events.set(name, fn) },
      caches: { open: async () => ({ add }), match: async () => offline },
      fetch, URL, Response,
    });
    let installed: Promise<unknown> | undefined;
    events.get("install")!({ waitUntil: (promise: Promise<unknown>) => { installed = promise; } });
    await installed;
    expect(add.mock.calls).toEqual([["/offline.html"]]);
    const respondWith = vi.fn();
    function visit(url: string, method = "GET", mode = "navigate") {
      events.get("fetch")!({ request: { url, method, mode }, respondWith });
    }
    visit(origin + "/api/projects");
    visit(origin + "/catalog", "POST");
    visit(origin + "/catalog", "GET", "cors");
    visit("https://other.example.test/");
    expect(respondWith).not.toHaveBeenCalled();
    visit(origin + "/projects/private");
    await expect(respondWith.mock.calls[0][0]).resolves.toBe(offline);
    const forbidden = new Response(null, { status: 403 });
    fetch.mockResolvedValueOnce(forbidden);
    visit(origin + "/projects/private");
    await expect(respondWith.mock.calls[1][0]).resolves.toBe(forbidden);
    expect(add).toHaveBeenCalledTimes(1);
  });
});
