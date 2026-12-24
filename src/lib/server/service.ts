import "server-only";
import { addDays, BOARDING, BOAT_IDS, BOATS, isDay, rentalPrice, season, todayRome, TOUR_IDS, tourPrice, TOURS, tourSeason } from "../fleet";
import { STOPS } from "../geo";
import { isLang } from "../i18n";
import { canCancel, canMove, hoursLeft, refundOf } from "../rules";
import type { BoatId, Booking, Crew, DayAvail, TourId } from "../types";
import { notifyCancelled, notifyConfirmed, notifyStaff, notifyWeather } from "./notify";
import { Conflict, expired, live, store, uid } from "./store";

export class Bad extends Error { constructor(public code: string, public fields: string[] = []) { super(code); } }
const HOLD_MIN = 15;

export async function availability(from: string, to: string): Promise<Record<string, DayAvail>> {
  const st = store();
  const [units, bs] = await Promise.all([st.units(), st.bookings(from, to)]);
  const out: Record<string, DayAvail> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const a: DayAvail = { lomac: 0, c735: 0, c960: 0, jet: 0 };
    if (season(d)) for (const u of units) if (u.active) a[u.boat]++;
    out[d] = a;
  }
  const act = new Map(units.map((u) => [u.id, u]));
  for (const b of bs) { const u = act.get(b.unitId); if (u?.active && live(b) && out[b.day]?.[u.boat] > 0) out[b.day][u.boat]--; }
  return out;
}

const clean = (x: unknown, n: number) => (typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, n) : "");
const code = () => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const b = crypto.getRandomValues(new Uint8Array(6)); return Array.from(b, (v) => A[v % 32]).join(""); };

export async function createBooking(x: Record<string, unknown>): Promise<Booking> {
  const st = store(), s = await st.settings();
  if (!s.bookingOpen) throw new Bad("closed");
  const bad: string[] = [];
  const day = isDay(x.day) ? x.day : "", pax = Math.floor(Number(x.pax));
  const tour = TOUR_IDS.includes(x.tour as TourId) ? (x.tour as TourId) : undefined;
  const boat: BoatId | "" = tour ? "c960" : BOAT_IDS.includes(x.boat as BoatId) ? (x.boat as BoatId) : "";
  const name = clean(x.name, 80), email = clean(x.email, 120).toLowerCase(), phone = clean(x.phone, 30);
  if (!day || day < todayRome() || day > addDays(todayRome(), 540) || !(tour ? tourSeason(day) : season(day))) bad.push("day");
  if (!boat) bad.push("boat");
  if (!(pax >= 1 && pax <= (boat ? BOATS[boat].max : 12))) bad.push("pax");
  if (name.length < 3) bad.push("name");
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) bad.push("email");
  if (phone.replace(/\D/g, "").length < 8) bad.push("phone");
  if (!(BOARDING as readonly string[]).includes(String(x.boarding))) bad.push("boarding");
  if (x.ok !== true) bad.push("ok");
  if (boat && BOATS[boat].licence && !tour && x.okLicence !== true) bad.push("okLicence");
  if (bad.length || !boat) throw new Bad("fields", bad);
  const total = tour ? tourPrice(s, tour, day) : rentalPrice(s, boat, pax, day);
  if (!total) throw new Bad("fields", ["pax"]);
  const units = (await st.units()).filter((u) => u.active && u.boat === boat);
  const busy = new Set((await st.bookings(day, day)).filter(live).map((b) => b.unitId));
  const ids = new Set(STOPS.map((p) => p.id));
  const base: Omit<Booking, "unitId"> = {
    code: code(), token: uid(18), kind: tour ? "tour" : "rental", boat, tour, day, start: tour ? TOURS[tour].start : "09:00", end: tour ? TOURS[tour].end : "17:00", pax,
    boarding: String(x.boarding), route: Array.isArray(x.route) ? x.route.map(String).filter((r) => ids.has(r)).slice(0, 9) : [], name, email, phone, lang: isLang(String(x.lang)) ? (x.lang as Booking["lang"]) : "it",
    note: clean(x.note, 400) || undefined, total, deposit: Math.max(1, Math.round((total * s.depositPct) / 100)), paid: 0, status: "hold", createdAt: new Date().toISOString(), holdUntil: new Date(Date.now() + HOLD_MIN * 60_000).toISOString(),
  };
  for (const u of units.filter((u) => !busy.has(u.id))) {
    const b: Booking = { ...base, unitId: u.id };
    try { await st.insert(b); return b; } catch (e) { if (!(e instanceof Conflict)) throw e; }
  }
  throw new Bad("taken");
}

/** Accesso del cliente: codice + token segreto del link. */
export async function guest(codeStr: string, token: string): Promise<Booking | null> {
  const b = await store().booking(codeStr.toUpperCase());
  return b && b.status !== "block" && token.length > 8 && b.token === token ? b : null;
}

/** Acconto SIMULATO. Per incassare davvero, sostituire con il webhook di Stripe/PayPal. */
export async function payDeposit(b: Booking, origin: string): Promise<Booking> {
  if (b.status !== "hold") return b;
  if (expired(b)) throw new Bad("expired");
  const n: Booking = { ...b, status: "confirmed", paid: b.deposit, holdUntil: undefined };
  await store().update(n);
  await store().addLog("sito", `Nuova prenotazione ${n.code}: ${BOATS[n.boat].name}, ${n.day}, ${n.pax} pers., acconto €${n.paid} (simulato)`);
  await Promise.allSettled([notifyConfirmed(n, origin), notifyStaff(`🦈 Nuova prenotazione ${n.code}\n${BOATS[n.boat].name} · ${n.day} · ${n.pax} pers.\n${n.name} · ${n.phone}\nTotale €${n.total}, acconto €${n.paid}`)]);
  return n;
}

export async function freeDays(b: Booking, n = 4): Promise<string[]> {
  const today = todayRome(), a = addDays(b.day, -6) > today ? addDays(b.day, -6) : addDays(today, 1);
  const av = await availability(a, addDays(b.day, 14));
  return Object.keys(av).filter((d) => d !== b.day && av[d][b.boat] > 0 && (b.tour ? tourSeason(d) : season(d))).sort((p, q) => Math.abs(Date.parse(p) - Date.parse(b.day)) - Math.abs(Date.parse(q) - Date.parse(b.day)) || p.localeCompare(q)).slice(0, n).sort();
}

/** Lo staff decide: la prenotazione passa in "weather" e il cliente riceve le alternative. */
export async function proposeWeather(codeStr: string, days: string[] | null, origin: string, who: string): Promise<Booking> {
  const st = store(), b = await st.booking(codeStr);
  if (!b || !["confirmed", "weather"].includes(b.status)) throw new Bad("notfound");
  const alt = days?.length ? days.filter(isDay).slice(0, 5) : await freeDays(b);
  const n: Booking = { ...b, status: "weather", altDays: alt };
  await st.update(n);
  await st.addLog(who, `Maltempo ${b.code} (${b.day}): proposte ${alt.join(", ") || "solo rimborso"}`);
  await notifyWeather(n, origin);
  return n;
}
export async function answerWeather(b: Booking, pick: string | null, origin: string): Promise<Booking> {
  if (b.status !== "weather") throw new Bad("state");
  const st = store();
  if (pick === null) {
    const n: Booking = { ...b, status: "cancelled", refund: { due: b.paid, done: false }, note: [b.note, "Rimborso completo richiesto (maltempo)"].filter(Boolean).join(" · ") };
    await st.update(n);
    await st.addLog("cliente", `${b.code}: chiede il rimborso completo di €${b.paid}`);
    await notifyStaff(`💶 ${b.code}: ${b.name} preferisce il rimborso completo (€${b.paid})`);
    return n;
  }
  if (!b.altDays?.includes(pick)) throw new Bad("fields", ["day"]);
  const n = await moveBooking(b, pick);
  await st.addLog("cliente", `${b.code}: spostata dal ${b.day} al ${pick}`);
  await Promise.allSettled([notifyConfirmed(n, origin), notifyStaff(`🔁 ${b.code}: ${b.name} si sposta al ${pick}`)]);
  return n;
}
/** Sposta su un altro giorno (o gommone) tenendo il prezzo già concordato. */
export async function moveBooking(b: Booking, day: string, unitId?: string): Promise<Booking> {
  const st = store(), units = (await st.units()).filter((u) => u.active && u.boat === b.boat);
  const busy = new Set((await st.bookings(day, day)).filter((x) => live(x) && x.code !== b.code).map((x) => x.unitId));
  const tryIds = unitId ? [unitId] : [b.unitId, ...units.map((u) => u.id)];
  for (const id of tryIds) {
    if (busy.has(id) || !units.some((u) => u.id === id)) continue;
    const n: Booking = { ...b, day, unitId: id, status: b.status === "weather" ? "confirmed" : b.status, altDays: undefined };
    try { await st.update(n); return n; } catch (e) { if (!(e instanceof Conflict)) throw e; }
  }
  throw new Bad("taken");
}
export async function blockUnit(unitId: string, day: string, note: string): Promise<Booking> {
  const st = store(), u = (await st.units()).find((x) => x.id.toLowerCase() === unitId.toLowerCase());
  if (!u || !isDay(day)) throw new Bad("fields", ["unit"]);
  const b: Booking = { code: "BLK" + code(), token: uid(18), kind: "rental", boat: u.boat, unitId: u.id, day, start: "00:00", end: "23:59", pax: 0, boarding: "concaverde", route: [], name: note || "Manutenzione", email: "", phone: "", lang: "it", total: 0, deposit: 0, paid: 0, status: "block", createdAt: new Date().toISOString() };
  try { await st.insert(b); } catch (e) { if (e instanceof Conflict) throw new Bad("taken"); throw e; }
  return b;
}
export async function cancelBooking(codeStr: string, who: string): Promise<Booking> {
  const st = store(), b = await st.booking(codeStr.toUpperCase());
  if (!b) throw new Bad("notfound");
  const n: Booking = { ...b, status: "cancelled", refund: b.paid > 0 ? { due: b.paid, done: false } : undefined };
  await st.update(n);
  await st.addLog(who, `${b.status === "block" ? "Sbloccato" : "Annullata"} ${b.code} (${b.unitId}, ${b.day})`);
  return n;
}

// ───────────────────────── quello che il cliente può fare da solo
export { canCancel, canMove, hoursLeft, refundOf };

export async function guestCancel(b: Booking, origin: string): Promise<Booking> {
  if (!canCancel(b)) throw new Bad("state");
  const due = refundOf(b), n: Booking = { ...b, status: "cancelled", refund: due > 0 ? { due, done: false } : undefined };
  await store().update(n);
  await store().addLog("cliente", `${b.code}: annullata dal cliente, rimborso €${due}`);
  await Promise.allSettled([notifyCancelled(n, origin), notifyStaff(`❌ ${b.code}: ${b.name} ha annullato (${b.day}). Rimborso da fare: €${due}`)]);
  return n;
}
/** Date libere allo stesso prezzo: il cliente si sposta da solo senza cambiare importo. */
export async function guestDays(b: Booking): Promise<string[]> {
  if (!canMove(b)) return [];
  const se = b.tour ? tourSeason : season;
  return (await freeDays(b, 24)).filter((d) => se(d) === se(b.day)).sort((p, q) => Math.abs(Date.parse(p) - Date.parse(b.day)) - Math.abs(Date.parse(q) - Date.parse(b.day))).slice(0, 8).sort();
}
export async function guestMove(b: Booking, day: string, origin: string): Promise<Booking> {
  if (!(await guestDays(b)).includes(day)) throw new Bad("taken");
  const n = await moveBooking(b, day);
  await store().addLog("cliente", `${b.code}: spostata dal ${b.day} al ${day}`);
  await Promise.allSettled([notifyConfirmed(n, origin), notifyStaff(`🔁 ${b.code}: ${b.name} si sposta dal ${b.day} al ${day}`)]);
  return n;
}
export async function invite(b: Booking, name: unknown): Promise<Crew> {
  const n = clean(name, 40);
  if (!n) throw new Bad("fields", ["name"]);
  if ((b.crew?.length ?? 0) >= b.pax - 1) throw new Bad("full");
  const c: Crew = { id: uid(6), name: n, token: uid(15), state: "invited" };
  await store().update({ ...b, crew: [...(b.crew ?? []), c] });
  return c;
}
export const uninvite = (b: Booking, id: string) => store().update({ ...b, crew: (b.crew ?? []).filter((c) => c.id !== id) });
/** L'invitato apre il suo link personale. */
export async function crewOf(codeStr: string, g: string): Promise<{ b: Booking; me: Crew } | null> {
  const b = await store().booking(codeStr.toUpperCase()), me = g.length > 8 ? b?.crew?.find((c) => c.token === g) : undefined;
  return b && me ? { b, me } : null;
}
export async function rsvp(b: Booking, me: Crew, yes: boolean) {
  await store().update({ ...b, crew: b.crew!.map((c) => (c.id === me.id ? { ...c, state: yes ? ("in" as const) : ("out" as const) } : c)) });
}
export { live, expired };
