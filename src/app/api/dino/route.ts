import { requireUser } from "@/server/auth/require";
import { jsonError, jsonOk } from "@/server/http";
import { command, change } from "@/server/dino/account";
import { z } from "zod";

const envelope = z.object({ user: z.string(), id: z.string().uuid(), action: command });
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const body = await req.text();
  if (body.length > 60000) return jsonError(413, "Слишком большой запрос");
  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return jsonError(400, "Проверьте запрос");
  }
  const result = envelope.safeParse(input);
  if (!result.success) return jsonError(400, "Проверьте данные Дино");
  if (result.data.user !== auth.user.id) return jsonError(409, "Аккаунт сменился. Обновите страницу.");
  const { action, id } = result.data;
  return jsonOk(await change(auth.user, id, action), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
