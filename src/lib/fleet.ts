import type { BoatId, PriceRow, SeasonId, Settings, TourId, Unit } from "./types";

/**
 * Dati reali del cliente.
 *  – modelli, misure, dotazioni: losqualobianco.com/noleggio-gommoni-la-maddalena
 *  – prezzi noleggio: "Listino prezzi 2026" · prezzi tour: "Exclusive Tour" (listino 2025 pubblicato)
 * Tutto è modificabile dal pannello; qui c'è solo il punto di partenza.
 */
export const BOATS: Record<BoatId, { name: string; model: string; len: number; beam: number; hp: number; max: number; licence: boolean; gear: string[] }> = {
  lomac: { name: "Lomac 6.00", model: "Lomac 6.00 IN", len: 6.0, beam: 2.45, hp: 40, max: 8, licence: false, gear: ["stereo", "shower", "ladder", "bowpad", "awning", "vests", "map"] },
  c735: { name: "Capelli 7.35", model: "Capelli Tempest 700 Open", len: 7.35, beam: 2.8, hp: 200, max: 8, licence: true, gear: ["winch", "gps", "stereo", "shower", "ladder", "bowpad", "awning", "vests", "icebox", "map"] },
  c960: { name: "Capelli 9.60", model: "Capelli Tempest 900 Open", len: 9.6, beam: 3.2, hp: 300, max: 12, licence: true, gear: ["winch", "gps", "stereo", "shower", "ladder", "bowstern", "sofa", "awning", "vests", "icebox", "map"] },
  jet: { name: "WaveRunner", model: "Yamaha WaveRunner", len: 3.35, beam: 1.25, hp: 0, max: 3, licence: true, gear: ["vests"] },
};
export const BOAT_IDS = Object.keys(BOATS) as BoatId[];

const P = (rows: number[][]): PriceRow[] => rows.map(([pax, low, mid, high]) => ({ pax, low, mid, high }));
export const DEFAULT_SETTINGS: Settings = {
  prices: {
    lomac: P([[5, 160, 220, 310], [6, 180, 245, 330], [7, 200, 270, 350], [8, 220, 300, 370]]),
    c735: P([[8, 245, 330, 420]]),
    c960: P([[10, 350, 520, 690], [12, 500, 720, 900]]),
    jet: P([[3, 500, 500, 600]]),
  },
  tours: {
    half: { low: 640, high: 690 },
    halfplus: { low: 680, high: 730 },
    corsicahalf: { low: 680, high: 730 },
    full: { low: 1250, high: 1300 },
    fullplus: { low: 1300, high: 1350 },
    corsicafull: { low: 1300, high: 1350 },
  },
  depositPct: 30, // ipotesi della demo: il cliente non pubblica una percentuale
  bookingOpen: true,
  cashOk: true,
  windMax: 17,
  waveMax: 0.9,
  banner: {},
  hero: {},
};

export const TOURS: Record<TourId, { start: string; end: string; islands: number; corsica: boolean }> = {
  half: { start: "10:00", end: "14:00", islands: 3, corsica: false },
  halfplus: { start: "10:00", end: "14:00", islands: 4, corsica: false },
  corsicahalf: { start: "10:00", end: "14:00", islands: 0, corsica: true },
  full: { start: "10:00", end: "18:00", islands: 5, corsica: false },
  fullplus: { start: "10:00", end: "18:00", islands: 5, corsica: false },
  corsicafull: { start: "10:00", end: "18:00", islands: 0, corsica: true },
};
export const TOUR_IDS = Object.keys(TOURS) as TourId[];

/** 12 gommoni in tutto (dato del sito). La suddivisione per modello è un'ipotesi della demo. */
export const DEFAULT_UNITS: Unit[] = [
  ...Array.from({ length: 8 }, (_, i): Unit => ({ id: `L${i + 1}`, boat: "lomac", name: `Lomac ${i + 1}`, active: true })),
  { id: "C1", boat: "c735", name: "Capelli 7.35 A", active: true },
  { id: "C2", boat: "c735", name: "Capelli 7.35 B", active: true },
  { id: "T1", boat: "c960", name: "Capelli 9.60 A", active: true },
  { id: "T2", boat: "c960", name: "Capelli 9.60 B", active: true },
  { id: "J1", boat: "jet", name: "WaveRunner 1", active: true },
  { id: "J2", boat: "jet", name: "WaveRunner 2", active: true },
];

export const BOARDING = ["concaverde", "caracoli", "marmorata", "portopozzo", "santateresa", "gabbiani"] as const;
/** I sei punti di imbarco, con le coordinate pubblicate dal cliente sul suo sito. */
export const PORTS: Record<(typeof BOARDING)[number], { lat: number; lon: number }> = { concaverde: { lat: 41.2179, lon: 9.2801 }, caracoli: { lat: 41.2247, lon: 9.2803 }, marmorata: { lat: 41.2458, lon: 9.237 }, portopozzo: { lat: 41.1949, lon: 9.2715 }, santateresa: { lat: 41.2343, lon: 9.1937 }, gabbiani: { lat: 41.1992, lon: 9.3195 } };
export const BOARDING_NAME: Record<string, string> = { concaverde: "Conca Verde", caracoli: "Caracoli", marmorata: "La Marmorata", portopozzo: "Porto Pozzo", santateresa: "Santa Teresa di Gallura", gabbiani: "Isola dei Gabbiani" };

export const CONTACT = { phone1: "+39 338 6506631", phone2: "+39 339 1262423", wa: "393386506631", email: "info@losqualobianco.com", addr: "Via Ulisse 1, Conca Verde, 07028 Santa Teresa di Gallura", ig: "https://www.instagram.com/losqualobiancoofficial/", fb: "https://www.facebook.com/losqualobianco.noleggiogommoni/", maps: "https://www.google.com/maps/dir/?api=1&destination=41.2179442,9.2800891" };

/** Stagioni del listino: bassa 1/5–31/5 e 21/9–15/10 · media 1/6–9/7 e 1/9–20/9 · alta 10/7–31/8. */
export function season(day: string): SeasonId | null {
  const n = +day.slice(5, 7) * 100 + +day.slice(8, 10);
  if (n >= 710 && n <= 831) return "high";
  if ((n >= 601 && n <= 709) || (n >= 901 && n <= 920)) return "mid";
  if ((n >= 501 && n <= 531) || (n >= 921 && n <= 1015)) return "low";
  return null;
}
/** I tour con skipper partono dal 15/5. */
export function tourSeason(day: string): "low" | "high" | null {
  const n = +day.slice(5, 7) * 100 + +day.slice(8, 10);
  if (n >= 710 && n <= 831) return "high";
  if (n >= 515 && n <= 1015) return "low";
  return null;
}
export function rentalPrice(s: Settings, boat: BoatId, pax: number, day: string): number | null {
  const se = season(day);
  if (!se) return null;
  const row = [...s.prices[boat]].sort((a, b) => a.pax - b.pax).find((r) => pax <= r.pax);
  return row ? row[se] : null;
}
export function tourPrice(s: Settings, t: TourId, day: string): number | null {
  const se = tourSeason(day);
  return se ? s.tours[t][se] : null;
}
export const fromPrice = (s: Settings, b: BoatId) => Math.min(...s.prices[b].map((r) => r.low));
export const eur = (n: number, lang = "it") => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
export const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T12:00:00Z")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const todayRome = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());
