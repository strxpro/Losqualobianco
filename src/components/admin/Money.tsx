"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { eur, todayRome } from "@/lib/fleet";
import type { Insight } from "@/lib/server/insight";
import type { Method } from "@/lib/types";
import { leave, useDrag } from "../drag";
import { Bars, Delta, Demo, Num, Trend } from "./Charts";
import { type Act, csv, dd, Ico, Seg, type State, useGet, Wait } from "./kit";

export const MET: Record<Method, string> = { online: "Online", cash: "Contanti", pos: "Carta", transfer: "Bonifico" };
const MI = { cash: "euro", pos: "tag", transfer: "link", online: "site" } as const;
export type Due = { code: string; name: string; left: number; to?: "out" | "done"; verb?: string };
/** Incasso in due tocchi: come ha pagato, conferma. */
export function Collect({ due, close, act }: { due: Due; close: () => void; act: Act }) {
  const [m, setM] = useState<Method>("cash"), [a, setA] = useState(String(due.left)), [busy, setBusy] = useState(false), ref = useRef<HTMLDialogElement>(null), out = useCallback(() => leave(ref.current), []), n = Math.round(Number(a.replace(",", ".")) || 0), ok = n > 0 && n <= due.left;
  useEffect(() => { ref.current?.showModal(); }, []);
  useDrag(ref, ".grip, .in > h2, .in > .st", out);
  const go = async () => { if (busy || !ok) return; setBusy(true); if (await act({ do: "collect", code: due.code, method: m, amount: n, to: due.to }, `${eur(n)} incassati${due.to === "out" ? ", buon mare" : ""}`)) out(); else setBusy(false); };
  return (
    <dialog ref={ref} className="drawer small" onClose={close} onCancel={(e) => { e.preventDefault(); out(); }} onClick={(e) => { if (e.target === ref.current) out(); }}>
      <div className="in"><i className="grip" /><button type="button" className="x" aria-label="Chiudi" onClick={out}><Ico n="x" /></button>
        <h2>Incassa</h2><p className="st">{due.name}, da pagare {eur(due.left)}</p>
        <div className="mets" role="radiogroup" aria-label="Come ha pagato">{(["cash", "pos", "transfer"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={m === k} onClick={() => { navigator.vibrate?.(6); setM(k); }}><Ico n={MI[k]} />{MET[k]}</button>)}</div>
        <label className="inp"><span>Importo in euro</span><input inputMode="numeric" value={a} onChange={(e) => setA(e.target.value.replace(/[^\d,.]/g, ""))} /></label>
        <button type="button" className="bow" disabled={busy || !ok} onClick={go}><span>Incassa {ok ? eur(n) : ""}{due.verb ? ` e ${due.verb}` : ""}</span></button>
        {due.to && <button type="button" className="del plain" disabled={busy} onClick={async () => { if (await act({ do: "status", code: due.code, to: due.to }, due.to === "out" ? "In mare, saldo ancora aperto" : "Rientrato, saldo ancora aperto")) out(); }}>{due.to === "out" ? "Parte adesso, paga dopo" : "Rientra, paga dopo"}</button>}
      </div>
    </dialog>
  );
}
export function Money({ s, act, open, openTrip }: { s: State; act: Act; open: (d: Due) => void; openTrip: (code: string, day: string) => void }) {
  const [n, setN] = useState<"7" | "30" | "90" | "365">("30"), [tab, setTab] = useState<"open" | "moves" | "back">("open"), { x, bad, old } = useGet<Insight>(`/api/admin/stats?n=${n}&v=${s.log[0]?.at ?? ""}`);
  const [f, setF] = useState<Method | "all">("all");
  if (!x) return <section><header className="ad-h"><h1>Pagamenti</h1></header><Wait bad={bad} /></section>;
  const M = x.pays.filter((p) => f === "all" || p.method === f), L = { "7": "7 giorni", "30": "30 giorni", "90": "3 mesi", "365": "Un anno" };
  return (
    <section data-old={old || undefined}>
      <header className="ad-h"><h1>Pagamenti</h1><button type="button" className="rnd" aria-label="Scarica per Excel" onClick={() => csv(`pagamenti-${todayRome()}.csv`, [["Data", "Cliente", "Codice", "Tipo", "Metodo", "Importo"], ...x.pays.map((p) => [p.day, p.name, p.code, p.kind === "deposit" ? "acconto" : p.kind === "refund" ? "rimborso" : "saldo", MET[p.method], p.amount])])}><Ico n="down" /></button></header>
      <Seg label="Periodo" v={n} set={setN} L={[["7", "7 giorni"], ["30", "30 giorni"], ["90", "3 mesi"], ["365", "Anno"]]} />
      <div className="card big money"><p className="lb">Incassato, {L[n].toLowerCase()}</p><p className="hero-n"><Num to={x.income} f={eur} /><Delta a={x.income} b={x.income0} /></p><Trend bars days={x.days} v={x.cash} f={eur} unit="Incassi" /></div>
      <div className="two"><div className="card"><h2>Come pagano</h2><Bars L={x.method.map((m) => ({ k: MET[m.k], v: m.v }))} f={eur} /></div>
        <div className="card"><h2>Contanti sul molo</h2><p>Il cliente può scegliere di pagare tutto quando arriva. Per confermare lascia comunque una carta, senza addebito.</p><label className="sw"><input type="checkbox" checked={s.settings.cashOk} onChange={(e) => act({ do: "settings", value: { cashOk: e.target.checked } }, e.target.checked ? "Contanti accettati" : "Solo acconto online")} /><span>{s.settings.cashOk ? "Contanti accettati" : "Solo acconto online"}</span></label></div></div>
      <Seg label="Elenco" v={tab} set={setTab} L={[["open", "Da incassare"], ["moves", "Movimenti"], ["back", s.refunds.length ? `Rimborsi ${s.refunds.length}` : "Rimborsi"]]} />
      {tab === "open" && <><p className="sum">{eur(x.due)} da incassare sulle prossime uscite</p>{x.open.length ? <ul className="card rows">{x.open.map((o) => <li key={o.code}><div><button type="button" className="in2" onClick={() => openTrip(o.code, o.day)}><i className="ava">{o.name[0]}</i><span><b>{o.name}</b><small>{dd(o.day, { weekday: "short", day: "numeric", month: "short" })}, {o.way === "cash" ? (o.card ? "paga sul molo, carta verificata" : "paga sul molo") : "saldo dopo l'acconto"}</small></span></button><button type="button" className="cta" onClick={() => open(o)}>{eur(o.left)}</button></div></li>)}</ul> : <div className="card empty"><p>Tutto pagato.</p></div>}</>}
      {tab === "moves" && <><div className="chips dark">{(["all", "online", "cash", "pos", "transfer"] as const).map((k) => <button key={k} type="button" className={f === k ? "on" : undefined} aria-pressed={f === k} onClick={() => setF(k)}>{k === "all" ? "Tutti" : MET[k]}</button>)}</div>{M.length ? <ul className="card rows">{M.map((p) => <li key={p.id + p.code}><button type="button" onClick={() => openTrip(p.code, "")}><i className="ava" data-k={p.kind}><Ico n={p.kind === "refund" ? "back" : MI[p.method]} /></i><span><b>{p.name}</b><small>{p.kind === "deposit" ? "Acconto" : p.kind === "refund" ? "Rimborso" : "Saldo"}, {MET[p.method].toLowerCase()}{p.sim ? " (simulato)" : ""}, {dd(p.day, { day: "numeric", month: "short" })}</small></span><strong data-neg={p.amount < 0 || undefined}>{eur(p.amount)}</strong></button></li>)}</ul> : <div className="card empty"><p>Nessun movimento.</p></div>}</>}
      {tab === "back" && (s.refunds.length ? <ul className="card rows">{s.refunds.map((r) => <li key={r.code}><div><i className="ava"><Ico n="euro" /></i><span><b>{r.name}</b><small>{r.code}, uscita del {dd(r.day, { day: "numeric", month: "short" })}</small></span><button type="button" className="cta" onClick={() => act({ do: "refunded", code: r.code }, `Rimborso di ${eur(r.due)} segnato`)}>Reso {eur(r.due)}</button></div></li>)}</ul> : <div className="card empty"><p>Nessun rimborso da fare.</p></div>)}
      {x.demo && <Demo />}
    </section>
  );
}
