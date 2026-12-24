"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOARDING_NAME, BOATS, CONTACT, eur } from "@/lib/fleet";
import { fill, fmtDay, ppl, type Dict, type Key, type Lang } from "@/lib/i18n";
import { PH } from "@/lib/photos";
import { setPasso } from "@/lib/barra";
import { dropTrip, keepTrip } from "@/lib/memoria";
import type { Booking } from "@/lib/types";
import { BoatTop } from "./BoatTop";
import { askDock } from "./ChatDock";
import { LivePhoto } from "./LivePhoto";
import { ping, post } from "./Login";
import { Logo } from "./Logo";
import { dueOf, inDays, payText } from "./MyTrips";
import { CardShow } from "./PayCard";
import { ReviewForm } from "./ReviewForm";
import { Tx } from "./Tx";

export type TripB = Omit<Booking, "token" | "unitId">;
type Can = { cancel: boolean; move: boolean; back: number; cash?: boolean };
const share = async (url: string, text: string, done: () => void) => {
  try { if (navigator.share) { await navigator.share({ text: text.replace("{link}", ""), url }); return; } } catch (e) { if ((e as Error).name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); done(); } catch { open(`https://wa.me/?text=${encodeURIComponent(text.replace("{link}", url))}`, "_blank"); }
};
const calendar = (b: Pick<TripB, "day" | "start" | "end" | "code" | "boat" | "boarding">) => {
  const t = (h: string) => b.day.replace(/-/g, "") + "T" + h.replace(":", "").padStart(4, "0") + "00", esc = (s: string) => s.replace(/([,;\\])/g, "\\$1");
  const s = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lo Squalo Bianco//IT", "BEGIN:VEVENT", `UID:${b.code}@losqualobianco`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;TZID=Europe/Rome:${t(b.start)}`, `DTEND;TZID=Europe/Rome:${t(b.end)}`, `SUMMARY:${esc("Lo Squalo Bianco · " + BOATS[b.boat].name)}`, `LOCATION:${esc(BOARDING_NAME[b.boarding] + ", Santa Teresa di Gallura")}`, `DESCRIPTION:${b.code}`, "BEGIN:VALARM", "TRIGGER:-PT15H", "ACTION:DISPLAY", "DESCRIPTION:Lo Squalo Bianco", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s], { type: "text/calendar" })); a.download = `squalo-${b.code}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
const I = { cal: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4", pin: "M12 21s7-6.500 7-11.500a7 7 0 1 0-14 0C5 14.500 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", msg: "M4 5h16v11H9l-5 4z", move: "M4 9h13M13 5l4 4-4 4M20 15H7M11 11l-4 4 4 4" };
const Ico = ({ p }: { p: string }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={p} /></svg>;

function Pass({ b, d, lang, money, dead }: { b: Omit<TripB, "email" | "phone">; d: Dict; lang: Lang; money?: React.ReactNode; dead?: boolean }) {
  return (
    <article className="pass" data-dead={dead || undefined}>
      <div className="ps-main">
        <header><Logo /><span>{d.tr_pass}</span></header>
        <p className="ps-day">{fmtDay(b.day, lang, { weekday: "long", day: "numeric", month: "long" })}</p>
        <dl>
          <div><dt>{d.tr_time}</dt><dd>{b.start}–{b.end}</dd></div><div><dt>{d.tr_from}</dt><dd>{BOARDING_NAME[b.boarding]}</dd></div>
          <div><dt>{b.tour ? d.nav_tours : d.sp_boat}</dt><dd>{b.tour ? d[`t_${b.tour}` as Key] : BOATS[b.boat].name}</dd></div><div><dt>{b.name}</dt><dd>{b.pax} {ppl(d, lang, b.pax)}</dd></div>
          {b.route.length > 0 && <div className="wide"><dt>{d.nav_map}</dt><dd>{b.route.map((x) => d[`p_${x}` as Key].split(" · ")[0]).join(" → ")}</dd></div>}
        </dl>
      </div>
      <div className="ps-stub"><BoatTop id={b.boat} pax={b.pax} />{money && <><p className="code">{b.code}</p><p>{money}</p></>}</div>
    </article>
  );
}
const Frame = ({ shot, h, sub, children }: { shot: (typeof PH)[keyof typeof PH]; h: string; sub?: string; children: React.ReactNode }) => (
  <div className="bk pg"><div className="acqua" aria-hidden="true" /><div className="bk-ph"><LivePhoto shot={shot} /><div className="bk-q" style={{ "--n": Math.max(...h.split(/\s+/).map((w) => w.length)) } as React.CSSProperties}>{sub && <p className="pg-s">{sub}</p>}<Tx key={h} as="h1" text={h} now /></div></div><div className="bk-sheet">{children}</div></div>
);
const photoOf = (b: Pick<TripB, "boat" | "tour">) => (b.tour ? PH.cala : { lomac: PH.baia, c735: PH.navigazione, c960: PH.navigazione, jet: PH.scia }[b.boat]);

/** La prenotazione vista dal titolare: tutto quello che può fare da solo sta qui. */
export function Trip({ lang, d, b, token, expired, can, logged }: { lang: Lang; d: Dict; b: TripB; token: string; expired: boolean; can: Can; logged: boolean }) {
  const r = useRouter(), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [left, setLeft] = useState<number | null>(null), [days, setDays] = useState<string[] | null>(null), [sure, setSure] = useState(false), [name, setName] = useState(""), [copied, setCopied] = useState(""), [sent, setSent] = useState(false);
  const over = b.status === "done", [okc, setOkc] = useState(false), hold = b.status === "hold" && !expired, dead = expired || b.status === "cancelled", crew = b.crew ?? [];
  const trip = useMemo(() => ({ code: b.code, t: token }), [b.code, token]);
  useEffect(() => { askDock({ trip }); return () => { askDock({ trip: null }); }; }, [trip]);
  useEffect(() => {
    if (!hold || !b.holdUntil) return;
    const t = () => { const s = Math.max(0, Math.floor((Date.parse(b.holdUntil!) - Date.now()) / 1000)); setLeft(s); if (!s) r.refresh(); };
    t(); const i = setInterval(t, 1000); return () => clearInterval(i);
  }, [hold, b.holdUntil, r]);
  // questo telefono si ricorda dell'uscita, così il sito la ripropone fino al giorno della partenza
  useEffect(() => { if (dead) dropTrip(b.code); else keepTrip({ code: b.code, q: `t=${token}`, day: b.day, start: b.start, boat: b.boat, tour: b.tour, pax: b.pax, status: b.status, holdUntil: b.holdUntil, due: dueOf(b) }); }, [dead, token, b]);
  const act = async (body: object) => {
    setBusy(true); setMsg("");
    try { const q = await post(`/api/bookings/${b.code}`, { t: token, ...body }); setBusy(false); if (q.ok) return q.j as Record<string, unknown>; setMsg(q.j.error === "expired" ? d.tr_expired : q.j.error === "taken" ? d.bk_taken : d.bk_net); } catch { setMsg(d.bk_net); }
    setBusy(false); return null;
  };
  const go = async (body: object) => { if (await act(body)) { ping(); setDays(null); setSure(false); r.refresh(); } };
  // un solo passo da fare: sul telefono il bottone sta nella barra in basso, sul computer nella scheda
  const cash = b.way === "cash", label = okc ? (cash ? d.pw_ok : d.tr_paid) : payText(d, lang, dueOf(b));
  const pay = async () => { if (busy || okc) return; if (!(await act({ do: cash ? "card" : "pay" }))) return scrollTo({ top: 0, behavior: "smooth" }); setOkc(true); navigator.vibrate?.([10, 60, 20]); setTimeout(() => { ping(); r.refresh(); scrollTo({ top: 0, behavior: "smooth" }); }, cash ? 1300 : 950); };
  const run = useRef(pay); useEffect(() => { run.current = pay; });
  useEffect(() => { setPasso(hold ? { t: label, st: okc ? "ok" : busy ? "busy" : undefined, go: () => void run.current() } : null); }, [hold, label, okc, busy]);
  useEffect(() => () => setPasso(null), []);
  const inv = async (e: React.FormEvent) => { e.preventDefault(); const n = name.trim(); if (!n || busy) return; if (await act({ do: "invite", name: n })) { setName(""); r.refresh(); } };
  const link = (g: string) => `${location.origin}/${lang}/viaggio/${b.code}?g=${g}`;
  const say = expired ? d.tr_expired : b.status === "hold" ? (b.way === "cash" ? d.pw_cardh : d.tr_hold) : b.status === "weather" ? d.tr_weather : b.status === "cancelled" ? d.tr_cancel : over ? d.tr_done : d.tr_ok;
  const seats = Array.from({ length: Math.max(0, b.pax - 1 - crew.length) });
  return (
    <Frame shot={photoOf(b)} h={say} sub={!dead && !hold && !over ? inDays(b.day, d) : undefined}>
      <div className="trip">
        {hold && (
          <div className="paybox">
            <div className="pb-n">{left !== null && <p className="timer" aria-hidden="true">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>}{!cash && <p className="pb-e"><span>{d.pay_dep}</span> <b>{eur(b.deposit, lang)}</b></p>}</div>
            {cash && <><CardShow d={d} ok={okc} /><p className="pw-why">{d.pw_cardp}</p></>}
            <button type="button" className="bow pb-go" disabled={busy && !okc} data-ok={okc || undefined} onClick={pay}><span>{label}</span></button>
            {msg && <p className="warn" role="alert">{msg}</p>}
            <p className="fine">{cash ? d.pw_carddemo : d.pay_demo}</p>
            {can.cash && <button type="button" className="lnk" style={okc ? { visibility: "hidden" } : undefined} disabled={busy} onClick={() => go({ do: "way", way: cash ? "online" : "cash" })}>{cash ? d.pw_sw2 : d.pw_sw}</button>}
          </div>
        )}
        {over && !b.reviewed && !sent && <section className="box" id="commento"><h2>{d.rv_ask}</h2><ReviewForm lang={lang} d={d} trip={trip} name={b.name.split(" ")[0]} done={() => { dropTrip(b.code); setTimeout(() => setSent(true), 4200); }} /></section>}
        {b.status === "weather" && <div className="alts">{b.altDays?.map((x) => <button key={x} type="button" className="bow" disabled={busy} onClick={() => go({ do: "weather", day: x })}><span>{fmtDay(x, lang, { weekday: "long", day: "numeric", month: "long" })}</span></button>)}<button type="button" className="lnk" disabled={busy} onClick={() => go({ do: "weather", day: null })}>{d.tr_refund} ({eur(b.paid, lang)})</button></div>}
        <Pass b={b} d={d} lang={lang} dead={dead} money={<>{b.way === "cash" && !b.paid ? d.pw_ok : <>{d.tr_paid} <b>{eur(b.paid, lang)}</b></>}{over ? null : <br />}{over ? null : <>{b.status === "cancelled" ? (b.refund ? fill(d.gu_refund, { eur: eur(b.refund.due, lang) }) : "") : <>{d.bk_rest} <b>{eur(b.total - (hold && b.way !== "cash" ? b.deposit : b.paid), lang)}</b></>}</>}</>} />
        {!hold && !dead && !over && (
          <div className="tiles">
            <button type="button" onClick={() => calendar(b)}><Ico p={I.cal} />{d.tr_cal}</button>
            <a href={CONTACT.maps} target="_blank" rel="noreferrer"><Ico p={I.pin} />{d.way}</a>
            <button type="button" onClick={() => askDock({ open: true, trip })}><Ico p={I.msg} />{d.gu_ask}</button>
            {can.move && <button type="button" aria-expanded={days !== null} onClick={async () => { if (days) return setDays(null); const j = await act({ do: "days" }); if (j) setDays(j.days as string[]); }}><Ico p={I.move} />{d.gu_move}</button>}
          </div>
        )}
        {days && <section className="box"><h2>{d.gu_move}</h2>{days.length ? <><p>{d.gu_movep}</p><div className="pills">{days.map((x) => <button key={x} type="button" disabled={busy} onClick={() => go({ do: "move", day: x })}>{fmtDay(x, lang, { weekday: "short", day: "numeric", month: "short" })}</button>)}</div></> : <p>{d.gu_nodays}</p>}</section>}
        {!hold && !dead && !over && b.pax > 1 && (
          <section className="box">
            <h2>{d.gu_crew}</h2><p>{d.gu_crewp}</p>
            <ul className="crew">
              <li data-st="in"><i>{b.name[0]}</i><span><b>{b.name.split(" ")[0]}</b></span></li>
              {crew.map((c) => <li key={c.id} data-st={c.state}><i>{c.name[0]}</i><span><b>{c.name}</b><small>{c.state === "in" ? d.gu_yes : c.state === "out" ? d.gu_no : d.gu_invited}</small></span>
                {c.state !== "in" && <button type="button" className="send" onClick={() => share(link(c.token), d.gu_hello, () => { setCopied(c.id); setTimeout(() => setCopied(""), 2200); })}>{copied === c.id ? d.gu_copied : d.gu_share}</button>}
                <button type="button" className="rm" aria-label={`${d.gu_del} ${c.name}`} disabled={busy} onClick={() => go({ do: "uninvite", id: c.id })}><Ico p="M6 6l12 12M18 6L6 18" /></button></li>)}
              {seats.slice(0, 1).map((_, i) => <li key={i} className="add"><form onSubmit={inv}><i>+</i><input value={name} maxLength={40} placeholder={d.gu_add} aria-label={d.gu_add} onChange={(e) => setName(e.target.value)} /><button className="send" disabled={busy || !name.trim()}>{d.gu_inv}</button></form></li>)}
            </ul>
            {!seats.length && <p>{d.gu_full}</p>}
          </section>
        )}
        {can.cancel && !dead && (
          <section className="box bye">{!sure ? <button type="button" className="lnk" onClick={() => setSure(true)}>{d.gu_cancel}</button> : <><h2>{d.gu_cancel}</h2><p><b>{fill(d.gu_back, { eur: eur(can.back, lang) })}</b> {d.st_c}</p><p className="acts"><button type="button" className="danger" disabled={busy} onClick={() => go({ do: "cancel" })}>{d.gu_sure}</button><button type="button" className="bow sm" onClick={() => setSure(false)}><span>{d.gu_keep}</span></button></p></>}</section>
        )}
        {dead && <div className="acts dk"><Link className="bow" href={`/${lang}/prenota`}><span>{d.tr_new}</span></Link></div>}
        {msg && !hold && <p className="warn" role="alert">{msg}</p>}
        {logged && <p><Link className="lnk" href={`/${lang}/area`}>{d.gu_all}</Link></p>}
      </div>
    </Frame>
  );
}

/** Quello che vede un amico invitato: giorno, ora, posto. Nessun prezzo, nessun contatto. */
export function CrewTrip({ lang, d, b, me, g }: { lang: Lang; d: Dict; b: Omit<TripB, "email" | "phone">; me: { name: string; state: "invited" | "in" | "out" }; g: string }) {
  const r = useRouter(), [busy, setBusy] = useState(false), off = b.status === "cancelled";
  useEffect(() => { if (off || me.state === "out") dropTrip(b.code); else if (me.state === "in") keepTrip({ code: b.code, q: `g=${g}`, day: b.day, start: b.start, boat: b.boat, tour: b.tour, pax: b.pax, status: b.status === "hold" ? "confirmed" : b.status }); }, [off, me.state, g, b.code, b.day, b.start, b.boat, b.tour, b.pax, b.status]);
  const answer = async (yes: boolean) => { setBusy(true); try { await post(`/api/bookings/${b.code}`, { g, do: "rsvp", yes }); r.refresh(); } catch { /* resta com'è */ } setBusy(false); };
  return (
    <Frame shot={photoOf(b)} h={off ? d.tr_cancel : me.state === "in" ? d.gu_great : fill(d.gu_forone, { name: me.name })} sub={off ? undefined : me.state === "in" ? inDays(b.day, d) : fill(d.gu_by, { name: b.name.split(" ")[0] })}>
      <div className="trip">
        {!off && me.state !== "in" && <><div className="acts"><button type="button" className="bow" disabled={busy} onClick={() => answer(true)}><span>{d.gu_imin}</span></button>{me.state !== "out" && <button type="button" className="lnk" disabled={busy} onClick={() => answer(false)}>{d.gu_imout}</button>}</div>{me.state === "out" && <p>{d.gu_sorry}</p>}</>}
        <Pass b={b} d={d} lang={lang} dead={off} />
        {!off && me.state === "in" && <><div className="tiles"><button type="button" onClick={() => calendar(b)}><Ico p={I.cal} />{d.tr_cal}</button><a href={CONTACT.maps} target="_blank" rel="noreferrer"><Ico p={I.pin} />{d.way}</a></div><p>{d.ch_bring}</p><p><button type="button" className="lnk" disabled={busy} onClick={() => answer(false)}>{d.gu_imout}</button></p></>}
      </div>
    </Frame>
  );
}
export { Frame };
