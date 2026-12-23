import { isAdmin } from "@/lib/server/auth";
import { guard, json, origin, sameSite } from "@/lib/server/http";

/** Un tocco dal pannello collega il bot a questo sito. */
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req) || !(await isAdmin())) return json({ error: "auth" }, 401);
  const t = process.env.TELEGRAM_BOT_TOKEN, s = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!t || !s) return json({ ok: false, text: "Mancano TELEGRAM_BOT_TOKEN o TELEGRAM_WEBHOOK_SECRET." });
  const r = await fetch(`${process.env.TELEGRAM_API_BASE || "https://api.telegram.org"}/bot${t}/setWebhook`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: `${origin(req)}/api/telegram/webhook`, secret_token: s, allowed_updates: ["message", "callback_query"], drop_pending_updates: true }) });
  const j = (await r.json()) as { ok?: boolean; description?: string };
  return json({ ok: Boolean(j.ok), text: j.ok ? "Bot collegato." : j.description ?? "Errore Telegram" });
});
