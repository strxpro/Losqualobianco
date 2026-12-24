import "server-only";
import { addDays, BOARDING_NAME, BOAT_IDS, BOATS, eur, isDay, season, todayRome, TOUR_IDS } from "../fleet";
import { LANGS, type Lang } from "../i18n";
import { staffReply } from "../server/chat";
import { availability, blockUnit, cancelBooking, live, moveBooking, proposeWeather } from "../server/service";
import { store } from "../server/store";
import { forecast, verdict } from "../server/weather";
import type { BoatId, SeasonId, TourId } from "../types";
import type { ToolDef } from "./groq";

/** Una sola lista di azioni per pannello, Telegram e voce. Quelle con `write` chiedono sempre conferma. */
export type Args = Record<string, unknown>;
type Tool = { write?: boolean; def: ToolDef; describe?: (a: Args) => string; run: (a: Args, ctx: { who: string; origin: string }) => Promise<string> };
const f = (name: string, description: string, properties: Record<string, unknown>, required: string[] = []): ToolDef => ({ type: "function", function: { name, description, parameters: { type: "object", properties, required, additionalProperties: false } } });
const DAY = { type: "string", description: "data YYYY-MM-DD" };
const BOAT = { type: "string", enum: BOAT_IDS, description: "lomac = Lomac 6.00 senza patente, c735 = Capelli 7.35, c960 = Capelli 9.60, jet = WaveRunner" };
const SE: Record<SeasonId, string> = { low: "bassa", mid: "media", high: "alta" };
const day = (x: unknown) => { if (!isDay(x)) throw new Error("data non valida"); return x; };
const money = (x: unknown) => { const n = Math.round(Number(x)); if (!(n > 0 && n < 20000)) throw new Error("prezzo non valido"); return n; };
const it = (d: string) => new Intl.DateTimeFormat("it", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
const range = (a: Args) => { const s = day(a.from ?? a.day), e = a.to ? day(a.to) : s, out: string[] = []; for (let d = s; d <= e && out.length < 31; d = addDays(d, 1)) out.push(d); if (!out.length) throw new Error("intervallo non valido"); return out; };
const span = (a: Args) => { const r = range(a); return r.length > 1 ? `dal ${it(r[0])} al ${it(r[r.length - 1])}` : it(r[0]); };

export const TOOLS: Record<string, Tool> = {
  day_report: {
    def: f("day_report", "Prenotazioni e incassi di un giorno", { day: DAY }, ["day"]),
    run: async (a) => {
      const d = day(a.day), bs = (await store().bookings(d, d)).filter(live), av = (await availability(d, d))[d];
      const real = bs.filter((b) => b.status !== "block");
      const free = BOAT_IDS.map((b) => `${BOATS[b].name}: ${av[b]}`).join(", ");
      const list = real.map((b) => `• ${b.start} ${b.unitId} · ${b.name} · ${b.pax} pers. · ${BOARDING_NAME[b.boarding]}${b.tour ? " · skipper" : ""} · saldo ${eur(b.total - b.paid)}${b.status === "weather" ? " · ATTESA METEO" : ""} [${b.code}]`).join("\n");
      return `${it(d)}: ${real.length} uscite, ${real.reduce((s, b) => s + b.pax, 0)} persone, totale ${eur(real.reduce((s, b) => s + b.total, 0))}.\n${list || "Nessuna uscita."}\nLiberi → ${free}`;
    },
  },
  availability: {
    def: f("availability", "Gommoni liberi per modello in un giorno o intervallo", { from: DAY, to: DAY }, ["from"]),
    run: async (a) => { const r = range(a), av = await availability(r[0], r[r.length - 1]); return r.map((d) => `${it(d)}: ${season(d) ? BOAT_IDS.map((b) => `${BOATS[b].name} ${av[d][b]}`).join(", ") : "fuori stagione"}`).join("\n"); },
  },
  find_booking: {
    def: f("find_booking", "Cerca una prenotazione per codice, nome, telefono o email", { q: { type: "string" } }, ["q"]),
    run: async (a) => {
      const q = String(a.q).toLowerCase().trim(), t = todayRome(), bs = (await store().bookings(addDays(t, -60), addDays(t, 540))).filter((b) => b.status !== "block" && [b.code, b.name, b.phone, b.email].some((v) => v.toLowerCase().includes(q))).slice(0, 8);
      return bs.map((b) => `[${b.code}] ${b.name} · ${it(b.day)} · ${BOATS[b.boat].name} (${b.unitId}) · ${b.pax} pers. · ${b.status} · ${b.phone}`).join("\n") || "Nessuna prenotazione trovata.";
    },
  },
  sea: {
    def: f("sea", "Previsioni di vento e onda per i prossimi 7 giorni", {}),
    run: async () => { const [fc, s] = await Promise.all([forecast(), store().settings()]); if (!fc) return "Dati meteo non raggiungibili adesso."; const v = { go: "si esce", maybe: "da valutare", no: "sconsigliato" }; return fc.map((x) => `${it(x.day)}: vento ${x.wind} nodi${x.wave != null ? `, onda ${x.wave.toFixed(1)} m` : ""} → ${v[verdict(x, s.windMax, s.waveMax)]}`).join("\n"); },
  },
  inbox: {
    def: f("inbox", "Messaggi dei clienti in attesa di risposta, con l'id della conversazione", {}),
    run: async () => { const L = (await store().threads(30)).filter((t) => t.mode === "staff"); return L.length ? L.map((t) => `${t.staffUnread ? "● " : ""}${t.name ?? t.email ?? "Visitatore"}: «${t.last}» [${t.id}]`).join("\n") : "Nessun cliente in attesa."; },
  },
  reply_customer: {
    write: true,
    def: f("reply_customer", "Risponde a un cliente nella chat del sito. Scrivi il testo nella lingua del cliente.", { id: { type: "string", description: "id della conversazione preso da inbox" }, text: { type: "string" } }, ["id", "text"]),
    describe: (a) => `Rispondo al cliente: «${String(a.text).slice(0, 300)}»`,
    run: async (a, c) => { const t = await staffReply(String(a.id), String(a.text), c.origin, c.who); return t ? `Inviato a ${t.name ?? t.email ?? "visitatore"}.` : "Conversazione non trovata."; },
  },
  set_price: {
    write: true,
    def: f("set_price", "Cambia un prezzo del noleggio giornaliero", { boat: BOAT, pax: { type: "integer", description: "fascia passeggeri del listino, ometti se il modello ha una sola fascia" }, season: { type: "string", enum: ["low", "mid", "high"] }, price: { type: "number" } }, ["boat", "season", "price"]),
    describe: (a) => `Prezzo ${BOATS[a.boat as BoatId].name}${a.pax ? ` ${a.pax} posti` : ""}, ${SE[a.season as SeasonId]} stagione → ${eur(money(a.price))}`,
    run: async (a, c) => {
      const st = store(), s = structuredClone(await st.settings()), rows = s.prices[a.boat as BoatId];
      const row = rows.length === 1 ? rows[0] : rows.find((r) => r.pax === Number(a.pax));
      if (!row) throw new Error(`fascia non trovata: ${rows.map((r) => r.pax).join(", ")} posti`);
      const old = row[a.season as SeasonId]; row[a.season as SeasonId] = money(a.price);
      await st.saveSettings(s); await st.addLog(c.who, `${BOATS[a.boat as BoatId].name} ${row.pax} posti, ${SE[a.season as SeasonId]}: €${old} → €${row[a.season as SeasonId]}`);
      return `Fatto: ${eur(old)} → ${eur(row[a.season as SeasonId])}. Il sito è già aggiornato.`;
    },
  },
  set_tour_price: {
    write: true,
    def: f("set_tour_price", "Cambia il prezzo di un Exclusive Tour con skipper", { tour: { type: "string", enum: TOUR_IDS }, season: { type: "string", enum: ["low", "high"] }, price: { type: "number" } }, ["tour", "season", "price"]),
    describe: (a) => `Tour ${a.tour}, ${SE[a.season as SeasonId]} stagione → ${eur(money(a.price))}`,
    run: async (a, c) => { const st = store(), s = structuredClone(await st.settings()); s.tours[a.tour as TourId][a.season as "low" | "high"] = money(a.price); await st.saveSettings(s); await st.addLog(c.who, `Tour ${a.tour} ${SE[a.season as SeasonId]}: €${money(a.price)}`); return "Fatto. Il sito è già aggiornato."; },
  },
  block_unit: {
    write: true,
    def: f("block_unit", "Blocca un gommone (manutenzione) in un giorno o intervallo", { unit: { type: "string", description: "es. L4, C1, T2, J1" }, from: DAY, to: DAY, note: { type: "string" } }, ["unit", "from"]),
    describe: (a) => `Blocco ${String(a.unit).toUpperCase()} ${span(a)}${a.note ? ` (${a.note})` : ""}`,
    run: async (a, c) => { const ok: string[] = [], no: string[] = []; for (const d of range(a)) { try { await blockUnit(String(a.unit), d, String(a.note ?? "")); ok.push(d); } catch { no.push(d); } } if (ok.length) await store().addLog(c.who, `Bloccato ${String(a.unit).toUpperCase()} ${span(a)}`); return `${ok.length === 1 ? "Bloccato 1 giorno" : `Bloccati ${ok.length} giorni`}.${no.length ? ` Già occupato: ${no.map(it).join(", ")}.` : ""}`; },
  },
  unblock_unit: {
    write: true,
    def: f("unblock_unit", "Toglie il blocco a un gommone", { unit: { type: "string" }, from: DAY, to: DAY }, ["unit", "from"]),
    describe: (a) => `Sblocco ${String(a.unit).toUpperCase()} ${span(a)}`,
    run: async (a, c) => { const r = range(a), bs = (await store().bookings(r[0], r[r.length - 1])).filter((b) => b.status === "block" && b.unitId.toLowerCase() === String(a.unit).toLowerCase()); for (const b of bs) await cancelBooking(b.code, c.who); return bs.length ? `${bs.length === 1 ? "Sbloccato 1 giorno" : `Sbloccati ${bs.length} giorni`}.` : "Non c'era nessun blocco."; },
  },
  move_booking: {
    write: true,
    def: f("move_booking", "Sposta una prenotazione su un altro giorno e/o gommone", { code: { type: "string" }, day: DAY, unit: { type: "string" } }, ["code"]),
    describe: (a) => `Sposto ${a.code}${a.day ? ` al ${it(day(a.day))}` : ""}${a.unit ? ` su ${String(a.unit).toUpperCase()}` : ""}`,
    run: async (a, c) => { const b = await store().booking(String(a.code).toUpperCase()); if (!b) return "Codice non trovato."; const n = await moveBooking(b, a.day ? day(a.day) : b.day, a.unit ? String(a.unit).toUpperCase() : undefined); await store().addLog(c.who, `${n.code} → ${n.day}, ${n.unitId}`); return `Spostata: ${it(n.day)}, ${n.unitId}.`; },
  },
  cancel_booking: {
    write: true,
    def: f("cancel_booking", "Annulla una prenotazione", { code: { type: "string" } }, ["code"]),
    describe: (a) => `Annullo la prenotazione ${a.code}`,
    run: async (a, c) => { const b = await cancelBooking(String(a.code), c.who); return `Annullata ${b.code} di ${b.name}. Acconto versato: ${eur(b.paid)} (il rimborso va fatto a mano).`; },
  },
  weather_alert: {
    write: true,
    def: f("weather_alert", "Maltempo: scrive ai clienti di un giorno (o a una sola prenotazione) proponendo date alternative o rimborso", { day: DAY, code: { type: "string" } }),
    describe: (a) => (a.code ? `Avviso maltempo a ${a.code}` : `Avviso maltempo a TUTTI i clienti di ${it(day(a.day))}`),
    run: async (a, c) => {
      const list = a.code ? [String(a.code).toUpperCase()] : (await store().bookings(day(a.day), day(a.day))).filter((b) => b.status === "confirmed").map((b) => b.code);
      let n = 0; for (const code of list) { try { await proposeWeather(code, null, c.origin, c.who); n++; } catch { /* già gestita */ } }
      return `Proposte inviate a ${n} clienti. Scelgono loro tra nuova data e rimborso.`;
    },
  },
  set_banner: {
    write: true,
    def: f("set_banner", "Mette (o toglie, se vuoto) l'avviso in cima al sito. Fornisci il testo tradotto in tutte le lingue.", Object.fromEntries(LANGS.map((l) => [l, { type: "string" }])), ["it"]),
    describe: (a) => (a.it ? `Avviso sul sito: «${a.it}»${LANGS.filter((l) => a[l]).length > 1 ? ` + ${LANGS.filter((l) => a[l]).length - 1} traduzioni` : ""}` : "Tolgo l'avviso dal sito"),
    run: async (a, c) => { const st = store(), s = structuredClone(await st.settings()); s.banner = Object.fromEntries(LANGS.filter((l) => a[l]).map((l) => [l, String(a[l]).slice(0, 180)])) as Partial<Record<Lang, string>>; await st.saveSettings(s); await st.addLog(c.who, a.it ? `Avviso: ${a.it}` : "Avviso tolto"); return a.it ? "L'avviso è online." : "Avviso tolto."; },
  },
  set_booking_open: {
    write: true,
    def: f("set_booking_open", "Apre o chiude le prenotazioni online", { open: { type: "boolean" } }, ["open"]),
    describe: (a) => (a.open ? "Riapro le prenotazioni online" : "Chiudo le prenotazioni online"),
    run: async (a, c) => { const st = store(), s = structuredClone(await st.settings()); s.bookingOpen = a.open === true; await st.saveSettings(s); await st.addLog(c.who, s.bookingOpen ? "Prenotazioni aperte" : "Prenotazioni chiuse"); return s.bookingOpen ? "Prenotazioni aperte." : "Prenotazioni chiuse."; },
  },
  set_deposit: {
    write: true,
    def: f("set_deposit", "Cambia la percentuale di acconto", { pct: { type: "number" } }, ["pct"]),
    describe: (a) => `Acconto al ${a.pct}%`,
    run: async (a, c) => { const n = Math.round(Number(a.pct)); if (!(n >= 5 && n <= 100)) throw new Error("percentuale tra 5 e 100"); const st = store(), s = structuredClone(await st.settings()); s.depositPct = n; await st.saveSettings(s); await st.addLog(c.who, `Acconto ${n}%`); return `Acconto impostato al ${n}%.`; },
  },
};
