"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { SeaSpot } from "@/app/api/weather/route";
import { BOARDING_NAME, season, todayRome } from "@/lib/fleet";
import { fill, fmtDay, type Dict, type Lang } from "@/lib/i18n";
import type { Sky } from "@/lib/meteo";
import { Tx } from "./Tx";
import { Go } from "./Wave";

type Data = { spots: SeaSpot[] | null; sample?: boolean };
/** Il numero scorre dal valore di prima a quello nuovo: cambi posto e lo vedi salire o scendere. */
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
const W1 = "M0 40C60 40 90 12 150 12S240 40 300 40 390 12 450 12 540 40 600 40 690 12 750 12 840 40 900 40 990 12 1050 12 1140 40 1200 40V200H0Z";
const SKIES: Sky[] = ["cloud", "fog", "rain", "storm", "snow"];
/**
 * Il mare nei sei punti da cui si parte. Scegli il posto e il giorno: le onde si alzano quanto quelle previste,
 * l'acqua prende il colore della sua temperatura, le righe di vento corrono nella direzione e alla velocità vere.
 */
export function SeaNow({ lang, d }: { lang: Lang; d: Dict }) {
  const [x, setX] = useState<Data | null>(null), [on, setOn] = useState(false), [at, setAt] = useState(0), [day, setDay] = useState(0), [hot, setHot] = useState(false), box = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null);
  useEffect(() => { let ok = true; const f = async () => { try { const r = await fetch("/api/weather"); if (ok) setX(r.ok ? await r.json() : { spots: null }); } catch { if (ok) setX((o) => o ?? { spots: null }); } }; void f(); const i = setInterval(() => { if (!document.hidden) void f(); }, 15 * 60_000); return () => { ok = false; clearInterval(i); }; }, []);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.25 }); if (box.current) io.observe(box.current); return () => io.disconnect(); }, []);
  // onde, pioggia e vento si fermano quando la sezione non si vede
  useEffect(() => { const e = box.current; if (!e) return; const io = new IntersectionObserver(([q]) => e.toggleAttribute("data-rest", !q.isIntersecting)); io.observe(e); return () => io.disconnect(); }, []);
  const S = x?.spots, p = S?.[at] ?? null, n = p?.now ?? null, q = p?.days[day] ?? null, live = day === 0 && n;
  const v = live ? { water: n.water, wave: n.wave, wind: n.wind, air: n.air, dir: n.dir, sky: n.sky, v: n.v, night: !n.day } : q ? { ...q, night: false } : null;
  const full = v?.v ? d[`sn_${v.v}`] : "", open = season(live ? todayRome() : q?.day ?? todayRome()), say = open && !(v?.v === "no" && day) ? full : full.split(". ")[0].replace(/\.?$/, full ? "." : ""); // fuori stagione si dice com'è il mare, non "si esce"
  const wave = v?.wave ?? 0.3, wind = v?.wind ?? 6, from = v?.dir ?? 300, cloudy = v?.sky ?? "sun", big = v?.water ?? v?.air ?? null;
  const css = { "--amp": Math.min(2.1, 0.3 + wave * 0.9), "--cald": Math.min(1, Math.max(0, ((v?.water ?? 19) - 12) / 14)), "--dir": `${from + 180}deg`, "--vt": `${Math.max(0.9, 7 - wind * 0.22).toFixed(2)}s`, "--verso": from > 180 ? 1 : -1, "--soffio": Math.min(1, wind / 22) } as React.CSSProperties;
  const calm = p && p.days.length > 1 ? p.days.reduce((a, b, i) => (b.wind + (b.wave ?? 0) * 12 < p.days[a].wind + (p.days[a].wave ?? 0) * 12 ? i : a), 0) : -1;
  const cap = (t: string) => t.charAt(0).toLocaleUpperCase(lang) + t.slice(1);
  const go = (i: number) => { if (i === at) return; navigator.vibrate?.(8); setAt(i); setHot(true); const r = row.current, e = r?.children[i] as HTMLElement | undefined; if (r && e) r.scrollTo({ left: e.offsetLeft - (r.clientWidth - e.offsetWidth) / 2, behavior: "smooth" }); };
  const pick = (i: number) => { navigator.vibrate?.(8); setDay(i); setHot(true); }, name = (id: string) => BOARDING_NAME[id].replace(" di Gallura", ""), title = day && q ? cap(fmtDay(q.day, lang, { weekday: "long" })) : d.sn_h;
  return (
    <section id="mare" ref={box} className="sn" data-zone="paper" data-night={v?.night || undefined} data-in={on || undefined} data-off={(x && !S) || undefined}>
      <div className="sn-b" style={css}>
        <div className="sn-sky" data-sky={cloudy} aria-hidden="true"><i className="sk n" /><i className="sk g" data-on={cloudy === "cloud" || cloudy === "fog" || undefined} /><i className="sk r" data-on={["rain", "storm", "snow"].includes(cloudy) || undefined} /><i className="sol" />{[1, 2].map((i) => <i key={i} className={`cl c${i}`} data-on={SKIES.includes(cloudy) || undefined} />)}{(cloudy === "rain" || cloudy === "storm") && <i className="rain" />}<div className="vento">{[0, 1, 2, 3].map((i) => <i key={i} />)}</div></div>
        <div className="sn-w" aria-hidden="true">{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 1200 200" preserveAspectRatio="none"><path d={W1} /></svg>)}<b className="sn-fin"><svg viewBox="0 0 40 34"><path d="M2 33C7 17 17 6 33 2c-4 8-4 16 3 31z" /></svg></b><b className="sn-boa"><svg viewBox="0 0 44 70"><path className="a" d="M22 2v14" /><path className="b" d="M12 16h20l6 30H6z" /><path className="c" d="M9.500 30h25l1.600 8H8z" /><path className="b" d="M2 46h40l-6 16H8z" /></svg></b></div>
        <header><Tx key={title} text={title} now={hot} /><p className="sn-say" key={say}>{x ? say || (S ? "" : d.sn_off) : ""}</p></header>
        {S && <div className="sn-p" ref={row} role="radiogroup" aria-label={d.bk_where}>{S.map((k, i) => { const t = day ? k.days[day]?.water : k.now?.water ?? k.days[0]?.water; return <button key={k.id} type="button" role="radio" aria-checked={i === at} onClick={() => go(i)}>{name(k.id)}{t != null && <b>{t}°</b>}</button>; })}</div>}
        {v && <div className="sn-n">
          {big != null && <p className="sn-big"><b><Val to={big} on={on} lang={lang} />°</b><span>{v.water != null ? d.sn_water : d.sn_air}</span></p>}
          <ul>
            {v.wave != null && <li><b><Val to={v.wave} on={on} dec={1} lang={lang} /> m</b><span>{d.sn_wave}</span></li>}
            {v.wind != null && <li><b><Val to={v.wind} on={on} lang={lang} /> <small>{d.sn_kn}</small></b><span>{d.sn_wind}</span><svg className="sn-dir" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l6 18-6-4-6 4z" /></svg></li>}
            {v.water != null && v.air != null && <li><b><Val to={v.air} on={on} lang={lang} />°</b><span>{d.sn_air}</span></li>}
          </ul>
        </div>}
        {p && p.days.length > 0 && <div className="sn-d" role="radiogroup" aria-label={d.sp_day}>{p.days.slice(0, 7).map((k, i) => { const w = i ? k.wind : n?.wind ?? k.wind, g = i ? k.v : n?.v ?? k.v; return <button key={k.day} type="button" role="radio" aria-checked={i === day} aria-label={`${fmtDay(k.day, lang)}: ${w} ${d.sn_kn}. ${d[`sn_${g}`].split(". ")[0]}`} onClick={() => pick(i)}><span>{fmtDay(k.day, lang, { weekday: "short" })}</span><i data-v={g} style={{ "--h": Math.min(1, 0.16 + w / 34), "--k": i } as React.CSSProperties} /><b>{w}</b></button>; })}</div>}
        {S && <footer>
          <div className="sn-a">{q && day > 0 && season(q.day) && v?.v !== "no" ? <Go className="bow" href={`/${lang}/prenota?day=${q.day}&from=${p!.id}`} label={d.book}><span>{d.book}, {fmtDay(q.day, lang, { weekday: "long" })}</span></Go>
            : calm > 0 && calm === day ? <p className="sn-c">{d.sn_calm}</p>
              : calm > 0 && p && <button type="button" className="sn-c" onClick={() => pick(calm)}>{fill(d.sn_best, { day: fmtDay(p.days[calm].day, lang, { weekday: "long" }) })}</button>}</div>
          <p className="sn-src">{x.sample ? <b>{d.sn_ex}</b> : <>{day ? d.sn_peak : fill(d.sn_src, { h: n?.at || "–" })} <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></>}</p>
        </footer>}
      </div>
    </section>
  );
}
