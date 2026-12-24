"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { addDays } from "@/lib/fleet";
import { Fin } from "../ChatDock";
import { leave, useSwipe } from "../drag";
import { Cal, Links, Prices, SeaDesk, Site } from "./Boards";
import { Helper } from "./Helper";
import { Home } from "./Home";
import { Inbox } from "./Inbox";
import { type Act, Ico, type State } from "./kit";
import { Lens, type LensCtl, type Main } from "./Lens";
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

/** Una pagina del pannello. Se arriva trascinata dal dito non rifà l'animazione d'ingresso. */
function Pane({ peek, top, children }: { peek: boolean; top: number; children: React.ReactNode }) {
  const [quiet] = useState(peek);
  return <div className="pane" data-peek={peek || undefined} data-quiet={quiet || undefined} aria-hidden={peek || undefined} style={peek ? { top } : undefined}>{children}</div>;
}
export function Desk() {
  const [s, setS] = useState<State | null>(null), [at, setAt] = useState<Place>({ t: "home", d: 0 }), [day, setDay] = useState(""), [sel, setSel] = useState<string | null>(null), [due, setDue] = useState<Due | null>(null), [toast, setToast] = useState(""), [err, setErr] = useState(false), [help, setHelp] = useState(false), tab = at.t, thread = at.th ?? null, now = useRef(at), [peek, setPeek] = useState<{ t: Tab; top: number } | null>(null), stage = useRef<HTMLElement>(null), ctl = useRef<LensCtl>(null), trail = useRef<Place[]>([]), side = useRef<-1 | 1>(1), moving = useRef(false), skip = useRef(false);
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
    trail.current[n.d] = n; setAt(n); scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    // dopo un ricaricamento si resta dov'eravamo
    const old = (history.state as { lsb?: Place } | null)?.lsb;
    if (old) setAt(old); else try { history.replaceState({ lsb: now.current }, ""); } catch { /* niente cronologia */ }
    const f = (e: PopStateEvent) => {
      if ((e.state as { lsb?: Place } | null)?.lsb) e.stopImmediatePropagation(); // la pagina è la stessa: il router non deve rifarla da capo
      if (skip.current) { skip.current = false; return; } // ci siamo già arrivati col dito
      const open = [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")].pop();
      if (open) { leave(open); try { history.pushState({ lsb: now.current }, ""); } catch { /* niente cronologia */ } return; } // prima si chiude il foglio aperto
      setAt((e.state as { lsb?: Place } | null)?.lsb ?? { t: "home", d: 0 }); scrollTo({ top: 0 });
    };
    addEventListener("popstate", f, true); return () => removeEventListener("popstate", f, true);
  }, []);
  // ── pagine affiancate: il dito (o un tocco sulla barra) porta via una pagina e porta dentro l'altra ──
  const panes = () => { const L = stage.current ? ([...stage.current.children] as HTMLElement[]) : []; return { a: L.find((e) => !("peek" in e.dataset)), b: L.find((e) => "peek" in e.dataset) }; };
  const shift = (x: number, s: -1 | 1) => { const { a, b } = panes(), w = innerWidth; if (a) a.style.transform = `translate3d(${x}px, 0, 0)`; if (b) b.style.transform = `translate3d(${x + s * w}px, 0, 0)`; };
  const settle = useCallback((yes: boolean, s: -1 | 1, v: number, then: () => void) => {
    const { a, b } = panes(), w = innerWidth, now0 = a ? new DOMMatrix(getComputedStyle(a).transform).m41 : 0, to = yes ? -s * w : 0, far = Math.abs(to - now0), ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : Math.max(180, Math.min(380, Math.abs(v) > 0.3 ? (far / Math.abs(v)) * 1.7 : 360)), o = { duration: ms, easing: "cubic-bezier(0.22, 0.9, 0.3, 1)", fill: "forwards" as const };
    moving.current = true;
    const A = [a?.animate([{ transform: `translate3d(${now0}px, 0, 0)` }, { transform: `translate3d(${to}px, 0, 0)` }], o), b?.animate([{ transform: `translate3d(${now0 + s * w}px, 0, 0)` }, { transform: `translate3d(${to + s * w}px, 0, 0)` }], o)];
    let once = false; const end = () => { if (once) return; once = true; flushSync(then); A.forEach((q) => q?.cancel()); for (const e of [a, b]) if (e) e.style.transform = ""; moving.current = false; };
    setTimeout(end, ms + 20);
  }, []);
  const go = useCallback((t: Tab) => {
    const c = now.current; if (moving.current) return;
    if (c.t === t && !c.th) return scrollTo({ top: 0, behavior: "smooth" });
    const i = MAIN.indexOf(c.t), k = MAIN.indexOf(t);
    if (innerWidth >= 900 || c.th || (i < 0 && k < 0)) return put({ t });
    const s: -1 | 1 = i < 0 ? -1 : k < 0 || k > i ? 1 : -1;
    flushSync(() => setPeek({ t, top: scrollY })); shift(0, s); settle(true, s, 0, () => { setPeek(null); put({ t }); });
  }, [put, settle]);
  const back = useCallback(() => { const c = now.current; if (c.d > 0) { const was = c; history.back(); setTimeout(() => { if (now.current === was) put({ t: was.th ? "msg" : MAIN.includes(was.t) ? "home" : "more" }, true); }, 260); } else put({ t: "home" }, true); }, [put]);
  const pick = useCallback((id: string | null) => { if (id) put({ t: "msg", th: id }); else back(); }, [put, back]);
  /** Dove porta "indietro": la pagina da cui siamo arrivati, altrimenti Altro. */
  const prev = (): Place => trail.current[now.current.d - 1] ?? { t: "more", d: Math.max(0, now.current.d - 1) };
  useSwipe(stage, {
    can: () => !moving.current && !now.current.th && !document.querySelector("dialog[open], .helper[data-open]"),
    side: (s) => { const c = now.current, i = MAIN.indexOf(c.t), t = i < 0 ? (s < 0 ? prev().t : null) : MAIN[i + s] ?? null; side.current = s; if (t) flushSync(() => setPeek({ t, top: scrollY })); return Boolean(t); },
    follow: (x) => { shift(x, side.current); const i = MAIN.indexOf(now.current.t); if (i >= 0) ctl.current?.follow(i - x / innerWidth); },
    done: (yes, s, v) => {
      const c = now.current, i = MAIN.indexOf(c.t); ctl.current?.drop();
      if (yes) navigator.vibrate?.(8);
      settle(yes, s, v, () => {
        setPeek(null); if (!yes) return;
        if (i >= 0) return put({ t: MAIN[i + s] });
        const p = prev(); if (c.d > 0 && trail.current[c.d - 1]) { skip.current = true; setAt(p); scrollTo({ top: 0 }); try { history.back(); } catch { skip.current = false; } setTimeout(() => { skip.current = false; }, 600); } else put({ t: p.t }, true);
      });
    },
  }, Boolean(s));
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
  const page = (t: Tab) => (
    <>
        {!MAIN.includes(t) && <button type="button" className="up glass" onClick={back}><Ico n="back" />Indietro</button>}
        {t === "home" && <Home s={s} day={day} setDay={setDay} load={load} open={setSel} act={act} go={go} talk={(id) => put({ t: "msg", th: id })} collect={setDue} />}
        {t === "msg" && <Inbox s={s} id={t === tab ? thread : null} pick={pick} openTrip={openTrip} reload={reload} say={say} />}
        {t === "cal" && <Cal s={s} load={load} open={setSel} act={act} toDay={(d) => { if (d < s.from || d > addDays(s.from, 13)) void load(d).then(() => setDay(d)); else setDay(d); put({ t: "home" }); setTimeout(() => document.querySelector(".ad-h.sub")?.scrollIntoView({ block: "start" }), 60); }} />}
        {t === "more" && <section><header className="ad-h"><h1>Altro</h1></header>{MORE.map(([h, L]) => <div key={h} className="slot"><h2>{h}</h2><ul className="card rows">{L.map(([k, n, i, x]) => <li key={k}><button type="button" onClick={() => go(k)}><i className="ava"><Ico n={i} /></i><span><b>{n}</b><small>{x}</small></span>{k === "voices" && s.fresh.reviews > 0 && <em className="n">{s.fresh.reviews}</em>}<Ico n="chev" /></button></li>)}</ul></div>)}
          <ul className="card rows"><li><button type="button" onClick={async () => { await fetch("/api/admin/login", { method: "DELETE" }); location.reload(); }}><i className="ava"><Ico n="out" /></i><span><b>Esci</b><small>Chiudi il pannello su questo telefono</small></span></button></li></ul>
          {!s.env.db && <p className="strip">Modalità demo: {s.bookings.some((x) => x.code.startsWith("DEMO")) ? "le prenotazioni DEMO sono inventate, " : ""}i dati restano su questo server finché non colleghi Supabase.</p>}</section>}
        {t === "stats" && <Stats />}
        {t === "pay" && <Money s={s} act={act} open={setDue} openTrip={openTrip} />}
        {t === "people" && <People say={say} openTrip={openTrip} />}
        {t === "promo" && <Coupons s={s} say={say} after={reload} />}
        {t === "voices" && <Voices say={say} after={reload} />}
        {t === "news" && <NewsDesk s={s} say={say} after={reload} />}
        {t === "sea" && <SeaDesk s={s} act={act} />}
        {t === "price" && <Prices s={s} act={act} />}
        {t === "site" && <Site s={s} act={act} />}
        {t === "link" && <Links s={s} say={say} />}
    </>
  );
  return (
    <div className="desk" data-tab={tab} data-talk={thread ? "" : undefined}>
      <main ref={stage}>{[{ t: tab, peek: false, top: 0 }, ...(peek && peek.t !== tab ? [{ ...peek, peek: true }] : [])].map((q) => <Pane key={q.t} peek={q.peek} top={q.top}>{page(q.t)}</Pane>)}</main>
      <Lens at={main} go={go} unread={unread} ctl={ctl} />
      <button type="button" className="orb main" aria-label="Apri l'assistente" onClick={() => setHelp(true)}><Fin /><span>Assistente</span></button>
      <Helper s={s} day={day} open={help} close={() => setHelp(false)} reload={reload} say={say} openTrip={async (c) => { if (s.bookings.some((x) => x.code === c)) setSel(c); else say("Apri il giorno della prenotazione nel calendario."); }} />
      {b && <Sheet b={b} s={s} close={() => setSel(null)} act={act} talk={talk} collect={setDue} />}
      {due && <Collect due={due} close={() => setDue(null)} act={act} />}
      <div className="toast glass" role="status" data-on={toast ? "" : undefined}>{toast}</div>
    </div>
  );
}
