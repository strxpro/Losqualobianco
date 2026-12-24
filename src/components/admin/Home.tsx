"use client";
import { useMemo } from "react";
import { addDays, BOARDING_NAME, eur, todayRome } from "@/lib/fleet";
import type { Insight } from "@/lib/server/insight";
import { Delta, Demo, Num, Ring, Trend } from "./Charts";
import { DayPick } from "./DayPick";
import type { Tab } from "./Desk";
import { type Act, dd, Ico, LING, ST, type State, useGet, VERDICT, who } from "./kit";
import type { Due } from "./Money";

const hello = () => { const h = +new Intl.DateTimeFormat("it", { hour: "numeric", hour12: false, timeZone: "Europe/Rome" }).format(new Date()); return h < 5 || h >= 18 ? "Buonasera" : h < 13 ? "Buongiorno" : "Buon pomeriggio"; };
/** Prima i numeri che si muovono, poi cosa fare adesso, poi chi parte. */
export function Home({ s, day, setDay, load, open, act, go, talk, collect }: { s: State; day: string; setDay: (d: string) => void; load: (d: string) => void; open: (c: string) => void; act: Act; go: (t: Tab) => void; talk: (id: string) => void; collect: (d: Due) => void }) {
  const { x } = useGet<Insight>(`/api/admin/stats?n=30&v=${s.log[0]?.at ?? ""}`);
  const days = Array.from({ length: 14 }, (_, i) => addDays(s.from, i)), L = useMemo(() => s.bookings.filter((b) => b.day === day && b.status !== "block").sort((a, b) => a.start.localeCompare(b.start) || a.unitId.localeCompare(b.unitId)), [s.bookings, day]);
  const units = s.units.filter((u) => u.active).length, due = L.filter((b) => b.status !== "hold").reduce((t, b) => t + b.total - b.paid, 0), sea = s.sea?.find((q) => q.day === day), out = L.filter((b) => b.status === "out").length, back = L.filter((b) => b.status === "done").length;
  const wait = s.threads.filter((t) => t.staffUnread > 0), meteo = s.bookings.filter((b) => b.status === "weather"), rough = s.sea?.find((q) => q.v === "no" && s.bookings.some((b) => b.day === q.day && b.status === "confirmed"));
  const jump = (d: string) => { if (d < s.from || d > days[13]) load(d); setDay(d); }, move = (n: number) => { const d = addDays(day, n); if (d < s.from || d > days[13]) load(n < 0 ? addDays(d, -13) : d); setDay(d); };
  const starts = [...new Set(L.map((b) => b.start))], todo = wait.length + s.refunds.length + meteo.length + (rough ? 1 : 0) + s.fresh.reviews + s.fresh.sun > 0;
  const leave = (b: State["bookings"][number], to: "out" | "done") => { const left = b.total - b.paid; if (left > 0) collect({ code: b.code, name: b.name, left, to, verb: to === "out" ? "parti" : "rientra" }); else void act({ do: "status", code: b.code, to }, to === "out" ? `${b.unitId} in mare` : `${b.unitId} rientrato`); };
  return (
    <section className="today">
      <header className="ad-h"><h1>{hello()}<small>{dd(todayRome(), { weekday: "long", day: "numeric", month: "long" })}</small></h1></header>
      <div className="kpis" data-in={x ? "" : undefined}>
        <button type="button" className="card kpi k1" onClick={() => go("pay")}><span className="lb">Incassi, 30 giorni</span><span className="mid-n"><Num to={x?.income ?? 0} f={eur} />{x && <Delta a={x.income} b={x.income0} />}</span>{x && <Trend small bars days={x.days} v={x.cash} f={eur} unit="Incassi" />}</button>
        <button type="button" className="card kpi k2" onClick={() => go("stats")}><span className="lb">Visite al sito</span><span className="mid-n"><Num to={x?.funnel[0].v ?? 0} />{x && <Delta a={x.funnel[0].v} b={x.visits0} />}</span>{x && <Trend small days={x.days} v={x.visits} unit="Visite" />}</button>
        <button type="button" className="card kpi k3" onClick={() => go("stats")}><span className="lb">Prenotazioni</span><span className="mid-n"><Num to={x?.count ?? 0} />{x && <Delta a={x.count} b={x.count0} />}</span>{x && <Trend small bars days={x.days} v={x.booked} unit="Prenotazioni" />}</button>
        <button type="button" className="card kpi k4" onClick={() => go("cal")}><span className="lb">Flotta piena</span><span className="mid-n"><Num to={x?.full ?? 0} f={(n) => `${n}%`} /></span><Ring p={x?.full ?? 0} />{x && <small>due settimane dal {dd(x.fullFrom, { day: "numeric", month: "short" })}</small>}</button>
      </div>
      {x?.demo && <Demo />}
      <nav className="cuts" aria-label="Scorciatoie">{([["pay", "Pagamenti", "euro", 0], ["people", "Clienti", "people", 0], ["promo", "Sconti", "tag", 0], ["voices", "Commenti", "star", s.fresh.reviews]] as const).map(([k, t, i, n]) => <button key={k} type="button" onClick={() => go(k)}><i><Ico n={i} />{n > 0 && <em className="n">{n}</em>}</i>{t}</button>)}</nav>
      {todo && (
        <div className="todo"><h2>Da fare</h2><ul className="card rows">
          {wait.map((t) => <li key={t.id}><button type="button" onClick={() => talk(t.id)}><i className="ava" data-new="">{who(t)[0]}</i><span><b>{who(t)}</b><small>{t.last}</small></span><em className="cta">Rispondi</em></button></li>)}
          {rough && <li><button type="button" onClick={() => go("sea")}><i className="ava"><Ico n="wind" /></i><span><b>Mare mosso {dd(rough.day, { weekday: "long" })}</b><small>{rough.wind} nodi previsti: decidete se avvisare i clienti</small></span><em className="cta">Decidi</em></button></li>}
          {s.refunds.map((r) => <li key={r.code}><div><i className="ava"><Ico n="euro" /></i><span><b>Rimborso {eur(r.due)}</b><small>{r.name}, {r.code}</small></span><button type="button" className="cta" onClick={() => act({ do: "refunded", code: r.code }, "Rimborso segnato come fatto")}>Fatto</button></div></li>)}
          {meteo.map((b) => <li key={b.code}><button type="button" onClick={() => open(b.code)}><i className="ava"><Ico n="wind" /></i><span><b>{b.name}</b><small>sceglie tra nuova data e rimborso ({dd(b.day, { day: "numeric", month: "short" })})</small></span><Ico n="chev" /></button></li>)}
          {s.fresh.reviews > 0 && <li><button type="button" onClick={() => go("voices")}><i className="ava"><Ico n="star" /></i><span><b>{s.fresh.reviews === 1 ? "Un commento nuovo" : `${s.fresh.reviews} commenti nuovi`}</b><small>da leggere prima di pubblicare</small></span><em className="cta">Leggi</em></button></li>}
          {s.fresh.sun > 0 && <li><button type="button" onClick={() => go("news")}><i className="ava"><Ico n="sun" /></i><span><b>Mare calmo in arrivo</b><small>{s.fresh.sun === 1 ? "un giorno" : `${s.fresh.sun} giorni`} con gommoni liberi: scrivere agli iscritti?</small></span><em className="cta">Scrivi</em></button></li>}
        </ul></div>
      )}
      <header className="ad-h sub"><h2>{day === todayRome() ? "Oggi" : dd(day, { weekday: "long", day: "numeric", month: "long" })}</h2>
        <div className="nav14"><button type="button" className="rnd" aria-label="Giorno prima" onClick={() => move(-1)}><Ico n="back" /></button><DayPick className="rnd" label="Vai al giorno" value={day} set={jump}><Ico n="cal" /></DayPick><button type="button" className="rnd" aria-label="Giorno dopo" onClick={() => move(1)}><Ico n="next" /></button></div></header>
      <div className="strip14" role="group" aria-label="Giorni">{days.map((d) => { const n = s.bookings.filter((b) => b.day === d && b.status !== "block").length; return <button key={d} type="button" aria-pressed={d === day} aria-label={`${dd(d)}, ${n} ${n === 1 ? "uscita" : "uscite"}`} onClick={() => setDay(d)}><span>{dd(d, { weekday: "short" })}</span><b>{+d.slice(8)}</b><i style={{ transform: `scaleY(${Math.min(1, n / Math.max(1, units))})` }} /></button>; })}</div>
      <div className="card nums"><p><b>{L.length}</b>{L.length === 1 ? "uscita" : "uscite"}</p><p><b>{L.reduce((t, b) => t + b.pax, 0)}</b>persone</p><p><b>{eur(due)}</b>da incassare</p>{sea && <p className="sea" data-v={sea.v}><b>{sea.wind}</b>nodi, {VERDICT[sea.v]}</p>}</div>
      {L.length > 0 && (out > 0 || back > 0) && <p className="sum">{out} in mare, {back} {back === 1 ? "rientrato" : "rientrati"}, {L.length - out - back} da far partire</p>}
      {starts.map((h) => <div key={h} className="slot"><h2>{h}</h2><ul className="card rows runs">{L.filter((b) => b.start === h).map((b) => (
        <li key={b.code} data-st={b.status}><div>
          <button type="button" className="in" onClick={() => open(b.code)}><span className="unit" data-st={b.status}>{b.unitId}</span><span><b>{b.name}</b><small>{b.pax} pers., {BOARDING_NAME[b.boarding]}{b.tour ? ", skipper" : ""}{["confirmed", "out", "done"].includes(b.status) && b.total > b.paid ? `, ${eur(b.total - b.paid)}` : ["confirmed", "out", "done"].includes(b.status) ? ", pagato" : ""}</small>{!["confirmed", "out", "done"].includes(b.status) && <small className="warn">{ST[b.status]}</small>}<small className="lg">{LING[b.lang]}</small></span></button>
          {b.status === "confirmed" && <button type="button" className="cta" onClick={() => leave(b, "out")}>Parte</button>}
          {b.status === "out" && <button type="button" className="cta sea" onClick={() => leave(b, "done")}>Rientra</button>}
          {b.status === "done" && <i className="okk"><Ico n="ok" /></i>}
        </div></li>))}</ul></div>)}
      {!L.length && <div className="card empty"><p>Nessuna uscita in programma.</p></div>}
    </section>
  );
}
