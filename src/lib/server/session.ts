import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Lang } from "../i18n";
import { mailCode, mailReady } from "./notify";
import { store, uid } from "./store";

/**
 * Cliente: niente password. Un codice di 6 cifre via email apre un cookie firmato di 30 giorni.
 * Chi non è ancora entrato ha solo un numero di visitatore, che serve a ritrovare la sua chat.
 */
const secret = () => process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "demo");
const hash = (s: string) => createHash("sha256").update(s).digest();
const sign = (v: string) => createHmac("sha256", hash("lsb-guest:" + secret())).update(v).digest("base64url");
const eq = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));
const VISIT = "lsb_v", GUEST = "lsb_g", DAYS = 30;
const opt = (maxAge: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge });
/* il tipo di cookie entra nella firma: uno di visitatore non può diventare uno di cliente */
const seal = (kind: string, v: string) => { const x = `${Buffer.from(v).toString("base64url")}.${Math.floor(Date.now() / 1000) + DAYS * 86400}`; return `${x}.${sign(kind + x)}`; };
const openSeal = (kind: string, v?: string): string | null => {
  if (!v || !secret()) return null;
  const [d, exp, sig] = v.split(".");
  return d && exp && sig && Number(exp) > Date.now() / 1000 && eq(sig, sign(`${kind}${d}.${exp}`)) ? Buffer.from(d, "base64url").toString() : null;
};

export const guestEmail = async () => openSeal(GUEST, (await cookies()).get(GUEST)?.value);
export async function visitor(create = false): Promise<string | null> {
  const c = await cookies(), v = openSeal(VISIT, c.get(VISIT)?.value);
  if (v || !create || !secret()) return v;
  const id = uid(12);
  c.set(VISIT, seal(VISIT, id), opt(DAYS * 86400));
  return id;
}
export const guestOut = async () => { const c = await cookies(); c.delete(GUEST); c.delete(VISIT); };

/** Il codice a schermo esiste solo nella demo: niente posta collegata e niente database vero. */
export const demoCodes = () => !mailReady() && store().kind === "file";
export const isEmail = (x: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(x) && x.length < 121;

type Pend = { h: string; tries: number; until: number };
export async function sendCode(email: string, lang: Lang): Promise<{ demo?: string }> {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
  const known = demoCodes() || (await store().bookingsOf(email)).length > 0;
  if (!known) return {};                              // stessa risposta di sempre: non riveliamo chi è cliente
  await store().setPending(`code:${email}`, { h: sign(email + code), tries: 0, until: Date.now() + 10 * 60_000 } satisfies Pend);
  await mailCode(email, code, lang);
  return demoCodes() ? { demo: code } : {};
}
export async function checkCode(email: string, code: string): Promise<boolean> {
  const st = store(), p = await st.takePending<Pend>(`code:${email}`);
  if (!p || p.until < Date.now() || !secret()) return false;
  if (!eq(p.h, sign(email + code.replace(/\D/g, "")))) { if (p.tries < 4) await st.setPending(`code:${email}`, { ...p, tries: p.tries + 1 }); return false; }
  (await cookies()).set(GUEST, seal(GUEST, email), opt(DAYS * 86400));
  return true;
}
