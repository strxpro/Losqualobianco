"use client";
import { useMemo, useRef, useState } from "react";
import { addDays, BOARDING_NAME, BOAT_IDS, BOATS, eur, season, todayRome, TOUR_IDS } from "@/lib/fleet";
import { dict, LANG_NAME, LANGS, type Key, type Lang } from "@/lib/i18n";
import type { SeaSpot } from "@/app/api/weather/route";
import type { Unit } from "@/lib/types";
import { DayPick, Month, type MonthData } from "./DayPick";
import { type Act, type B, dd, Ico, IT, SEA, Seg, type State, useGet, VERDICT } from "./kit";
import { Slot } from "./Sheet";
import { Sure } from "./Sure";

export function Nav14({ from, load }: { from: string; load: (d: string) => void }) {
  return <div className="nav14"><button type="button" className="rnd" aria-label="Due settimane prima" onClick={() => load(addDays(from, -14))}><Ico n="back" /></button><DayPick className="rnd" label="Vai al giorno" value={from} set={load}><Ico n="cal" /></DayPick><button type="button" className="rnd" aria-label="Due settimane dopo" onClick={() => load(addDays(from, 14))}><Ico n="next" /></button></div>;
}
/** Flotta: due settimane barca per barca, oppure il mese intero a colpo d'occhio. */
export function Cal({ s, load, open, act, toDay }: { s: State; load: (d: string) => void; open: (c: string) => void; act: Act; toDay: (d: string) => void }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(s.from, i)), drag = useRef<B | null>(null), [over, setOver] = useState(""), [hole, setHole] = useState<{ u: string; d: string } | null>(null), [view, setView] = useState<"two" | "month">("two"), [md, setMd] = useState(s.from);
  const at = useMemo(() => new Map(s.bookings.map((b) => [b.unitId + b.day, b])), [s.bookings]), { x: mo } = useGet<MonthData>(`/api/admin/month?m=${md.slice(0, 7)}`), q = mo?.days[md], free = q && q.open ? Math.max(0, mo.units - q.n - q.stop) : 0;
  const drop = (u: Unit, d: string) => { const b = drag.current; setOver(""); drag.current = null; if (!b || (b.unitId === u.id && b.day === d)) return; void act({ do: "move", code: b.code, day: d, unit: u.id }, `${b.name}: ${u.name}, ${dd(d, { day: "numeric", month: "short" })}`); };
  const first = () => { const t = todayRome(); for (const d of days) if (d >= t && season(d)) for (const u of s.units) if (u.active && !at.has(u.id + d)) return { u: u.id, d }; return { u: s.units.find((u) => u.active)?.id ?? s.units[0].id, d: days.find((d) => d >= t && season(d)) ?? s.from }; };
  return (
    <section>
      <header className="ad-h"><h1>Flotta{view === "two" && <small>{dd(s.from, { day: "numeric", month: "long" })} – {dd(days[13], { day: "numeric", month: "long" })}</small>}</h1>{view === "two" ? <Nav14 from={s.from} load={load} /> : null}</header>
      <div className="row calb"><Seg label="Vista" v={view} set={setView} L={[["two", "14 giorni"], ["month", "Mese"]]} /><button type="button" className="bow" onClick={() => setHole(first())}><Ico n="plus" /><span>Prenota</span></button></div>
      {view === "month" ? <><div className="card big"><Month value={md} pick={setMd} /></div>
        <div className="card big mday"><h2>{dd(md, { weekday: "long", day: "numeric", month: "long" })}</h2>{q && (q.open ? <div className="trio in3"><p><b>{q.n}</b>{q.n === 1 ? "uscita" : "uscite"}</p><p><b>{free}</b>{free === 1 ? "libero" : "liberi"}</p><p><b>{eur(q.due)}</b>da incassare</p></div> : <p>Fuori stagione.</p>)}<div className="row"><button type="button" className="cta" onClick={() => toDay(md)}>Apri il giorno</button><button type="button" className="btn" onClick={() => { load(md); setView("two"); }}>Vedi le barche</button></div></div></>
      : <>
      <p className="tip"><span className="mouse">Trascina una prenotazione per spostarla.</span><span className="touch">Tocca una prenotazione per aprirla o spostarla.</span> Una casella vuota: per prenotare al telefono o fermare il gommone.</p>
      <div className="gantt card" role="region" aria-label="Calendario flotta" tabIndex={0}>
        <table>
          <thead><tr><th />{days.map((d) => <th key={d} scope="col" data-se={season(d) ?? undefined} data-we={[0, 6].includes(new Date(d + "T12:00:00Z").getUTCDay()) || undefined}>{dd(d, { weekday: "short" })}<b>{+d.slice(8)}</b></th>)}</tr></thead>
          <tbody>{s.units.map((u) => <tr key={u.id} data-off={!u.active || undefined}><th scope="row"><b>{u.id}</b><span>{u.name}</span></th>{days.map((d) => { const b = at.get(u.id + d), can = drag.current?.boat === u.boat; return (
            <td key={d} data-over={over === u.id + d || undefined} onDragOver={(e) => { if (can && !b) { e.preventDefault(); if (over !== u.id + d) setOver(u.id + d); } }} onDrop={() => drop(u, d)}>
              {b ? <button type="button" className="blk" data-st={b.status} data-due={["confirmed", "out", "done"].includes(b.status) && b.paid < b.total && b.way === "cash" ? "" : undefined} draggable={["confirmed", "weather"].includes(b.status)} onDragStart={(e) => { drag.current = b; e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { drag.current = null; setOver(""); }} title={`${b.name}, ${b.pax} pers.`} onClick={() => open(b.code)}>{b.status === "block" ? "×" : b.pax}</button>
                : <button type="button" className="hole" disabled={!u.active || !season(d) || d < todayRome()} aria-label={`${u.name} libero ${dd(d)}: prenota o ferma`} onClick={() => setHole({ u: u.id, d })} />}
            </td>); })}</tr>)}</tbody>
        </table>
      </div>
      <p className="keys">Il numero è quante persone salgono.<span data-st="confirmed">confermata</span><span data-st="hold">in attesa di acconto</span><span data-st="weather">meteo, sceglie il cliente</span><span data-st="block">fermo</span><span data-st="out">in mare</span></p></>}
      <div className="card"><h2>Gommoni</h2>
      <div className="units">{s.units.map((u) => <div key={u.id}><b>{u.id}</b><input aria-label={`Nome ${u.id}`} defaultValue={u.name} onBlur={(e) => e.target.value !== u.name && act({ do: "unit", id: u.id, name: e.target.value }, "Nome salvato")} /><label className="sw"><input type="checkbox" checked={u.active} onChange={(e) => act({ do: "unit", id: u.id, active: e.target.checked }, e.target.checked ? `${u.id} di nuovo in servizio` : `${u.id} fuori servizio`)} /><span>{u.active ? "in servizio" : "fermo"}</span></label></div>)}</div></div>
      {hole && <Slot unit={hole.u} day={hole.d} s={s} close={() => setHole(null)} act={act} />}
    </section>
  );
}

/** Adesso, nei sei punti di imbarco: utile quando un cliente parte da un'altra spiaggia. */
function Coast() {
  const { x } = useGet<{ spots: SeaSpot[] | null }>("/api/weather");
  if (!x?.spots) return null;
  const f = (n: number | null | undefined, u: string) => (n == null ? "–" : `${n.toLocaleString("it")}${u}`);
  return <div className="card coast"><h2>Adesso, punto per punto</h2><table><thead><tr><th /><th scope="col">Acqua</th><th scope="col">Onda</th><th scope="col">Vento</th></tr></thead><tbody>{x.spots.map((p) => <tr key={p.id} data-v={p.now?.v ?? undefined}><th scope="row">{BOARDING_NAME[p.id].replace(" di Gallura", "")}</th><td>{f(p.now?.water, "°")}</td><td>{f(p.now?.wave, " m")}</td><td>{f(p.now?.wind, " nodi")}</td></tr>)}</tbody></table><p className="tip2">Previsione Open-Meteo{x.spots[0].now?.at ? ` delle ${x.spots[0].now.at}` : ""}. Aiuta a decidere, non sostituisce il bollettino ufficiale.</p></div>;
}
export function SeaDesk({ s, act }: { s: State; act: Act }) {
  const days = [...new Set(s.bookings.filter((b) => b.status === "confirmed").map((b) => b.day))].sort(), [d, setD] = useState(days[0] ?? ""), L = s.bookings.filter((b) => b.day === d && b.status === "confirmed"), W = s.bookings.filter((b) => b.status === "weather");
  const [w, setW] = useState(String(s.settings.windMax)), [h, setH] = useState(String(s.settings.waveMax)), [busy, setBusy] = useState(false);
  const all = async () => { setBusy(true); for (const b of L) await act({ do: "weather", code: b.code }, `Proposta inviata a ${b.name}`); setBusy(false); };
  return (
    <section>
      <header className="ad-h"><h1>Mare e vento</h1></header>
      {s.sea ? <div className="seas">{s.sea.map((x) => <div key={x.day} data-v={x.v}><span>{dd(x.day, { weekday: "short", day: "numeric" })}</span><b>{x.wind}</b><small>nodi (raffiche {x.gust})</small>{x.wave != null && <small>onda {x.wave.toFixed(1)} m</small>}<em>{VERDICT[x.v]}</em></div>)}</div> : <p className="tip">Previsioni non raggiungibili adesso. Puoi comunque avvisare i clienti.</p>}
      <Coast />
      <div className="two">
        <div className="card"><h2>Annullare per maltempo</h2><p>Decidi tu. Il cliente riceve nella sua lingua le date libere più vicine e sceglie: nuova data o rimborso completo.</p>
          {days.length ? <div className="row"><label className="inp"><span>Giorno</span><select value={d} onChange={(e) => setD(e.target.value)}>{days.map((x) => <option key={x} value={x}>{dd(x)}</option>)}</select></label><Sure className="bow" disabled={busy || !L.length} ask={`Scrivere a ${L.length} ${L.length === 1 ? "cliente" : "clienti"} di ${dd(d)}?`} yes="Sì, scrivi" onYes={all}><span>{busy ? "Invio…" : `Avvisa ${L.length} ${L.length === 1 ? "cliente" : "clienti"}`}</span></Sure></div> : <p>Nessuna prenotazione confermata in queste due settimane.</p>}
          {W.length > 0 && <><h3>In attesa di risposta</h3><ul className="plain">{W.map((b) => <li key={b.code}><b>{b.name}</b> {dd(b.day, { day: "numeric", month: "short" })}, proposte: {b.altDays?.map((x) => dd(x, { day: "numeric", month: "short" })).join(", ") || "solo rimborso"}</li>)}</ul></>}
        </div>
        <div className="card"><h2>Limiti di sicurezza</h2><p>Servono solo a colorare le previsioni sul sito e ad avvisarti la sera prima. Nessuna uscita viene annullata da sola.</p>
          <form className="row" onSubmit={(e) => { e.preventDefault(); void act({ do: "settings", value: { windMax: Number(w.replace(",", ".")), waveMax: Number(h.replace(",", ".")) } }, "Limiti salvati"); }}><label className="inp"><span>Vento massimo (nodi)</span><input inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} /></label><label className="inp"><span>Onda massima (m)</span><input inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} /></label><button className="btn">Salva</button></form></div>
      </div>
    </section>
  );
}

export function Prices({ s, act }: { s: State; act: Act }) {
  const [v, setV] = useState(() => structuredClone(s.settings)), SE = ["low", "mid", "high"] as const, dirty = JSON.stringify([v.prices, v.tours, v.depositPct]) !== JSON.stringify([s.settings.prices, s.settings.tours, s.settings.depositPct]);
  const num = (x: string) => Math.max(0, Math.round(Number(x.replace(/\D/g, "")) || 0));
  return (
    <section>
      <header className="ad-h"><h1>Prezzi</h1><button type="button" className="bow" disabled={!dirty} onClick={() => act({ do: "settings", value: { prices: v.prices, tours: v.tours, depositPct: v.depositPct } }, "Prezzi online")}><span>Pubblica</span></button></header>
      <div className="two"><div className="card"><h2>Noleggio, al giorno</h2>
        <table className="tariff"><thead><tr><th />{SE.map((k) => <th key={k} scope="col">{SEA[k][0]}<small>{SEA[k][1]}</small></th>)}</tr></thead><tbody>{BOAT_IDS.flatMap((b) => v.prices[b].map((r, i) => <tr key={b + r.pax}><th scope="row">{BOATS[b].name}<small>fino a {r.pax}</small></th>{SE.map((k) => <td key={k}><label><i>€</i><input inputMode="numeric" aria-label={`${BOATS[b].name} ${r.pax} posti ${SEA[k][0]}`} value={r[k] || ""} onChange={(e) => setV((o) => { const n = structuredClone(o); n.prices[b][i][k] = num(e.target.value); return n; })} /></label></td>)}</tr>))}</tbody></table></div>
      <div className="card"><h2>Exclusive Tour con skipper</h2>
        <table className="tariff"><thead><tr><th /><th scope="col">Bassa e media</th><th scope="col">Alta</th></tr></thead><tbody>{TOUR_IDS.map((t) => <tr key={t}><th scope="row">{IT[`t_${t}` as Key]}</th>{(["low", "high"] as const).map((k) => <td key={k}><label><i>€</i><input inputMode="numeric" aria-label={`${IT[`t_${t}` as Key]} ${k}`} value={v.tours[t][k] || ""} onChange={(e) => setV((o) => { const n = structuredClone(o); n.tours[t][k] = num(e.target.value); return n; })} /></label></td>)}</tr>)}</tbody></table>
        <h2>Acconto</h2><label className="pct"><input type="range" min={10} max={100} step={5} value={v.depositPct} onChange={(e) => setV({ ...v, depositPct: +e.target.value })} /><b>{v.depositPct}%</b></label></div></div>
    </section>
  );
}

export function Site({ s, act }: { s: State; act: Act }) {
  const [ban, setBan] = useState<Partial<Record<Lang, string>>>(s.settings.banner), [hero, setHero] = useState<Partial<Record<Lang, string>>>(s.settings.hero);
  const F = ({ v, set, ph }: { v: Partial<Record<Lang, string>>; set: (x: Partial<Record<Lang, string>>) => void; ph?: (l: Lang) => string }) => <div className="langs">{LANGS.map((l) => <label className="inp" key={l}><span>{LANG_NAME[l]}</span><input value={v[l] ?? ""} maxLength={180} placeholder={ph?.(l)} onChange={(e) => set({ ...v, [l]: e.target.value })} /></label>)}</div>;
  return (
    <section>
      <header className="ad-h"><h1>Sito</h1><a className="btn" href="/it" target="_blank" rel="noreferrer">Apri il sito</a></header>
      <div className="card big"><label className="sw"><input type="checkbox" checked={s.settings.bookingOpen} onChange={(e) => act({ do: "settings", value: { bookingOpen: e.target.checked } }, e.target.checked ? "Prenotazioni aperte" : "Prenotazioni chiuse")} /><span>{s.settings.bookingOpen ? "Prenotazioni online aperte" : "Prenotazioni online chiuse"}</span></label></div>
      <div className="two"><div className="card"><h2>Avviso in cima al sito</h2><p>Lascia vuoto per toglierlo. Se manca una lingua, si vede l'italiano.</p>{F({ v: ban, set: setBan })}<button type="button" className="btn" onClick={() => act({ do: "settings", value: { banner: ban } }, "Avviso aggiornato")}>Pubblica avviso</button></div>
        <div className="card"><h2>Titolo della prima schermata</h2><p>Vuoto: resta il titolo originale.</p>{F({ v: hero, set: setHero, ph: (l) => dict(l).h1 })}<button type="button" className="btn" onClick={() => act({ do: "settings", value: { hero } }, "Titolo aggiornato")}>Pubblica titolo</button></div></div>
    </section>
  );
}

/** Collegamenti, messaggi automatici e registro. */
export function Links({ s, say }: { s: State; say: (t: string) => void }) {
  const link = async () => { const j = await (await fetch("/api/telegram/setup", { method: "POST" })).json(); say(j.text ?? "Non riuscito"); };
  const E: [boolean, string, string][] = [[s.env.ai, "Assistente AI e voce (Groq)", "GROQ_API_KEY"], [s.env.telegram, "Telegram", "TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_CHAT_IDS"], [s.env.mail, "Email automatiche", "SMTP_USER, SMTP_PASS"], [s.env.db, "Database Supabase", "NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"]];
  return (
    <section><header className="ad-h"><h1>Collegamenti</h1></header>
      <div className="two"><div className="card"><ul className="plain env">{E.map(([on, n, k]) => <li key={n} data-on={on || undefined}><b>{n}</b><small>{on ? "collegato" : `da collegare: ${k}`}</small></li>)}</ul><button type="button" className="btn" onClick={link}>Collega il bot a questo sito</button></div>
        <div className="card"><h2>Email e avvisi partiti</h2><ul className="plain">{s.messages.length ? s.messages.slice(0, 14).map((m) => <li key={m.id}><details><summary><b>{m.subject}</b><small>{m.channel} a {m.to}, {m.state === "sent" ? "inviato" : m.state === "failed" ? "errore" : "simulato"}</small></summary><pre>{m.body}</pre></details></li>) : <li>Ancora nessuno.</li>}</ul></div>
        <div className="card"><h2>Registro</h2><ul className="plain">{s.log.length ? s.log.slice(0, 20).map((l, i) => <li key={i}><small>{new Date(l.at).toLocaleString("it", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" })}, {l.who}</small>{l.text}</li>) : <li>Vuoto.</li>}</ul></div></div>
    </section>
  );
}
