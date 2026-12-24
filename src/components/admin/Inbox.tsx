"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOATS, CONTACT } from "@/lib/fleet";
import { dict } from "@/lib/i18n";
import type { BoatId, ChatLine, Status, Thread } from "@/lib/types";
import { sink, useDrag } from "../drag";
import { ago, dd, Ico, LING, type State, useScreen, who } from "./kit";

type View = { t: Thread; lines: ChatLine[]; bookings: { code: string; day: string; boat: BoatId; pax: number; status: Status }[] };
const FROM = { guest: "", ai: "Assistente AI", staff: "Voi", system: "" } as const;

/** Messaggi dei clienti: a sinistra chi aspetta, a destra la conversazione. L'AI risponde finché non subentri tu. */
export function Inbox({ s, id, pick, openTrip, reload, say }: { s: State; id: string | null; pick: (id: string | null) => void; openTrip: (code: string, day: string) => void; reload: () => void; say: (t: string) => void }) {
  const wait = s.threads.filter((t) => t.mode === "staff"), [all, setAll] = useState(false), L = all || !wait.length ? s.threads : wait;
  return (
    <section className="inbox" data-open={id ? "" : undefined}>
      <div className="ib-l">
        <header className="ad-h"><h1>Messaggi</h1></header>
        {wait.length > 0 && <div className="seg" style={{ "--n": 2, "--i": all ? 1 : 0 } as React.CSSProperties}><button type="button" aria-pressed={!all} onClick={() => setAll(false)}>Per voi ({wait.length})</button><button type="button" aria-pressed={all} onClick={() => setAll(true)}>Tutti ({s.threads.length})</button></div>}
        {L.length ? <ul className="card rows">{L.map((t) => <li key={t.id}><button type="button" aria-current={t.id === id || undefined} onClick={() => pick(t.id)}><i className="ava" data-new={t.staffUnread || undefined}>{who(t)[0]}</i><span><b>{who(t)}</b><small>{t.lastFrom === "staff" ? "Voi: " : t.lastFrom === "ai" ? "AI: " : ""}{t.last}</small></span><em>{ago(t.updatedAt)}{t.staffUnread > 0 && <i className="n">{t.staffUnread}</i>}</em></button></li>)}</ul>
          : <div className="card empty"><p>Nessun messaggio. Quando un cliente scrive dalla chat del sito, lo trovi qui.</p></div>}
      </div>
      {id && <Talk key={id} id={id} back={() => pick(null)} openTrip={openTrip} reload={reload} say={say} ai={s.env.ai} />}
    </section>
  );
}

function Talk({ id, back, openTrip, reload, say, ai }: { id: string; back: () => void; openTrip: (code: string, day: string) => void; reload: () => void; say: (t: string) => void; ai: boolean }) {
  const [v, setV] = useState<View | null>(null), [t, setT] = useState(""), [busy, setBusy] = useState(""), [it, setIt] = useState(""), end = useRef<HTMLDivElement>(null), ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const e = ta.current; if (e) { e.style.height = "0"; e.style.height = `${e.scrollHeight}px`; } }, [t]);
  const load = useCallback(async () => { try { const r = await fetch(`/api/admin/thread?id=${encodeURIComponent(id)}`); if (r.ok) { const j = (await r.json()) as View; setV((o) => (o && o.lines.at(-1)?.id === j.lines.at(-1)?.id && o.t.mode === j.t.mode ? o : j)); } } catch { /* riprova tra poco */ } }, [id]);
  useEffect(() => { void load().then(reload); const i = setInterval(() => { if (!document.hidden) void load(); }, 4000); return () => clearInterval(i); }, [load, reload]);
  useScreen(true);
  // sul telefono la conversazione è un foglio: si tira giù col dito per chiuderla
  const box = useRef<HTMLDivElement>(null), out = useCallback(() => sink(box.current, back), [back]), ready = Boolean(v);
  useDrag(box, "header", out, ready, ".msgs");
  const n = v?.lines.length;
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [n]);
  const post = async (body: object, k: string) => {
    setBusy(k);
    try { const r = await fetch("/api/admin/thread", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...body }) }), j = await r.json(); setBusy(""); if (r.ok) return j; say(j.error === "ai" ? "Serve GROQ_API_KEY (Altro, Collegamenti)." : "Non riuscito. Riprova."); } catch { setBusy(""); say("Connessione interrotta. Riprova."); }
    return null;
  };
  const send = async (x: string) => { const q = x.trim(); if (!q) return; const j = await post({ do: "reply", text: q }, "send"); if (j) { setT(""); setV(j); reload(); } };
  if (!v) return <div className="talk card" aria-busy="true" />;
  const g = dict(v.t.lang), QR: [string, string][] = [["Cosa portare", g.ch_bring], ["Dove siamo", `${CONTACT.addr}\n${CONTACT.maps}`], ["Pagamento", g.ch_pay.replace("{p}", "30")], ["Maltempo", g.ch_sea], ["Annullare", g.st_c]];
  return (
    <><i className="veil talk-v" aria-hidden="true" onClick={out} /><div ref={box} className="talk card">
      <header><i className="grip" /><button type="button" className="rnd" aria-label="Indietro" onClick={out}><Ico n="back" /></button><p><b>{who(v.t)}</b><small>{LING[v.t.lang]}{v.t.email ? `, ${v.t.email}` : ", non ancora verificato"}</small></p>
        <label className="sw" title="Assistente AI"><input type="checkbox" checked={v.t.mode === "ai"} onChange={async (e) => { const j = await post({ do: e.target.checked ? "ai" : "take" }, "mode"); if (j) { setV(j); reload(); } }} /><span>{v.t.mode === "ai" ? "Risponde l'AI" : "Rispondete voi"}</span></label></header>
      {v.bookings.length > 0 && <div className="chips">{v.bookings.map((b) => <button key={b.code} type="button" onClick={() => openTrip(b.code, b.day)}>{dd(b.day, { day: "numeric", month: "short" })}, {BOATS[b.boat].name}, {b.pax} pers.</button>)}</div>}
      <div className="msgs">{v.lines.map((l) => <div key={l.id} className="ln" data-f={l.from}>{FROM[l.from] && <small>{FROM[l.from]}</small>}<p>{l.text}{l.cards?.map((c, i) => "title" in c && <span key={i} className="cd">{c.title}{"sub" in c && c.sub ? `, ${c.sub}` : ""}</span>)}</p></div>)}{it && <div className="ln" data-f="system"><p>In italiano: {it}</p></div>}<div ref={end} /></div>
      <div className="chips">{ai && <button type="button" className="on" disabled={!!busy} onClick={async () => { const j = await post({ do: "draft" }, "draft"); if (j) setT(j.draft); }}><Ico n="pen" />{busy === "draft" ? "Scrivo…" : "Scrivi per me"}</button>}{ai && v.t.lang !== "it" && <button type="button" disabled={!!busy} onClick={async () => { const j = await post({ do: "it" }, "it"); if (j) setIt(j.it); }}>Traduci</button>}{QR.map(([k, x]) => <button key={k} type="button" onClick={() => setT(x)}>{k}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); void send(t); }}><textarea ref={ta} rows={1} value={t} maxLength={2000} placeholder={`Rispondi in ${LING[v.t.lang]}`} aria-label="Risposta" onChange={(e) => setT(e.target.value)} /><button className="rnd on" aria-label="Invia" disabled={!!busy || !t.trim()}><Ico n="up" /></button></form>
    </div></>
  );
}
