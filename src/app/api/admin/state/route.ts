import { addDays, isDay } from "@/lib/fleet";
import { isAdmin } from "@/lib/server/auth";
import { live } from "@/lib/server/service";
import { nextSeasonDay, store } from "@/lib/server/store";
import { sunny } from "@/lib/server/news";
import { forecast, verdict } from "@/lib/server/weather";
import { guard, json } from "@/lib/server/http";
import type { Review } from "@/lib/types";

export const dynamic = "force-dynamic";
export const GET = (req: Request) => guard(async () => {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  const q = new URL(req.url).searchParams.get("from"), st = store();
  let from = isDay(q) ? q : nextSeasonDay();
  if (!q) { // la prima volta apriamo sul primo giorno con prenotazioni
    const first = (await st.bookings(from, addDays(from, 120))).find(live);
    if (first) from = first.day;
  }
  const [threads, refunds, settings, units, bookings, messages, log, fc, rv, sun] = await Promise.all([st.threads(40), st.refunds(), st.settings(), st.units(), st.bookings(from, addDays(from, 13)), st.messages(40), st.log(40), forecast(), st.docs<Review>("review", 200), sunny()]);
  return json({
    fresh: { reviews: rv.filter((r) => r.state === "new").length, sun: sun.length },
    from, threads, refunds: refunds.map(({ code, name, day, phone, refund }) => ({ code, name, day, phone, due: refund!.due })), settings, units, messages, log, storage: st.kind,
    bookings: bookings.filter(live).map(({ token: _t, crew, ...b }) => ({ ...b, crew: crew?.map(({ token: _k, ...c }) => c) })),
    sea: fc?.map((d) => ({ ...d, v: verdict(d, settings.windMax, settings.waveMax) })) ?? null,
    env: { ai: Boolean(process.env.GROQ_API_KEY), telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_ADMIN_CHAT_IDS), mail: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS), db: st.kind === "supabase" },
  });
});
