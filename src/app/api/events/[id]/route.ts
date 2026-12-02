import { getEvent, toPublic } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/events/[id]">) {
  const { id } = await ctx.params;
  const ev = await getEvent(id);
  if (!ev) return Response.json({ error: "Event not found" }, { status: 404 });
  return Response.json(toPublic(ev), { headers: { "Cache-Control": "no-store" } });
}
