"use client";
import { useEffect, useId, useRef, useState } from "react";
import { addDays } from "@/lib/fleet";
import { dd, Ico } from "./kit";

export const nf = (n: number) => n.toLocaleString("it", { useGrouping: true });
/** Il numero sale (o scende) fino al nuovo valore. */
export function Num({ to, f = nf }: { to: number; f?: (n: number) => string }) {
  const el = useRef<HTMLElement>(null), from = useRef(0);
  useEffect(() => {
    const a = from.current, t0 = performance.now(), e = el.current; if (!e) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || a === to) { e.textContent = f(to); from.current = to; return; }
    let r = 0; const go = () => { const k = Math.min(1, (performance.now() - t0) / 900), v = Math.round(a + (to - a) * (1 - (1 - k) ** 4)); e.textContent = f(v); from.current = v; if (k < 1) r = requestAnimationFrame(go); };
    r = requestAnimationFrame(go); return () => cancelAnimationFrame(r);
  }, [to, f]);
  return <b ref={el}>{f(0)}</b>;
}
/** Confronto con il periodo prima. Senza un "prima" non si inventa nessuna percentuale. */
export function Delta({ a, b }: { a: number; b: number }) {
  if (!b) return null;
  const p = Math.round(((a - b) / b) * 100);
  if (p > 400) return null; // il periodo prima era quasi vuoto: la percentuale non direbbe nulla
  return <span className="dl" data-v={p > 0 ? "up" : p < 0 ? "dn" : undefined}><svg viewBox="0 0 12 12" aria-hidden="true"><path d={p < 0 ? "M6 10L1.500 3h9z" : p > 0 ? "M6 2l4.500 7h-9z" : "M1 5h10v2H1z"} /></svg>{p > 0 ? "+" : ""}{p}%</span>;
}
/** Oltre tre mesi si raggruppa per settimana, così il grafico resta leggibile. */
const pack = (days: string[], v: number[]) => { if (days.length <= 92) return days.map((d, i) => ({ d, v: v[i], w: false })); const o: { d: string; v: number; w: boolean }[] = []; for (let i = days.length; i > 0; i -= 7) { const a = Math.max(0, i - 7); o.unshift({ d: days[a], v: v.slice(a, i).reduce((x, y) => x + y, 0), w: true }); } return o; };
/** Il primo numero "tondo" sopra il massimo: 1, 2, 2,5, 5 volte una potenza di dieci. */
const round = (m: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, m))); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((k) => k >= m) ?? m; };
/** Curva morbida che passa da ogni punto senza mai scendere sotto o salire sopra i valori veri. */
function curve(P: [number, number][]) {
  const n = P.length; if (n < 2) return ""; const dx = P.slice(1).map((p, i) => p[0] - P[i][0]), m = P.slice(1).map((p, i) => (p[1] - P[i][1]) / dx[i]);
  const t = P.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i])));
  return `M${P[0][0].toFixed(2)} ${P[0][1].toFixed(2)}` + P.slice(1).map((p, i) => `C${(P[i][0] + dx[i] / 3).toFixed(2)} ${(P[i][1] + (t[i] * dx[i]) / 3).toFixed(2)} ${(p[0] - dx[i] / 3).toFixed(2)} ${(p[1] - (t[i + 1] * dx[i]) / 3).toFixed(2)} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("");
}
/** Nel tempo: linea per le visite, colonne per i soldi (ogni giorno è una somma a sé). Si scorre col dito per leggere. */
export function Trend({ days, v, f = nf, unit, small, bars }: { days: string[]; v: number[]; f?: (n: number) => string; unit: string; small?: boolean; bars?: boolean }) {
  const P = pack(days, v), n = P.length, top = Math.max(1, ...P.map((p) => p.v)), max = small ? top * 1.05 : round(top), [i, setI] = useState<number | null>(null), id = useId();
  const X = (k: number) => (bars ? ((k + 0.5) / n) * 100 : n < 2 ? 50 : (k / (n - 1)) * 100), Y = (x: number) => 100 - (x / max) * 100, at = i === null ? null : P[i];
  const say = (p: { d: string; w: boolean }) => (p.w ? `${dd(p.d, { day: "numeric", month: "short" })} – ${dd(addDays(p.d, 6), { day: "numeric", month: "short" })}` : dd(p.d, { weekday: "short", day: "numeric", month: "short" }));
  const move = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(), q = (e.clientX - r.left) / r.width, k = Math.max(0, Math.min(n - 1, bars ? Math.floor(q * n) : Math.round(q * (n - 1)))); if (k !== i) { if (e.pointerType === "touch") navigator.vibrate?.(4); setI(k); } };
  const L = curve(P.map((p, k) => [X(k), Y(p.v)])), key = `${n}-${days[0]}-${bars ? 1 : 0}`;
  const plot = bars
    ? <div key={key} className="tr-c" data-at={i ?? undefined}>{P.map((p, k) => <i key={p.d} data-on={k === i || undefined}><em style={{ height: `${(p.v / max) * 100}%`, animationDelay: `${Math.round((k / n) * 320)}ms` }} /></i>)}</div>
    : <svg key={key} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1d4a80" stopOpacity="0.34" /><stop offset="1" stopColor="#1d4a80" stopOpacity="0.02" /></linearGradient></defs><path fill={`url(#${id})`} d={`${L}L100 100L0 100Z`} /><path className="tr-l" d={L} /></svg>;
  if (small) return <div className="trend mini" aria-hidden="true">{plot}{!bars && n > 0 && <b className="tr-e" style={{ top: `${Y(P[n - 1].v)}%` }} />}</div>;
  const tick = [0, 1, 2, 3].map((k) => Math.round((k * (n - 1)) / 3));
  return (
    <figure className="trend">
      <div className="tr-b" role="img" aria-label={`${unit}: da ${say(P[0])} a ${say(P[n - 1])}, massimo ${f(top)}`} onPointerMove={move} onPointerDown={move} onPointerUp={(e) => e.pointerType === "touch" && setTimeout(() => setI(null), 1600)} onPointerLeave={(e) => e.pointerType === "mouse" && setI(null)}>
        {[1, 0.5].map((k) => <i key={k} className="tr-m" style={{ top: `${(1 - k) * 100}%` }}><span>{f(Math.round(max * k))}</span></i>)}
        {plot}
        {!bars && !at && <b className="tr-e" style={{ top: `${Y(P[n - 1].v)}%` }} />}
        {at && i !== null && <>{!bars && <><i className="tr-x" style={{ left: `${X(i)}%` }} /><i className="tr-p" style={{ left: `${X(i)}%`, top: `${Y(at.v)}%` }} /></>}<p className="tr-t" style={{ left: `${Math.max(20, Math.min(80, X(i)))}%` }}><b>{f(at.v)}</b><span>{say(at)}</span></p></>}
      </div>
      <figcaption>{tick.map((k) => <span key={k}>{dd(P[k].d, { day: "numeric", month: "short" })}</span>)}</figcaption>
      <details><summary>Numeri uno per uno</summary><table><tbody>{[...P].reverse().map((p) => <tr key={p.d}><th scope="row">{say(p)}</th><td>{f(p.v)}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
/** Barre orizzontali, una tinta sola: nome, barra, numero scritto. */
export function Bars({ L, f = nf, of }: { L: { k: string; v: number }[]; f?: (n: number) => string; of?: "first" }) {
  const max = Math.max(1, ...L.map((x) => x.v)), sum = L.reduce((a, b) => a + b.v, 0);
  if (!sum) return <p className="none">Ancora nessun dato.</p>;
  return <ul className="hb">{L.map((x, i) => <li key={x.k}><span>{x.k}</span><b>{f(x.v)}{of === "first" ? i > 0 && L[0].v > 0 && <small>{Math.round((x.v / L[0].v) * 1000) / 10}%</small> : null}</b><i><em style={{ transform: `scaleX(${x.v / max})`, animationDelay: `${i * 60}ms` }} /></i></li>)}</ul>;
}
export function Ring({ p }: { p: number }) {
  return <svg className="donut" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25" pathLength={100} /><circle className="v" cx="30" cy="30" r="25" pathLength={100} strokeDasharray={`${Math.min(100, p)} 100`} /></svg>;
}
export const Demo = () => <p className="demo-n"><Ico n="stat" />Numeri inventati per la demo</p>;
