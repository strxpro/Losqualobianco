import { answerWeather, crewOf, expired, guest, guestCancel, guestDays, guestMove, invite, payDeposit, rsvp, setWay, uninvite, verifyCard } from "@/lib/server/service";
import { guard, json, origin, sameSite } from "@/lib/server/http";
import { guestEmail } from "@/lib/server/session";
import { store } from "@/lib/server/store";

/** Il titolare entra con il link personale (t) o con l'email verificata; un invitato (g) può solo rispondere. */
export const POST = (req: Request, ctx: { params: Promise<{ code: string }> }) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  const { code } = await ctx.params, x = (await req.json().catch(() => ({}))) as { t?: string; g?: string; do?: string; way?: string; day?: string | null; name?: string; id?: string; yes?: boolean };
  if (x.g) {
    const c = await crewOf(code, String(x.g));
    if (c && x.do === "peek") return json({ status: c.b.status === "hold" ? "confirmed" : c.b.status, day: c.b.day, start: c.b.start });
    if (!c || x.do !== "rsvp") return json({ error: "notfound" }, 404);
    await rsvp(c.b, c.me, x.yes === true);
    return json({ ok: true });
  }
  let b = await guest(code, String(x.t ?? ""));
  if (!b) { const e = await guestEmail(), k = e ? await store().booking(code.toUpperCase()) : null; if (k && k.status !== "block" && k.email === e) b = k; }
  if (!b) return json({ error: "notfound" }, 404);
  switch (x.do) {
    case "peek": return json({ status: expired(b) ? "cancelled" : b.status, day: b.day, start: b.start, holdUntil: b.holdUntil, due: b.way === "cash" ? 0 : b.deposit, reviewed: b.reviewed });
    case "card": return json({ status: (await verifyCard(b, origin(req))).status });
    case "way": return json({ way: (await setWay(b, x.way)).way });
    case "pay": return json({ status: (await payDeposit(b, origin(req))).status });
    case "weather": return json({ status: (await answerWeather(b, x.day ?? null, origin(req))).status });
    case "cancel": return json({ status: (await guestCancel(b, origin(req))).status });
    case "days": return json({ days: await guestDays(b) });
    case "move": return json({ day: (await guestMove(b, String(x.day), origin(req))).day });
    case "invite": { const c = await invite(b, x.name); return json({ id: c.id, name: c.name, token: c.token, state: c.state }); }
    case "uninvite": await uninvite(b, String(x.id)); return json({ ok: true });
  }
  return json({ error: "action" }, 400);
});
