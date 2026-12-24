"use client";
import { useEffect, useRef, useState } from "react";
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
/** Oltre tre mesi si raggruppa per settimana, così la linea resta leggibile. */
const pack = (days: string[], v: number[]) => { if (days.length <= 92) return days.map((d, i) => ({ d, v: v[i], w: false })); const o: { d: string; v: number; w: boolean }[] = []; for (let i = days.length; i > 0; i -= 7) { const a = Math.max(0, i - 7); o.unshift({ d: days[a], v: v.slice(a, i).reduce((x, y) => x + y, 0), w: true }); } return o; };
/** Una linea sola, un asse solo. Si scorre col dito per leggere ogni giorno. */
export function Trend({ days, v, f = nf, unit, small }: { days: string[]; v: number[]; f?: (n: number) => string; unit: string; small?: boolean }) {
  const P = pack(days, v), max = Math.max(1, ...P.map((p) => p.v)), n = P.length, [i, setI] = useState<number | null>(null), X = (k: number) => (n < 2 ? 50 : (k / (n - 1)) * 100), Y = (x: number) => 96 - (x / max) * 88;
  const line = P.map((p, k) => `${k ? "L" : "M"}${X(k).toFixed(2)} ${Y(p.v).toFixed(2)}`).join(""), at = i === null ? null : P[i];
  const say = (p: { d: string; w: boolean }) => (p.w ? `${dd(p.d, { day: "numeric", month: "short" })} – ${dd(addDays(p.d, 6), { day: "numeric", month: "short" })}` : dd(p.d, { weekday: "short", day: "numeric", month: "short" }));
  const move = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))))); };
  const svg = <svg key={`${n}-${days[0]}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path className="tr-a" d={`${line}L100 100L0 100Z`} /><path className="tr-l" d={line} /></svg>;
  if (small) return <div className="trend mini" aria-hidden="true">{svg}</div>;
  return (
    <figure className="trend">
      <div className="tr-b" role="img" aria-label={`${unit}: da ${say(P[0])} a ${say(P[n - 1])}, massimo ${f(max)}`} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setI(null)}>
        <i className="tr-m"><span>{f(max)}</span></i>{svg}
        {at && i !== null && <><i className="tr-x" style={{ left: `${X(i)}%` }} /><i className="tr-p" style={{ left: `${X(i)}%`, top: `${Y(at.v)}%` }} /><p className="tr-t" style={{ left: `${Math.max(16, Math.min(84, X(i)))}%` }}><b>{f(at.v)}</b> {say(at)}</p></>}
      </div>
      <figcaption><span>{dd(P[0].d, { day: "numeric", month: "short" })}</span><span>{dd(days[days.length - 1], { day: "numeric", month: "short" })}</span></figcaption>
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
