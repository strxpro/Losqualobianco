"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { addDays, BOARDING_NAME, eur, todayRome } from "@/lib/fleet";
import { Fin } from "../ChatDock";
import { Logo } from "../Logo";
import { Cal, Links, Prices, SeaDesk, Site } from "./Boards";
import { Helper } from "./Helper";
import { Inbox } from "./Inbox";
import { type Act, dd, Ico, LING, ST, type State, VERDICT, who } from "./kit";
import { Sheet } from "./Sheet";

type Tab = "day" | "msg" | "cal" | "more" | "sea" | "price" | "site" | "link";
const BAR = [["day", "Oggi", "day"], ["msg", "Messaggi", "msg"], ["cal", "Flotta", "cal"], ["more", "Altro", "more"]] as const;
const MORE = [["sea", "Mare e vento", "wind", "Previsioni, limiti, avvisi per maltempo"], ["price", "Prezzi", "euro", "Listino, tour, acconto"], ["site", "Sito", "site", "Avviso, titolo, prenotazioni aperte o chiuse"], ["link", "Collegamenti", "link", "Telegram, email, AI, registro"]] as const;

export function Desk() {
  const [s, setS] = useState<State | null>(null), [tab, setTab] = useState<Tab>("day"), [day, setDay] = useState(""), [sel, setSel] = useState<string | null>(null), [toast, setToast] = useState(""), [err, setErr] = useState(false), [help, setHelp] = useState(false), [thread, setThread] = useState<string | null>(null);
  const load = useCallback(async (from?: string) => {
    try { const r = await fetch(`/api/admin/state${from ? `?from=${from}` : ""}`); if (r.status === 401) return location.reload(); const j = (await r.json()) as State; setS(j); setErr(false); setDay((d) => (d && d >= j.from && d <= addDays(j.from, 13) ? d : j.from)); } catch { setErr(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const from = s?.from, reload = useCallback(() => void load(from), [load, from]);
  useEffect(() => { if (!from) return; const i = setInterval(() => { if (!document.hidden) reload(); }, 20_000); return () => clearInterval(i); }, [from, reload]);
  const say = useCallback((t: string) => { setToast(t); setTimeout(() => setToast(""), 3600); }, []);
  const act: Act = async (body, done) => {
    try { const r = await fetch("/api/admin/action", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) { say(j.error === "taken" ? "Quel gommone è già impegnato quel giorno." : "Non riuscito. Riprova."); return null; } navigator.vibrate?.(10); say(done); await load(s?.from); return j; } catch { say("Connessione interrotta. Riprova."); return null; }
  };
  if (!s) return <main className="login"><p>{err ? "Non riesco a caricare i dati." : "Carico…"}</p></main>;
  const b = s.bookings.find((x) => x.code === sel), unread = s.threads.reduce((n, t) => n + t.staffUnread, 0), main = tab === "day" || tab === "msg" || tab === "cal" ? tab : "more", at = BAR.findIndex((x) => x[0] === main);
  const go = (t: Tab) => { setTab(t); setThread(null); scrollTo({ top: 0 }); };
  const talk = async (code: string) => { const r = await fetch("/api/admin/thread", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "open", code }) }), j = await r.json(); if (r.ok) { setTab("msg"); setThread(j.id); reload(); } };
  const openTrip = async (code: string, d: string) => { if (!s.bookings.some((x) => x.code === code)) { await load(addDays(d, -1)); setDay(d); } setSel(code); };
  return (
    <div className="desk" data-tab={tab} data-talk={thread ? "" : undefined}>
      <main>
        {tab === "day" && <Today s={s} day={day} setDay={setDay} load={load} open={setSel} act={act} go={go} talk={(id) => { setTab("msg"); setThread(id); }} />}
        {tab === "msg" && <Inbox s={s} id={thread} pick={setThread} openTrip={openTrip} reload={reload} say={say} />}
        {tab === "cal" && <Cal s={s} load={load} open={setSel} act={act} />}
        {tab === "more" && <section><header className="ad-h"><h1>Altro</h1></header><ul className="card rows">{MORE.map(([k, t, i, x]) => <li key={k}><button type="button" onClick={() => go(k)}><i className="ava"><Ico n={i} /></i><span><b>{t}</b><small>{x}</small></span><Ico n="chev" /></button></li>)}
          <li><button type="button" onClick={async () => { await fetch("/api/admin/login", { method: "DELETE" }); location.reload(); }}><i className="ava"><Ico n="out" /></i><span><b>Esci</b><small>Chiudi il pannello su questo telefono</small></span></button></li></ul>
          {!s.env.db && <p className="strip">Modalità demo: {s.bookings.some((x) => x.code.startsWith("DEMO")) ? "le prenotazioni DEMO sono inventate, " : ""}i dati restano su questo server finché non colleghi Supabase.</p>}</section>}
        {tab !== main && <button type="button" className="up" onClick={() => go("more")}><Ico n="back" />Altro</button>}
        {tab === "sea" && <SeaDesk s={s} act={act} />}
        {tab === "price" && <Prices s={s} act={act} />}
        {tab === "site" && <Site s={s} act={act} />}
        {tab === "link" && <Links s={s} say={say} />}
      </main>
      <nav className="bar glass" aria-label="Sezioni" style={{ "--at": at } as React.CSSProperties}>
        <Logo /><i className="lens" aria-hidden="true" />
        {BAR.map(([k, t, i]) => <button key={k} type="button" aria-current={main === k ? "page" : undefined} onClick={() => go(k)}><Ico n={i} /><span>{t}</span>{k === "msg" && unread > 0 && <i className="n">{unread}</i>}</button>)}
      </nav>
      <button type="button" className="orb main" aria-label="Apri l'assistente" onClick={() => setHelp(true)}><Fin /><span>Assistente</span></button>
      <Helper s={s} day={day} open={help} close={() => setHelp(false)} reload={reload} say={say} openTrip={async (c) => { if (s.bookings.some((x) => x.code === c)) setSel(c); else say("Apri il giorno della prenotazione nel calendario."); }} />
      {b && <Sheet b={b} s={s} close={() => setSel(null)} act={act} talk={talk} />}
      <div className="toast glass" role="status" data-on={toast ? "" : undefined}>{toast}</div>
    </div>
  );
}

/** La prima schermata risponde a tre domande: quanto lavoro c'è, cosa devo fare adesso, chi parte. */
function Today({ s, day, setDay, load, open, act, go, talk }: { s: State; day: string; setDay: (d: string) => void; load: (d: string) => void; open: (c: string) => void; act: Act; go: (t: Tab) => void; talk: (id: string) => void }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(s.from, i)), L = useMemo(() => s.bookings.filter((b) => b.day === day && b.status !== "block").sort((a, b) => a.start.localeCompare(b.start) || a.unitId.localeCompare(b.unitId)), [s.bookings, day]);
  const units = s.units.filter((u) => u.active).length, due = L.filter((b) => b.status !== "done").reduce((t, b) => t + b.total - b.paid, 0), sea = s.sea?.find((x) => x.day === day), out = L.filter((b) => b.status === "out").length, back = L.filter((b) => b.status === "done").length;
  const wait = s.threads.filter((t) => t.staffUnread > 0), meteo = s.bookings.filter((b) => b.status === "weather"), rough = s.sea?.find((x) => x.v === "no" && s.bookings.some((b) => b.day === x.day && b.status === "confirmed"));
  const move = (n: number) => { const d = addDays(day, n); if (d < s.from || d > days[13]) load(n < 0 ? addDays(d, -13) : d); setDay(d); };
  const starts = [...new Set(L.map((b) => b.start))];
  return (
    <section className="today">
      <header className="ad-h"><h1>{day === todayRome() ? "Oggi" : dd(day, { weekday: "long" })}<small>{dd(day, { day: "numeric", month: "long" })}</small></h1>
        <div className="nav14"><button type="button" className="rnd" aria-label="Giorno prima" onClick={() => move(-1)}><Ico n="back" /></button><label className="rnd"><span className="sr">Vai al giorno</span><Ico n="cal" /><input type="date" value={day} onChange={(e) => { const d = e.target.value; if (d) { if (d < s.from || d > days[13]) load(d); setDay(d); } }} /></label><button type="button" className="rnd" aria-label="Giorno dopo" onClick={() => move(1)}><Ico n="next" /></button></div></header>
      <div className="card nums"><p><b>{L.length}</b>{L.length === 1 ? "uscita" : "uscite"}</p><p><b>{L.reduce((t, b) => t + b.pax, 0)}</b>persone</p><p><b>{eur(due)}</b>da incassare</p>{sea && <p className="sea" data-v={sea.v}><b>{sea.wind}</b>nodi, {VERDICT[sea.v]}</p>}</div>
      {(wait.length > 0 || s.refunds.length > 0 || meteo.length > 0 || rough) && (
        <div className="todo"><h2>Da fare</h2><ul className="card rows">
          {wait.map((t) => <li key={t.id}><button type="button" onClick={() => talk(t.id)}><i className="ava" data-new="">{who(t)[0]}</i><span><b>{who(t)}</b><small>{t.last}</small></span><em className="cta">Rispondi</em></button></li>)}
          {rough && <li><button type="button" onClick={() => go("sea")}><i className="ava"><Ico n="wind" /></i><span><b>Mare mosso {dd(rough.day, { weekday: "long" })}</b><small>{rough.wind} nodi previsti: decidete se avvisare i clienti</small></span><em className="cta">Decidi</em></button></li>}
          {s.refunds.map((r) => <li key={r.code}><div><i className="ava"><Ico n="euro" /></i><span><b>Rimborso {eur(r.due)}</b><small>{r.name}, {r.code}</small></span><button type="button" className="cta" onClick={() => act({ do: "refunded", code: r.code }, "Rimborso segnato come fatto")}>Fatto</button></div></li>)}
          {meteo.map((b) => <li key={b.code}><button type="button" onClick={() => open(b.code)}><i className="ava"><Ico n="wind" /></i><span><b>{b.name}</b><small>sceglie tra nuova data e rimborso ({dd(b.day, { day: "numeric", month: "short" })})</small></span><Ico n="chev" /></button></li>)}
        </ul></div>
      )}
      <div className="strip14" role="group" aria-label="Giorni">{days.map((d) => { const n = s.bookings.filter((b) => b.day === d && b.status !== "block").length; return <button key={d} type="button" aria-pressed={d === day} aria-label={`${dd(d)}, ${n} ${n === 1 ? "uscita" : "uscite"}`} onClick={() => setDay(d)}><span>{dd(d, { weekday: "short" })}</span><b>{+d.slice(8)}</b><i style={{ transform: `scaleY(${Math.min(1, n / Math.max(1, units))})` }} /></button>; })}</div>
      {L.length > 0 && (out > 0 || back > 0) && <p className="sum">{out} in mare, {back} {back === 1 ? "rientrato" : "rientrati"}, {L.length - out - back} da far partire</p>}
      {starts.map((h) => <div key={h} className="slot"><h2>{h}</h2><ul className="card rows runs">{L.filter((b) => b.start === h).map((b) => (
        <li key={b.code} data-st={b.status}><div>
          <button type="button" className="in" onClick={() => open(b.code)}><span className="unit" data-st={b.status}>{b.unitId}</span><span><b>{b.name}</b><small>{b.pax} pers., {BOARDING_NAME[b.boarding]}{b.tour ? ", skipper" : ""}{b.status === "confirmed" ? `, ${eur(b.total - b.paid)}` : ""}</small>{!["confirmed", "out", "done"].includes(b.status) && <small className="warn">{ST[b.status]}</small>}<small className="lg">{LING[b.lang]}</small></span></button>
          {b.status === "confirmed" && <button type="button" className="cta" onClick={() => act({ do: "status", code: b.code, to: "out" }, `${b.unitId} in mare`)}>Parte</button>}
          {b.status === "out" && <button type="button" className="cta sea" onClick={() => act({ do: "status", code: b.code, to: "done" }, `${b.unitId} rientrato, saldo incassato`)}>Rientra</button>}
          {b.status === "done" && <i className="okk"><Ico n="ok" /></i>}
        </div></li>))}</ul></div>)}
      {!L.length && <div className="card empty"><p>Nessuna uscita in programma.</p></div>}
    </section>
  );
}
