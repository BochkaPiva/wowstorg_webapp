import { requireRole } from "@/server/auth/require";
import { z } from "zod";
import { buildOperationsDashboard, operationsWeek } from "@/server/dashboard/operations";
import { jsonOk, jsonError } from "@/server/http";
import { getOrSetRuntimeCache } from "@/server/runtime-cache";

export async function GET(request: Request) {
  const auth = await requireRole("WOWSTORG");
  if (!auth.ok) return auth.response;

  const rawWeek = new URL(request.url).searchParams.get("week");
  if (rawWeek !== null) {
    const week = z.string().date().refine(day => /^20\d{2}-/.test(day) && new Date(day).getUTCDay() === 1).safeParse(rawWeek);
    if (!week.success) return jsonError(400, "Укажите понедельник выбранной недели");
    return jsonOk(await getOrSetRuntimeCache("dashboard:week:" + week.data, 12_000, () => operationsWeek(week.data)));
  }

  const data = await getOrSetRuntimeCache(`dash:wowstorg:operations:${auth.user.id}`, 12_000, () =>
    buildOperationsDashboard(auth.user.id),
  );

  return jsonOk(data);
}
