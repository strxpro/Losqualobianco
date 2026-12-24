import { guard, ip, json, limited, sameSite } from "@/lib/server/http";
import { addReview, shown } from "@/lib/server/reviews";
import { guest } from "@/lib/server/service";
import { guestEmail } from "@/lib/server/session";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";
export const GET = () => guard(async () => json({ reviews: await shown() }));
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (limited("rev:" + ip(req), 5, 30 * 60_000)) return json({ error: "slow" }, 429);
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  // il legame con un'uscita vera: link della prenotazione, oppure email verificata con un'uscita fatta
  let b = x.code && x.t ? await guest(String(x.code), String(x.t)) : null;
  if (!b) { const e = await guestEmail(); if (e) b = (await store().bookingsOf(e)).reverse().find((k) => k.status === "done" && !k.reviewed) ?? null; }
  await addReview(x, b && b.status === "done" && !b.reviewed ? b : null);
  return json({ ok: true });
});
