import { BOAT_IDS, isDay, rentalPrice, TOUR_IDS, tourPrice } from "@/lib/fleet";
import { guard, ip, json, limited, sameSite } from "@/lib/server/http";
import { applyCoupon } from "@/lib/server/service";
import { store } from "@/lib/server/store";
import type { BoatId, TourId } from "@/lib/types";

/** "Ho un codice": dice subito quanto si risparmia. Il controllo vero si rifà alla prenotazione. */
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (limited("coupon:" + ip(req), 20, 10 * 60_000)) return json({ why: "slow" }, 429);
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>, s = await store().settings(), pax = Math.floor(Number(x.pax));
  const tour = TOUR_IDS.includes(x.tour as TourId) ? (x.tour as TourId) : null, boat: BoatId | null = tour ? "c960" : BOAT_IDS.includes(x.boat as BoatId) ? (x.boat as BoatId) : null;
  const total = isDay(x.day) && boat ? (tour ? tourPrice(s, tour, x.day) : rentalPrice(s, boat, pax, x.day)) : null;
  if (!total || !boat) return json({ why: "cond" }, 400);
  const r = await applyCoupon(x.code, { day: String(x.day), pax, boat, total, email: typeof x.email === "string" ? x.email.trim().toLowerCase() : undefined });
  return "why" in r ? json(r, 400) : json({ code: r.code, off: r.off, total: total - r.off });
});
