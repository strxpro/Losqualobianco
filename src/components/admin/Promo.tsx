"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Promo } from "@/app/api/admin/promo/route";
import { BOAT_IDS, BOATS, eur, rentalPrice, todayRome } from "@/lib/fleet";
import type { BoatId, Coupon } from "@/lib/types";
import { leave, useDrag } from "../drag";
import { Star } from "../ReviewForm";
import { DayPick } from "./DayPick";
import { ago, copy, dd, Ico, LING, Seg, type State, Step, useGet, Wait } from "./kit";
import { Sure } from "./Sure";

/** Dati di sconti, commenti e novità: ogni azione restituisce già la lista aggiornata. */
export function usePromo(say: (t: string) => void, after: () => void) {
  const { x, bad, set } = useGet<Promo>("/api/admin/promo");
  const go = async (body: object, ok: string) => { try { const r = await fetch("/api/admin/promo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) { say(j.error === "exists" ? "Questo codice esiste già." : j.error === "fields" ? "Controlla codice e valore." : "Non riuscito. Riprova."); return null; } set(j); navigator.vibrate?.(10); say(ok); after(); return j as Promo; } catch { say("Connessione interrotta. Riprova."); return null; } };
  return { x, bad, go };
}
type Go = ReturnType<typeof usePromo>["go"];
type Full = Promo["coupons"][number];
const off = (c: Pick<Coupon, "kind" | "value">) => (c.kind === "pct" ? `${c.value}%` : eur(c.value));
const rules = (c: Coupon) => [c.minPax && c.maxPax ? `da ${c.minPax} a ${c.maxPax} persone` : c.minPax ? `da ${c.minPax} persone` : c.maxPax ? `fino a ${c.maxPax} persone` : "", c.once ? "una volta per cliente" : "", c.until ? `si usa fino al ${dd(c.until, { day: "numeric", month: "short" })}` : "", c.tripFrom || c.tripTo ? `per uscite ${c.tripFrom ? `dal ${dd(c.tripFrom, { day: "numeric", month: "short" })} ` : ""}${c.tripTo ? `al ${dd(c.tripTo, { day: "numeric", month: "short" })}` : ""}`.trim() : "", c.boats?.length ? c.boats.map((b) => BOATS[b].name).join(", ") : ""].filter(Boolean).join(", ") || "vale per tutti, sempre";
const state = (c: Full) => (!c.active ? "spento" : c.until && c.until < todayRome() ? "scaduto" : c.max && c.uses >= c.max ? "esaurito" : "");

export function Coupons({ s, say, after }: { s: State; say: (t: string) => void; after: () => void }) {
  const { x, bad, go } = usePromo(say, after), [ed, setEd] = useState<Partial<Full> | null>(null);
  if (!x) return <section><header className="ad-h"><h1>Sconti</h1></header><Wait bad={bad} /></section>;
  const given = x.coupons.reduce((n, c) => n + c.off, 0);
  return (
    <section>
      <header className="ad-h"><h1>Sconti<small>{x.coupons.length} codici, {eur(given)} di sconto usati</small></h1><button type="button" className="bow" onClick={() => setEd({})}><Ico n="plus" /><span>Nuovo</span></button></header>
      {x.coupons.length ? <ul className="tks">{x.coupons.map((c) => { const st = state(c); return (
        <li key={c.code} data-off={st ? "" : undefined}><button type="button" onClick={() => setEd(c)}><span className="tk-v">{off(c)}</span><span className="tk-b"><b>{c.code}</b><small>{rules(c)}</small>{c.note && <small className="nt">{c.note}</small>}<span className="tk-u"><i><em style={{ transform: `scaleX(${c.max ? Math.min(1, c.uses / c.max) : 0})` }} /></i>{c.uses}{c.max ? ` di ${c.max}` : ""} {c.uses === 1 && !c.max ? "uso" : "usi"}</span></span>{st && <em className="tk-s">{st}</em>}</button></li>); })}</ul> : <div className="card empty"><p>Nessun codice. Creane uno: il cliente lo scrive prima di pagare.</p></div>}
      {ed && <Editor c={ed} s={s} go={go} say={say} close={() => setEd(null)} />}
    </section>
  );
}
function Editor({ c, s, go, say, close }: { c: Partial<Full>; s: State; go: Go; say: (t: string) => void; close: () => void }) {
  const fresh = !c.code, [v, setV] = useState(() => ({ code: c.code ?? "", kind: c.kind ?? ("pct" as "pct" | "eur"), value: c.value ?? 10, active: c.active ?? true, note: c.note ?? "", max: c.max ?? 0, once: c.once ?? false, minPax: c.minPax ?? 1, maxPax: c.maxPax ?? 12, until: c.until ?? "", tripFrom: c.tripFrom ?? "", tripTo: c.tripTo ?? "", boats: c.boats ?? ([] as BoatId[]) })), [busy, setBusy] = useState(false), ref = useRef<HTMLDialogElement>(null), out = useCallback(() => leave(ref.current), []);
  const up = (k: Partial<typeof v>) => setV((o) => ({ ...o, ...k })), t = todayRome(), price = rentalPrice(s.settings, "lomac", 8, "2027-08-10") ?? 300, cut = Math.min(price - 1, Math.round(v.kind === "pct" ? (price * v.value) / 100 : v.value)), lim = v.kind === "pct" ? 100 : 2000;
  useEffect(() => { ref.current?.showModal(); }, []);
  useDrag(ref, ".grip, .in > h2, .tkp", out);
  const save = async () => { setBusy(true); const j = await go({ do: "coupon", fresh, ...v, max: v.max || "", minPax: v.minPax > 1 ? v.minPax : "", maxPax: v.maxPax < 12 ? v.maxPax : "" }, fresh ? `Codice ${v.code} attivo` : "Codice salvato"); setBusy(false); if (j) out(); };
  const link = `${typeof location === "undefined" ? "" : location.origin}/it/prenota?code=${v.code}`, text = `Con il codice ${v.code} hai ${v.kind === "pct" ? `il ${v.value}%` : eur(v.value)} di sconto sull'uscita in gommone: ${link}`;
  return (
    <dialog ref={ref} className="drawer" onClose={close} onCancel={(e) => { e.preventDefault(); out(); }} onClick={(e) => { if (e.target === ref.current) out(); }}>
      <div className="in ed"><i className="grip" /><button type="button" className="x" aria-label="Chiudi" onClick={out}><Ico n="x" /></button>
        <h2>{fresh ? "Nuovo codice" : "Codice"}</h2>
        <div className="tkp" data-off={!v.active || undefined}><span className="tk-v" key={v.kind + v.value}>{off(v)}</span><span className="tk-b"><b>{v.code || "IL TUO CODICE"}</b><small>8 persone in alta stagione: {eur(price)} → {eur(price - cut)}</small></span></div>
        <div className="row code"><label className="inp"><span>Codice</span><input value={v.code} readOnly={!fresh} maxLength={20} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ESTATE27" onChange={(e) => up({ code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} /></label>{fresh && <button type="button" className="btn" onClick={() => up({ code: `${["MARE", "ONDA", "SQUALO", "VENTO", "CALA"][Math.floor(Math.random() * 5)]}${10 + Math.floor(Math.random() * 90)}` })}>Inventa</button>}</div>
        <Seg label="Tipo di sconto" v={v.kind} set={(k) => up({ kind: k, value: k === "pct" ? Math.min(v.value, 50) : v.value })} L={[["pct", "Percentuale"], ["eur", "Euro"]]} />
        <div className="pct"><input type="range" aria-label="Valore dello sconto" min={5} max={v.kind === "pct" ? 50 : 200} step={5} value={Math.min(v.value, v.kind === "pct" ? 50 : 200)} onChange={(e) => up({ value: +e.target.value })} /><label className="vv"><input inputMode="numeric" aria-label="Valore esatto" value={v.value || ""} onChange={(e) => up({ value: Math.min(lim, +e.target.value.replace(/\D/g, "") || 0) })} />{v.kind === "pct" ? "%" : "€"}</label></div>
        <h3>Quante volte si può usare</h3><div className="chips wrapx">{[0, 1, 10, 25, 50, 100].map((k) => <button key={k} type="button" className={v.max === k ? "on" : undefined} aria-pressed={v.max === k} onClick={() => up({ max: k })}>{k || "Senza limite"}</button>)}<label className="numx"><input inputMode="numeric" placeholder="altro" aria-label="Altro numero di usi" value={[0, 1, 10, 25, 50, 100].includes(v.max) ? "" : v.max} onChange={(e) => up({ max: +e.target.value.replace(/\D/g, "").slice(0, 5) || 0 })} /></label></div>
        <label className="sw"><input type="checkbox" checked={v.once} onChange={(e) => up({ once: e.target.checked })} /><span>Una volta per cliente</span></label>
        <h3>Persone a bordo</h3><div className="row ppl"><span>da</span><Step label="Minimo persone" min={1} max={v.maxPax} v={v.minPax} set={(n) => up({ minPax: n })} /><span>a</span><Step label="Massimo persone" min={v.minPax} max={12} v={v.maxPax} set={(n) => up({ maxPax: n })} /></div>
        <h3>Quando vale</h3><dl className="when"><div><dt>Si usa fino al</dt><dd><DayPick label="Si usa fino al" value={v.until} set={(d) => up({ until: d })} min={t} clear="Senza scadenza" /></dd></div><div><dt>Uscite dal</dt><dd><DayPick label="Uscite dal" value={v.tripFrom} set={(d) => up({ tripFrom: d, ...(v.tripTo && d > v.tripTo ? { tripTo: d } : {}) })} only start={s.from} clear="Qualsiasi giorno" /></dd></div><div><dt>Uscite al</dt><dd><DayPick label="Uscite al" value={v.tripTo} set={(d) => up({ tripTo: d })} min={v.tripFrom || undefined} only start={v.tripFrom || s.from} clear="Qualsiasi giorno" /></dd></div></dl>
        <h3>Solo per alcuni gommoni</h3><div className="chips wrapx">{BOAT_IDS.map((b) => { const on = v.boats.includes(b); return <button key={b} type="button" className={on ? "on" : undefined} aria-pressed={on} onClick={() => up({ boats: on ? v.boats.filter((k) => k !== b) : [...v.boats, b] })}>{BOATS[b].name}</button>; })}</div>
        <label className="inp"><span>Nota per voi</span><input value={v.note} maxLength={80} placeholder="Per esempio: volantini hotel" onChange={(e) => up({ note: e.target.value })} /></label>
        <label className="sw"><input type="checkbox" checked={v.active} onChange={(e) => up({ active: e.target.checked })} /><span>{v.active ? "Attivo" : "Spento"}</span></label>
        <button type="button" className="bow" disabled={busy || v.code.length < 3 || !v.value} onClick={save}><span>{fresh ? "Attiva il codice" : "Salva"}</span></button>
        {!fresh && <><div className="row share"><button type="button" className="btn" onClick={async () => say((await copy(text)) ? "Messaggio copiato" : "Copia non riuscita")}><Ico n="copy" />Copia messaggio</button><a className="btn" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">WhatsApp</a></div><p className="fine">Usato {c.uses} {c.uses === 1 ? "volta" : "volte"}: {eur(c.off ?? 0)} di sconto su {eur(c.worth ?? 0)} di prenotazioni.</p><Sure className="del" ask={`Eliminare ${v.code}? Chi l'ha già usato non perde lo sconto.`} yes="Elimina" onYes={async () => { if (await go({ do: "uncoupon", code: v.code }, "Codice eliminato")) out(); }}>Elimina codice</Sure></>}
      </div>
    </dialog>
  );
}

export function Voices({ say, after }: { say: (t: string) => void; after: () => void }) {
  const { x, bad, go } = usePromo(say, after), [tab, setTab] = useState<"new" | "on" | "off">("new"), [re, setRe] = useState<{ id: string; t: string } | null>(null);
  if (!x) return <section><header className="ad-h"><h1>Commenti</h1></header><Wait bad={bad} /></section>;
  const n = (k: string) => x.reviews.filter((r) => r.state === k), L = n(tab), on = n("on"), avg = on.length ? on.reduce((a, r) => a + r.stars, 0) / on.length : 0;
  return (
    <section>
      <header className="ad-h"><h1>Commenti<small>{on.length ? `${avg.toLocaleString("it", { maximumFractionDigits: 1 })} su 5, ${on.length} sul sito` : "Li chiediamo da soli dopo ogni rientro"}</small></h1></header>
      <Seg label="Quali commenti" v={tab} set={setTab} L={[["new", n("new").length ? `Da leggere ${n("new").length}` : "Da leggere"], ["on", "Sul sito"], ["off", "Nascosti"]]} />
      {L.length ? <ul className="revs">{L.map((r) => <li key={r.id} className="card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.photo && <img src={r.photo} alt={`Foto di ${r.name}`} loading="lazy" />}
        <div><p className="po-s" role="img" aria-label={`${r.stars} su 5`}>{[1, 2, 3, 4, 5].map((k) => <Star key={k} on={k <= r.stars} />)}</p><p className="txt">{r.text}</p><p className="by"><b>{r.name}</b>, {LING[r.lang]}, {ago(r.at)}{r.code ? `, cliente ${r.code}` : ", senza prenotazione"}</p>
          {r.reply && re?.id !== r.id && <p className="rep"><b>La vostra risposta</b>{r.reply}</p>}
          {re?.id === r.id ? <><textarea className="memo" rows={3} autoFocus maxLength={500} value={re.t} aria-label="La vostra risposta" placeholder="Grazie…" onChange={(e) => setRe({ id: r.id, t: e.target.value })} /><div className="row"><button type="button" className="btn on" onClick={async () => { if (await go({ do: "review", id: r.id, reply: re.t }, "Risposta salvata")) setRe(null); }}>Salva</button><button type="button" className="btn" onClick={() => setRe(null)}>Annulla</button></div></>
            : <div className="row">{r.state !== "on" && <button type="button" className="cta" onClick={() => go({ do: "review", id: r.id, state: "on" }, "Commento sul sito")}>Pubblica</button>}{r.state !== "off" && <button type="button" className="btn" onClick={() => go({ do: "review", id: r.id, state: "off" }, "Commento nascosto")}>Nascondi</button>}<button type="button" className="btn" onClick={() => setRe({ id: r.id, t: r.reply ?? "" })}>{r.reply ? "Cambia risposta" : "Rispondi"}</button>{r.state === "off" && <Sure className="btn" ask="Eliminare per sempre commento e foto?" yes="Elimina" onYes={() => go({ do: "unreview", id: r.id }, "Commento eliminato")}>Elimina</Sure>}</div>}</div></li>)}</ul>
        : <div className="card empty"><p>{tab === "new" ? "Nessun commento nuovo." : tab === "on" ? "Ancora nessun commento sul sito." : "Nessun commento nascosto."}</p></div>}
    </section>
  );
}

export function NewsDesk({ s, say, after }: { s: State; say: (t: string) => void; after: () => void }) {
  const { x, bad, go } = usePromo(say, after), [days, setDays] = useState<string[]>([]), [pct, setPct] = useState(10), [busy, setBusy] = useState(false);
  if (!x) return <section><header className="ad-h"><h1>Novità</h1></header><Wait bad={bad} /></section>;
  const all = [...new Set([...x.sun.map((d) => d.day), ...days])].sort(), flip = (d: string) => setDays((o) => (o.includes(d) ? o.filter((k) => k !== d) : [...o, d].sort().slice(0, 7))), say2 = days.map((d) => dd(d, { weekday: "long", day: "numeric", month: "long" })).join(", ");
  return (
    <section>
      <header className="ad-h"><h1>Novità<small>{x.subs} {x.subs === 1 ? "iscritto" : "iscritti"} dal sito</small></h1></header>
      <div className="card big"><h2>Offerta bel tempo</h2><p>{x.sun.length ? "Mare calmo in arrivo e gommoni ancora liberi. Scegli i giorni." : "Adesso le previsioni non segnalano giorni calmi in stagione. Puoi scegliere un giorno a mano."}</p>
        <div className="sunz">{all.map((d) => { const q = x.sun.find((k) => k.day === d); return <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => flip(d)}><span>{dd(d, { weekday: "short" })}</span><b>{+d.slice(8)}</b><small>{q ? `${q.wind} nodi, ${q.free} liberi` : dd(d, { month: "short" })}</small></button>; })}
          <DayPick label="Aggiungi un giorno" value="" set={(d) => { if (d && !days.includes(d)) flip(d); }} min={todayRome()} only start={s.from} className="add"><Ico n="plus" /><small>Giorno</small></DayPick></div>
        <h3>Sconto</h3><div className="chips wrapx">{[0, 5, 10, 15, 20].map((k) => <button key={k} type="button" className={pct === k ? "on" : undefined} aria-pressed={pct === k} onClick={() => setPct(k)}>{k ? `${k}%` : "Nessuno"}</button>)}</div>
        {days.length > 0 && <div className="mailp"><b>Il mare è bello</b><p>{say2}: vento leggero e acqua calma.{pct ? ` Se prenoti per questi giorni hai il ${pct}%.` : ""}</p><small>Ogni iscritto la riceve nella sua lingua, con il pulsante per prenotare e quello per cancellarsi.</small></div>}
        <Sure className="bow" disabled={busy || !days.length || !x.subs} ask={`Scrivere a ${x.subs} ${x.subs === 1 ? "iscritto" : "iscritti"}?`} yes="Sì, invia" onYes={async () => { setBusy(true); if (await go({ do: "sun", days, pct }, s.env.mail ? "Offerta inviata" : "Offerta pronta: invio simulato")) setDays([]); setBusy(false); }}><span>{x.subs ? `Invia a ${x.subs}` : "Ancora nessun iscritto"}</span></Sure></div>
      <div className="card big"><h2>Inviate</h2><ul className="plain">{x.campaigns.length ? x.campaigns.map((c) => <li key={c.id}><b>{(c.days ?? []).map((d) => dd(d, { day: "numeric", month: "short" })).join(", ")}</b><small>{c.sent} email{c.coupon ? `, codice ${c.coupon}` : ""}, {ago(c.at)}</small></li>) : <li>Ancora nessuna.</li>}</ul></div>
    </section>
  );
}
