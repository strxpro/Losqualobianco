import { createBooking } from "@/lib/server/service";
import { guard, ip, json, limited, sameSite } from "@/lib/server/http";

export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (limited("book:" + ip(req), 12, 10 * 60_000)) return json({ error: "slow" }, 429);
  const b = await createBooking((await req.json().catch(() => ({}))) as Record<string, unknown>);
  return json({ way: b.way, code: b.code, token: b.token, total: b.total, deposit: b.deposit, holdUntil: b.holdUntil });
});
