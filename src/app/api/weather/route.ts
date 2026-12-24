import { coast, verdict, type SeaDay, type Now } from "@/lib/server/weather";
import { store } from "@/lib/server/store";
import { guard, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
type V = ReturnType<typeof verdict>;
export type SeaSpot = { id: string; now: (Now & { v: V | null }) | null; days: (SeaDay & { v: V })[] };
/** Il mare nei sei punti di imbarco, con il giudizio secondo i limiti scelti dalla squadra. */
export const GET = () => guard(async () => {
  const [c, s] = await Promise.all([coast(), store().settings()]), v = (x: { wind: number; wave: number | null }) => verdict(x, s.windMax, s.waveMax);
  return json({ spots: c?.map((p) => ({ id: p.id, now: p.now && { ...p.now, v: p.now.wind == null ? null : v({ wind: p.now.wind, wave: p.now.wave }) }, days: p.days.map((d) => ({ ...d, v: v(d) })) })) ?? null });
});
