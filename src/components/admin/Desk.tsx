"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { addDays } from "@/lib/fleet";
import { Fin } from "../ChatDock";
import { leave } from "../drag";
import { Cal, Links, Prices, SeaDesk, Site } from "./Boards";
import { Helper } from "./Helper";
import { Home } from "./Home";
import { Inbox } from "./Inbox";
import { type Act, Ico, type State } from "./kit";
import { Lens, type Main } from "./Lens";
import { Collect, type Due, Money } from "./Money";
import { People } from "./People";
import { Coupons, NewsDesk, Voices } from "./Promo";
import { Sheet } from "./Sheet";
import { Stats } from "./Stats";

export type Tab = Main | "stats" | "pay" | "people" | "promo" | "voices" | "news" | "sea" | "price" | "site" | "link";
/** Dove siamo: finisce nella cronologia, così anche il gesto "indietro" del telefono torna di un passo. */
type Place = { t: Tab; th?: string | null; d: number };
const MAIN: Tab[] = ["home", "msg", "cal", "more"];
const MORE = [
  ["Soldi e clienti", [["pay", "Pagamenti", "euro", "Incassi, saldi aperti, rimborsi"], ["people", "Clienti", "people", "Storia, contatti, note"], ["stats", "Statistiche", "stat", "Visite, prenotazioni, provenienza"]]],
  ["Farsi scegliere", [["promo", "Sconti", "tag", "Codici con limiti e scadenza"], ["voices", "Commenti", "star", "Leggi, pubblica, rispondi"], ["news", "Novità e bel tempo", "sun", "Email agli iscritti"]]],
  ["Impostazioni", [["sea", "Mare e vento", "wind", "Previsioni, limiti, avvisi per maltempo"], ["price", "Prezzi", "euro", "Listino, tour, acconto"], ["site", "Sito", "site", "Avviso, titolo, prenotazioni aperte o chiuse"], ["link", "Collegamenti", "link", "Telegram, email, AI, registro"]]],
] as const;

export function Desk() {
  const [s, setS] = useState<State | null>(null), [at, setAt] = useState<Place>({ t: "home", d: 0 }), [day, setDay] = useState(""), [sel, setSel] = useState<string | null>(null), [due, setDue] = useState<Due | null>(null), [toast, setToast] = useState(""), [err, setErr] = useState(false), [help, setHelp] = useState(false), tab = at.t, thread = at.th ?? null, now = useRef(at);
  useEffect(() => { now.current = at; });
  const load = useCallback(async (from?: string) => {
    try { const r = await fetch(`/api/admin/state${from ? `?from=${from}` : ""}`); if (r.status === 401) return location.reload(); const j = (await r.json()) as State; setS(j); setErr(false); setDay((d) => (d && d >= j.from && d <= addDays(j.from, 13) ? d : j.from)); } catch { setErr(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const from = s?.from, reload = useCallback(() => void load(from), [load, from]);
  useEffect(() => { if (!from) return; const i = setInterval(() => { if (!document.hidden) reload(); }, 20_000); return () => clearInterval(i); }, [from, reload]);
  const clock = useRef(0), say = useCallback((t: string) => { setToast(t); clearTimeout(clock.current); clock.current = window.setTimeout(() => setToast(""), 3600); }, []);
  // ── movimento tra le pagine ──
  const put = useCallback((p: Omit<Place, "d">, back = false) => {
    const c = now.current, same = MAIN.includes(p.t) && !p.th && MAIN.includes(c.t) && !c.th && c.d > 0, n: Place = { ...p, d: same ? c.d : c.d + 1 };
    try { if (same || back) history.replaceState({ lsb: n }, ""); else history.pushState({ lsb: n }, ""); } catch { /* senza cronologia si naviga lo stesso */ }
    setAt(n); scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    // dopo un ricaricamento si resta dov'eravamo
    const old = (history.state as { lsb?: Place } | null)?.lsb;
    if (old) setAt(old); else try { history.replaceState({ lsb: now.current }, ""); } catch { /* niente cronologia */ }
    const f = (e: PopStateEvent) => {
      if ((e.state as { lsb?: Place } | null)?.lsb) e.stopImmediatePropagation(); // la pagina è la stessa: il router non deve rifarla da capo
      const open = [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")].pop();
      if (open) { leave(open); try { history.pushState({ lsb: now.current }, ""); } catch { /* niente cronologia */ } return; } // prima si chiude il foglio aperto
      setAt((e.state as { lsb?: Place } | null)?.lsb ?? { t: "home", d: 0 }); scrollTo({ top: 0 });
    };
    addEventListener("popstate", f, true); return () => removeEventListener("popstate", f, true);
  }, []);
  const go = useCallback((t: Tab) => { if (now.current.t !== t || now.current.th) put({ t }); else scrollTo({ top: 0, behavior: "smooth" }); }, [put]);
  const back = useCallback(() => { const c = now.current; if (c.d > 0) { const was = c; history.back(); setTimeout(() => { if (now.current === was) put({ t: was.th ? "msg" : MAIN.includes(was.t) ? "home" : "more" }, true); }, 260); } else put({ t: "home" }, true); }, [put]);
  const pick = useCallback((id: string | null) => { if (id) put({ t: "msg", th: id }); else back(); }, [put, back]);
  const act: Act = async (body, done) => {
    try { const r = await fetch("/api/admin/action", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) { say(j.error === "taken" ? "Quel gommone è già impegnato quel giorno." : j.error === "fields" ? "Controlla i dati evidenziati." : "Non riuscito. Riprova."); return null; } navigator.vibrate?.(10); say(done); await load(s?.from); return j; } catch { say("Connessione interrotta. Riprova."); return null; }
  };
  if (!s) return <main className="login"><p>{err ? "Non riesco a caricare i dati." : "Carico…"}</p></main>;
  const b = s.bookings.find((x) => x.code === sel), unread = s.threads.reduce((n, t) => n + t.staffUnread, 0), main = (MAIN.includes(tab) ? tab : "more") as Main;
  const talk = async (code: string) => { const r = await fetch("/api/admin/thread", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "open", code }) }), j = await r.json(); if (r.ok) { put({ t: "msg", th: j.id }); reload(); } };
  const openTrip = async (code: string, d: string) => {
    if (!s.bookings.some((x) => x.code === code)) { if (!d) return say("Uscita passata: la trovi nella scheda del cliente."); await load(addDays(d, -1)); setDay(d); }
    setSel(code);
  };
  return (
    <div className="desk" data-tab={tab} data-talk={thread ? "" : undefined}>
      <main key={tab === "msg" ? "msg" : tab}>
        {!MAIN.includes(tab) && <button type="button" className="up glass" onClick={back}><Ico n="back" />Indietro</button>}
        {tab === "home" && <Home s={s} day={day} setDay={setDay} load={load} open={setSel} act={act} go={go} talk={(id) => put({ t: "msg", th: id })} collect={setDue} />}
        {tab === "msg" && <Inbox s={s} id={thread} pick={pick} openTrip={openTrip} reload={reload} say={say} />}
        {tab === "cal" && <Cal s={s} load={load} open={setSel} act={act} toDay={(d) => { if (d < s.from || d > addDays(s.from, 13)) void load(d).then(() => setDay(d)); else setDay(d); put({ t: "home" }); setTimeout(() => document.querySelector(".ad-h.sub")?.scrollIntoView({ block: "start" }), 60); }} />}
        {tab === "more" && <section><header className="ad-h"><h1>Altro</h1></header>{MORE.map(([h, L]) => <div key={h} className="slot"><h2>{h}</h2><ul className="card rows">{L.map(([k, t, i, x]) => <li key={k}><button type="button" onClick={() => go(k)}><i className="ava"><Ico n={i} /></i><span><b>{t}</b><small>{x}</small></span>{k === "voices" && s.fresh.reviews > 0 && <em className="n">{s.fresh.reviews}</em>}<Ico n="chev" /></button></li>)}</ul></div>)}
          <ul className="card rows"><li><button type="button" onClick={async () => { await fetch("/api/admin/login", { method: "DELETE" }); location.reload(); }}><i className="ava"><Ico n="out" /></i><span><b>Esci</b><small>Chiudi il pannello su questo telefono</small></span></button></li></ul>
          {!s.env.db && <p className="strip">Modalità demo: {s.bookings.some((x) => x.code.startsWith("DEMO")) ? "le prenotazioni DEMO sono inventate, " : ""}i dati restano su questo server finché non colleghi Supabase.</p>}</section>}
        {tab === "stats" && <Stats />}
        {tab === "pay" && <Money s={s} act={act} open={setDue} openTrip={openTrip} />}
        {tab === "people" && <People say={say} openTrip={openTrip} />}
        {tab === "promo" && <Coupons s={s} say={say} after={reload} />}
        {tab === "voices" && <Voices say={say} after={reload} />}
        {tab === "news" && <NewsDesk s={s} say={say} after={reload} />}
        {tab === "sea" && <SeaDesk s={s} act={act} />}
        {tab === "price" && <Prices s={s} act={act} />}
        {tab === "site" && <Site s={s} act={act} />}
        {tab === "link" && <Links s={s} say={say} />}
      </main>
      <Lens at={main} go={go} unread={unread} />
      <button type="button" className="orb main" aria-label="Apri l'assistente" onClick={() => setHelp(true)}><Fin /><span>Assistente</span></button>
      <Helper s={s} day={day} open={help} close={() => setHelp(false)} reload={reload} say={say} openTrip={async (c) => { if (s.bookings.some((x) => x.code === c)) setSel(c); else say("Apri il giorno della prenotazione nel calendario."); }} />
      {b && <Sheet b={b} s={s} close={() => setSel(null)} act={act} talk={talk} collect={setDue} />}
      {due && <Collect due={due} close={() => setDue(null)} act={act} />}
      <div className="toast glass" role="status" data-on={toast ? "" : undefined}>{toast}</div>
    </div>
  );
}
