import { addDays, isDay } from "@/lib/fleet";
import { availability } from "@/lib/server/service";
import { store } from "@/lib/server/store";
import { guard, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const GET = (req: Request) => guard(async () => {
  const p = new URL(req.url).searchParams, from = p.get("from"), to = p.get("to");
  if (!isDay(from) || !isDay(to) || to < from || to > addDays(from, 62)) return json({ error: "range" }, 400);
  const [days, s] = await Promise.all([availability(from, to), store().settings()]);
  return json({ days, settings: { prices: s.prices, tours: s.tours, depositPct: s.depositPct, bookingOpen: s.bookingOpen } });
});
