"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOARDING_NAME, BOATS, eur } from "@/lib/fleet";
import { type Key } from "@/lib/i18n";
import { leave, useDrag } from "../drag";
import { type Act, type B, dd, Ico, IT, LING, ST, type State } from "./kit";
import { Sure } from "./Sure";

export function Sheet({ b, s, close, act, talk }: { b: B; s: State; close: () => void; act: Act; talk: (code: string) => void }) {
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
        <dl><div><dt>Giorno</dt><dd>{dd(b.day)}</dd></div>{!block && <><div><dt>Orario</dt><dd>{b.start}–{b.end}</dd></div><div><dt>Gommone</dt><dd>{BOATS[b.boat].name} ({b.unitId})</dd></div><div><dt>Persone</dt><dd>{b.pax}</dd></div><div><dt>Imbarco</dt><dd>{BOARDING_NAME[b.boarding]}</dd></div><div><dt>{b.tour ? "Tour" : "Formula"}</dt><dd>{b.tour ? IT[`t_${b.tour}` as Key] : "noleggio"}</dd></div><div><dt>Totale</dt><dd>{eur(b.total)}</dd></div><div><dt>Versato</dt><dd>{eur(b.paid)}</dd></div>{b.route.length > 0 && <div><dt>Rotta</dt><dd>{b.route.map((r) => IT[`p_${r}` as Key].split(" · ")[0]).join(" → ")}</dd></div>}{(b.crew?.length ?? 0) > 0 && <div><dt>Invitati</dt><dd>{b.crew!.map((c) => `${c.name}${c.state === "in" ? "" : c.state === "out" ? " (no)" : " (?)"}`).join(", ")}</dd></div>}{b.note && <div><dt>Nota</dt><dd>{b.note}</dd></div>}</>}</dl>
        {["confirmed", "weather"].includes(b.status) && <><h3>Sposta</h3><div className="row"><input type="date" aria-label="Nuovo giorno" value={day} onChange={(e) => setDay(e.target.value)} /><select aria-label="Gommone" value={unit} onChange={(e) => setUnit(e.target.value)}>{s.units.filter((u) => u.boat === b.boat).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select><button type="button" className="btn on" disabled={day === b.day && unit === b.unitId} onClick={() => go({ do: "move", code: b.code, day, unit }, "Prenotazione spostata")}>Sposta</button></div>
          <h3>Maltempo</h3>{alt === null ? <button type="button" className="btn" onClick={async () => setAlt(((await act({ do: "alt", code: b.code }, "Date libere trovate"))?.days as string[]) ?? [])}>Cerca date alternative</button> : <><p>{alt.length ? "Proponi queste date, oppure rimborso:" : "Nessuna data libera vicina: resta il rimborso."}</p><p className="alt">{alt.map((x) => <span key={x}>{dd(x, { weekday: "short", day: "numeric", month: "short" })}</span>)}</p><button type="button" className="btn on" onClick={() => go({ do: "weather", code: b.code, days: alt }, `Proposta inviata a ${b.name}`)}>Scrivi al cliente in {LING[b.lang]}</button></>}</>}
        {!["cancelled", "done"].includes(b.status) && <Sure className="del" ask={block ? "Il gommone torna prenotabile." : `Annullare? A ${b.name} spetta il rimborso di ${eur(b.paid)}.`} yes={block ? "Sblocca" : "Sì, annulla"} onYes={() => go({ do: "cancel", code: b.code }, block ? "Sbloccato" : "Prenotazione annullata")}>{block ? "Togli il blocco" : "Annulla prenotazione"}</Sure>}
      </div>
    </dialog>
  );
}

/** Fermare un gommone per un giorno: manutenzione, uso privato, altro. */
export function Block({ unit, day, close, act }: { unit: { id: string; name: string }; day: string; close: () => void; act: Act }) {
  const [n, setN] = useState("Manutenzione"), ref = useRef<HTMLDialogElement>(null);
  const out = useCallback(() => leave(ref.current), []);
  useEffect(() => { ref.current?.showModal(); }, []);
  useDrag(ref, ".grip, .in > .unit, .in > h2, .in > .st", out);
  return (
    <dialog ref={ref} className="drawer small" onClose={close} onCancel={(e) => { e.preventDefault(); out(); }} onClick={(e) => { if (e.target === ref.current) out(); }}>
      <form className="in" onSubmit={async (e) => { e.preventDefault(); if (await act({ do: "block", unit: unit.id, day, note: n }, `${unit.name} fermo ${dd(day, { day: "numeric", month: "short" })}`)) out(); }}>
        <i className="grip" /><button type="button" className="x" aria-label="Chiudi" onClick={() => out()}><Ico n="x" /></button>
        <span className="unit" data-st="block">{unit.id}</span><h2>{unit.name}</h2><p className="st">Fermo {dd(day)}: nessuno potrà prenotarlo.</p>
        <div className="chips wrapx">{["Manutenzione", "Uso privato", "Prenotato al telefono"].map((x) => <button key={x} type="button" className={n === x ? "on" : undefined} aria-pressed={n === x} onClick={() => setN(x)}>{x}</button>)}</div>
        <label className="inp"><span>Motivo</span><input value={n} maxLength={120} onChange={(e) => setN(e.target.value)} /></label>
        <button className="bow"><span>Ferma il gommone</span></button>
      </form>
    </dialog>
  );
}
