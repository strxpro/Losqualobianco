import { addDays, BOARDING, DEFAULT_SETTINGS, DEFAULT_UNITS, rentalPrice, todayRome, TOUR_IDS, tourPrice, TOURS } from "../fleet";
import type { Lang } from "../i18n";
import type { Booking, Coupon } from "../types";

/** Prenotazioni inventate (nomi palesemente finti) per mostrare il pannello pieno. DEMO_DATA=0 le toglie. */
export function demoBookings(): Booking[] {
  let s = 1986, cl = 7;
  const nth = () => 1 + ((cl = (cl * 48271) % 2147483647) % 230);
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
      const i = out.length + 1, k = nth(), tour = u.boat === "c960" && r() < 0.6 ? TOUR_IDS[Math.floor(r() * 6)] : undefined;
      const cap = { lomac: 8, c735: 8, c960: 12, jet: 3 }[u.boat], pax = Math.max(1, Math.round(cap * (0.35 + r() * 0.65)));
      const total = tour ? tourPrice(DEFAULT_SETTINGS, tour, day) : rentalPrice(DEFAULT_SETTINGS, u.boat, pax, day);
      if (!total) continue;
      const deposit = Math.round(total * 0.3), way = r() < 0.3 ? ("cash" as const) : ("online" as const), bought = addDays(day, -Math.ceil(3 + r() * 40)) + "T10:00:00.000Z", when = bought < new Date().toISOString() ? bought : new Date(Date.now() - r() ** 1.35 * 190 * 864e5).toISOString();
      out.push({ code: `DEMO${String(i).padStart(3, "0")}`, token: "demo", kind: tour ? "tour" : "rental", boat: u.boat, unitId: u.id, tour, day, start: tour ? TOURS[tour].start : "09:00", end: tour ? TOURS[tour].end : "17:00", pax, boarding: r() < 0.6 ? "concaverde" : BOARDING[Math.floor(r() * 6)], route: [], name: `Cliente Demo ${k}`, email: `demo${k}@example.com`, phone: "+39 000 0000000", lang: langs[Math.floor(r() * 6)], total, deposit, paid: way === "cash" ? 0 : deposit, way, ...(way === "cash" ? { card: { brand: "Demo", last4: "4242", at: when, sim: true as const } } : { payments: [{ id: `d${i}`, at: when, kind: "deposit" as const, method: "online" as const, amount: deposit, sim: true }] }), status: "confirmed", createdAt: when, demo: true });
    }
  };
  for (let d = 0; d < 48; d++) { const day = addDays(anchor, d), wd = new Date(day + "T12:00:00Z").getUTCDay(); make(day, wd === 0 || wd === 6 ? 0.82 : 0.5 + 0.2 * Math.sin(d / 5)); }
  return out;
}

/** Un paio di codici d'esempio, spenti o innocui, per far vedere la sezione Sconti. */
export function demoDocs(): Record<string, { at: string; data: unknown }> {
  const at = new Date().toISOString(), c = (x: Coupon) => [`coupon:${x.code}`, { at, data: x }] as const;
  return Object.fromEntries([c({ code: "DEMO10", kind: "pct", value: 10, active: true, note: "Codice di prova della demo", createdAt: at, max: 50 }), c({ code: "GRUPPO30", kind: "eur", value: 30, active: true, note: "Da 6 persone in su", createdAt: at, minPax: 6, once: true })]);
}
/** Visite inventate degli ultimi 75 giorni: il pannello lo dice chiaramente. */
export function demoHits(): Record<string, Record<string, number>> {
  let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), t = todayRome(), out: Record<string, Record<string, number>> = {};
  for (let i = 74; i >= 0; i--) {
    const day = addDays(t, -i), wd = new Date(day + "T12:00:00Z").getUTCDay(), v = Math.round((48 + (74 - i) * 0.5) * (0.7 + r() * 0.6) * (wd === 0 || wd === 6 ? 1.35 : 1)), p = (x: number) => Math.round(v * x * (0.85 + r() * 0.3));
    out[day] = { visit: v, "page:home": p(1.02), "page:prenota": p(0.34), "page:area": p(0.06), "step:start": p(0.3), "step:day": p(0.17), "step:data": p(0.09), "from:google": p(0.44), "from:diretto": p(0.22), "from:instagram": p(0.21), "from:facebook": p(0.08), "from:altri siti": p(0.05), "lang:it": p(0.46), "lang:de": p(0.18), "lang:en": p(0.15), "lang:fr": p(0.11), "lang:pl": p(0.06), "lang:es": p(0.04), "dev:telefono": p(0.74), "dev:computer": p(0.26) };
  }
  return out;
}
