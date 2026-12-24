import { isAdmin } from "@/lib/server/auth";
import { guard, json } from "@/lib/server/http";
import { insight } from "@/lib/server/insight";

export const dynamic = "force-dynamic";
export const GET = (req: Request) => guard(async () => {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  const n = Number(new URL(req.url).searchParams.get("n"));
  return json(await insight([7, 30, 90, 365].includes(n) ? n : 30));
});
