import { addDays, isDay, season } from "@/lib/fleet";
import { isAdmin } from "@/lib/server/auth";
import { guard, json } from "@/lib/server/http";
import { live, store } from "@/lib/server/store";

export const dynamic = "force-dynamic";
/** Un mese in breve: per ogni giorno quante uscite, quante persone e quanti gommoni fermi. */
export const GET = (req: Request) => guard(async () => {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  const m = new URL(req.url).searchParams.get("m") ?? "", a = `${m}-01`;
  if (!isDay(a)) return json({ error: "fields" }, 400);
  const z = addDays(addDays(a, 32).slice(0, 7) + "-01", -1), st = store(), [units, bs] = await Promise.all([st.units(), st.bookings(a, z)]), days: Record<string, { n: number; pax: number; stop: number; due: number; open: boolean }> = {};
  for (let d = a; d <= z; d = addDays(d, 1)) days[d] = { n: 0, pax: 0, stop: 0, due: 0, open: Boolean(season(d)) };
  for (const b of bs) if (live(b)) { const x = days[b.day]; if (b.status === "block") x.stop++; else { x.n++; x.pax += b.pax; x.due += b.total - b.paid; } }
  return json({ units: units.filter((u) => u.active).length, days });
});
