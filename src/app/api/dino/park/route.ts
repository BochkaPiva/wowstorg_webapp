import { prizeArt } from "@/lib/park-art";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { requireUser } from "@/server/auth/require";
import { jsonError, jsonOk } from "@/server/http";
import { live } from "@/server/dino/live";
import { signalInput } from "@/server/dino/beacons";
import { command } from "@/server/dino/account";
export const runtime = "nodejs";
export const maxDuration = 300;
const read = (file: string) => readFileSync(join(process.cwd(), "docs", "dino", "park", file), "utf8");
let html: string | undefined;
export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  if (new URL(req.url).searchParams.has("events")) return live.join(auth.user, req);
  if (process.env.NODE_ENV === "development") html = undefined;
  html ??= read("tour.html")
    .replace("/* TRIALS */", () =>
      ["trials", "duels"].map((n) => read(n + ".mjs").replaceAll("export ", "")).join("\n"),
    )
    .replace("/* ACCOUNT */", () => "const prizeArt=" + JSON.stringify(prizeArt) + ";" + read("pass.js"))
    .replace("<body>", () => {
      const shared = readFileSync(join(process.cwd(), "src", "app", "dino.css"), "utf8");
      const styles = [shared, read("pass.css"), read("park-ui.css"), read("games.css")];
      return "<style>" + styles.join("\n") + '</style><body data-dino="park">';
    });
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
      "claim",
      "spin",
      "room",
      "festival",
      "readStory",
      "signal",
    ]),
  })
  .passthrough();
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const token = req.headers.get("x-park-player") ?? "";
  if (!z.string().uuid().safeParse(token).success) return jsonError(409, "Переподключитесь к парку");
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
  if (m.data.op === "signal" && !signalInput.safeParse(input).success)
    return jsonError(400, "Проверьте сигнал");
  if (["wear", "festival", "claim", "spin", "room", "readStory"].includes(m.data.op)) {
    const action = command.safeParse(input);
    if (!action.success) return jsonError(400, "Проверьте данные");
  }
  const accepted = await live.command(auth.user, token, m.data);
  if (accepted === "missed") return jsonError(422, "Ход не принят");
  return accepted ? jsonOk({ ok: true }) : jsonError(409, "Переподключитесь к парку");
}
