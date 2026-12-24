import { isLang, type Lang } from "@/lib/i18n";
import { adopt } from "@/lib/server/chat";
import { guard, ip, json, limited, sameSite } from "@/lib/server/http";
import { expired } from "@/lib/server/service";
import { checkCode, guestEmail, guestOut, isEmail, sendCode, visitor } from "@/lib/server/session";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";
/** "Le mie prenotazioni": accesso con codice via email. */
const mine = async () => {
  const email = await guestEmail();
  if (!email) return { email: null, bookings: [] };
  return { email, bookings: (await store().bookingsOf(email)).map(({ unitId: _u, email: _e, phone: _p, crew, ...b }) => ({ ...b, crew: crew?.map(({ token: _t, ...c }) => c), expired: expired(b as never) })) };
};
export const GET = () => guard(async () => json(await mine()));
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>, lang: Lang = isLang(String(x.lang)) ? (x.lang as Lang) : "it";
  if (x.do === "out") { await guestOut(); return json({ email: null, bookings: [] }); }
  const email = String(x.email ?? "").trim().toLowerCase();
  if (!isEmail(email)) return json({ error: "fields", fields: ["email"] }, 400);
  if (x.do === "code") {
    if (limited("code-ip:" + ip(req), 10, 15 * 60_000) || limited("code:" + email, 3, 15 * 60_000)) return json({ error: "slow" }, 429);
    return json({ ok: true, ...(await sendCode(email, lang)) });
  }
  if (x.do === "verify") {
    if (limited("verify:" + ip(req), 25, 15 * 60_000)) return json({ error: "slow" }, 429);
    const v = await visitor();
    if (!(await checkCode(email, String(x.code ?? "")))) return json({ error: "code" }, 400);
    await adopt(v, email, lang);
    return json(await mine());
  }
  return json({ error: "action" }, 400);
});
