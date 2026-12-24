import type { Booking } from "./types";

/** Un blocco scaduto libera il gommone. */
export const expired = (b: Booking) => b.status === "hold" && !!b.holdUntil && Date.parse(b.holdUntil) < Date.now();
/** Ore che mancano alla partenza. La stagione (1/5–15/10) è tutta in ora legale: UTC+2. */
export const hoursLeft = (b: Booking) => (Date.parse(`${b.day}T${b.start}:00+02:00`) - Date.now()) / 36e5;
/** Regola pubblicata: gratis fino a 72 ore prima, 50% fino a 48, poi nulla. */
export const refundOf = (b: Booking) => { const h = hoursLeft(b); return Math.round(b.paid * (b.status === "weather" ? 1 : h >= 72 ? 1 : h >= 48 ? 0.5 : 0)); };
export const canCancel = (b: Booking) => ["hold", "confirmed", "weather"].includes(b.status) && !expired(b) && hoursLeft(b) > 0;
export const canMove = (b: Booking) => b.status === "confirmed" && hoursLeft(b) >= 72;
