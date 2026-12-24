import { addDays, todayRome } from "../fleet";

/** Capisce giorno e numero di persone scritti alla buona, in sei lingue. Serve quando manca la chiave AI. */
const MONTHS = ["gen|jan|sty|ene", "feb|lut|fév|fev", "mar$|marzo|march|mars$|marz|marca|mär", "apr|avr|kwi|abr", "mag|may|mai|maj", "giu|jun|juin|czer", "lug|jul|juil|lip", "ago|aug|août|aout|sier", "set|sep|wrz", "ott|oct|okt|paź|paz", "nov|lis", "dic|dec|dez|déc|gru"].map((x) => new RegExp(`^(?:${x})`));
const NOT = /^(mare|mari|marc[oó]|março|marina\w*|magari|maglia|setto|sette|settimana|mayor\w*|mais|martes|mardi|marea|gente|genial\w*|juillard|setting|decide\w*|avril\w+|septimana|lista|juntos|june?au|julia)$/;
export function findDay(q0: string): string | null {
  const q = q0.toLowerCase(), t = todayRome();
  if (/dopodomani|pojutrze|day after tomorrow|übermorgen|après-demain|pasado mañana/.test(q)) return addDays(t, 2);
  if (/domani|jutro|tomorrow|morgen|demain|mañana/.test(q)) return addDays(t, 1);
  if (/\boggi\b|dzisiaj|\bdziś|\btoday\b|heute|aujourd|\bhoy\b/.test(q)) return t;
  const iso = q.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  const near = (m: number, d: number) => { if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null; const s = (y: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, y = +t.slice(0, 4); return s(y) >= t ? s(y) : s(y + 1); };
  const n = q.match(/\b(\d{1,2})[/.](\d{1,2})\b/);
  if (n && +n[2] >= 1 && +n[2] <= 12) return near(+n[2], +n[1]);
  const w = q.split(/[^\p{L}\d]+/u).filter(Boolean);
  for (let i = 0; i < w.length; i++) {
    const m = MONTHS.findIndex((r) => r.test(w[i]) && !NOT.test(w[i]));
    if (m < 0) continue;
    for (const k of [i - 1, i - 2, i + 1]) { const d = parseInt(w[k] ?? "", 10); if (d >= 1 && d <= 31) return near(m + 1, d); }
  }
  return null;
}
/** "Quanto costa a luglio?": il mese senza il giorno, come AAAA-MM. */
export function findMonth(q: string): string | null {
  const m = q.toLowerCase().split(/[^\p{L}\d]+/u).filter((x) => x.length > 3 || x === "mai" || x === "maj" || x === "may").map((x) => (NOT.test(x) ? -1 : MONTHS.findIndex((r) => r.test(x)))).find((i) => i >= 0);
  if (m === undefined) return null;
  const t = todayRome(), s = String(m + 1).padStart(2, "0"), y = +t.slice(0, 4);
  return `${s >= t.slice(5, 7) ? y : y + 1}-${s}`;
}
export function findPax(q0: string): number | null {
  const q = q0.toLowerCase();
  const m = q.match(/(\d{1,2})\s*(?:person|people|pers\b|osob|osób|os\.|adult|pax|amici|friends|freunde|amis|amigos|znajomych|posti|seats|miejsc)/) ?? q.match(/(?:siamo in|siamo|in|for|für|pour|para|dla|we are|wir sind|somos|nous sommes|jesteśmy w|nas)\s+(\d{1,2})\b(?!\s*(?:[/.]|[a-zżźćńółęąśàèéùûôüäö]*(?:lug|ago|giu|set|mag|jul|aug|jun|sep|may|mai|juil|août|juin|lip|sier|czer|wrz|maj)))/);
  const n = m ? +m[1] : null;
  return n && n >= 1 && n <= 30 ? n : null;
}
