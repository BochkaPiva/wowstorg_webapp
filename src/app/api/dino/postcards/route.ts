import sharp from "sharp";
import { z } from "zod";
import { requireUser } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { jsonError, jsonOk } from "@/server/http";
import { live } from "@/server/dino/live";

const params = z.object({
  owner: z.coerce.number().int().positive(),
  place: z
    .string()
    .regex(/^(?:[0-8]|2[1-6])$/)
    .transform(Number)
    .optional(),
  night: z.enum(["0", "1"]).optional(),
  dispatch: z.coerce.number().int().nonnegative().optional(),
});
const headers = { "Cache-Control": "private, no-store" };
async function identify(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const input = params.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!input.success) return jsonError(400, "Проверьте адрес открытки");
  const userId = auth.user.id;
  const profile = await prisma.dinoProfile.findUnique({ where: { userId }, select: { number: true } });
  if (profile?.number !== input.data.owner) return jsonError(409, "Заново войдите в парк");
  return { ...input.data, userId, authUser: auth.user };
}
export async function GET(req: Request) {
  const who = await identify(req);
  if (who instanceof Response) return who;
  const { place, userId } = who;
  if (place === undefined)
    return jsonOk(
      await prisma.dinoPostcard.findMany({
        where: { userId },
        select: { place: true, night: true },
        orderBy: { place: "asc" },
      }),
      { headers },
    );
  const card = await prisma.dinoPostcard.findUnique({ where: { userId_place: { userId, place } } });
  if (!card) return jsonError(404, "Открытка не найдена");
  return new Response(new Uint8Array(card.image), {
    headers: { ...headers, "Content-Type": "image/png" },
  });
}

export async function PUT(req: Request) {
  const who = await identify(req);
  if (who instanceof Response) return who;
  const { place, userId } = who;
  if (place === undefined || !who.night) return jsonError(400, "Укажите место и время");
  const size = Number(req.headers.get("content-length"));
  if (req.headers.get("content-type") !== "image/png" || !(size > 0 && size <= 1500000))
    return jsonError(413, "Нужен снимок из парка до 1,5 МБ");
  const input = await req.arrayBuffer();
  if (size !== input.byteLength) return jsonError(400, "Не удалось прочитать открытку");
  let image: Uint8Array<ArrayBuffer>;
  try {
    const file = sharp(input, { limitInputPixels: 800 * 1800 });
    const meta = await file.metadata();
    if (meta.format !== "png" || meta.width !== 800 || meta.height < 440 || meta.height > 1800)
      return jsonError(400, "Проверьте размер открытки");
    image = new Uint8Array(await file.png().toBuffer());
  } catch {
    return jsonError(400, "Повреждённый снимок");
  }
  const data = { image, night: who.night === "1" };
  await prisma.dinoPostcard.upsert({
    where: { userId_place: { userId, place } },
    create: { userId, place, ...data },
    update: data,
  });
  if (who.dispatch !== undefined) {
    const token = z.string().uuid().safeParse(req.headers.get("x-park-player"));
    const delivered = token.success && await live.command(who.authUser, token.data, {
      op: "deliver", place, day: who.dispatch,
    });
    return jsonOk({ ok: true, delivered });
  }
  return jsonOk({ ok: true });
}
