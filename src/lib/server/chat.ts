import "server-only";
import type { Lang } from "../i18n";
import type { Booking, ChatCard, ChatLine, Thread } from "../types";
import { mailReply, notifyStaff } from "./notify";
import { store, uid } from "./store";

/** Chi scrive: email verificata, oppure una prenotazione aperta dal suo link, oppure un visitatore. */
export type Who = { email: string | null; visitor: string | null; booking: Booking | null; lang: Lang };
export const threadId = (w: Who) => (w.email ? `m:${w.email}` : w.booking ? `b:${w.booking.code}` : w.visitor ? `v:${w.visitor}` : null);

export async function threadOf(w: Who, create = false): Promise<Thread | null> {
  const id = threadId(w), st = store();
  if (!id) return null;
  const t = await st.thread(id);
  if (t || !create) return t;
  const now = new Date().toISOString(), b = w.booking ?? (w.email ? (await st.bookingsOf(w.email)).at(-1) : null);
  return { id, email: w.email ?? w.booking?.email, name: b?.name, code: b?.code, lang: w.lang, mode: "ai", staffUnread: 0, guestUnread: 0, createdAt: now, updatedAt: now, last: "", lastFrom: "guest" };
}
export async function say(t: Thread, from: ChatLine["from"], text: string, cards?: ChatCard[]): Promise<ChatLine> {
  const l: ChatLine = { id: uid(9), thread: t.id, at: new Date().toISOString(), from, text: text.slice(0, 2000), ...(cards?.length ? { cards } : {}) };
  await store().addLine(l);
  Object.assign(t, { updatedAt: l.at, last: l.text.slice(0, 140), lastFrom: from });
  if (from === "guest" && t.mode === "staff") t.staffUnread++;
  if (from === "staff") { t.guestUnread++; t.staffUnread = 0; }
  await store().saveThread(t);
  return l;
}
/** Passa la conversazione alla squadra: da qui in poi l'assistente tace. */
export async function toStaff(t: Thread) {
  if (t.mode === "staff") return;
  t.mode = "staff"; t.staffUnread++; t.updatedAt = new Date().toISOString();
  await store().saveThread(t);
  await notifyStaff(`💬 ${t.name ?? t.email ?? "Un visitatore"} vuole parlare con voi${t.code ? ` (${t.code})` : ""}:\n«${t.last}»\nRispondi dal pannello, sezione Messaggi.`);
}
export async function staffReply(id: string, text: string, origin: string, who: string): Promise<Thread | null> {
  const t = await store().thread(id);
  if (!t || !text.trim()) return null;
  t.mode = "staff";
  await say(t, "staff", text.trim());
  await store().addLog(who, `Risposta a ${t.name ?? t.email ?? "visitatore"}: ${text.trim().slice(0, 80)}`);
  if (t.email) await mailReply(t.email, text.trim(), t.lang, origin);
  return t;
}
/** Dopo la verifica dell'email le chat aperte da visitatore o dal link di una prenotazione continuano sotto quell'indirizzo. */
export async function adopt(visitor: string | null, email: string, lang: Lang) {
  const st = store(), from = [...(visitor ? [`v:${visitor}`] : []), ...(await st.bookingsOf(email)).map((b) => `b:${b.code}`)];
  for (const id of from) {
    const a = await st.thread(id);
    if (!a) continue;
    const to = (await threadOf({ email, visitor, booking: null, lang }, true))!, newer = a.updatedAt > to.updatedAt || !to.last;
    Object.assign(to, { mode: to.mode === "staff" || a.mode === "staff" ? "staff" : "ai", staffUnread: to.staffUnread + a.staffUnread, code: to.code ?? a.code, name: to.name ?? a.name, ...(newer ? { updatedAt: a.updatedAt, last: a.last, lastFrom: a.lastFrom } : {}) });
    await st.saveThread(to);
    await st.mergeThread(id, to.id);
  }
}
