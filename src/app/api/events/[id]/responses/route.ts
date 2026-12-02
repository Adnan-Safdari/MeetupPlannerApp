import { HttpError, hashSecret, toPublic, updateEvent } from "@/lib/db";
import type { DayMark } from "@/lib/types";

const MARKS = new Set<DayMark>(["both", "lunch", "dinner", "busy"]);

/**
 * Each person's browser holds a random secret. The first save stores its hash;
 * later edits or removal must present the same secret, so nobody can change someone else's answers.
 */
function checkOwner(stored: string, secret: string) {
  if (stored !== hashSecret(secret)) throw new HttpError(403, "You can only change your own answers");
}

function fail(e: unknown) {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  throw e;
}

// Create or update my availability.
export async function PUT(req: Request, ctx: RouteContext<"/api/events/[id]/responses">) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const pid = String(body?.id ?? "").slice(0, 40);
  const secret = String(body?.secret ?? "");
  const name = String(body?.name ?? "").trim().slice(0, 40);
  if (!pid || secret.length < 16) return Response.json({ error: "Missing identity, refresh the page" }, { status: 400 });
  if (!name) return Response.json({ error: "Tell us your name" }, { status: 400 });

  try {
    const ev = await updateEvent(id, (ev) => {
      const days: Record<string, DayMark> = {};
      for (const [d, m] of Object.entries(body?.days ?? {})) {
        if (d >= ev.start && d <= ev.end && MARKS.has(m as DayMark)) days[d] = m as DayMark;
      }
      const existing = ev.participants.find((p) => p.id === pid);
      if (existing) checkOwner(existing.secretHash, secret);
      const me = { id: pid, name, days, updatedAt: new Date().toISOString(), secretHash: hashSecret(secret) };
      return {
        ...ev,
        participants: existing ? ev.participants.map((p) => (p.id === pid ? me : p)) : [...ev.participants, me],
      };
    });
    if (!ev) return Response.json({ error: "Event not found" }, { status: 404 });
    return Response.json(toPublic(ev));
  } catch (e) {
    return fail(e);
  }
}

// Remove my answers.
export async function DELETE(req: Request, ctx: RouteContext<"/api/events/[id]/responses">) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const pid = String(body?.id ?? "");
  const secret = String(body?.secret ?? "");
  try {
    const ev = await updateEvent(id, (ev) => {
      const p = ev.participants.find((x) => x.id === pid);
      if (!p) throw new HttpError(404, "Already removed");
      checkOwner(p.secretHash, secret);
      return { ...ev, participants: ev.participants.filter((x) => x.id !== pid) };
    });
    if (!ev) return Response.json({ error: "Event not found" }, { status: 404 });
    return Response.json(toPublic(ev));
  } catch (e) {
    return fail(e);
  }
}
