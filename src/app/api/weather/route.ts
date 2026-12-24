import { forecast, seaNow, verdict } from "@/lib/server/weather";
import { store } from "@/lib/server/store";
import { guard, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const GET = () => guard(async () => {
  const [f, s, n] = await Promise.all([forecast(), store().settings(), seaNow()]);
  const now = n && { ...n, v: n.wind == null ? null : verdict({ day: "", wind: n.wind, gust: 0, dir: 0, wave: n.wave }, s.windMax, s.waveMax) };
  return json({ now, days: f?.map((d) => ({ ...d, v: verdict(d, s.windMax, s.waveMax) })) ?? null });
});
