import { addDays, BOARDING, DEFAULT_SETTINGS, DEFAULT_UNITS, rentalPrice, todayRome, TOUR_IDS, tourPrice, TOURS } from "../fleet";
import type { Lang } from "../i18n";
import type { Booking } from "../types";

/** Prenotazioni inventate (nomi palesemente finti) per mostrare il pannello pieno. DEMO_DATA=0 le toglie. */
export function demoBookings(): Booking[] {
  let s = 1986;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const t = todayRome(), y = +t.slice(0, 4);
  const inSeason = t >= `${y}-05-01` && t <= `${y}-10-15`;
  const start = inSeason ? addDays(t, -2) : t < `${y}-05-01` ? `${y}-05-01` : `${y + 1}-05-01`;
  const anchor = inSeason ? start : `${start.slice(0, 4)}-07-05`;
  const langs: Lang[] = ["it", "de", "fr", "en", "pl", "es"];
  const out: Booking[] = [];
  const make = (day: string, p: number) => {
    for (const u of DEFAULT_UNITS) {
      if (r() > p) continue;
      const i = out.length + 1, tour = u.boat === "c960" && r() < 0.6 ? TOUR_IDS[Math.floor(r() * 6)] : undefined;
      const cap = { lomac: 8, c735: 8, c960: 12, jet: 3 }[u.boat], pax = Math.max(1, Math.round(cap * (0.35 + r() * 0.65)));
      const total = tour ? tourPrice(DEFAULT_SETTINGS, tour, day) : rentalPrice(DEFAULT_SETTINGS, u.boat, pax, day);
      if (!total) continue;
      const deposit = Math.round(total * 0.3);
      out.push({ code: `DEMO${String(i).padStart(3, "0")}`, token: "demo", kind: tour ? "tour" : "rental", boat: u.boat, unitId: u.id, tour, day, start: tour ? TOURS[tour].start : "09:00", end: tour ? TOURS[tour].end : "17:00", pax, boarding: r() < 0.6 ? "concaverde" : BOARDING[Math.floor(r() * 6)], route: [], name: `Cliente Demo ${i}`, email: `demo${i}@example.com`, phone: "+39 000 0000000", lang: langs[Math.floor(r() * 6)], total, deposit, paid: deposit, status: "confirmed", createdAt: new Date().toISOString(), demo: true });
    }
  };
  for (let d = 0; d < 48; d++) { const day = addDays(anchor, d), wd = new Date(day + "T12:00:00Z").getUTCDay(); make(day, wd === 0 || wd === 6 ? 0.82 : 0.5 + 0.2 * Math.sin(d / 5)); }
  return out;
}
