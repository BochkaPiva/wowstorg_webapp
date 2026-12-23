import { prizeArt } from "@/lib/park-art";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { requireUser } from "@/server/auth/require";
import { jsonError, jsonOk } from "@/server/http";
import { live } from "@/server/dino/live";
import { change, command } from "@/server/dino/account";
export const runtime = "nodejs";
const read = (file: string) => readFileSync(join(process.cwd(), "docs", "dino", "park", file), "utf8");
let html: string | undefined;
export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  if (process.env.VERCEL && !process.env.DINO_PARK_ORIGIN)
    return new Response("Общий парк пока не подключён. Ваш Дино и все награды сохранены.", {
      status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  if (new URL(req.url).searchParams.has("events")) return live.join(auth.user, req.signal);
  html ??= read("tour.html")
    .replace("/* TRIALS */", () =>
      ["trials", "duels"].map((n) => read(n + ".mjs").replaceAll("export ", "")).join("\n"),
    )
    .replace("/* ACCOUNT */", () => "const prizeArt=" + JSON.stringify(prizeArt) + ";" + read("pass.js"))
    .replace("<body>", () => "<style>" + read("pass.css") + "</style><body>");
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}
const message = z
  .object({
    op: z.enum([
      "soloStart",
      "soloFinish",
      "join",
      "leave",
      "pad",
      "sit",
      "stand",
      "again",
      "turn",
      "walk",
      "wear",
      "festival",
    ]),
  })
  .passthrough();
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const token = req.headers.get("x-park-player") ?? "";
  const conn = live.clients.get(token);
  if (!conn || conn.user.id !== auth.user.id) return jsonError(409, "Переподключитесь к парку");
  const body = await req.text();
  if (body.length > 24000) return jsonError(413, "Слишком большой запрос");
  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return jsonError(400, "Проверьте запрос");
  }
  const m = message.safeParse(input);
  if (!m.success) return jsonError(400, "Действие недоступно");
  if (m.data.op === "wear" || m.data.op === "festival") {
    const action = command.safeParse(input);
    if (!action.success) return jsonError(400, "Проверьте данные");
    const state = await change(auth.user, crypto.randomUUID(), action.data);
    live.sync(conn, state);
  } else live.command(auth.user, token, m.data);
  return jsonOk({ ok: true });
}
