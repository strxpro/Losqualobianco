import { answer, confirmGuest } from "@/lib/bot/concierge";
import { dict, isLang, type Lang } from "@/lib/i18n";
import { say, threadOf, toStaff, type Who } from "@/lib/server/chat";
import { guard, ip, json, limited, origin, sameSite } from "@/lib/server/http";
import { guest } from "@/lib/server/service";
import { guestEmail, visitor } from "@/lib/server/session";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const who = async (x: { lang?: unknown; code?: unknown; t?: unknown }, create: boolean): Promise<Who> => {
  const email = await guestEmail(), booking = x.code && x.t ? await guest(String(x.code), String(x.t)) : null;
  return { email, booking, visitor: email || booking ? null : await visitor(create), lang: isLang(String(x.lang)) ? (x.lang as Lang) : "it" };
};
const pub = async (w: Who) => {
  const t = await threadOf(w);
  return { email: w.email, mode: t?.mode ?? "ai", unread: t?.guestUnread ?? 0, lines: t ? (await store().lines(t.id, 60)).map(({ id, at, from, text, cards }) => ({ id, at, from, text, cards })) : [] };
};
export const GET = (req: Request) => guard(async () => {
  const q = new URL(req.url).searchParams, w = await who({ lang: q.get("lang"), code: q.get("code"), t: req.headers.get("x-trip") }, false), out = await pub(w);
  if (q.get("open") === "1" && out.unread) { const t = await threadOf(w); if (t) await store().saveThread({ ...t, guestUnread: 0 }); }
  return json(out);
});
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (limited("chat:" + ip(req), 40, 5 * 60_000)) return json({ error: "slow" }, 429);
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>, w = await who(x, true), t = await threadOf(w, true);
  if (!t) return json({ error: "off" }, 503);
  t.lang = w.lang;
  if (x.do === "human") { if (!t.last) t.last = "…"; await toStaff(t); await say(t, "system", dict(w.lang).ch_human); }
  else if (x.do === "ai") { t.mode = "ai"; await store().saveThread(t); }
  else if (x.do === "confirm") { const a = await confirmGuest(String(x.id ?? ""), x.yes === true, w, t, origin(req)); await say(t, "ai", a.text, a.cards); }
  else {
    const text = String(x.text ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]+/g, " ").trim().slice(0, 1000);
    if (!text) return json({ error: "empty" }, 400);
    const before = await store().lines(t.id, 10);
    if (x.to === "staff" && t.mode === "ai") { await say(t, "guest", text); await toStaff(t); await say(t, "system", dict(w.lang).ch_human); }
    else {
      await say(t, "guest", text);
      if (t.mode === "ai") { const a = await answer(text, w, t, origin(req), before); await say(t, (t.mode as string) === "staff" ? "system" : "ai", a.text, a.cards); }
    }
  }
  return json(await pub(w));
});
