import { normal } from "@/lib/coupon";
import { BOAT_IDS, isDay } from "@/lib/fleet";
import { isAdmin } from "@/lib/server/auth";
import { guard, json, origin, sameSite } from "@/lib/server/http";
import { audience, sendSun, sunny } from "@/lib/server/news";
import { store } from "@/lib/server/store";
import type { BoatId, Campaign, Coupon, Review } from "@/lib/types";

export const dynamic = "force-dynamic";
/** Sconti, commenti e novità: tutto quello che serve a far tornare i clienti. */
const view = async () => {
  const st = store(), [coupons, reviews, sent, subs, sun] = await Promise.all([st.docs<Coupon>("coupon", 200), st.docs<Review>("review", 200), st.docs<Campaign>("campaign", 20), audience(), sunny()]);
  const used = await Promise.all(coupons.map(async (c) => { const u = await st.couponUses(c.code); return { uses: u.length, off: u.reduce((n, b) => n + (b.discount?.off ?? 0), 0), worth: u.reduce((n, b) => n + b.total, 0) }; }));
  return { coupons: coupons.map((c, i) => ({ ...c, ...used[i] })), reviews, campaigns: sent, subs: subs.length, sun };
};
export type Promo = Awaited<ReturnType<typeof view>>;
export const GET = () => guard(async () => ((await isAdmin()) ? json(await view()) : json({ error: "auth" }, 401)));
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>, st = store(), who = "pannello";
  const num = (v: unknown, a: number, b: number) => { const n = Math.round(Number(v)); return v !== "" && v != null && Number.isFinite(n) && n >= a && n <= b ? n : undefined; }, day = (v: unknown) => (isDay(v) ? v : undefined);
  switch (x.do) {
    case "coupon": {
      const code = normal(x.code), kind = x.kind === "eur" ? "eur" : "pct", value = num(x.value, 1, kind === "pct" ? 100 : 2000), old = await st.doc<Coupon>("coupon", code);
      if (code.length < 3 || !value) return json({ error: "fields", fields: [code.length < 3 ? "code" : "value"] }, 400);
      if (x.fresh === true && old) return json({ error: "exists" }, 409);
      const boats = Array.isArray(x.boats) ? x.boats.filter((b): b is BoatId => BOAT_IDS.includes(b as BoatId)) : [];
      const c: Coupon = { code, kind, value, active: x.active !== false, note: String(x.note ?? "").trim().slice(0, 80) || undefined, createdAt: old?.createdAt ?? new Date().toISOString(), until: day(x.until), tripFrom: day(x.tripFrom), tripTo: day(x.tripTo), max: num(x.max, 1, 100000), once: x.once === true || undefined, minPax: num(x.minPax, 1, 12), maxPax: num(x.maxPax, 1, 12), boats: boats.length && boats.length < BOAT_IDS.length ? boats : undefined };
      await st.putDoc("coupon", code, c); await st.addLog(who, `Codice ${code}: ${value}${kind === "pct" ? "%" : " €"}${c.active ? "" : ", spento"}`); break;
    }
    case "uncoupon": { const code = normal(x.code); await st.delDoc("coupon", code); await st.addLog(who, `Codice ${code} eliminato`); break; }
    case "review": {
      const r = await st.doc<Review>("review", String(x.id)); if (!r) return json({ error: "notfound" }, 404);
      const state = x.state === "on" || x.state === "off" ? x.state : r.state, reply = typeof x.reply === "string" ? x.reply.trim().slice(0, 500) || undefined : r.reply;
      await st.putDoc("review", r.id, { ...r, state, reply }); await st.addLog(who, `Commento di ${r.name}: ${state === "on" ? "pubblicato" : state === "off" ? "nascosto" : "risposta salvata"}`); break;
    }
    case "unreview": await st.delDoc("review", String(x.id)); await st.delDoc("photo", String(x.id)); break;
    case "sun": { const c = await sendSun(Array.isArray(x.days) ? x.days.map(String) : [], num(x.pct, 1, 50) ?? 0, origin(req), who); return json({ ...(await view()), done: c }); }
    default: return json({ error: "action" }, 400);
  }
  return json(await view());
});
