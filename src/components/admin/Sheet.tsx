"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOARDING, BOARDING_NAME, BOATS, eur, rentalPrice, todayRome, TOUR_IDS, tourPrice } from "@/lib/fleet";
import { type Key } from "@/lib/i18n";
import { leave, useDrag } from "../drag";
import type { TourId } from "@/lib/types";
import { DayPick } from "./DayPick";
import { type Act, type B, dd, Ico, IT, LING, Seg, ST, type State, Step } from "./kit";
import { type Due, MET } from "./Money";
import { Sure } from "./Sure";

export function Sheet({ b, s, close, act, talk, collect }: { b: B; s: State; close: () => void; act: Act; talk: (code: string) => void; collect: (d: Due) => void }) {
  const [day, setDay] = useState(b.day), [unit, setUnit] = useState(b.unitId), [alt, setAlt] = useState<string[] | null>(null), ref = useRef<HTMLDialogElement>(null), block = b.status === "block";
  const out = useCallback(() => leave(ref.current), []);
  useEffect(() => { ref.current?.showModal(); }, []);
  useDrag(ref, ".grip, .in > .unit, .in > h2, .in > .st", out);
  const go = async (x: object, m: string) => { if (await act(x, m)) out(); };
  return (
    <dialog ref={ref} className="drawer" onClose={close} onCancel={(e) => { e.preventDefault(); out(); }} onClick={(e) => { if (e.target === ref.current) out(); }}>
      <div className="in"><i className="grip" /><button type="button" className="x" aria-label="Chiudi" onClick={() => out()}><Ico n="x" /></button>
        <span className="unit" data-st={b.status}>{b.unitId}</span><h2>{b.name}</h2><p className="st">{ST[b.status]}, <span className="code">{b.code}</span></p>
        {!block && <p className="quick"><a href={`tel:${b.phone.replace(/ /g, "")}`}><Ico n="tel" />Chiama</a><a href={`https://wa.me/${b.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"><Ico n="link" />WhatsApp</a><button type="button" onClick={() => { out(); talk(b.code); }}><Ico n="msg" />Scrivi</button></p>}
        {!block && ["confirmed", "out", "done"].includes(b.status) && <div className="paid" data-ok={b.paid >= b.total || undefined}><p><b>{b.paid >= b.total ? "Tutto pagato" : `${eur(b.total - b.paid)} da incassare`}</b><small>{b.way === "cash" ? "contanti sul molo" : "acconto online"}{b.card ? `, carta •••• ${b.card.last4} verificata (prova)` : ""}{b.discount ? `, codice ${b.discount.code} −${eur(b.discount.off)}` : ""}</small></p>{b.paid < b.total && <button type="button" className="cta" onClick={() => collect({ code: b.code, name: b.name, left: b.total - b.paid })}>Incassa</button>}</div>}
        <dl><div><dt>Giorno</dt><dd>{dd(b.day)}</dd></div>{!block && <><div><dt>Orario</dt><dd>{b.start}–{b.end}</dd></div><div><dt>Gommone</dt><dd>{BOATS[b.boat].name} ({b.unitId})</dd></div><div><dt>Persone</dt><dd>{b.pax}</dd></div><div><dt>Imbarco</dt><dd>{BOARDING_NAME[b.boarding]}</dd></div><div><dt>{b.tour ? "Tour" : "Formula"}</dt><dd>{b.tour ? IT[`t_${b.tour}` as Key] : "noleggio"}</dd></div><div><dt>Totale</dt><dd>{eur(b.total)}</dd></div><div><dt>Versato</dt><dd>{eur(b.paid)}{(b.payments?.length ?? 0) > 0 && <small className="pays">{b.payments!.map((p) => `${eur(p.amount)} ${MET[p.method].toLowerCase()}, ${new Date(p.at).toLocaleDateString("it", { day: "numeric", month: "short" })}`).join(" · ")}</small>}</dd></div>{b.route.length > 0 && <div><dt>Rotta</dt><dd>{b.route.map((r) => IT[`p_${r}` as Key].split(" · ")[0]).join(" → ")}</dd></div>}{(b.crew?.length ?? 0) > 0 && <div><dt>Invitati</dt><dd>{b.crew!.map((c) => `${c.name}${c.state === "in" ? "" : c.state === "out" ? " (no)" : " (?)"}`).join(", ")}</dd></div>}{b.note && <div><dt>Nota</dt><dd>{b.note}</dd></div>}</>}</dl>
        {["confirmed", "weather"].includes(b.status) && <><h3>Sposta</h3><div className="row"><DayPick label="Nuovo giorno" value={day} set={setDay} min={todayRome()} only /><select aria-label="Gommone" value={unit} onChange={(e) => setUnit(e.target.value)}>{s.units.filter((u) => u.boat === b.boat).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select><button type="button" className="btn on" disabled={day === b.day && unit === b.unitId} onClick={() => go({ do: "move", code: b.code, day, unit }, "Prenotazione spostata")}>Sposta</button></div>
          <h3>Maltempo</h3>{alt === null ? <button type="button" className="btn" onClick={async () => setAlt(((await act({ do: "alt", code: b.code }, "Date libere trovate"))?.days as string[]) ?? [])}>Cerca date alternative</button> : <><p>{alt.length ? "Proponi queste date, oppure rimborso:" : "Nessuna data libera vicina: resta il rimborso."}</p><p className="alt">{alt.map((x) => <span key={x}>{dd(x, { weekday: "short", day: "numeric", month: "short" })}</span>)}</p><button type="button" className="btn on" onClick={() => go({ do: "weather", code: b.code, days: alt }, `Proposta inviata a ${b.name}`)}>Scrivi al cliente in {LING[b.lang]}</button></>}</>}
        {!["cancelled", "done"].includes(b.status) && <Sure className="del" ask={block ? "Il gommone torna prenotabile." : `Annullare? A ${b.name} spetta il rimborso di ${eur(b.paid)}.`} yes={block ? "Sblocca" : "Sì, annulla"} onYes={() => go({ do: "cancel", code: b.code }, block ? "Sbloccato" : "Prenotazione annullata")}>{block ? "Togli il blocco" : "Annulla prenotazione"}</Sure>}
      </div>
    </dialog>
  );
}

/** Una casella libera: ci metti una prenotazione presa al telefono, oppure fermi il gommone (anche per più giorni). */
export function Slot({ unit: u0, day: d0, s, close, act }: { unit: string; day: string; s: State; close: () => void; act: Act }) {
  const [tab, setTab] = useState<"new" | "stop">("new"), [unit, setUnit] = useState(u0), [day, setDay] = useState(d0), [to, setTo] = useState(d0), [n, setN] = useState("Manutenzione"), [busy, setBusy] = useState(false), ref = useRef<HTMLDialogElement>(null), out = useCallback(() => leave(ref.current), []);
  const [f, setF] = useState({ name: "", phone: "", email: "", boarding: "concaverde", tour: "", total: "" }), [pax, setPax] = useState(4), u = s.units.find((x) => x.id === unit)!, max = BOATS[u.boat].max, p = Math.min(pax, max), tour = u.boat === "c960" ? f.tour : "";
  const list = day ? (tour ? tourPrice(s.settings, tour as TourId, day) : rentalPrice(s.settings, u.boat, p, day)) : null, total = +f.total || list || 0, ok = f.name.trim().length > 1 && f.phone.replace(/\D/g, "").length > 5 && total > 0;
  useEffect(() => { ref.current?.showModal(); }, []);
  useDrag(ref, ".grip, .in > .unit, .in > h2, .in > .st", out);
  const T = (k: keyof typeof f, l: string, a: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label className="inp"><span>{l}</span><input value={f[k]} maxLength={80} {...a} onChange={(e) => setF((o) => ({ ...o, [k]: e.target.value }))} /></label>;
  return (
    <dialog ref={ref} className="drawer" onClose={close} onCancel={(e) => { e.preventDefault(); out(); }} onClick={(e) => { if (e.target === ref.current) out(); }}>
      <form className="in ed" onSubmit={async (e) => {
        e.preventDefault(); if (busy) return; setBusy(true); const when = dd(day, { day: "numeric", month: "short" });
        const r = tab === "new" ? await act({ do: "new", unit, day, ...f, tour, total, pax: p }, `${f.name.trim()} prenotato, ${when}`) : await act({ do: "block", unit, day, to, note: n }, `${u.name} fermo ${to > day ? `dal ${when} al ${dd(to, { day: "numeric", month: "short" })}` : when}`);
        setBusy(false); if (r) out();
      }}>
        <i className="grip" /><button type="button" className="x" aria-label="Chiudi" onClick={out}><Ico n="x" /></button>
        <span className="unit" data-st={tab === "new" ? "confirmed" : "block"}>{unit}</span><h2>{dd(day, { weekday: "long", day: "numeric", month: "long" })}</h2>
        <Seg label="Cosa fare" v={tab} set={setTab} L={[["new", "Prenota"], ["stop", "Ferma"]]} />
        <div className="row two2"><label className="inp"><span>Gommone</span><select value={unit} onChange={(e) => setUnit(e.target.value)}>{s.units.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label><div className="inp"><span>{tab === "stop" ? "Dal" : "Giorno"}</span><DayPick label="Giorno" value={day} set={(d) => { setDay(d); if (to < d) setTo(d); }} min={todayRome()} only /></div></div>
        {tab === "new" ? <>
          {T("name", "Nome e cognome", { autoComplete: "off" })}{T("phone", "Telefono", { type: "tel", autoComplete: "off" })}
          <div className="row ppl"><span>Persone</span><Step label="Persone" min={1} max={max} v={p} set={setPax} /></div>
          <div className="row two2"><label className="inp"><span>Imbarco</span><select value={f.boarding} onChange={(e) => setF({ ...f, boarding: e.target.value })}>{BOARDING.map((x) => <option key={x} value={x}>{BOARDING_NAME[x]}</option>)}</select></label>
            {u.boat === "c960" && <label className="inp"><span>Formula</span><select value={f.tour} onChange={(e) => setF({ ...f, tour: e.target.value })}><option value="">Noleggio</option>{TOUR_IDS.map((x) => <option key={x} value={x}>{IT[`t_${x}` as Key]}</option>)}</select></label>}
            <label className="inp"><span>Prezzo (€)</span><input inputMode="numeric" value={f.total} placeholder={list ? String(list) : "fuori listino"} onChange={(e) => setF({ ...f, total: e.target.value.replace(/\D/g, "") })} /></label></div>
          {T("email", "Email, se vuole la conferma", { type: "email", autoComplete: "off" })}
          <button className="bow" disabled={busy || !ok}><span>Prenota{total ? `, ${eur(total)}` : ""}</span></button>
        </> : <>
          <div className="chips wrapx">{["Manutenzione", "Uso privato", "Prenotato altrove"].map((x) => <button key={x} type="button" className={n === x ? "on" : undefined} aria-pressed={n === x} onClick={() => setN(x)}>{x}</button>)}</div>
          <div className="row two2"><div className="inp"><span>Fino al</span><DayPick label="Fino al" value={to} set={setTo} min={day} only /></div><label className="inp"><span>Motivo</span><input value={n} maxLength={80} onChange={(e) => setN(e.target.value)} /></label></div>
          <p className="fine">Nei giorni fermi nessuno può prenotarlo. I giorni già prenotati restano come sono.</p>
          <button className="bow" disabled={busy}><span>Ferma il gommone</span></button></>}
      </form>
    </dialog>
  );
}
