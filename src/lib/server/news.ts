import "server-only";
import { addDays, BOAT_IDS, isDay, season, todayRome } from "../fleet";
import type { Lang } from "../i18n";
import type { Campaign, Coupon, Subscriber } from "../types";
import { mailNews, mailReady, mailSun } from "./notify";
import { availability, Bad } from "./service";
import { store, uid } from "./store";
import { forecast, verdict } from "./weather";

/** Novità via email: si entra solo confermando dal messaggio ricevuto, si esce con un tocco. */
export async function join(email: string, lang: Lang, origin: string): Promise<{ demo?: string }> {
  const st = store(), old = await st.doc<Subscriber>("sub", email);
  if (old?.state === "on") return {};                                   // già iscritto: nessun indizio a chi prova indirizzi altrui
  const s: Subscriber = { email, lang, at: new Date().toISOString(), state: "wait", token: uid(18) };
  await st.putDoc("sub", email, s);
  const link = `${origin}/api/news?c=${s.token}`;
  await mailNews(email, link, lang);
  return !mailReady() && st.kind === "file" ? { demo: link } : {};
}
export async function turn(token: string, state: "on" | "off"): Promise<Subscriber | null> {
  const st = store(), s = token.length < 10 ? null : (await st.docs<Subscriber>("sub", 5000)).find((x) => x.token === token);
  if (!s || (state === "on" && s.state === "off")) return null;
  if (s.state !== state) { await st.putDoc("sub", s.email, { ...s, state }); await st.addLog("sito", state === "on" ? "Nuovo iscritto alle novità" : "Un iscritto si è cancellato"); }
  return { ...s, state };
}
export const audience = async () => (await store().docs<Subscriber>("sub", 5000)).filter((s) => s.state === "on");

/** Giorni belli con gommoni ancora liberi: è il momento di scrivere a chi aspetta il mare calmo. */
export async function sunny(): Promise<{ day: string; wind: number; free: number }[]> {
  const st = store(), [fc, s] = await Promise.all([forecast(), st.settings()]), t = todayRome();
  if (!fc) return [];
  const good = fc.filter((d) => d.day > t && season(d.day) && verdict(d, s.windMax, s.waveMax) === "go");
  if (!good.length) return [];
  const av = await availability(good[0].day, good[good.length - 1].day);
  return good.map((d) => ({ day: d.day, wind: d.wind, free: BOAT_IDS.reduce((n, b) => n + av[d.day][b], 0) })).filter((d) => d.free > 0);
}
/** Manda l'offerta. Con uno sconto crea un codice che vale solo per quei giorni e scade con loro. */
export async function sendSun(days: string[], pct: number, origin: string, who: string): Promise<Campaign> {
  const st = store(), D = days.filter((d) => isDay(d) && d >= todayRome()).sort().slice(0, 7);
  if (!D.length) throw new Bad("fields", ["days"]);
  let code: string | undefined;
  if (pct > 0) {
    code = `SOLE${D[0].slice(8)}${uid(3).toUpperCase().replace(/[^A-Z0-9]/g, "X").slice(0, 3)}`;
    await st.putDoc("coupon", code, { code, kind: "pct", value: Math.min(50, Math.round(pct)), active: true, note: "Bel tempo", createdAt: new Date().toISOString(), until: D[D.length - 1], tripFrom: D[0], tripTo: D[D.length - 1], once: true } satisfies Coupon);
  }
  const L = await audience();
  for (const s of L) await mailSun(s, D, code ? { code, pct } : null, origin);
  const c: Campaign = { id: uid(6), at: new Date().toISOString(), kind: "sun", subject: `Mare calmo: ${D.join(", ")}`, sent: L.length, coupon: code, days: D };
  await st.putDoc("campaign", c.id, c); await st.addLog(who, `Offerta bel tempo inviata a ${L.length} iscritti${code ? ` (${code})` : ""}`);
  return c;
}
export { addDays };
