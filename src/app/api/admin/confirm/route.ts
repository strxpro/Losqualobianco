import { confirm } from "@/lib/bot/agent";
import { isAdmin } from "@/lib/server/auth";
import { guard, json, origin, sameSite } from "@/lib/server/http";

export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  const x = (await req.json().catch(() => ({}))) as { id?: string; yes?: boolean };
  return json(await confirm(String(x.id ?? ""), x.yes === true, "pannello", origin(req)));
});
