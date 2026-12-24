import "server-only";
import { isLang, type Lang } from "../i18n";
import type { Review } from "../types";
import { notifyStaff } from "./notify";
import { store, uid } from "./store";
import { Bad } from "./service";
import type { Booking } from "../types";

const clean = (x: unknown, n: number) => (typeof x === "string" ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").trim().slice(0, n) : "");
/** La foto arriva già rimpicciolita dal telefono. Si accettano solo vere immagini JPEG o WebP, massimo 600 KB. */
function photo(x: unknown): Buffer | null {
  if (typeof x !== "string" || !x) return null;
  const m = x.match(/^data:image\/(jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[2].length > 820_000) throw new Bad("photo");
  const b = Buffer.from(m[2], "base64"), jpg = b[0] === 0xff && b[1] === 0xd8, webp = b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP";
  if (!jpg && !webp) throw new Bad("photo");
  return b;
}
export type PubReview = Pick<Review, "id" | "name" | "stars" | "text" | "photo" | "reply" | "at"> & { real: boolean };
export const shown = async (): Promise<PubReview[]> => (await store().docs<Review>("review", 200)).filter((r) => r.state === "on").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 24).map((r) => ({ id: r.id, name: r.name, stars: r.stars, text: r.text, photo: r.photo, reply: r.reply, at: r.at, real: Boolean(r.code) }));

/** Un commento nuovo aspetta sempre l'ok della squadra. Con una prenotazione vera alle spalle porta il segno "uscita confermata". */
export async function addReview(x: Record<string, unknown>, b: Booking | null): Promise<void> {
  const stars = Math.round(Number(x.stars)), text = clean(x.text, 700), name = clean(x.name, 40) || (b?.name.split(" ")[0] ?? "");
  const bad = [...(stars >= 1 && stars <= 5 ? [] : ["stars"]), ...(name.length > 1 ? [] : ["name"]), ...(text.length > 4 ? [] : ["text"])];
  if (bad.length) throw new Bad("fields", bad);
  const st = store(), img = photo(x.photo), id = uid(8);
  if (img) await st.putDoc("photo", id, { type: img[0] === 0xff ? "image/jpeg" : "image/webp", b64: img.toString("base64") });
  const lang: Lang = isLang(String(x.lang)) ? (x.lang as Lang) : "it";
  await st.putDoc("review", id, { id, at: new Date().toISOString(), name, stars, text, lang, photo: img ? `/api/photo/${id}` : undefined, code: b?.code, state: "new" } satisfies Review);
  if (b) await st.update({ ...b, reviewed: true });
  await st.addLog("cliente", `Nuovo commento di ${name}: ${stars} stelle`);
  await notifyStaff(`⭐ Nuovo commento di ${name} (${stars}/5)\n«${text.slice(0, 200)}»\nPer pubblicarlo: pannello, Commenti`);
}
