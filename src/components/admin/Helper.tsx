"use client";
import { useEffect, useRef, useState } from "react";
import { addDays, todayRome } from "@/lib/fleet";
import { Fin } from "../ChatDock";
import { useDrag } from "../drag";
import { dd, Ico, type State, useScreen, who } from "./kit";

/** Le righe con un codice prenotazione diventano righe da toccare. */
const Rich = ({ t, go }: { t: string; go: (code: string) => void }) => <>{t.split("\n").map((l, i) => { const m = l.match(/^• (.*?) ?\[([A-Z0-9-]{4,})\]$/); return m ? <button key={i} type="button" className="hit" onClick={() => go(m[2])}>{m[1].split(" · ").slice(0, 2).join(" · ")}<small>{m[1].split(" · ").slice(2).join(" · ")}</small></button> : <span key={i} className="r">{l}</span>; })}</>;

type Chat = { me?: boolean; text: string; pending?: { id: string; items: string[] }; done?: boolean };
/** Assistente della squadra: scrivi o parla, anche in polacco. Prima di cambiare qualcosa chiede sempre conferma. */
export function Helper({ s, day, open, close, reload, say, openTrip }: { s: State; day: string; open: boolean; close: () => void; reload: () => void; say: (t: string) => void; openTrip: (code: string) => void }) {
  const [c, setC] = useState<Chat[]>([]), [t, setT] = useState(""), [busy, setBusy] = useState(false), [rec, setRec] = useState<MediaRecorder | null>(null), end = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  useDrag(box, "header", close, true, ".msgs");
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [c, busy]);
  useScreen(open);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open, close]);
  const post = async (body: BodyInit, json: boolean, mine?: string) => {
    if (mine) setC((o) => [...o, { me: true, text: mine }]);
    setBusy(true);
    try { const r = await fetch("/api/admin/ask", { method: "POST", headers: json ? { "content-type": "application/json" } : undefined, body }), j = await r.json(); setC((o) => [...o, ...(j.heard ? [{ me: true, text: j.heard as string }] : []), { text: j.text ?? "Non riuscito. Riprova.", pending: j.pending }]); } catch { setC((o) => [...o, { text: "Connessione interrotta. Riprova." }]); }
    setBusy(false);
  };
  const send = (q: string) => { if (q.trim() && !busy) { setT(""); void post(JSON.stringify({ text: q }), true, q); } };
  const yes = async (i: number, ok: boolean) => { const p = c[i].pending!; setC((o) => o.map((x, k) => (k === i ? { ...x, done: true } : x))); setBusy(true); try { const j = await (await fetch("/api/admin/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: p.id, yes: ok }) })).json(); setC((o) => [...o, { text: j.text }]); if (ok) reload(); } catch { setC((o) => [...o, { text: "Connessione interrotta. Riprova." }]); } setBusy(false); };
  const mic = async () => {
    if (rec) return rec.stop();
    try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }), m = new MediaRecorder(st), ch: Blob[] = []; m.ondataavailable = (e) => ch.push(e.data); m.onstop = () => { st.getTracks().forEach((x) => x.stop()); setRec(null); const f = new FormData(), mt = m.mimeType || "audio/webm"; f.append("audio", new File(ch, mt.includes("mp4") ? "voce.m4a" : "voce.webm", { type: mt })); void post(f, false); }; m.start(); setRec(m); } catch { say("Microfono non disponibile: controlla i permessi."); }
  };
  // il punto della situazione lo calcola il pannello, non l'AI
  const D = s.bookings.filter((b) => b.day === day && b.status !== "block"), wait = s.threads.filter((x) => x.staffUnread > 0), sea = s.sea?.find((x) => x.day === day), on = day === todayRome() ? "Oggi" : dd(day, { day: "numeric", month: "long" });
  const brief = [`${on}: ${D.length} ${D.length === 1 ? "uscita" : "uscite"}, ${D.reduce((n, b) => n + b.pax, 0)} persone.`, wait.length ? `Aspettano risposta: ${wait.slice(0, 3).map(who).join(", ")}.` : "", s.refunds.length ? `Rimborsi da fare: ${s.refunds.length}.` : "", sea ? `Vento ${sea.wind} nodi.` : ""].filter(Boolean).join(" ");
  const sh = (d: string) => dd(d, { day: "numeric", month: "long" }), EX = [`Prenotazioni ${sh(addDays(day, 1))}`, ...(wait.length ? ["Messaggi in attesa"] : []), `Blocca L4 ${sh(addDays(day, 2))}`, `Maltempo ${sh(addDays(day, 1))}`, "Prezzo Lomac 6 posti alta 340", "Avviso: domenica si parte alle 10"];
  return (
    <><div className="veil" data-open={open || undefined} onClick={close} />
      <div ref={box} className="helper glass" data-open={open || undefined} inert={!open} role="dialog" aria-label="Assistente">
        <header><i className="grip" /><span className="orb" aria-hidden="true"><Fin /></span><p><b>Assistente</b><small>{s.env.ai ? "Capisce testo e voce, anche in polacco" : "Per ora capisce comandi semplici"}</small></p><button type="button" className="rnd" aria-label="Chiudi" onClick={close}><Ico n="x" /></button></header>
        <div className="msgs" aria-live="polite">
          <div className="ln" data-f="ai"><p>{brief}</p></div>
          {!c.length && <div className="chips wrapx">{EX.map((x) => <button key={x} type="button" onClick={() => send(x)}>{x}</button>)}</div>}
          {c.map((m, i) => <div key={i} className="ln" data-f={m.me ? "guest" : "ai"}><p>{m.pending && <>{m.pending.items.map((x) => <b key={x}>{x}<br /></b>)}</>}{m.me ? m.text : <Rich t={m.text} go={openTrip} />}</p>{m.pending && !m.done && <div className="yn"><button type="button" className="on" onClick={() => yes(i, true)}>Conferma</button><button type="button" onClick={() => yes(i, false)}>Lascia stare</button></div>}</div>)}
          {busy && <div className="ln" data-f="ai"><p className="dots3"><i /><i /><i /></p></div>}<div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(t); }}><button type="button" className="mic" data-rec={rec ? "" : undefined} aria-label={rec ? "Ferma e invia" : "Parla"} onClick={mic}><Ico n="mic" /></button><input value={t} onChange={(e) => setT(e.target.value)} aria-label="Messaggio" placeholder={rec ? "Ti ascolto…" : "Dimmi cosa serve"} enterKeyHint="send" autoComplete="off" /><button className="rnd on" aria-label="Invia" disabled={busy || !t.trim()}><Ico n="up" /></button></form>
      </div></>
  );
}
