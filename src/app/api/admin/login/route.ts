import { login, logout } from "@/lib/server/auth";
import { guard, ip, json, sameSite } from "@/lib/server/http";

export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  const r = await login(String(password ?? ""), ip(req));
  return json({ result: r }, r === "ok" ? 200 : r === "wait" ? 429 : r === "off" ? 503 : 401);
});
export const DELETE = () => guard(async () => { await logout(); return json({ ok: true }); });
