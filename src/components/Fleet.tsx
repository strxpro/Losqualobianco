"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BOAT_IDS, BOATS, eur, fromPrice } from "@/lib/fleet";
import { type Dict, type Lang } from "@/lib/i18n";
import type { Settings } from "@/lib/types";
import { BoatTop } from "./BoatTop";
import { Tx } from "./Tx";

/** Un gommone alla volta: entra da sinistra, esce a destra. Si cambia con le frecce o con il dito. */
export function Fleet({ lang, d, s }: { lang: Lang; d: Dict; s: Settings }) {
  const [st, setSt] = useState<{ i: number; old: number | null; dir: 1 | -1 }>({ i: 0, old: null, dir: 1 }), [seen, setSeen] = useState(false);
  const box = useRef<HTMLElement>(null), x0 = useRef<number | null>(null);
  const go = (n: number) => setSt((p) => { const i = (n + BOAT_IDS.length) % BOAT_IDS.length; return i === p.i ? p : { i, old: p.i, dir: n > p.i ? 1 : -1 }; });
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); o.disconnect(); } }, { threshold: 0.35 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (st.old === null) return; const t = setTimeout(() => setSt((p) => ({ ...p, old: null })), 900); return () => clearTimeout(t); }, [st.i, st.old]);
  const id = BOAT_IDS[st.i], b = BOATS[id];
  const ride = (n: number, cls: string) => { const q = BOATS[BOAT_IDS[n]]; return <div key={`${n}${cls}`} className={`ride ${cls}`} data-dir={st.dir} aria-hidden="true" style={{ "--S": ((q.len / 9.6) ** 0.6).toFixed(3) } as React.CSSProperties}><div className="float"><BoatTop id={BOAT_IDS[n]} pax={cls === "on" ? q.max : 0} /></div></div>; };
  return (
    <section id="flotta" className="fleet" data-zone="paper" ref={box} data-in={seen || undefined}>
      <Tx text={d.fl_h} className="wrap" />
      <div className="stage" onPointerDown={(e) => { x0.current = e.clientX; }} onPointerCancel={() => { x0.current = null; }} onPointerUp={(e) => { const dx = x0.current === null ? 0 : e.clientX - x0.current; x0.current = null; if (Math.abs(dx) > 40) go(st.i + (dx < 0 ? 1 : -1)); }}>
        {seen && st.old !== null && ride(st.old, "off")}
        {seen && ride(st.i, "on")}
        <button type="button" className="arr" data-d="-1" aria-label={d.prev} onClick={() => go(st.i - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" /></svg></button>
        <button type="button" className="arr" data-d="1" aria-label={d.next} onClick={() => go(st.i + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg></button>
      </div>
      <div className="wrap fl-b" aria-live="polite">
        <div key={id} className="fl-n" style={{ "--len-n": Math.max(b.name.length, 9) } as React.CSSProperties}><Tx as="p" text={b.name} now={seen} /><p className="facts">{d.upto} {b.max} {d.people}<i />{b.licence ? d.withlic : d.nolic}</p></div>
        <p className="fl-go"><Link className="bow" href={`/${lang}/prenota?who=${b.licence ? "yes" : "no"}&boat=${id}`}><span>{d.book}</span></Link><span>{d.from} <b>{eur(fromPrice(s, id), lang)}</b> {d.aday}</span></p>
      </div>
      <div className="dots">{BOAT_IDS.map((x, n) => <button key={x} type="button" aria-label={BOATS[x].name} aria-current={n === st.i || undefined} onClick={() => go(n)}><i /></button>)}</div>
    </section>
  );
}
