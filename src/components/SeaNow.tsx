"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { SeaSpot } from "@/app/api/weather/route";
import type { Mood } from "@/gl/sea";
import { BOARDING_NAME, season, todayRome } from "@/lib/fleet";
import { fill, fmtDay, type Dict, type Lang } from "@/lib/i18n";
import type { Sky } from "@/lib/meteo";
import { Tx } from "./Tx";
import { Go } from "./Wave";

type Data = { spots: SeaSpot[] | null; sample?: boolean };
type Read = { water: number | null; wave: number | null; wind: number | null; air: number | null; dir: number | null; sky: Sky | null; v: "go" | "maybe" | "no" | null; night: boolean };
/** Il numero scorre dal valore di prima a quello nuovo: cambi giorno e lo vedi salire o scendere. */
function Val({ to, on, dec = 0, lang }: { to: number; on: boolean; dec?: number; lang: Lang }) {
  const el = useRef<HTMLSpanElement>(null), was = useRef(0), f = useMemo(() => new Intl.NumberFormat(lang, { minimumFractionDigits: dec, maximumFractionDigits: dec }), [lang, dec]);
  useEffect(() => {
    const e = el.current; if (!e || !on) return;
    const a = was.current, t0 = performance.now(), T = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 900; let r = 0;
    const go = () => { const k = Math.min(1, (performance.now() - t0) / T), v = a + (to - a) * (1 - (1 - k) ** 4); was.current = v; e.textContent = f.format(v); if (k < 1) r = requestAnimationFrame(go); };
    r = requestAnimationFrame(go); return () => cancelAnimationFrame(r);
  }, [to, on, f]);
  return <span ref={el}>{f.format(0)}</span>;
}
const CLOUD = "M9 25.500h13.500a5 5 0 0 0 .8-9.940A7 7 0 0 0 9.900 14.100 5.750 5.750 0 0 0 9 25.500z";
function SkyIco({ k, night }: { k: Sky | null; night?: boolean }) {
  const s = k ?? "cloud";
  if (s === "sun") return <svg className="is" viewBox="0 0 32 32" aria-hidden="true">{night ? <path className="lu" d="M20.500 21.500A10 10 0 0 1 12.800 7.200a10 10 0 1 0 12.400 12.400 10 10 0 0 1-4.700 1.900z" /> : <><g className="ra">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M16 3.200v2.600" transform={`rotate(${i * 45} 16 16)`} />)}</g><circle className="so" cx="16" cy="16" r="6.600" /></>}</svg>;
  return <svg className="is" viewBox="0 0 32 32" aria-hidden="true">{s === "cloud" && !night && <circle className="so" cx="21.500" cy="11" r="5" />}{s === "fog" ? <g fill="none" stroke="#fff" strokeWidth="2.400" strokeLinecap="round"><path d="M6 11h17M9 16h17M6 21h14" /></g> : <path className="nu" d={CLOUD} transform={s === "cloud" ? "translate(-1 1)" : "translate(0 -4.500)"} />}{(s === "rain" || s === "storm") && <><path className="go" d="M11 24.500l-1.200 3" /><path className="go" d="M16.500 24.500l-1.200 3" /><path className="go" d="M22 24.500l-1.200 3" /></>}{s === "storm" && <path className="sa" d="M17.500 17l-4.500 6.500h3l-1.500 5 5-7h-3l2-4.500z" />}{s === "snow" && <g fill="#fff"><circle cx="11" cy="26" r="1.500" /><circle cx="16.500" cy="28" r="1.500" /><circle cx="22" cy="26" r="1.500" /></g>}</svg>;
}
const GREY: Record<Sky, number> = { sun: 0, cloud: 0.35, fog: 0.55, rain: 0.8, storm: 1, snow: 0.6 };
const short = (id: string) => BOARDING_NAME[id].replace(" di Gallura", "");
/**
 * Il mare nei sei punti da cui si parte. Dietro c'è lo stesso mare vivo del sito, che prende l'umore di quello previsto:
 * onde più alte, creste nella direzione vera del vento, luce grigia se piove, scura di notte.
 */
export function SeaNow({ lang, d }: { lang: Lang; d: Dict }) {
  const [x, setX] = useState<Data | null>(null), [on, setOn] = useState(false), [vis, setVis] = useState(false), [at, setAt] = useState(0), [day, setDay] = useState(0), [hot, setHot] = useState(false), box = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null), auto = useRef(0);
  useEffect(() => { let ok = true; const f = async () => { try { const r = await fetch("/api/weather"); if (ok) setX(r.ok ? await r.json() : { spots: null }); } catch { if (ok) setX((o) => o ?? { spots: null }); } }; void f(); const i = setInterval(() => { if (!document.hidden) void f(); }, 15 * 60_000); return () => { ok = false; clearInterval(i); }; }, []);
  // si anima solo quando si vede
  useEffect(() => { const e = box.current; if (!e) return; const io = new IntersectionObserver(([q]) => { e.toggleAttribute("data-rest", !q.isIntersecting); setVis(q.isIntersecting); if (q.intersectionRatio > 0.2) setOn(true); }, { threshold: [0, 0.22] }); io.observe(e); return () => io.disconnect(); }, []);
  const S = x?.spots ?? null, read = (p: SeaSpot): Read | null => { const n = p.now, q = p.days[day]; return day === 0 && n ? { water: n.water, wave: n.wave, wind: n.wind, air: n.air, dir: n.dir, sky: n.sky, v: n.v, night: !n.day } : q ? { ...q, night: false } : null; };
  const p = S?.[at] ?? null, v = p && read(p), q = p?.days[day] ?? null, wave = v?.wave ?? 0, sky = v?.sky ?? "sun", dir = v?.dir ?? 300, night = v?.night ?? false;
  useEffect(() => { const say = (m: Mood | null) => void dispatchEvent(new CustomEvent("squalo:mare", { detail: m })); if (!vis || !v) return say(null); say({ swell: Math.min(1.5, Math.max(0, (wave - 0.15) * 1.05)), grey: GREY[sky], night: night ? 0.8 : 0, dir: ((90 - (dir + 180)) * Math.PI) / 180 }); return () => say(null); }, [vis, Boolean(v), wave, sky, dir, night]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = season(q?.day ?? todayRome()), full = v?.v ? d[`sn_${v.v}`] : "", say = open && !(v?.v === "no" && day) ? full : full.split(". ")[0].replace(/\.?$/, full ? "." : ""); // fuori stagione si dice com'è il mare, non "si esce"
  const calm = p && p.days.length > 1 ? p.days.reduce((a, b, i) => (b.wind + (b.wave ?? 0) * 12 < p.days[a].wind + (p.days[a].wave ?? 0) * 12 ? i : a), 0) : -1;
  const cap = (t: string) => t.charAt(0).toLocaleUpperCase(lang) + t.slice(1), title = day && q ? cap(fmtDay(q.day, lang, { weekday: "long" })) : d.sn_h;
  const pick = (i: number) => { if (i !== day) navigator.vibrate?.(8); setDay(i); setHot(true); };
  const place = (i: number) => { const r = row.current, e = r?.children[i] as HTMLElement | undefined; if (i !== at) navigator.vibrate?.(8); setAt(i); if (r && e && r.scrollWidth > r.clientWidth + 4) { auto.current = performance.now() + 700; r.scrollTo({ left: e.offsetLeft - (r.clientWidth - e.offsetWidth) / 2, behavior: "smooth" }); } };
  // sfogliando le schede col dito, quella al centro diventa il mare dietro
  const slide = () => { const r = row.current; if (!r || performance.now() < auto.current || r.scrollWidth <= r.clientWidth + 4) return; const c = r.scrollLeft + r.clientWidth / 2; let b = 0, m = 1e9; [...r.children].forEach((e, i) => { const k = Math.abs((e as HTMLElement).offsetLeft + (e as HTMLElement).offsetWidth / 2 - c); if (k < m) { m = k; b = i; } }); if (b !== at) { navigator.vibrate?.(5); setAt(b); } };
  return (
    <section id="mare" ref={box} className="sn" data-zone="sea:a9:0.2" data-in={on || undefined} data-off={(x && !S) || undefined}>
      <i className="sn-r" data-on={sky === "rain" || sky === "storm" || undefined} aria-hidden="true" />
      <header><Tx key={title} text={title} now={hot} /><p className="sn-say" key={say}>{x ? say || (S ? "" : d.sn_off) : ""}</p></header>
      {S && <>
        <div className="sp" ref={row} role="group" aria-label={d.bk_where} onScroll={slide}>
          {S.map((k, i) => { const r = read(k); if (!r) return null; const big = r.water ?? r.air; return (
            <button key={k.id} type="button" className="sp-c vetro" aria-pressed={i === at} onClick={() => place(i)}>
              <span className="sp-h">{short(k.id)}{r.v && <i data-v={r.v} />}</span>
              {big != null && <span className="sp-n"><b><Val to={big} on={on} lang={lang} />°</b><span>{r.water != null ? d.sn_water : d.sn_air}</span></span>}
              <span className="sp-f">
                {r.wave != null && <span className="f"><svg className="io" viewBox="0 0 32 32" aria-hidden="true" style={{ "--a": Math.min(2.2, 0.35 + r.wave * 1.1) } as React.CSSProperties}><g><path d="M-16 16c4 0 4-5 8-5s4 5 8 5 4-5 8-5 4 5 8 5 4-5 8-5 4 5 8 5 4-5 8-5 4 5 8 5" /></g></svg><b><Val to={r.wave} on={on} dec={1} lang={lang} /> m</b><small>{d.sn_wave}</small></span>}
                {r.wind != null && <span className="f"><svg className="iv" viewBox="0 0 32 32" aria-hidden="true" style={{ "--dir": `${(r.dir ?? 0) + 180}deg` } as React.CSSProperties}><circle cx="16" cy="16" r="13" /><path d="M16 6l5 17-5-3.600L11 23z" /></svg><b><Val to={r.wind} on={on} lang={lang} /></b><small>{d.sn_kn}</small></span>}
                {r.water != null && r.air != null && <span className="f"><SkyIco k={r.sky} night={r.night} /><b><Val to={r.air} on={on} lang={lang} />°</b><small>{d.sn_air}</small></span>}
              </span>
            </button>); })}
        </div>
        <div className="sp-d">{S.map((k, i) => <button key={k.id} type="button" aria-label={short(k.id)} aria-current={i === at || undefined} onClick={() => place(i)} />)}</div>
        {p && p.days.length > 0 && <div className="sd"><p>{d.sn_days}</p><div className="sd-b vetro" role="radiogroup" aria-label={d.sp_day} style={{ "--i": day } as React.CSSProperties}><i className="sd-l" aria-hidden="true" />{p.days.slice(0, 7).map((k, i) => { const n = i ? null : p.now, w = n?.wind ?? k.wind, g = n?.v ?? k.v; return <button key={k.day} type="button" role="radio" aria-checked={i === day} aria-label={`${fmtDay(k.day, lang)}: ${w} ${d.sn_kn}. ${d[`sn_${g}`].split(". ")[0]}`} onClick={() => pick(i)}><span>{fmtDay(k.day, lang, { weekday: "short" }).replace(".", "")}</span><SkyIco k={n?.sky ?? k.sky} night={n ? !n.day : false} /><b>{w}</b><em data-v={g} /></button>; })}</div></div>}
        <div className="sn-f">
          <div className="sn-a">{q && day > 0 && season(q.day) && v?.v !== "no" ? <Go className="bow" href={`/${lang}/prenota?day=${q.day}&from=${p!.id}`} label={d.book}><span>{d.book}, {fmtDay(q.day, lang, { weekday: "long" })}</span></Go>
            : calm > 0 && calm === day ? <p className="sn-c">{d.sn_calm}</p>
              : calm > 0 && p && <button type="button" className="sn-c" onClick={() => pick(calm)}>{fill(d.sn_best, { day: fmtDay(p.days[calm].day, lang, { weekday: "long" }) })}</button>}</div>
          <p className="sn-src">{x?.sample ? <b>{d.sn_ex}</b> : <>{day ? d.sn_peak : fill(d.sn_src, { h: p?.now?.at || "–" })} <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></>}</p>
        </div>
      </>}
    </section>
  );
}
