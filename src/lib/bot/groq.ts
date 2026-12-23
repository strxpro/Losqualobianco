import "server-only";

/**
 * Darmowe AI dla bota — kilku dostawców i modeli w ŁAŃCUCHU ZASTĘPSTW.
 * Gdy model nie da rady (limit darmowego planu 429, awaria 5xx, błąd 400,
 * brak sieci) — od razu wchodzi następny z listy. Gdy wszystkie są chwilowo
 * pełne, czekamy tyle, ile każe dostawca (max 15 s) i próbujemy jeszcze raz.
 *
 *  TEKST + narzędzia:  Groq gpt-oss-120b → Gemini Flash* → Groq Qwen 3.8 → Groq gpt-oss-20b
 *  GŁOS:               Groq Whisper large-v3 (najdokładniejszy) → Whisper large-v3-turbo
 *
 *  * Gemini włącza się samo, gdy w env jest GEMINI_API_KEY (darmowy klucz
 *    z aistudio.google.com). Bez niego bot działa na samym Groq (GROQ_API_KEY).
 *  Modele można podmienić zmiennymi GROQ_TEXT_MODEL / GROQ_VISION_MODEL /
 *  GEMINI_MODEL, gdy dostawca wycofa któryś — bez zmiany kodu.
 */

const GROQ = process.env.GROQ_API_BASE || "https://api.groq.com/openai/v1";
const GEMINI = "https://generativelanguage.googleapis.com/v1beta/openai";

export type ChatPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type ChatMsg =
  | { role: "system"; content: string }
  | { role: "user"; content: string | ChatPart[] }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ToolDef = {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
};

type Engine = { base: string; key: string; model: string };

const groq = (model: string): Engine | null =>
  process.env.GROQ_API_KEY ? { base: GROQ, key: process.env.GROQ_API_KEY, model } : null;
const gemini = (): Engine | null =>
  process.env.GEMINI_API_KEY
    ? { base: GEMINI, key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || "gemini-2.5-flash" }
    : null;

function chain(kind: "text" | "vision"): Engine[] {
  const list =
    kind === "vision"
      ? [gemini(), groq(process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b")]
      : [
          groq(process.env.GROQ_TEXT_MODEL || "openai/gpt-oss-120b"),
          gemini(),
          groq("qwen/qwen3.8-27b"),
          groq("openai/gpt-oss-20b"),
        ];
  return list.filter((e): e is Engine => e !== null);
}

export function aiConfigured() {
  return Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY);
}
/** @deprecated nazwa zostawiona dla zgodności */
export const groqConfigured = aiConfigured;

export async function chat(opts: {
  kind?: "text" | "vision";
  messages: ChatMsg[];
  tools?: ToolDef[];
  temperature?: number;
  maxTokens?: number;
}): Promise<{ content: string | null; tool_calls?: ToolCall[]; model: string }> {
  const engines = chain(opts.kind ?? "text");
  if (!engines.length) throw new Error("ai: brak GROQ_API_KEY / GEMINI_API_KEY");

  let lastErr = "";
  for (let round = 0; round < 2; round++) {
    let waitS = 0;
    for (const e of engines) {
      const body: Record<string, unknown> = {
        model: e.model,
        messages: opts.messages,
        temperature: opts.temperature ?? 0.2,
        max_tokens: opts.maxTokens ?? 1500,
      };
      if (opts.tools?.length) {
        body.tools = opts.tools;
        body.tool_choice = "auto";
      }
      // modele „myślące": rozumowanie zostaje u dostawcy, do Telegrama idzie sama odpowiedź
      if (e.model.startsWith("qwen/")) body.reasoning_format = "hidden";
      if (e.model.startsWith("openai/gpt-oss")) {
        body.include_reasoning = false;
        body.reasoning_effort = "low";
      }
      try {
        const r = await fetch(`${e.base}/chat/completions`, {
          method: "POST",
          headers: { authorization: `Bearer ${e.key}`, "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(45_000),
        });
        if (r.ok) {
          const j = (await r.json()) as { choices?: { message?: { content: string | null; tool_calls?: ToolCall[] } }[] };
          const m = j.choices?.[0]?.message;
          if (m && (m.content || m.tool_calls?.length)) return { ...m, model: e.model };
          lastErr = `${e.model}: pusta odpowiedź`;
          continue;
        }
        lastErr = `${e.model} ${r.status} ${(await r.text()).slice(0, 200)}`;
        if (r.status === 429) {
          const ra = Number(r.headers.get("retry-after"));
          waitS = Math.max(waitS, Number.isFinite(ra) && ra > 0 ? ra : 3);
        }
      } catch (err) {
        lastErr = `${e.model}: ${String(err)}`;
      }
      console.warn("[ai] zastępstwo —", lastErr);
    }
    if (round === 0 && waitS) await new Promise((res) => setTimeout(res, Math.min(waitS, 15) * 1000));
    else if (round === 0) break;
  }
  throw new Error(`ai: ${lastErr}`);
}

/** Głosówka z Telegrama → tekst (Whisper na Groq, z zastępstwem). */
export async function transcribe(bytes: ArrayBuffer, filename: string): Promise<string> {
  if (!process.env.GROQ_API_KEY) return "";
  let last = "";
  for (const model of ["whisper-large-v3", "whisper-large-v3-turbo"]) {
    const form = new FormData();
    // Telegram zapisuje głosówki jako „.oga" — Whisper tego rozszerzenia NIE
    // przyjmuje (400) i bot odpowiadał „nie zrozumiałem". To ten sam Opus/OGG,
    // więc wysyłamy go jako .ogg z właściwym typem.
    const name = filename.replace(/\.oga$/i, ".ogg");
    const type = /\.ogg$/i.test(name) ? "audio/ogg" : /\.mp3$/i.test(name) ? "audio/mpeg" : /\.(m4a|mp4)$/i.test(name) ? "audio/mp4" : /\.webm$/i.test(name) ? "audio/webm" : "application/octet-stream";
    form.append("file", new Blob([bytes], { type }), name);
    form.append("model", model);
    form.append("response_format", "json");
    form.append("prompt", "Lo Squalo Bianco, noleggio gommoni, Conca Verde. Lomac, Capelli, WaveRunner, skipper, acconto, bassa media alta stagione, maltempo, blocca, sblocca, sposta, prezzo, euro.");
    try {
      const r = await fetch(`${GROQ}/audio/transcriptions`, {
        method: "POST",
        headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: form,
        signal: AbortSignal.timeout(40_000),
      });
      if (r.ok) {
        const t = ((await r.json()) as { text?: string }).text?.trim() ?? "";
        if (t) return t;
      }
      last = `${model} ${r.status} ${(await r.text()).slice(0, 160)}`;
      console.warn("[ai] whisper —", last);
    } catch (e) {
      last = `${model} ${String(e)}`;
    }
  }
  throw new Error(`whisper: ${last}`);
}
