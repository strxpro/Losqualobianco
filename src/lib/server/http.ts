import "server-only";
import { Bad } from "./service";

export const json = (d: unknown, status = 200) => Response.json(d, { status, headers: { "cache-control": "no-store" } });
export function origin(req: Request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const u = new URL(req.url), h = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? u.host, p = req.headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "");
  return `${p}://${h}`;
}
export const ip = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
/** Le azioni partono solo dalle nostre pagine. */
export const sameSite = (req: Request) => { const s = req.headers.get("sec-fetch-site"); return !s || s === "same-origin" || s === "none"; };
export async function guard(fn: () => Promise<Response>): Promise<Response> {
  try { return await fn(); } catch (e) {
    if (e instanceof Bad) return json({ error: e.code, fields: e.fields }, e.code === "taken" ? 409 : e.code === "notfound" ? 404 : 400);
    console.error("[api]", e);
    return json({ error: "server" }, 500);
  }
}
const hits = new Map<string, number[]>();
export function limited(key: string, max: number, ms: number) {
  const now = Date.now(), a = (hits.get(key) ?? []).filter((t) => now - t < ms);
  a.push(now); hits.set(key, a);
  if (hits.size > 5000) hits.clear();
  return a.length > max;
}
