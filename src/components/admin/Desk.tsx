"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays, BOARDING_NAME, BOAT_IDS, BOATS, eur, season, TOUR_IDS } from "@/lib/fleet";
import { dict, fmtDay, LANG_NAME, LANGS, type Key, type Lang } from "@/lib/i18n";
import type { Booking, LogEntry, Message, Settings, Unit } from "@/lib/types";
import { Logo } from "../Logo";

type B = Omit<Booking, "token">;
type Sea = { day: string; wind: number; gust: number; dir: number; wave: number | null; v: "go" | "maybe" | "no" };
type State = { from: string; settings: Settings; units: Unit[]; bookings: B[]; messages: Message[]; log: LogEntry[]; sea: Sea[] | null; storage: string; env: Record<"ai" | "telegram" | "mail" | "db", boolean> };
const IT = dict("it"), TABS = [["day", "Uscite"], ["cal", "Calendario"], ["sea", "Mare"], ["price", "Prezzi"], ["site", "Sito"], ["bot", "Assistente"]] as const;
type Tab = (typeof TABS)[number][0];
const ST: Record<string, string> = { hold: "in attesa di acconto", confirmed: "confermata", weather: "attesa cliente (meteo)", out: "in mare", done: "rientrata", block: "bloccato" };
const dd = (d: string, o?: Intl.DateTimeFormatOptions) => fmtDay(d, "it", o);

export function Desk() {
  const [s, setS] = useState<State | null>(null), [tab, setTab] = useState<Tab>("day"), [day, setDay] = useState(""), [sel, setSel] = useState<string | null>(null), [toast, setToast] = useState(""), [err, setErr] = useState(false);
  const load = useCallback(async (from?: string) => {
    try { const r = await fetch(`/api/admin/state${from ? `?from=${from}` : ""}`); if (r.status === 401) return location.reload(); const j = (await r.json()) as State; setS(j); setErr(false); setDay((d) => (d && d >= j.from && d <= addDays(j.from, 13) ? d : j.from)); } catch { setErr(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const from = s?.from;
  useEffect(() => { if (!from) return; const i = setInterval(() => { if (!document.hidden) void load(from); }, 45_000); return () => clearInterval(i); }, [from, load]);
  const say = (t: string) => { setToast(t); setTimeout(() => setToast(""), 3800); };
  const act = async (body: object, done: string) => {
    try { const r = await fetch("/api/admin/action", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) { say(j.error === "taken" ? "Quel gommone è già impegnato quel giorno." : "Non riuscito. Riprova."); return null; } say(done); await load(s?.from); return j; } catch { say("Connessione interrotta. Riprova."); return null; }
  };
  if (!s) return <main className="login"><p>{err ? "Non riesco a caricare i dati." : "Carico…"}</p></main>;
  const b = s.bookings.find((x) => x.code === sel);
  return (
    <div className="desk">
      <nav aria-label="Sezioni"><Logo />{TABS.map(([k, t]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{t}</button>)}
        <button type="button" className="out" onClick={async () => { await fetch("/api/admin/login", { method: "DELETE" }); location.reload(); }}>Esci</button></nav>
      <main>
        {!s.env.db && <p className="strip">Modalità demo: {s.bookings.some((x) => x.code.startsWith("DEMO")) ? "le prenotazioni DEMO sono inventate, " : ""}i dati restano su questo server finché non colleghi Supabase.</p>}
        {tab === "day" && <Day s={s} day={day} setDay={setDay} load={load} open={setSel} act={act} />}
        {tab === "cal" && <Cal s={s} load={load} open={setSel} act={act} />}
        {tab === "sea" && <SeaDesk s={s} act={act} />}
        {tab === "price" && <Prices s={s} act={act} />}
        {tab === "site" && <Site s={s} act={act} />}
        {tab === "bot" && <Bot s={s} reload={() => load(s.from)} say={say} />}
      </main>
      {b && <Sheet b={b} s={s} close={() => setSel(null)} act={act} />}
      <div className="toast" role="status" data-on={toast ? "" : undefined}>{toast}</div>
    </div>
  );
}
type Act = (b: object, done: string) => Promise<Record<string, unknown> | null>;

function Nav14({ from, load }: { from: string; load: (d: string) => void }) {
  return <div className="nav14"><button type="button" aria-label="Due settimane prima" onClick={() => load(addDays(from, -14))}>←</button><label>Vai al<input type="date" value={from} onChange={(e) => e.target.value && load(e.target.value)} /></label><button type="button" aria-label="Due settimane dopo" onClick={() => load(addDays(from, 14))}>→</button></div>;
}

function Day({ s, day, setDay, load, open, act }: { s: State; day: string; setDay: (d: string) => void; load: (d: string) => void; open: (c: string) => void; act: Act }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(s.from, i)), L = s.bookings.filter((b) => b.day === day && b.status !== "block").sort((a, b) => a.start.localeCompare(b.start) || a.unitId.localeCompare(b.unitId));
  const act12 = s.units.filter((u) => u.active).length, due = L.reduce((t, b) => t + b.total - b.paid, 0);
  return (
    <section>
      <header className="ad-h"><h1>{dd(day)}</h1><Nav14 from={s.from} load={load} /></header>
      <div className="strip14" role="group" aria-label="Giorni">{days.map((d) => { const n = s.bookings.filter((b) => b.day === d && b.status !== "block").length; return <button key={d} type="button" aria-pressed={d === day} onClick={() => setDay(d)}><span>{dd(d, { weekday: "short" })}</span><b>{+d.slice(8)}</b><i style={{ height: `${(n / Math.max(1, act12)) * 100}%` }} /></button>; })}</div>
      <p className="sum"><b>{L.length}</b> uscite, <b>{L.reduce((t, b) => t + b.pax, 0)}</b> persone. Incasso del giorno <b>{eur(L.reduce((t, b) => t + b.total, 0))}</b>, da riscuotere sul molo <b>{eur(due)}</b>.</p>
      {L.length ? (
        <ul className="runs">{L.map((b) => <li key={b.code} data-st={b.status}>
          <button type="button" onClick={() => open(b.code)}><span className="u">{b.unitId}</span><span><b>{b.name}</b><small>{b.start} · {BOARDING_NAME[b.boarding]} · {b.pax} pers.{b.tour ? " · con skipper" : ""} · {LANG_NAME[b.lang as Lang]}</small></span><span className="r"><b>{eur(b.total - b.paid)}</b><small>{ST[b.status]}</small></span></button>
          {b.status === "confirmed" && <button type="button" className="go" onClick={() => act({ do: "status", code: b.code, to: "out" }, `${b.unitId} in mare`)}>È partito</button>}
          {b.status === "out" && <button type="button" className="go" onClick={() => act({ do: "status", code: b.code, to: "done" }, `${b.unitId} rientrato, saldo incassato`)}>Rientrato</button>}
        </li>)}</ul>
      ) : <p className="empty">Nessuna uscita in programma.</p>}
    </section>
  );
}

function Cal({ s, load, open, act }: { s: State; load: (d: string) => void; open: (c: string) => void; act: Act }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(s.from, i)), drag = useRef<B | null>(null), [over, setOver] = useState("");
  const at = useMemo(() => new Map(s.bookings.map((b) => [b.unitId + b.day, b])), [s.bookings]);
  const drop = (u: Unit, d: string) => { const b = drag.current; setOver(""); drag.current = null; if (!b || (b.unitId === u.id && b.day === d)) return; void act({ do: "move", code: b.code, day: d, unit: u.id }, `${b.name}: ${u.name}, ${dd(d, { day: "numeric", month: "short" })}`); };
  return (
    <section>
      <header className="ad-h"><h1>Tutta la flotta</h1><Nav14 from={s.from} load={load} /></header>
      <p>Trascina una prenotazione per cambiare giorno o gommone dello stesso modello. Tocca una casella vuota per bloccarla.</p>
      <div className="gantt" role="region" aria-label="Calendario flotta" tabIndex={0}>
        <table>
          <thead><tr><th />{days.map((d) => <th key={d} scope="col" data-se={season(d) ?? undefined} data-we={[0, 6].includes(new Date(d + "T12:00:00Z").getUTCDay()) || undefined}>{dd(d, { weekday: "short" })}<b>{+d.slice(8)}</b></th>)}</tr></thead>
          <tbody>{s.units.map((u) => <tr key={u.id} data-off={!u.active || undefined}><th scope="row"><b>{u.id}</b>{u.name}</th>{days.map((d) => { const b = at.get(u.id + d), can = drag.current?.boat === u.boat; return (
            <td key={d} data-over={over === u.id + d || undefined} onDragOver={(e) => { if (can && !b) { e.preventDefault(); if (over !== u.id + d) setOver(u.id + d); } }} onDrop={() => drop(u, d)}>
              {b ? <button type="button" className="blk" data-st={b.status} draggable={["confirmed", "weather"].includes(b.status)} onDragStart={(e) => { drag.current = b; e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { drag.current = null; setOver(""); }} title={`${b.name}, ${b.pax} pers.`} onClick={() => open(b.code)}>{b.status === "block" ? "×" : b.pax}</button>
                : <button type="button" className="hole" disabled={!u.active || !season(d)} aria-label={`Blocca ${u.name} ${dd(d)}`} onClick={() => { const n = prompt(`Bloccare ${u.name} ${dd(d)}?\nMotivo (facoltativo):`, "Manutenzione"); if (n !== null) void act({ do: "block", unit: u.id, day: d, note: n }, `${u.name} bloccato`); }} />}
            </td>); })}</tr>)}</tbody>
        </table>
      </div>
      <p className="keys"><span data-st="confirmed">confermata</span><span data-st="hold">in attesa di acconto</span><span data-st="weather">meteo, sceglie il cliente</span><span data-st="block">bloccato</span><span data-st="out">in mare</span></p>
      <h2>Gommoni</h2>
      <div className="units">{s.units.map((u) => <div key={u.id}><b>{u.id}</b><input aria-label={`Nome ${u.id}`} defaultValue={u.name} onBlur={(e) => e.target.value !== u.name && act({ do: "unit", id: u.id, name: e.target.value }, "Nome salvato")} /><label className="sw"><input type="checkbox" checked={u.active} onChange={(e) => act({ do: "unit", id: u.id, active: e.target.checked }, e.target.checked ? `${u.id} di nuovo in servizio` : `${u.id} fuori servizio`)} /><span>{u.active ? "in servizio" : "fermo"}</span></label></div>)}</div>
    </section>
  );
}

function SeaDesk({ s, act }: { s: State; act: Act }) {
  const days = [...new Set(s.bookings.filter((b) => b.status === "confirmed").map((b) => b.day))].sort(), [d, setD] = useState(days[0] ?? ""), L = s.bookings.filter((b) => b.day === d && b.status === "confirmed"), W = s.bookings.filter((b) => b.status === "weather");
  const [w, setW] = useState(String(s.settings.windMax)), [h, setH] = useState(String(s.settings.waveMax)), [busy, setBusy] = useState(false), V = { go: "si esce", maybe: "da valutare", no: "sconsigliato" };
  const all = async () => { if (!confirm(`Scrivere a ${L.length} clienti di ${dd(d)}?\nRiceveranno date alternative libere e la possibilità di rimborso completo.`)) return; setBusy(true); for (const b of L) await act({ do: "weather", code: b.code }, `Proposta inviata a ${b.name}`); setBusy(false); };
  return (
    <section>
      <header className="ad-h"><h1>Mare e vento</h1></header>
      {s.sea ? <div className="seas">{s.sea.map((x) => <div key={x.day} data-v={x.v}><span>{dd(x.day, { weekday: "short", day: "numeric" })}</span><b>{x.wind}</b><small>nodi (raffiche {x.gust})</small>{x.wave != null && <small>onda {x.wave.toFixed(1)} m</small>}<em>{V[x.v]}</em></div>)}</div> : <p className="empty">Previsioni non raggiungibili adesso. Puoi comunque avvisare i clienti.</p>}
      <div className="two">
        <div><h2>Annullare un'uscita per maltempo</h2><p>Decidi tu. Il cliente riceve nella sua lingua le date libere più vicine e sceglie: nuova data o rimborso completo.</p>
          {days.length ? <div className="row"><label className="inp"><span>Giorno</span><select value={d} onChange={(e) => setD(e.target.value)}>{days.map((x) => <option key={x} value={x}>{dd(x)}</option>)}</select></label><button type="button" className="bow" disabled={busy || !L.length} onClick={all}><span>Avvisa {L.length} clienti</span></button></div> : <p className="empty">Nessuna prenotazione confermata in queste due settimane.</p>}
          {W.length > 0 && <><h3>In attesa di risposta</h3><ul className="plain">{W.map((b) => <li key={b.code}><b>{b.name}</b> {dd(b.day, { day: "numeric", month: "short" })}, proposte: {b.altDays?.map((x) => dd(x, { day: "numeric", month: "short" })).join(", ") || "solo rimborso"}</li>)}</ul></>}
        </div>
        <div><h2>Limiti di sicurezza</h2><p>Servono solo a colorare le previsioni sul sito e ad avvisarti la sera prima. Nessuna uscita viene annullata da sola.</p>
          <form className="row" onSubmit={(e) => { e.preventDefault(); void act({ do: "settings", value: { windMax: Number(w.replace(",", ".")), waveMax: Number(h.replace(",", ".")) } }, "Limiti salvati"); }}><label className="inp"><span>Vento massimo (nodi)</span><input inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} /></label><label className="inp"><span>Onda massima (m)</span><input inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} /></label><button className="btn">Salva</button></form></div>
      </div>
    </section>
  );
}

function Prices({ s, act }: { s: State; act: Act }) {
  const [v, setV] = useState(() => structuredClone(s.settings)), SE = ["low", "mid", "high"] as const, dirty = JSON.stringify([v.prices, v.tours, v.depositPct]) !== JSON.stringify([s.settings.prices, s.settings.tours, s.settings.depositPct]);
  const num = (x: string) => Math.max(0, Math.round(Number(x.replace(/\D/g, "")) || 0));
  return (
    <section>
      <header className="ad-h"><h1>Prezzi</h1><button type="button" className="bow" disabled={!dirty} onClick={() => act({ do: "settings", value: { prices: v.prices, tours: v.tours, depositPct: v.depositPct } }, "Prezzi online")}><span>Pubblica</span></button></header>
      <div className="two"><div><h2>Noleggio, al giorno</h2>
        <table className="tariff"><thead><tr><th />{SE.map((k) => <th key={k} scope="col">{IT[`se_${k}` as Key]}<small>{IT[`se_${k}_d` as Key]}</small></th>)}</tr></thead><tbody>{BOAT_IDS.flatMap((b) => v.prices[b].map((r, i) => <tr key={b + r.pax}><th scope="row">{BOATS[b].name}<small>fino a {r.pax}</small></th>{SE.map((k) => <td key={k}><label><i>€</i><input inputMode="numeric" aria-label={`${BOATS[b].name} ${r.pax} posti ${IT[`se_${k}` as Key]}`} value={r[k] || ""} onChange={(e) => setV((o) => { const n = structuredClone(o); n.prices[b][i][k] = num(e.target.value); return n; })} /></label></td>)}</tr>))}</tbody></table></div>
      <div><h2>Exclusive Tour con skipper</h2>
        <table className="tariff"><thead><tr><th /><th scope="col">Bassa e media</th><th scope="col">Alta</th></tr></thead><tbody>{TOUR_IDS.map((t) => <tr key={t}><th scope="row">{IT[`t_${t}` as Key]}</th>{(["low", "high"] as const).map((k) => <td key={k}><label><i>€</i><input inputMode="numeric" aria-label={`${IT[`t_${t}` as Key]} ${k}`} value={v.tours[t][k] || ""} onChange={(e) => setV((o) => { const n = structuredClone(o); n.tours[t][k] = num(e.target.value); return n; })} /></label></td>)}</tr>)}</tbody></table>
        <h2>Acconto</h2><label className="pct"><input type="range" min={10} max={100} step={5} value={v.depositPct} onChange={(e) => setV({ ...v, depositPct: +e.target.value })} /><b>{v.depositPct}%</b></label></div></div>
    </section>
  );
}

function Site({ s, act }: { s: State; act: Act }) {
  const [ban, setBan] = useState<Partial<Record<Lang, string>>>(s.settings.banner), [hero, setHero] = useState<Partial<Record<Lang, string>>>(s.settings.hero);
  const F = ({ v, set, ph }: { v: Partial<Record<Lang, string>>; set: (x: Partial<Record<Lang, string>>) => void; ph?: (l: Lang) => string }) => <div className="langs">{LANGS.map((l) => <label className="inp" key={l}><span>{LANG_NAME[l]}</span><input value={v[l] ?? ""} maxLength={180} placeholder={ph?.(l)} onChange={(e) => set({ ...v, [l]: e.target.value })} /></label>)}</div>;
  return (
    <section>
      <header className="ad-h"><h1>Sito</h1><a className="btn" href="/it" target="_blank" rel="noreferrer">Apri il sito</a></header>
      <div className="row big"><label className="sw"><input type="checkbox" checked={s.settings.bookingOpen} onChange={(e) => act({ do: "settings", value: { bookingOpen: e.target.checked } }, e.target.checked ? "Prenotazioni aperte" : "Prenotazioni chiuse")} /><span>{s.settings.bookingOpen ? "Prenotazioni online aperte" : "Prenotazioni online chiuse"}</span></label></div>
      <div className="two"><div><h2>Avviso in cima al sito</h2><p>Lascia vuoto per toglierlo. Se manca una lingua, si vede l'italiano.</p>{F({ v: ban, set: setBan })}<button type="button" className="btn" onClick={() => act({ do: "settings", value: { banner: ban } }, "Avviso aggiornato")}>Pubblica avviso</button></div>
        <div><h2>Titolo della prima schermata</h2><p>Vuoto: resta il titolo originale.</p>{F({ v: hero, set: setHero, ph: (l) => { const d = dict(l); return `${d.h1a} ${d.h1b}`; } })}<button type="button" className="btn" onClick={() => act({ do: "settings", value: { hero } }, "Titolo aggiornato")}>Pubblica titolo</button></div></div>
    </section>
  );
}

type Chat = { me?: boolean; text: string; pending?: { id: string; items: string[] }; done?: boolean };
function Bot({ s, reload, say }: { s: State; reload: () => void; say: (t: string) => void }) {
  const [c, setC] = useState<Chat[]>([]), [t, setT] = useState(""), [busy, setBusy] = useState(false), [rec, setRec] = useState<MediaRecorder | null>(null), end = useRef<HTMLDivElement>(null);
  useEffect(() => { const m = end.current?.parentElement; if (m) m.scrollTop = m.scrollHeight; }, [c]);
  const post = async (body: BodyInit, json: boolean, mine?: string) => {
    if (mine) setC((o) => [...o, { me: true, text: mine }]);
    setBusy(true);
    try { const r = await fetch("/api/admin/ask", { method: "POST", headers: json ? { "content-type": "application/json" } : undefined, body }), j = await r.json(); setC((o) => [...o, ...(j.heard ? [{ me: true, text: `🎙 ${j.heard}` }] : []), { text: j.text ?? "Non riuscito. Riprova.", pending: j.pending }]); } catch { setC((o) => [...o, { text: "Connessione interrotta. Riprova." }]); }
    setBusy(false);
  };
  const send = (q: string) => { if (q.trim()) { setT(""); void post(JSON.stringify({ text: q }), true, q); } };
  const yes = async (i: number, ok: boolean) => { const p = c[i].pending!; setC((o) => o.map((x, k) => (k === i ? { ...x, done: true } : x))); const j = await (await fetch("/api/admin/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: p.id, yes: ok }) })).json(); setC((o) => [...o, { text: j.text }]); if (ok) reload(); };
  const mic = async () => {
    if (rec) return rec.stop();
    try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }), m = new MediaRecorder(st), ch: Blob[] = []; m.ondataavailable = (e) => ch.push(e.data); m.onstop = () => { st.getTracks().forEach((x) => x.stop()); setRec(null); const f = new FormData(), mt = m.mimeType || "audio/webm"; f.append("audio", new File(ch, mt.includes("mp4") ? "voce.m4a" : "voce.webm", { type: mt })); void post(f, false); }; m.start(); setRec(m); } catch { say("Microfono non disponibile: controlla i permessi."); }
  };
  const link = async () => { const j = await (await fetch("/api/telegram/setup", { method: "POST" })).json(); say(j.text ?? "Non riuscito"); };
  const EX = ["Prenotazioni 14 luglio", "Blocca L4 20 luglio", "Prezzo Lomac 6 posti alta 340", "Maltempo 15 luglio", "Avviso: domenica si parte alle 10"];
  const E: [boolean, string, string][] = [[s.env.ai, "Groq (testo e voce)", "GROQ_API_KEY"], [s.env.telegram, "Telegram", "TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_CHAT_IDS"], [s.env.mail, "Email automatiche", "SMTP_USER, SMTP_PASS"], [s.env.db, "Database Supabase", "NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"]];
  return (
    <section>
      <header className="ad-h"><h1>Assistente</h1></header>
      <div className="two wide"><div className="chat">
        <div className="msgs" aria-live="polite">{!c.length && <div className="hello"><p>Scrivi o parla, anche in polacco. È lo stesso assistente del bot Telegram: prima di cambiare qualcosa chiede sempre conferma.</p>{EX.map((x) => <button key={x} type="button" onClick={() => send(x)}>{x}</button>)}</div>}
          {c.map((m, i) => <div key={i} className={m.me ? "me" : "it"}>{m.pending && <ul>{m.pending.items.map((x) => <li key={x}>{x}</li>)}</ul>}<p>{m.text}</p>{m.pending && !m.done && <p className="yn"><button type="button" className="btn on" onClick={() => yes(i, true)}>Conferma</button><button type="button" className="btn" onClick={() => yes(i, false)}>Annulla</button></p>}</div>)}{busy && <div className="it"><p>…</p></div>}<div ref={end} /></div>
        <form onSubmit={(e) => { e.preventDefault(); send(t); }}><button type="button" className="mic" data-rec={rec ? "" : undefined} aria-label={rec ? "Ferma e invia" : "Parla"} onClick={mic}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4" /></svg></button><input value={t} onChange={(e) => setT(e.target.value)} aria-label="Messaggio" placeholder="Es. sposta DEMO012 al 16 luglio" /><button className="btn on" disabled={busy || !t.trim()}>Invia</button></form>
      </div>
      <div><h2>Collegamenti</h2><ul className="plain env">{E.map(([on, n, k]) => <li key={n} data-on={on || undefined}><b>{n}</b><small>{on ? "collegato" : `da collegare: ${k}`}</small></li>)}</ul><button type="button" className="btn" onClick={link}>Collega il bot a questo sito</button>
        <h2>Messaggi inviati</h2><ul className="plain msgsl">{s.messages.length ? s.messages.slice(0, 12).map((m) => <li key={m.id}><details><summary><b>{m.subject}</b><small>{m.channel} a {m.to}, {m.state === "sent" ? "inviato" : m.state === "failed" ? "errore" : "simulato"}</small></summary><pre>{m.body}</pre></details></li>) : <li>Ancora nessuno.</li>}</ul>
        <h2>Registro</h2><ul className="plain">{s.log.length ? s.log.slice(0, 14).map((l, i) => <li key={i}><small>{new Date(l.at).toLocaleString("it", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" })}, {l.who}</small>{l.text}</li>) : <li>Vuoto.</li>}</ul></div></div>
    </section>
  );
}

function Sheet({ b, s, close, act }: { b: B; s: State; close: () => void; act: Act }) {
  const [day, setDay] = useState(b.day), [unit, setUnit] = useState(b.unitId), [alt, setAlt] = useState<string[] | null>(null), ref = useRef<HTMLDialogElement>(null), block = b.status === "block";
  useEffect(() => { ref.current?.showModal(); }, []);
  const go = async (x: object, m: string) => { if (await act(x, m)) close(); };
  return (
    <dialog ref={ref} className="drawer" onClose={close} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="in"><button type="button" className="x" onClick={() => ref.current?.close()}>Chiudi</button>
        <p className="code">{b.code}</p><h2>{b.name}</h2><p>{ST[b.status]}</p>
        <dl><div><dt>Giorno</dt><dd>{dd(b.day)}</dd></div>{!block && <><div><dt>Orario</dt><dd>{b.start}–{b.end}</dd></div><div><dt>Gommone</dt><dd>{BOATS[b.boat].name} ({b.unitId})</dd></div><div><dt>Persone</dt><dd>{b.pax}</dd></div><div><dt>Imbarco</dt><dd>{BOARDING_NAME[b.boarding]}</dd></div><div><dt>{b.tour ? "Tour" : "Formula"}</dt><dd>{b.tour ? IT[`t_${b.tour}` as Key] : "noleggio"}</dd></div><div><dt>Totale</dt><dd>{eur(b.total)}</dd></div><div><dt>Versato</dt><dd>{eur(b.paid)}</dd></div>{b.route.length > 0 && <div><dt>Rotta</dt><dd>{b.route.map((r) => IT[`p_${r}` as Key].split(" · ")[0]).join(" → ")}</dd></div>}{b.note && <div><dt>Nota</dt><dd>{b.note}</dd></div>}</>}</dl>
        {!block && <p className="row"><a className="btn" href={`tel:${b.phone.replace(/ /g, "")}`}>Chiama</a><a className="btn" href={`https://wa.me/${b.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a><a className="btn" href={`mailto:${b.email}`}>Email</a></p>}
        {["confirmed", "weather"].includes(b.status) && <><h3>Sposta</h3><div className="row"><input type="date" aria-label="Nuovo giorno" value={day} onChange={(e) => setDay(e.target.value)} /><select aria-label="Gommone" value={unit} onChange={(e) => setUnit(e.target.value)}>{s.units.filter((u) => u.boat === b.boat).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select><button type="button" className="btn on" disabled={day === b.day && unit === b.unitId} onClick={() => go({ do: "move", code: b.code, day, unit }, "Prenotazione spostata")}>Sposta</button></div>
          <h3>Maltempo</h3>{alt === null ? <button type="button" className="btn" onClick={async () => setAlt(((await act({ do: "alt", code: b.code }, "Date libere trovate"))?.days as string[]) ?? [])}>Cerca date alternative</button> : <><p>{alt.length ? "Proponi queste date, oppure rimborso:" : "Nessuna data libera vicina: resta il rimborso."}</p><p className="alt">{alt.map((x) => <span key={x}>{dd(x, { weekday: "short", day: "numeric", month: "short" })}</span>)}</p><button type="button" className="btn on" onClick={() => go({ do: "weather", code: b.code, days: alt }, `Proposta inviata a ${b.name}`)}>Scrivi al cliente ({LANG_NAME[b.lang as Lang]})</button></>}</>}
        <button type="button" className="del" onClick={() => { if (confirm(block ? "Togliere il blocco?" : `Annullare la prenotazione di ${b.name}?`)) void go({ do: "cancel", code: b.code }, block ? "Sbloccato" : "Prenotazione annullata"); }}>{block ? "Togli il blocco" : "Annulla prenotazione"}</button>
      </div>
    </dialog>
  );
}
