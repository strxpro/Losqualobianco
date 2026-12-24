import "server-only";
import nodemailer from "nodemailer";
import { BOARDING_NAME, BOATS, eur } from "../fleet";
import { dict, fill, fmtDay, type Lang } from "../i18n";
import type { Booking } from "../types";
import { store } from "./store";

export const mailReady = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

/** Manda l'email se la posta è configurata; altrimenti la registra come "simulata" e si legge dal pannello. */
async function mail(b: Pick<Booking, "email" | "demo"> & { code?: string }, subject: string, body: string, shown = body) {
  let state: "sent" | "simulated" | "failed" = "simulated";
  if (mailReady() && !b.demo) {
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      const t = nodemailer.createTransport({ host: process.env.SMTP_HOST || "smtp.gmail.com", port, secure: port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
      await t.sendMail({ from: `"Lo Squalo Bianco" <${process.env.SMTP_USER}>`, to: b.email, replyTo: process.env.OWNER_EMAIL || undefined, subject, text: body });
      state = "sent";
    } catch (e) {
      console.error("[mail]", String(e));
      state = "failed";
    }
  }
  await store().addMessage({ code: b.code, channel: "email", to: b.email, subject, body: shown, state });
}
const vars = (b: Booking, origin: string) => {
  const d = dict(b.lang);
  return {
    name: b.name.split(" ")[0], boat: BOATS[b.boat].name, day: fmtDay(b.day, b.lang), start: b.start, end: b.end, place: BOARDING_NAME[b.boarding], paid: eur(b.paid, b.lang), rest: eur(b.total - b.paid, b.lang),
    lic: BOATS[b.boat].licence && !b.tour ? d.ms_lic : "", link: `${origin}/${b.lang}/viaggio/${b.code}?t=${b.token}`, alt: (b.altDays ?? []).map((x) => fmtDay(x, b.lang, { weekday: "short", day: "numeric", month: "short" })).join(", "),
  };
};
export async function notifyConfirmed(b: Booking, origin: string) { const d = dict(b.lang), v = vars(b, origin); await mail(b, fill(d.ms_conf_s, v), fill(d.ms_conf, v)); }
export async function notifyReminder(b: Booking, origin: string) { const d = dict(b.lang), v = vars(b, origin); await mail(b, fill(d.ms_rem_s, v), fill(d.ms_rem, v)); }
export async function notifyWeather(b: Booking, origin: string) { const d = dict(b.lang), v = vars(b, origin); await mail(b, fill(d.ms_wea_s, v), fill(d.ms_wea, v)); }

export async function notifyCancelled(b: Booking, origin: string) { const d = dict(b.lang), v = { ...vars(b, origin), back: eur(b.refund?.due ?? 0, b.lang) }; await mail(b, fill(d.ms_can_s, v), fill(d.ms_can, v)); }
export async function mailCode(email: string, code: string, lang: Lang) { const d = dict(lang); await mail({ email }, d.ms_code_s, fill(d.ms_code, { code }), fill(d.ms_code, { code: "••••••" })); }
export async function mailReply(email: string, text: string, lang: Lang, origin: string) { const d = dict(lang); await mail({ email }, d.ms_reply_s, fill(d.ms_reply, { text, link: `${origin}/${lang}/area` })); }

export const adminChats = () => (process.env.TELEGRAM_ADMIN_CHAT_IDS || "").split(/[\s,;]+/).filter(Boolean);
export async function notifyStaff(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_NOTIFY_CHAT_ID || adminChats()[0];
  if (!token || !chat) return store().addMessage({ channel: "telegram", to: "staff", subject: "Telegram", body: text, state: "simulated" });
  try {
    const r = await fetch(`${process.env.TELEGRAM_API_BASE || "https://api.telegram.org"}/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text }), signal: AbortSignal.timeout(8000) });
    await store().addMessage({ channel: "telegram", to: "staff", subject: "Telegram", body: text, state: r.ok ? "sent" : "failed" });
  } catch {
    await store().addMessage({ channel: "telegram", to: "staff", subject: "Telegram", body: text, state: "failed" });
  }
}
