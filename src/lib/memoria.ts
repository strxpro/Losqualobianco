"use client";
import { todayRome } from "./fleet";
import type { BoatId, Status, TourId } from "./types";

/**
 * Quello che questo telefono si ricorda: la prenotazione lasciata a metà e le uscite prenotate.
 * Niente nome, email o telefono. Se il browser non lascia salvare, vale fino a quando la pagina resta aperta.
 */
export type Draft = { who: "no" | "yes" | "sk"; pax: number; day: string; boat: BoatId | null; tour: TourId | null; step: string; price: number | null; at: number };
export type Held = { code: string; q: string; day: string; start: string; boat: BoatId; tour?: TourId; pax: number; status: Status; holdUntil?: string; /** da versare adesso; 0 = contanti, si verifica solo la carta */ due?: number };
type Mem = { draft: Draft | null; trips: Held[] };
const KEY = "lsb:memoria", WEEKS = 14 * 864e5;
let ram: Mem | null = null;
const read = (): Mem => { if (ram) return ram; let m: Mem = { draft: null, trips: [] }; try { m = { ...m, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { /* storage bloccato */ } return (ram = m); };
const write = (m: Mem) => { ram = m; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* resta in memoria */ } dispatchEvent(new Event("squalo:memoria")); };

export function recall(): Mem {
  const m = read(), t = todayRome(), d = m.draft;
  return { draft: d && Date.now() - d.at < WEEKS && (!d.day || d.day >= t) ? d : null, trips: m.trips.filter((x) => x.day >= t && !["cancelled", "done"].includes(x.status) && !(x.status === "hold" && x.holdUntil && Date.parse(x.holdUntil) < Date.now())).sort((a, b) => a.day.localeCompare(b.day)) };
}
/** Uscite finite da poco, senza commento: il sito chiede com'è andata. */
export const recent = () => { const t = todayRome(), old = new Date(Date.parse(t) - 14 * 864e5).toISOString().slice(0, 10); return read().trips.filter((x) => (x.day < t || x.status === "done") && x.day >= old && x.status !== "cancelled" && x.status !== "hold" && x.q.startsWith("t="))[0] ?? null; };
export const keepDraft = (d: Omit<Draft, "at"> | null) => write({ ...read(), draft: d && { ...d, at: Date.now() } });
export const keepTrip = (x: Held) => write({ ...read(), trips: [...read().trips.filter((y) => y.code !== x.code), x].slice(-12) });
export const dropTrip = (code: string) => { if (read().trips.some((y) => y.code === code)) write({ ...read(), trips: read().trips.filter((y) => y.code !== code) }); };
export const forget = () => write({ draft: null, trips: [] });
export const onMemory = (f: () => void) => { const s = (e: StorageEvent) => { if (e.key === KEY) { ram = null; f(); } }; addEventListener("squalo:memoria", f); addEventListener("storage", s); return () => { removeEventListener("squalo:memoria", f); removeEventListener("storage", s); }; };
