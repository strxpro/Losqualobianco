"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BOARDING_NAME, BOATS, CONTACT, eur } from "@/lib/fleet";
import { fmtDay, ppl, type Dict, type Key, type Lang } from "@/lib/i18n";
import type { Booking } from "@/lib/types";
import { BoatTop } from "./BoatTop";
import { Logo } from "./Logo";

type B = Omit<Booking, "token" | "unitId">;
export function Trip({ lang, d, b, token, expired }: { lang: Lang; d: Dict; b: B; token: string; expired: boolean }) {
  const r = useRouter(), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [left, setLeft] = useState<number | null>(null);
  const hold = b.status === "hold" && !expired;
  useEffect(() => {
    if (!hold || !b.holdUntil) return;
    const t = () => { const s = Math.max(0, Math.floor((Date.parse(b.holdUntil!) - Date.now()) / 1000)); setLeft(s); if (!s) r.refresh(); };
    t(); const i = setInterval(t, 1000); return () => clearInterval(i);
  }, [hold, b.holdUntil, r]);
  const act = async (body: object) => {
    setBusy(true); setMsg("");
    try { const q = await fetch(`/api/bookings/${b.code}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: token, ...body }) }); if (!q.ok) { const j = await q.json(); setMsg(j.error === "expired" ? d.tr_expired : j.error === "taken" ? d.bk_taken : d.bk_net); } r.refresh(); } catch { setMsg(d.bk_net); }
    setBusy(false);
  };
  const ics = () => {
    const t = (h: string) => b.day.replace(/-/g, "") + "T" + h.replace(":", "").padStart(4, "0") + "00", esc = (s: string) => s.replace(/([,;\\])/g, "\\$1");
    const s = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lo Squalo Bianco//IT", "BEGIN:VEVENT", `UID:${b.code}@losqualobianco`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;TZID=Europe/Rome:${t(b.start)}`, `DTEND;TZID=Europe/Rome:${t(b.end)}`, `SUMMARY:${esc("Lo Squalo Bianco · " + BOATS[b.boat].name)}`, `LOCATION:${esc(BOARDING_NAME[b.boarding] + ", Santa Teresa di Gallura")}`, `DESCRIPTION:${b.code}`, "BEGIN:VALARM", "TRIGGER:-PT15H", "ACTION:DISPLAY", "DESCRIPTION:Lo Squalo Bianco", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s], { type: "text/calendar" })); a.download = `squalo-${b.code}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const say = expired ? d.tr_expired : b.status === "hold" ? d.tr_hold : b.status === "weather" ? d.tr_weather : b.status === "cancelled" ? d.tr_cancel : d.tr_ok;
  const dead = expired || b.status === "cancelled";
  return (
    <div className="wrap trip">
      <h1>{say}</h1>
      {hold && left !== null && <p className="timer" aria-hidden="true">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>}
      {b.status === "weather" && (
        <div className="alts">{b.altDays?.map((x) => <button key={x} type="button" className="bow" disabled={busy} onClick={() => act({ do: "weather", day: x })}><span>{fmtDay(x, lang, { weekday: "long", day: "numeric", month: "long" })}</span></button>)}
          <button type="button" className="lnk" disabled={busy} onClick={() => act({ do: "weather", day: null })}>{d.tr_refund} ({eur(b.paid, lang)})</button></div>
      )}
      <article className="pass" data-dead={dead || undefined}>
        <div className="ps-main">
          <header><Logo /><span>{d.tr_pass}</span></header>
          <p className="ps-day">{fmtDay(b.day, lang, { weekday: "long", day: "numeric", month: "long" })}</p>
          <dl>
            <div><dt>{d.tr_time}</dt><dd>{b.start}–{b.end}</dd></div><div><dt>{d.tr_from}</dt><dd>{BOARDING_NAME[b.boarding]}</dd></div>
            <div><dt>{b.tour ? d.nav_tours : d.nav_fleet}</dt><dd>{b.tour ? d[`t_${b.tour}` as Key] : BOATS[b.boat].name}</dd></div><div><dt>{b.name}</dt><dd>{b.pax} {ppl(d, lang, b.pax)}</dd></div>
            {b.route.length > 0 && <div className="wide"><dt>{d.nav_map}</dt><dd>{b.route.map((x) => d[`p_${x}` as Key].split(" · ")[0]).join(" → ")}</dd></div>}
          </dl>
        </div>
        <div className="ps-stub">
          <BoatTop id={b.boat} pax={b.pax} />
          <p className="code">{b.code}</p>
          <p>{d.tr_paid} <b>{eur(b.paid, lang)}</b><br />{d.bk_rest} <b>{eur(b.total - (hold ? b.deposit : b.paid), lang)}</b></p>
        </div>
      </article>
      {hold && <div className="acts dk"><button type="button" className="bow" disabled={busy} onClick={() => act({ do: "pay" })}><span>{d.bk_paydemo} · {eur(b.deposit, lang)}</span></button><p className="fine">{d.bk_demo}</p></div>}
      {!hold && !dead && <div className="acts dk"><button type="button" className="bow" onClick={ics}><span>{d.tr_cal}</span></button><a className="lnk" href={CONTACT.maps} target="_blank" rel="noreferrer">{d.way}</a><a className="lnk" href={`https://wa.me/${CONTACT.wa}?text=${encodeURIComponent(b.code)}`} target="_blank" rel="noreferrer">WhatsApp</a></div>}
      {dead && <div className="acts dk"><Link className="bow" href={`/${lang}/prenota`}><span>{d.tr_new}</span></Link></div>}
      {msg && <p className="warn" role="alert">{msg}</p>}
    </div>
  );
}
