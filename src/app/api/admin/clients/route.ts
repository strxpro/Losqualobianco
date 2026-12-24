import { isAdmin } from "@/lib/server/auth";
import { guard, json, sameSite } from "@/lib/server/http";
import { clients } from "@/lib/server/insight";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";
export const GET = () => guard(async () => ((await isAdmin()) ? json({ clients: await clients() }) : json({ error: "auth" }, 401)));
/** Nota interna sul cliente: la vede solo la squadra. */
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  const x = (await req.json().catch(() => ({}))) as Record<string, unknown>, email = String(x.email ?? "").toLowerCase().slice(0, 120), note = String(x.note ?? "").trim().slice(0, 500);
  if (!email) return json({ error: "fields" }, 400);
  if (note) await store().putDoc("client", email, { email, note }); else await store().delDoc("client", email);
  return json({ ok: true });
});
