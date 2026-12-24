"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { addDays, season, todayRome } from "@/lib/fleet";
import { leave, useDrag } from "../drag";
import { dd, Ico, useGet } from "./kit";

export type MonthData = { units: number; days: Record<string, { n: number; pax: number; stop: number; due: number; open: boolean }> };
const next = (m: string, k: number) => { const [y, x] = m.split("-").map(Number), d = new Date(Date.UTC(y, x - 1 + k, 1)); return d.toISOString().slice(0, 7); };
/** Il mese in italiano, con lunedì per primo. La barretta dice quanto è piena la flotta. */
export function Month({ value, pick, min, max, only, start }: { value: string; pick: (d: string) => void; min?: string; max?: string; only?: boolean; start?: string }) {
  const [m, setM] = useState((value || start || todayRome()).slice(0, 7)), [dir, setDir] = useState(1), { x } = useGet<MonthData>(`/api/admin/month?m=${m}`), t = todayRome(), sw = useRef({ x: 0, y: 0 });
  const go = (k: number) => { setDir(k); setM((o) => next(o, k)); }, a = `${m}-01`, lead = (new Date(a + "T12:00:00Z").getUTCDay() + 6) % 7, n = +addDays(next(m, 1) + "-01", -1).slice(8);
  return (
    <div className="mon" onPointerDown={(e) => { sw.current = { x: e.clientX, y: e.clientY }; }} onPointerUp={(e) => { const dx = e.clientX - sw.current.x; if (Math.abs(dx) > 48 && Math.abs(e.clientY - sw.current.y) < 40) go(dx < 0 ? 1 : -1); }}>
      <header><button type="button" className="rnd" aria-label="Mese prima" onClick={() => go(-1)}><Ico n="back" /></button><b aria-live="polite">{dd(a, { month: "long", year: "numeric" })}</b><button type="button" className="rnd" aria-label="Mese dopo" onClick={() => go(1)}><Ico n="next" /></button></header>
      <div className="mon-w" aria-hidden="true">{["lun", "mar", "mer", "gio", "ven", "sab", "dom"].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="mon-d" key={m} data-dir={dir}>{Array.from({ length: lead }, (_, i) => <i key={"v" + i} />)}{Array.from({ length: n }, (_, i) => {
        const d = `${m}-${String(i + 1).padStart(2, "0")}`, q = x?.days[d], off = (min && d < min) || (max && d > max) || (only && !season(d)), k = q && x.units ? (q.n + q.stop) / x.units : 0;
        return <button key={d} type="button" disabled={Boolean(off)} aria-pressed={d === value} data-t={d === t || undefined} aria-label={`${dd(d)}${q ? `, ${q.n} ${q.n === 1 ? "uscita" : "uscite"}` : ""}`} onClick={() => { navigator.vibrate?.(6); pick(d); }}>{i + 1}<em style={{ transform: `scaleX(${Math.min(1, k)})` }} data-full={k >= 1 || undefined} /></button>;
      })}</div>
    </div>
  );
}
/** In React "close" risale fino al foglio che ci contiene: va fermato, altrimenti si chiudono tutti e due.
 * Al posto del calendario del telefono, che parla la lingua del telefono: questo è sempre in italiano. */
export function DayPick({ value, set, label, min, max, only, start, clear, children, className = "pick" }: { value: string; set: (d: string) => void; label: string; min?: string; max?: string; only?: boolean; start?: string; clear?: string; children?: React.ReactNode; className?: string }) {
  const [on, setOn] = useState(false), ref = useRef<HTMLDialogElement>(null), out = useCallback(() => leave(ref.current), []), t = todayRome();
  useEffect(() => { if (on) ref.current?.showModal(); }, [on]);
  useDrag(ref, ".grip, h2, .mon header b", out, on);
  const pick = (d: string) => { set(d); out(); }, sat = addDays(t, (6 - new Date(t + "T12:00:00Z").getUTCDay() + 7) % 7 || 7);
  const fast = ([["Oggi", t], ["Domani", addDays(t, 1)], ["Sabato", sat]] as const).filter(([, d]) => (!min || d >= min) && (!max || d <= max) && (!only || season(d)));
  return (
    <>
      <button type="button" className={className} aria-label={`${label}${value ? `: ${dd(value)}` : ""}`} aria-haspopup="dialog" onClick={() => setOn(true)}>{children ?? <><Ico n="cal" /><span>{value ? dd(value, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : clear ?? "Scegli"}</span></>}</button>
      {on && createPortal(<dialog ref={ref} className="drawer small" onClose={(e) => { e.stopPropagation(); setOn(false); }} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); out(); }} onClick={(e) => { e.stopPropagation(); if (e.target === ref.current) out(); }}>
        <div className="in"><i className="grip" /><button type="button" className="x" aria-label="Chiudi" onClick={out}><Ico n="x" /></button><h2 className="mini">{label}</h2>
          <Month value={value} pick={pick} min={min} max={max} only={only} start={start} />
          {(fast.length > 0 || (clear && value)) && <p className="chips wrapx">{fast.map(([k, d]) => <button key={k} type="button" onClick={() => pick(d)}>{k}</button>)}{clear && value && <button type="button" onClick={() => pick("")}>{clear}</button>}</p>}</div></dialog>, document.querySelector(".adm") ?? document.body)}
    </>
  );
}
