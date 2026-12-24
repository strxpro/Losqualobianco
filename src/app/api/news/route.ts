import { isLang, type Lang } from "@/lib/i18n";
import { guard, ip, json, limited, origin, sameSite } from "@/lib/server/http";
import { join, turn } from "@/lib/server/news";
import { isEmail } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (limited("news:" + ip(req), 5, 15 * 60_000)) return json({ error: "slow" }, 429);
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (x.do === "out") return json({ ok: Boolean(await turn(String(x.token ?? ""), "off")) });
  const email = String(x.email ?? "").trim().toLowerCase();
  if (!isEmail(email)) return json({ error: "fields" }, 400);
  if (limited("news-to:" + email, 3, 60 * 60_000)) return json({ ok: true });
  return json({ ok: true, ...(await join(email, isLang(String(x.lang)) ? (x.lang as Lang) : "it", origin(req))) });
});
/** Dal link dell'email si conferma l'iscrizione. Per uscire il link porta alla pagina, dove si tocca un bottone: così gli antivirus che aprono i link non cancellano nessuno. */
export const GET = (req: Request) => guard(async () => {
  const s = await turn(new URL(req.url).searchParams.get("c") ?? "", "on");
  return Response.redirect(`${origin(req)}/${s?.lang ?? "it"}?novita=${s ? "on" : "no"}#novita`, 303);
});
