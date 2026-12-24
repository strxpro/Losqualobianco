import { BOAT_IDS, isDay, TOUR_IDS } from "@/lib/fleet";
import { LANGS } from "@/lib/i18n";
import { isAdmin } from "@/lib/server/auth";
import { askReview, blockRange, cancelBooking, collect, freeDays, moveBooking, proposeWeather, refunded, staffBooking } from "@/lib/server/service";
import { store } from "@/lib/server/store";
import { guard, json, origin, sameSite } from "@/lib/server/http";
import type { Method, Settings, Status } from "@/lib/types";

const WHO = "pannello", pick = (m: unknown, d: Method): Method => (["online", "cash", "pos", "transfer"].includes(String(m)) ? (m as Method) : d);
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>, st = store();
  const get = async () => { const b = await st.booking(String(x.code)); if (!b) throw new Error("booking"); return b; };
  switch (x.do) {
    case "move": { const b = await moveBooking(await get(), isDay(x.day) ? x.day : (await get()).day, String(x.unit)); await st.addLog(WHO, `${b.code} → ${b.day}, ${b.unitId}`); return json({ ok: true }); }
    case "block": { const to = isDay(x.to) ? x.to : String(x.day), r = await blockRange(String(x.unit), String(x.day), to, String(x.note ?? "").slice(0, 80)); if (!r.done && r.busy.length) return json({ error: "taken" }, 409); await st.addLog(WHO, `Fermo ${x.unit}, ${x.day}${to !== x.day ? ` → ${to}` : ""}`); return json({ ok: true, ...r }); }
    case "new": { const b = await staffBooking(x, origin(req), WHO); return json({ ok: true, code: b.code }); }
    case "cancel": await cancelBooking(String(x.code), WHO); return json({ ok: true });
    case "refunded": await refunded(String(x.code), pick(x.method, "transfer"), WHO); return json({ ok: true });
    case "collect": { const b = await collect(String(x.code), pick(x.method, "cash"), Number(x.amount) || 0, WHO); if (x.to === "out" || x.to === "done") { const n = { ...b, status: x.to as Status }; await st.update(n); if (x.to === "done") await askReview(n, origin(req)); } return json({ ok: true }); }
    case "status": { const to = x.to as Status; if (!["confirmed", "out", "done"].includes(to)) return json({ error: "status" }, 400); const n = { ...(await get()), status: to }; await st.update(n); await st.addLog(WHO, `${n.code}: ${to === "out" ? "in mare" : to === "done" ? "rientrato" : "confermato"}`); if (to === "done") await askReview(n, origin(req)); return json({ ok: true }); }
    case "alt": return json({ days: await freeDays(await get()) });
    case "weather": { const days = Array.isArray(x.days) ? x.days.filter(isDay) : null; await proposeWeather(String(x.code), days, origin(req), WHO); return json({ ok: true }); }
    case "unit": { const u = (await st.units()).find((k) => k.id === x.id); if (!u) return json({ error: "unit" }, 404); await st.saveUnit({ ...u, name: String(x.name ?? u.name).slice(0, 40) || u.name, active: typeof x.active === "boolean" ? x.active : u.active }); await st.addLog(WHO, `Flotta: ${u.id} aggiornato`); return json({ ok: true }); }
    case "settings": {
      const old = await st.settings(), n = structuredClone(old), v = x.value as Partial<Settings>;
      const num = (k: unknown, a: number, b: number, d: number) => { const m = Number(k); return Number.isFinite(m) && m >= a && m <= b ? m : d; };
      if (v.prices) for (const b of BOAT_IDS) n.prices[b].forEach((r, i) => { const w = v.prices?.[b]?.[i]; if (w) for (const s of ["low", "mid", "high"] as const) r[s] = Math.round(num(w[s], 1, 20000, r[s])); });
      if (v.tours) for (const t of TOUR_IDS) for (const s of ["low", "high"] as const) n.tours[t][s] = Math.round(num(v.tours[t]?.[s], 1, 20000, n.tours[t][s]));
      if (v.depositPct !== undefined) n.depositPct = Math.round(num(v.depositPct, 5, 100, n.depositPct));
      if (v.windMax !== undefined) n.windMax = num(v.windMax, 5, 60, n.windMax);
      if (v.waveMax !== undefined) n.waveMax = num(v.waveMax, 0.2, 5, n.waveMax);
      if (typeof v.bookingOpen === "boolean") n.bookingOpen = v.bookingOpen;
      if (typeof v.cashOk === "boolean") n.cashOk = v.cashOk;
      const txt = (o: unknown) => Object.fromEntries(LANGS.map((l) => [l, String((o as Record<string, string>)?.[l] ?? "").trim().slice(0, 180)]).filter(([, t]) => t));
      if (v.banner) n.banner = txt(v.banner);
      if (v.hero) n.hero = txt(v.hero);
      await st.saveSettings(n); await st.addLog(WHO, "Impostazioni aggiornate"); return json({ ok: true, settings: n });
    }
  }
  return json({ error: "action" }, 400);
});
