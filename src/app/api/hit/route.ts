import { todayRome } from "@/lib/fleet";
import { isLang } from "@/lib/i18n";
import { guard, ip, limited, sameSite } from "@/lib/server/http";
import { store } from "@/lib/server/store";

const PAGES = ["home", "prenota", "area", "viaggio"], STEPS = ["start", "day", "data"];
const from = (r: string) => (!r ? "diretto" : /google\./.test(r) ? "google" : /instagram/.test(r) ? "instagram" : /facebook|fb\./.test(r) ? "facebook" : /tripadvisor/.test(r) ? "tripadvisor" : /bing|duckduck|yahoo|ecosia/.test(r) ? "altri motori" : "altri siti");
/** Conta le visite senza riconoscere nessuno: niente cookie, niente indirizzi, solo somme per giorno. */
export const POST = (req: Request) => guard(async () => {
  const none = new Response(null, { status: 204 });
  if (!sameSite(req) || /bot|crawl|spider|preview|headless/i.test(req.headers.get("user-agent") ?? "") || limited("hit:" + ip(req), 80, 10 * 60_000)) return none;
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>, k: string[] = [];
  if (PAGES.includes(String(x.p))) k.push("page:" + x.p);
  if (STEPS.includes(String(x.s))) k.push("step:" + x.s);
  if (x.v === true) { k.push("visit", "from:" + from(String(x.r ?? "").toLowerCase().slice(0, 80)), "lang:" + (isLang(String(x.l)) ? x.l : "it"), x.m === true ? "dev:telefono" : "dev:computer"); }
  if (k.length) await store().hit(todayRome(), k);
  return none;
});
