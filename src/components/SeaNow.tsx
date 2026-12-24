"use client";
import { useEffect, useRef, useState } from "react";
import { season, todayRome } from "@/lib/fleet";
import { fill, fmtDay, type Dict, type Lang } from "@/lib/i18n";
import type { Now } from "@/lib/server/weather";
import { Tx } from "./Tx";
import { Go } from "./Wave";

type Day = { day: string; wind: number; wave: number | null; v: "go" | "maybe" | "no" };
type Data = { now: (Now & { v: Day["v"] | null }) | null; days: Day[] | null; sample?: boolean };
/** Il numero sale fino al valore quando la sezione entra in vista. */
function Up({ to, on, dec = 0, lang }: { to: number; on: boolean; dec?: number; lang: Lang }) {
  const [v, setV] = useState(0);
  useEffect(() => { if (!on) return; const t0 = performance.now(); let r = 0; const f = () => { const k = Math.min(1, (performance.now() - t0) / 1300); setV(to * (1 - (1 - k) ** 4)); if (k < 1) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [to, on]);
  return <>{v.toLocaleString(lang, { minimumFractionDigits: dec, maximumFractionDigits: dec })}</>;
}
const W1 = "M0 40C60 40 90 12 150 12S240 40 300 40 390 12 450 12 540 40 600 40 690 12 750 12 840 40 900 40 990 12 1050 12 1140 40 1200 40V200H0Z";
/**
 * Il mare davanti a Conca Verde, adesso: le onde sono alte quanto quelle vere, l'acqua ha il colore della sua temperatura,
 * la freccia segue il vento. Dati veri di Open-Meteo; se mancano, la sezione lo dice.
 */
export function SeaNow({ lang, d }: { lang: Lang; d: Dict }) {
  const [x, setX] = useState<Data | null>(null), [on, setOn] = useState(false), box = useRef<HTMLElement>(null);
  useEffect(() => { let ok = true; const f = async () => { try { const r = await fetch("/api/weather"); if (ok && r.ok) setX(await r.json()); else if (ok) setX({ now: null, days: null }); } catch { if (ok) setX((o) => o ?? { now: null, days: null }); } }; void f(); const i = setInterval(() => { if (!document.hidden) void f(); }, 15 * 60_000); return () => { ok = false; clearInterval(i); }; }, []);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.3 }); if (box.current) io.observe(box.current); return () => io.disconnect(); }, []);
  const n = x?.now, wave = n?.wave ?? 0.4, night = n ? !n.day : false, full = n?.v ? d[`sn_${n.v}`] : "", say = season(todayRome()) ? full : full.split(". ")[0].replace(/\.?$/, full ? "." : ""); // fuori stagione si dice com'è il mare, non "si esce"
  const amp = Math.min(1.9, 0.35 + wave * 0.85), hue = n?.water == null ? 0.5 : Math.min(1, Math.max(0, (n.water - 12) / 14));
  return (
    <section id="mare" ref={box} className="sn" data-zone="paper" data-night={night || undefined} data-in={on || undefined} data-off={(x && !n) || undefined}>
      <div className="sn-b" style={{ "--amp": amp, "--cald": hue, "--dir": `${(n?.dir ?? 300) + 180}deg` } as React.CSSProperties}>
        <div className="sn-sky" data-sky={n?.sky ?? "sun"} aria-hidden="true"><i className="sol" /><i className="cl c1" /><i className="cl c2" />{(n?.sky === "rain" || n?.sky === "storm") && <i className="rain" />}</div>
        <div className="sn-w" aria-hidden="true">{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 1200 200" preserveAspectRatio="none"><path d={W1} /></svg>)}<b className="sn-fin"><svg viewBox="0 0 40 34"><path d="M2 33C7 17 17 6 33 2c-4 8-4 16 3 31z" /></svg></b></div>
        <header><Tx text={d.sn_h} /><p className="sn-say">{x ? say || (n ? "" : d.sn_off) : ""}</p></header>
        {n && <div className="sn-n">
          {(n.water ?? n.air) != null && <p className="sn-big"><b><Up to={(n.water ?? n.air)!} on={on} lang={lang} />°</b><span>{n.water != null ? d.sn_water : d.sn_air}</span></p>}
          <ul>
            {n.wave != null && <li><b><Up to={n.wave} on={on} dec={1} lang={lang} /> m</b><span>{d.sn_wave}</span></li>}
            {n.wind != null && <li><b><Up to={n.wind} on={on} lang={lang} /></b><span>{d.sn_kn}</span><svg className="sn-dir" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l6 18-6-4-6 4z" /></svg></li>}
            {n.water != null && n.air != null && <li><b><Up to={n.air} on={on} lang={lang} />°</b><span>{d.sn_air}</span></li>}
          </ul>
        </div>}
        {x?.days && <ol className="sn-d">{x.days.slice(0, 7).map((q, i) => { const open = season(q.day), In = <><span>{fmtDay(q.day, lang, { weekday: "short" })}</span><i data-v={q.v} style={{ "--h": Math.min(1, 0.18 + q.wind / 34), "--k": i } as React.CSSProperties} /><b>{q.wind}</b></>; return <li key={q.day}>{open ? <Go href={`/${lang}/prenota?day=${q.day}`} label={d.book} aria-label={`${fmtDay(q.day, lang)}: ${q.wind} ${d.sn_kn}. ${d[`sn_${q.v}`]}`}>{In}</Go> : <div role="img" aria-label={`${fmtDay(q.day, lang)}: ${q.wind} ${d.sn_kn}. ${d[`sn_${q.v}`]}`}>{In}</div>}</li>; })}</ol>}
        {n && <p className="sn-src">{x.sample ? d.sn_ex : fill(d.sn_src, { h: n.at || "–" })}</p>}
      </div>
    </section>
  );
}
