import { addDays, todayRome } from "@/lib/fleet";
import { notifyReminder, notifyStaff } from "@/lib/server/notify";
import { guard, json, origin } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { forecast, verdict } from "@/lib/server/weather";

/** Ogni pomeriggio: promemoria ai clienti di domani e, se il mare peggiora, avviso allo staff (che decide). */
export const dynamic = "force-dynamic";
export const GET = (req: Request) => guard(async () => {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return json({ error: "auth" }, 401);
  const st = store(), day = addDays(todayRome(), 1), [bs, s, fc] = await Promise.all([st.bookings(day, day), st.settings(), forecast()]);
  const go = bs.filter((b) => b.status === "confirmed"), sea = fc?.find((d) => d.day === day), v = sea ? verdict(sea, s.windMax, s.waveMax) : null;
  if (go.length && sea && v !== "go") {
    await notifyStaff(`⚠️ Domani vento ${sea.wind} nodi${sea.wave != null ? `, onda ${sea.wave.toFixed(1)} m` : ""}: ${go.length} uscite in programma.\nPer proporre un'altra data a tutti scrivi: maltempo ${day}`);
    if (v === "no") return json({ day, reminded: 0, sea: v });
  }
  for (const b of go) await notifyReminder(b, origin(req));
  if (go.length) await st.addLog("automatico", `Promemoria inviati per ${day}: ${go.length}`);
  return json({ day, reminded: go.length, sea: v });
});
