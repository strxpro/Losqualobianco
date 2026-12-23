import { answerWeather, guest, payDeposit } from "@/lib/server/service";
import { guard, json, origin, sameSite } from "@/lib/server/http";

export const POST = (req: Request, ctx: { params: Promise<{ code: string }> }) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  const { code } = await ctx.params, x = (await req.json().catch(() => ({}))) as { t?: string; do?: string; day?: string | null };
  const b = await guest(code, String(x.t ?? ""));
  if (!b) return json({ error: "notfound" }, 404);
  if (x.do === "pay") return json({ status: (await payDeposit(b, origin(req))).status });
  if (x.do === "weather") return json({ status: (await answerWeather(b, x.day ?? null, origin(req))).status });
  return json({ error: "action" }, 400);
});
