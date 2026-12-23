import { forecast, verdict } from "@/lib/server/weather";
import { store } from "@/lib/server/store";
import { guard, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const GET = () => guard(async () => {
  const [f, s] = await Promise.all([forecast(), store().settings()]);
  return json({ days: f?.map((d) => ({ ...d, v: verdict(d, s.windMax, s.waveMax) })) ?? null });
});
