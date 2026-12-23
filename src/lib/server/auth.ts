import "server-only";
import { createHmac, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Pannello: una password (ADMIN_PASSWORD), cookie firmato di 12 ore.
 * Senza ADMIN_PASSWORD in produzione il pannello resta chiuso; in locale la password è "demo".
 */
export const adminPassword = () => process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "demo");
const NAME = "lsb_admin", TTL = 12 * 3600;
const sign = (v: string) => createHmac("sha256", createHash("sha256").update("lsb:" + adminPassword()).digest()).update(v).digest("base64url");
const eq = (a: string, b: string) => { const x = createHash("sha256").update(a).digest(), y = createHash("sha256").update(b).digest(); return timingSafeEqual(x, y); };

const tries = new Map<string, { n: number; t: number }>();
export async function login(pw: string, ip: string): Promise<"ok" | "bad" | "wait" | "off"> {
  if (!adminPassword()) return "off";
  const k = tries.get(ip);
  if (k && k.n >= 6 && Date.now() - k.t < 10 * 60_000) return "wait";
  if (!eq(pw, adminPassword())) { tries.set(ip, { n: k && Date.now() - k.t < 10 * 60_000 ? k.n + 1 : 1, t: Date.now() }); return "bad"; }
  tries.delete(ip);
  const exp = String(Math.floor(Date.now() / 1000) + TTL);
  (await cookies()).set(NAME, `${exp}.${sign(exp)}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TTL });
  return "ok";
}
export async function isAdmin(): Promise<boolean> {
  const v = (await cookies()).get(NAME)?.value;
  if (!v || !adminPassword()) return false;
  const [exp, sig] = v.split(".");
  return Boolean(exp && sig) && Number(exp) > Date.now() / 1000 && eq(sig, sign(exp));
}
export const logout = async () => (await cookies()).delete(NAME);
