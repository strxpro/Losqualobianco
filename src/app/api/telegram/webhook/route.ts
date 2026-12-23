import { after } from "next/server";
import { ask, confirm, type Reply } from "@/lib/bot/agent";
import { transcribe } from "@/lib/bot/groq";
import { addDays, todayRome } from "@/lib/fleet";
import { adminChats } from "@/lib/server/notify";
import { origin } from "@/lib/server/http";

/**
 * Bot Telegram: testo o messaggio vocale → Groq → proposta → conferma con un tocco.
 * Risponde solo agli ID in TELEGRAM_ADMIN_CHAT_IDS e solo a chiamate con il segreto del webhook.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const API = () => process.env.TELEGRAM_API_BASE || "https://api.telegram.org", TOKEN = () => process.env.TELEGRAM_BOT_TOKEN ?? "";
const tg = (m: string, body: unknown) => fetch(`${API()}/bot${TOKEN()}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
type Up = { message?: { chat: { id: number }; from?: { first_name?: string }; text?: string; voice?: { file_id: string }; audio?: { file_id: string } }; callback_query?: { id: string; data?: string; from: { first_name?: string }; message?: { message_id: number; chat: { id: number }; text?: string } } };
const KB = { keyboard: [[{ text: "Oggi" }, { text: "Domani" }], [{ text: "Meteo" }, { text: "Aiuto" }]], resize_keyboard: true };
const say = (chat: number, r: Reply) => tg("sendMessage", r.pending
  ? { chat_id: chat, text: r.pending.items.map((i) => "→ " + i).join("\n") + "\n\n" + r.text, reply_markup: { inline_keyboard: [[{ text: "✅ Conferma", callback_data: "y:" + r.pending.id }, { text: "✖️ Annulla", callback_data: "n:" + r.pending.id }]] } }
  : { chat_id: chat, text: r.text.slice(0, 4000), reply_markup: KB });

async function handle(u: Up, org: string) {
  const chat = u.message?.chat.id ?? u.callback_query?.message?.chat.id;
  if (!chat || !adminChats().includes(String(chat))) return;
  const who = `Telegram · ${u.message?.from?.first_name ?? u.callback_query?.from.first_name ?? "staff"}`;
  try {
    if (u.callback_query) {
      const [k, id] = (u.callback_query.data ?? "").split(":");
      await tg("answerCallbackQuery", { callback_query_id: u.callback_query.id });
      await tg("editMessageReplyMarkup", { chat_id: chat, message_id: u.callback_query.message!.message_id, reply_markup: { inline_keyboard: [] } });
      return void (await say(chat, await confirm(id, k === "y", who, org)));
    }
    let text = u.message?.text ?? "";
    const v = u.message?.voice ?? u.message?.audio;
    if (v) {
      if (!process.env.GROQ_API_KEY) return void (await say(chat, { text: "Per i vocali serve GROQ_API_KEY." }));
      await tg("sendChatAction", { chat_id: chat, action: "typing" });
      const f = (await (await tg("getFile", { file_id: v.file_id })).json()) as { result?: { file_path?: string } };
      const p = f.result?.file_path;
      if (!p) throw new Error("getFile");
      text = await transcribe(await (await fetch(`${API()}/file/bot${TOKEN()}/${p}`)).arrayBuffer(), p.split("/").pop() ?? "voce.oga");
      await tg("sendMessage", { chat_id: chat, text: `🎙 «${text}»` });
    }
    const t = text.trim().toLowerCase();
    if (t === "/start" || t === "aiuto" || t === "/help") return void (await say(chat, { text: "Ciao! Scrivimi o mandami un vocale, anche in polacco.\n\nEsempi:\n• Che prenotazioni abbiamo domani?\n• Blocca il Lomac 4 dal 12 al 14 luglio, motore in officina\n• Alza il Capelli 9.60 da 12 posti a 950 in alta stagione\n• Domani maltempo, avvisa tutti\n• Metti l'avviso: domenica si parte alle 10\n\nPrima di cambiare qualcosa ti chiedo sempre conferma." }));
    if (t === "oggi") text = `prenotazioni ${todayRome()}`;
    if (t === "domani") text = `prenotazioni ${addDays(todayRome(), 1)}`;
    await say(chat, await ask(text, who, org));
  } catch (e) {
    console.error("[telegram]", e);
    await say(chat, { text: "Qualcosa non ha funzionato. Riprova tra un attimo." }).catch(() => undefined);
  }
}
export async function POST(req: Request) {
  const s = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!TOKEN() || !s) return new Response("off", { status: 503 });
  if (req.headers.get("x-telegram-bot-api-secret-token") !== s) return new Response("no", { status: 401 });
  const u = (await req.json().catch(() => null)) as Up | null, org = origin(req);
  if (u) after(() => handle(u, org));
  return new Response("ok");
}
