import { nanoid } from "nanoid";
import { createEvent, toPublic, type StoredEvent } from "@/lib/db";
import { EMOJIS } from "@/lib/vibes";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const title = String(body?.title ?? "").trim().slice(0, 80);
  const description = String(body?.description ?? "").trim().slice(0, 300);
  const emoji = EMOJIS.includes(body?.emoji) ? body.emoji : "🎉";
  const { start, end } = body ?? {};

  if (!title) return Response.json({ error: "Give your event a name" }, { status: 400 });
  if (!DATE.test(start) || !DATE.test(end) || start > end)
    return Response.json({ error: "Pick a valid date range" }, { status: 400 });
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000;
  if (days > 120) return Response.json({ error: "Keep the range under 4 months" }, { status: 400 });

  const ev: StoredEvent = {
    id: nanoid(8),
    title,
    description,
    emoji,
    start,
    end,
    createdAt: new Date().toISOString(),
    participants: [],
  };
  await createEvent(ev);
  return Response.json(toPublic(ev), { status: 201 });
}
