"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BOATS, eur, todayRome } from "@/lib/fleet";
import type { Client } from "@/lib/server/insight";
import { leave, useDrag } from "../drag";
import { copy, csv, dd, Ico, LING, Seg, ST, useGet, Wait } from "./kit";

const send = async (url: string, body: object) => { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(); return r.json(); };
export function People({ say, openTrip }: { say: (t: string) => void; openTrip: (code: string, day: string) => void }) {
  const { x, bad, load } = useGet<{ clients: Client[] }>("/api/admin/clients"), [q, setQ] = useState(""), [v, setV] = useState<"all" | "next" | "back">("all"), [sel, setSel] = useState<string | null>(null), [max, setMax] = useState(40);
  const L = useMemo(() => { const k = q.trim().toLowerCase(), d = k.replace(/\D/g, ""); return (x?.clients ?? []).filter((c) => (v === "all" || (v === "next" ? c.next : c.trips > 1)) && (!k || c.name.toLowerCase().includes(k) || c.email.includes(k) || (d.length > 2 && c.phone.replace(/\D/g, "").includes(d)) || c.list.some((b) => b.code.toLowerCase().includes(k)))); }, [x, q, v]), c = x?.clients.find((k) => k.id === sel);
  if (!x) return <section><header className="ad-h"><h1>Clienti</h1></header><Wait bad={bad} /></section>;
  return (
    <section>
      <header className="ad-h"><h1>Clienti<small>{x.clients.length} in tutto, {x.clients.filter((k) => k.trips > 1).length} sono tornati</small></h1><button type="button" className="rnd" aria-label="Scarica per Excel" onClick={() => csv(`clienti-${todayRome()}.csv`, [["Nome", "Email", "Telefono", "Lingua", "Uscite", "Totale", "Prossima", "Nota"], ...L.map((k) => [k.name, k.email, k.phone, LING[k.lang], k.trips, k.spent, k.next ?? "", k.note])])}><Ico n="down" /></button></header>
      <label className="find"><Ico n="find" /><input type="search" value={q} placeholder="Nome, email, telefono o codice" aria-label="Cerca un cliente" onChange={(e) => { setQ(e.target.value); setMax(40); }} /></label>
      <Seg label="Quali clienti" v={v} set={(k) => { setV(k); setMax(40); }} L={[["all", "Tutti"], ["next", "In arrivo"], ["back", "Abituali"]]} />
      {L.length ? <ul className="card rows">{L.slice(0, max).map((k) => <li key={k.id}><button type="button" onClick={() => setSel(k.id)}><i className="ava">{k.name[0]}</i><span><b>{k.name}</b><small>{k.trips} {k.trips === 1 ? "uscita" : "uscite"}, {eur(k.spent)}{k.note ? ", con nota" : ""}</small></span>{k.next ? <em className="day"><b>{dd(k.next, { day: "numeric" })}</b>{dd(k.next, { month: "short" })}</em> : <Ico n="chev" />}</button></li>)}</ul> : <div className="card empty"><p>Nessun cliente trovato.</p></div>}
      {L.length > max && <button type="button" className="btn lite" onClick={() => setMax(max + 60)}>Mostra altri {Math.min(60, L.length - max)}</button>}
      {c && <Person key={c.id} c={c} close={() => setSel(null)} say={say} openTrip={openTrip} reload={load} />}
    </section>
  );
}
function Person({ c, close, say, openTrip, reload }: { c: Client; close: () => void; say: (t: string) => void; openTrip: (code: string, day: string) => void; reload: () => Promise<void> }) {
  const [note, setNote] = useState(c.note), [gift, setGift] = useState(""), [pct, setPct] = useState(10), [busy, setBusy] = useState(false), ref = useRef<HTMLDialogElement>(null), out = useCallback(() => leave(ref.current), []), tel = c.phone.replace(/\D/g, "");
  useEffect(() => { ref.current?.showModal(); }, []);
  useDrag(ref, ".grip, .in > h2, .in > .st, .in > .ava", out);
  const give = async () => { setBusy(true); const code = (c.name.normalize("NFD").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) || "AMICO") + Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[^A-Z0-9]/g, "7"); try { await send("/api/admin/promo", { do: "coupon", fresh: true, code, kind: "pct", value: pct, max: 1, note: `Per ${c.name}`.slice(0, 80) }); setGift(code); say("Codice pronto"); } catch { say("Non riuscito. Riprova."); } setBusy(false); };
  const text = `Ciao ${c.name.split(" ")[0]}, per la prossima uscita con Lo Squalo Bianco hai il ${pct}% di sconto. Codice ${gift}: ${typeof location === "undefined" ? "" : location.origin}/${c.lang}/prenota?code=${gift}`;
  return (
    <dialog ref={ref} className="drawer" onClose={close} onCancel={(e) => { e.preventDefault(); out(); }} onClick={(e) => { if (e.target === ref.current) out(); }}>
      <div className="in"><i className="grip" /><button type="button" className="x" aria-label="Chiudi" onClick={out}><Ico n="x" /></button>
        <i className="ava big">{c.name[0]}</i><h2>{c.name}</h2><p className="st">{LING[c.lang]}{c.news ? ", iscritto alle novità" : ""}</p>
        <p className="quick"><a href={`tel:${c.phone.replace(/ /g, "")}`}><Ico n="tel" />Chiama</a><a href={`https://wa.me/${tel}`} target="_blank" rel="noreferrer"><Ico n="link" />WhatsApp</a>{c.email ? <a href={`mailto:${c.email}`}><Ico n="mail" />Email</a> : <span aria-disabled="true"><Ico n="mail" />Senza email</span>}</p>
        <div className="trio in3"><p><b>{c.trips}</b>{c.trips === 1 ? "uscita" : "uscite"}</p><p><b>{eur(c.spent)}</b>in tutto</p><p><b>{c.next ? dd(c.next, { day: "numeric", month: "short" }) : "–"}</b>prossima</p></div>
        <h3>Uscite</h3><ul className="plain full">{c.list.map((b) => <li key={b.code}><button type="button" className="trp" onClick={() => { out(); openTrip(b.code, b.day); }}><span><b>{dd(b.day, { day: "numeric", month: "long", year: "numeric" })}</b><small>{BOATS[b.boat].name}, {b.pax} pers., {ST[b.status]}</small></span><strong>{eur(b.total)}</strong></button></li>)}{!c.list.length && <li>Nessuna uscita{c.off ? `, ${c.off} annullate` : ""}.</li>}</ul>
        <h3>Nota per la squadra</h3><textarea className="memo" rows={2} maxLength={500} value={note} placeholder="Per esempio: porta sempre il cane" aria-label="Nota per la squadra" onChange={(e) => setNote(e.target.value)} />{note !== c.note && <button type="button" className="btn on" onClick={async () => { try { await send("/api/admin/clients", { email: c.id, note }); await reload(); say("Nota salvata"); } catch { say("Non riuscito. Riprova."); } }}>Salva nota</button>}
        <h3>Regala uno sconto</h3>{gift ? <div className="gift"><b>{gift}</b><p>{pct}%, vale una volta</p><div className="row"><button type="button" className="btn on" onClick={async () => say((await copy(text)) ? "Messaggio copiato" : "Copia non riuscita")}><Ico n="copy" />Copia</button><a className="btn" href={`https://wa.me/${tel}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">WhatsApp</a></div></div>
          : <div className="row"><div className="chips wrapx">{[5, 10, 15, 20].map((k) => <button key={k} type="button" className={pct === k ? "on" : undefined} aria-pressed={pct === k} onClick={() => setPct(k)}>{k}%</button>)}</div><button type="button" className="btn on" disabled={busy} onClick={give}>Crea codice</button></div>}
      </div>
    </dialog>
  );
}
