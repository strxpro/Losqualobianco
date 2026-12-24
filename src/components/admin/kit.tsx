import { useCallback, useEffect, useRef, useState } from "react";
import { dict, fmtDay } from "@/lib/i18n";
import type { Booking, Crew, LogEntry, Message, Settings, Thread, Unit } from "@/lib/types";

export type B = Omit<Booking, "token" | "crew"> & { crew?: Omit<Crew, "token">[] };
export type Sea = { day: string; wind: number; gust: number; dir: number; wave: number | null; v: "go" | "maybe" | "no" };
export type Refund = { code: string; name: string; day: string; phone: string; due: number };
export type State = { fresh: { reviews: number; sun: number }; from: string; settings: Settings; units: Unit[]; bookings: B[]; messages: Message[]; log: LogEntry[]; threads: Thread[]; refunds: Refund[]; sea: Sea[] | null; storage: string; env: Record<"ai" | "telegram" | "mail" | "db", boolean> };
export type Act = (b: object, done: string) => Promise<Record<string, unknown> | null>;
export const IT = dict("it");
export const SEA = { low: ["Bassa", "maggio, 21/9–15/10"], mid: ["Media", "giugno–9/7, 1–20/9"], high: ["Alta", "10/7–31/8"] } as const;
export const ST: Record<string, string> = { hold: "in attesa di acconto", confirmed: "confermata", weather: "attesa cliente (meteo)", out: "in mare", done: "rientrata", block: "bloccato", cancelled: "annullata" };
export const LING: Record<string, string> = { it: "italiano", en: "inglese", de: "tedesco", fr: "francese", es: "spagnolo", pl: "polacco" };
export const VERDICT = { go: "si esce", maybe: "da valutare", no: "sconsigliato" } as const;
export const dd = (d: string, o?: Intl.DateTimeFormatOptions) => fmtDay(d, "it", o);
export const who = (t: Pick<Thread, "name" | "email">) => t.name ?? t.email ?? "Visitatore";
export const ago = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 6e4)); return m < 1 ? "ora" : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : new Date(iso).toLocaleDateString("it", { day: "numeric", month: "short" }); };
/** Con la tastiera aperta il foglio segue la parte di schermo ancora visibile (iOS non lo fa da solo). */
export function useScreen(on: boolean) {
  useEffect(() => {
    const v = visualViewport, r = document.documentElement;
    if (!on || !v) return;
    const f = () => { r.style.setProperty("--vh", `${v.height}px`); r.style.setProperty("--kb", `${Math.max(0, innerHeight - v.height - v.offsetTop)}px`); }, small = innerWidth < 900;
    f(); v.addEventListener("resize", f); v.addEventListener("scroll", f); if (small) r.classList.add("lock");
    return () => { v.removeEventListener("resize", f); v.removeEventListener("scroll", f); r.classList.remove("lock"); r.style.removeProperty("--vh"); r.style.removeProperty("--kb"); };
  }, [on]);
}
const P = {
  day: "M4 13a8 8 0 1 1 16 0M2 17h20M6 21h12M12 2v1.500M3.500 6l1 1M20.500 6l-1 1", msg: "M4 5h16v11H9.500L5 20v-4H4z", cal: "M4 6h16v14H4zM4 10.500h16M8.500 3v4M15.500 3v4M9 14.500h2M13.500 14.500h2", more: "M4 7h16M4 12h16M4 17h10", wind: "M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7", euro: "M18 6.500A7 7 0 1 0 18 17.500M4 10.500h9M4 13.500h8", site: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18", link: "M9.500 14.500l5-5M8 11l-2.500 2.500a3.500 3.500 0 0 0 5 5L13 16M16 13l2.500-2.500a3.500 3.500 0 0 0-5-5L11 8", out: "M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9", x: "M6 6l12 12M18 6L6 18", back: "M20 12H5M11 6l-6 6 6 6", next: "M4 12h15M13 6l6 6-6 6", up: "M12 19V5M5.500 11.500L12 5l6.500 6.500", tel: "M6 3h4l1.500 5-2.500 1.500a12 12 0 0 0 5.500 5.500L16 12.500l5 1.500v4a2.500 2.500 0 0 1-2.500 2.500A15.500 15.500 0 0 1 3.500 5.500 2.500 2.500 0 0 1 6 3z", mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3", chev: "M9 5l7 7-7 7", ok: "M5 12.500l4.600 4.600L19 7.400", pen: "M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4",
  home: "M3.500 11L12 4l8.500 7M6 9.500V20h12V9.500M10 20v-5.500h4V20", stat: "M4 20V11M10 20V4M16 20v-7M22 20H2", people: "M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c0-3.600 2.900-5.500 6.500-5.500s6.500 1.900 6.500 5.500M16 11a3 3 0 1 0-1.500-5.600M17.500 14.300c2.400.500 4 2.200 4 4.700", tag: "M4 7h16v3.500a1.800 1.800 0 0 0 0 3.500V17.500H4V14a1.800 1.800 0 0 0 0-3.500zM9.500 14.500l5-5M9.700 9.700h.01M14.300 14.300h.01", star: "M12 3.600l2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.800l5.900-.800z", sun: "M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M19 5l-1.400 1.400M6.400 17.600L5 19", plus: "M12 5v14M5 12h14", minus: "M5 12h14", find: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20.500 20.500", copy: "M8 8h12v12H8zM16 8V4H4v12h4", send: "M4 12l16-8-5 16-3.500-6.500z", down: "M12 4v11M6.500 10L12 15.500 17.500 10M5 20h14", trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", stop: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.700 5.700l12.600 12.600", mail: "M3 6h18v12H3zM3.500 6.500L12 13l8.500-6.500",
};
export const Ico = ({ n }: { n: keyof typeof P }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={P[n]} /></svg>;

/** Legge una pagina del pannello e la rilegge quando serve. */
export function useGet<T>(url: string) {
  const [x, setX] = useState<{ url: string; data: T } | null>(null), [bad, setBad] = useState(false), n = useRef(0);
  const load = useCallback(async () => { const i = ++n.current; try { const r = await fetch(url); if (r.status === 401) return location.reload(); if (!r.ok) throw new Error(); const data = (await r.json()) as T; if (i === n.current) { setX({ url, data }); setBad(false); } } catch { if (i === n.current) setBad(true); } }, [url]);
  useEffect(() => { void load(); }, [load]);
  return { x: x?.data ?? null, old: x !== null && x.url !== url, bad, load, set: (data: T) => { n.current++; setX({ url, data }); } };
}
export const Wait = ({ bad }: { bad: boolean }) => <div className="card empty"><p>{bad ? "Dati non raggiungibili. Riprova tra poco." : "Carico…"}</p></div>;
/** Scarica una tabella come file .csv leggibile da Excel italiano. */
export function csv(name: string, rows: (string | number)[][]) {
  const q = (v: string | number) => { const t = String(v), k = /^[=+\-@\t\r]/.test(t) && typeof v !== "number" ? "'" + t : t; return `"${k.replace(/"/g, '""')}"`; };
  const a = document.createElement("a"), u = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(q).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
export async function copy(t: string) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
export const Seg = <T extends string>({ v, set, L, label }: { v: T; set: (x: T) => void; L: readonly (readonly [T, string])[]; label: string }) => (
  <div className="seg" role="group" aria-label={label} style={{ "--n": L.length, "--i": Math.max(0, L.findIndex((x) => x[0] === v)) } as React.CSSProperties}>{L.map(([k, t]) => <button key={k} type="button" aria-pressed={k === v} onClick={() => { navigator.vibrate?.(6); set(k); }}>{t}</button>)}</div>
);
export const Step = ({ v, set, min, max, label }: { v: number; set: (n: number) => void; min: number; max: number; label: string }) => <div className="stepr" role="group" aria-label={label}><button type="button" aria-label={`${label}: meno`} disabled={v <= min} onClick={() => set(v - 1)}><Ico n="minus" /></button><b key={v} aria-live="polite">{v}</b><button type="button" aria-label={`${label}: più`} disabled={v >= max} onClick={() => set(v + 1)}><Ico n="plus" /></button></div>;
