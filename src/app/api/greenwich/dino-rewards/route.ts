import { dinoOrders } from "@/server/dino/orders";
import { requireRole } from "@/server/auth/require";
import { jsonOk } from "@/server/http";

export async function GET() {
  const auth = await requireRole("GREENWICH");
  if (!auth.ok) return auth.response;
  return jsonOk(await dinoOrders(auth.user.id), { headers: { "Cache-Control": "private, no-store" } });
}
