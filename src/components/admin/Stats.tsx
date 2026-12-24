"use client";
import { useState } from "react";
import { eur } from "@/lib/fleet";
import type { Insight } from "@/lib/server/insight";
import { Bars, Delta, Demo, Num, Ring, Trend } from "./Charts";
import { dd, LING, Seg, useGet, Wait } from "./kit";

const up = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export function Stats() {
  const [n, setN] = useState<"7" | "30" | "90" | "365">("30"), { x, bad, old } = useGet<Insight>(`/api/admin/stats?n=${n}`), v = x ? x.funnel[0].v : 0;
  return (
    <section data-old={old || undefined}>
      <header className="ad-h"><h1>Statistiche</h1></header>
      <Seg label="Periodo" v={n} set={setN} L={[["7", "7 giorni"], ["30", "30 giorni"], ["90", "3 mesi"], ["365", "Anno"]]} />
      {!x ? <Wait bad={bad} /> : <>
        <div className="card big money"><p className="lb">Visite al sito</p><p className="hero-n"><Num to={v} /><Delta a={v} b={x.visits0} /></p><Trend days={x.days} v={x.visits} unit="Visite" /></div>
        <div className="trio"><div className="card"><p className="lb">Prenotazioni</p><p className="mid-n"><Num to={x.count} /><Delta a={x.count} b={x.count0} /></p></div><div className="card"><p className="lb">Valore</p><p className="mid-n"><Num to={x.value} f={eur} /></p></div><div className="card"><p className="lb">Ogni 100 visite</p><p className="mid-n"><b>{v ? (Math.round((x.count / v) * 1000) / 10).toLocaleString("it") : "–"}</b><small>prenotano</small></p></div></div>
        <div className="two">
          <div className="card"><h2>Dalla visita alla prenotazione</h2><Bars L={x.funnel} of="first" /></div>
          <div className="card"><h2>Da dove arrivano</h2><Bars L={x.from.map((q) => ({ k: up(q.k), v: q.v }))} /></div>
          <div className="card"><h2>In che lingua leggono</h2><Bars L={x.lang.map((q) => ({ k: up(LING[q.k] ?? q.k), v: q.v }))} /></div>
          <div className="card"><h2>Telefono o computer</h2><Bars L={x.dev.map((q) => ({ k: up(q.k), v: q.v }))} /></div>
          <div className="card"><h2>Valore delle uscite, per mese</h2><Bars L={x.months.map((q) => ({ k: up(dd(q.k + "-01", { month: "long" })), v: q.v }))} f={eur} /></div>
          <div className="card"><h2>Quanto è piena la flotta</h2><p>Due settimane dal {dd(x.fullFrom, { day: "numeric", month: "long" })}.</p><div className="ringz"><Ring p={x.full} /><b>{x.full}%</b></div><Bars L={x.boats.map((q) => ({ k: q.k, v: q.v }))} f={(k) => `${k}%`} /></div>
        </div>
        <p className="tip">Le visite si contano senza cookie e senza salvare l&apos;indirizzo di chi guarda.</p>
        {x.demo && <Demo />}
      </>}
    </section>
  );
}
