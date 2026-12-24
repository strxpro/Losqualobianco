import "server-only";
import { addDays, BOAT_IDS, BOATS, season, todayRome } from "../fleet";
import type { BoatId, Booking, Hits, Method } from "../types";
import { live, store } from "./store";

const sum = (L: number[]) => L.reduce((a, b) => a + b, 0), real = (b: Booking) => b.status !== "block" && live(b) && b.status !== "hold", local = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date(iso));
const all = async () => { const t = todayRome(); return (await store().bookings(addDays(t, -400), addDays(t, 560))).filter((b) => b.status !== "block"); };

/** I numeri della casa. `n` giorni indietro da oggi, più il confronto con il periodo prima. */
export async function insight(n: number) {
  const st = store(), t = todayRome(), a = addDays(t, 1 - n), a0 = addDays(a, -n), [bs, H, units] = await Promise.all([all(), st.hits(a0), st.units()]);
  const days = Array.from({ length: n }, (_, i) => addDays(a, i)), ok = bs.filter(real);
  const key = (k: string, h: Hits = H.filter((x) => x.day >= a)) => sum(h.filter((x) => x.k === k).map((x) => x.n)), prev = H.filter((x) => x.day < a);
  const group = (p: string) => { const m = new Map<string, number>(); for (const x of H) if (x.day >= a && x.k.startsWith(p)) m.set(x.k.slice(p.length), (m.get(x.k.slice(p.length)) ?? 0) + x.n); return [...m].map(([k, v]) => ({ k, v })).sort((x, y) => y.v - x.v); };
  const visits = days.map((d) => sum(H.filter((x) => x.day === d && x.k === "visit").map((x) => x.n)));
  const pays = bs.flatMap((b) => (b.payments ?? []).map((p) => ({ ...p, day: local(p.at), code: b.code, name: b.name })));
  const inP = pays.filter((p) => p.day >= a && p.day <= t), made = ok.filter((b) => { const d = local(b.createdAt); return d >= a && d <= t; }), made0 = ok.filter((b) => { const d = local(b.createdAt); return d >= a0 && d < a; });
  const next = ok.filter((b) => b.day >= t && !["done"].includes(b.status)), months = new Map<string, number>();
  for (const b of ok) if (b.day.slice(0, 4) === (next[0]?.day ?? t).slice(0, 4)) months.set(b.day.slice(0, 7), (months.get(b.day.slice(0, 7)) ?? 0) + b.total);
  // quanto è piena la flotta nei 14 giorni dalla prossima uscita
  const f0 = next[0]?.day ?? t, span = Array.from({ length: 14 }, (_, i) => addDays(f0, i)).filter((d) => season(d)), act = units.filter((u) => u.active);
  const busy = new Set(bs.filter((b) => live(b)).map((b) => b.unitId + b.day)), fill = (B: BoatId | null) => { const u = act.filter((x) => !B || x.boat === B), tot = u.length * span.length; return tot ? Math.round((100 * sum(u.map((x) => span.filter((d) => busy.has(x.id + d)).length))) / tot) : 0; };
  return {
    n, days, visits, visits0: key("visit", prev), booked: days.map((d) => made.filter((b) => local(b.createdAt) === d).length), cash: days.map((d) => sum(inP.filter((p) => p.day === d).map((p) => p.amount))),
    income: sum(inP.map((p) => p.amount)), income0: sum(pays.filter((p) => p.day >= a0 && p.day < a).map((p) => p.amount)), value: sum(made.map((b) => b.total)), value0: sum(made0.map((b) => b.total)), count: made.length, count0: made0.length,
    funnel: [{ k: "Visite", v: key("visit") }, { k: "Iniziano a prenotare", v: key("step:start") }, { k: "Scelgono il giorno", v: key("step:day") }, { k: "Arrivano ai dati", v: key("step:data") }, { k: "Prenotano", v: made.length }],
    from: group("from:"), lang: group("lang:"), dev: group("dev:"),
    method: (["online", "cash", "pos", "transfer"] as Method[]).map((m) => ({ k: m, v: sum(inP.filter((p) => p.method === m).map((p) => p.amount)) })), way: { online: made.filter((b) => b.way !== "cash").length, cash: made.filter((b) => b.way === "cash").length },
    due: sum(next.map((b) => b.total - b.paid)), months: [...months].sort().map(([k, v]) => ({ k, v })), full: fill(null), fullFrom: f0, boats: BOAT_IDS.map((b) => ({ k: BOATS[b].name, v: fill(b), n: ok.filter((x) => x.boat === b).length })),
    pays: pays.sort((x, y) => y.at.localeCompare(x.at)).slice(0, 60), open: next.filter((b) => b.total > b.paid).slice(0, 40).map((b) => ({ code: b.code, name: b.name, day: b.day, left: b.total - b.paid, way: b.way ?? "online", card: b.card?.last4 ?? null })),
    demo: st.kind === "file" && process.env.DEMO_DATA !== "0",
  };
}
export type Insight = Awaited<ReturnType<typeof insight>>;

/** Un cliente = un indirizzo email. Storia, spesa e prossima uscita si ricavano dalle prenotazioni. */
export async function clients() {
  const st = store(), t = todayRome(), [bs, notes, subs] = await Promise.all([all(), st.docs<{ email: string; note: string }>("client", 5000), st.docs<{ email: string; state: string }>("sub", 5000)]);
  const m = new Map<string, Booking[]>(); for (const b of bs) { const k = b.email || b.phone; if (k) m.set(k, [...(m.get(k) ?? []), b]); }
  const N = new Map(notes.map((x) => [x.email, x.note])), S = new Set(subs.filter((x) => x.state === "on").map((x) => x.email));
  return [...m].map(([id, L]) => {
    const g = L.filter(real).sort((a, b) => a.day.localeCompare(b.day)), last = L[L.length - 1];
    return { id, email: last.email, name: last.name, phone: last.phone, lang: last.lang, trips: g.length, spent: sum(g.map((b) => b.total)), next: g.find((b) => b.day >= t && b.status !== "done")?.day ?? null, last: [...g].reverse().find((b) => b.day < t || b.status === "done")?.day ?? null, off: L.filter((b) => b.status === "cancelled").length, note: N.get(id) ?? "", news: S.has(id),
      list: g.slice(-12).reverse().map((b) => ({ code: b.code, day: b.day, boat: b.boat, pax: b.pax, total: b.total, status: b.status })) };
  }).sort((a, b) => (b.next ? 1 : 0) - (a.next ? 1 : 0) || (a.next ?? "").localeCompare(b.next ?? "") || b.spent - a.spent);
}
export type Client = Awaited<ReturnType<typeof clients>>[number];
