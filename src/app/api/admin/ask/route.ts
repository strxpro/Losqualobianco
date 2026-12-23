import { ask } from "@/lib/bot/agent";
import { transcribe } from "@/lib/bot/groq";
import { isAdmin } from "@/lib/server/auth";
import { guard, json, origin, sameSite } from "@/lib/server/http";

export const maxDuration = 60;
/** Stessa mente del bot Telegram, ma dal pannello: testo (JSON) oppure voce (form con "audio"). */
export const POST = (req: Request) => guard(async () => {
  if (!sameSite(req)) return json({ error: "origin" }, 403);
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  let text = "", heard: string | undefined;
  if ((req.headers.get("content-type") ?? "").startsWith("multipart/")) {
    const a = (await req.formData()).get("audio");
    if (!(a instanceof File) || a.size > 12e6) return json({ error: "audio" }, 400);
    if (!process.env.GROQ_API_KEY) return json({ text: "Per i comandi a voce serve GROQ_API_KEY. Intanto puoi scrivere." });
    text = heard = await transcribe(await a.arrayBuffer(), a.name || "voce.webm");
  } else text = String(((await req.json().catch(() => ({}))) as { text?: string }).text ?? "");
  return json({ ...(await ask(text, "pannello", origin(req))), heard });
});
