"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BOARDING_NAME, BOATS, eur, todayRome } from "@/lib/fleet";
import { fill, fmtDay, ppl, type Dict, type Key, type Lang } from "@/lib/i18n";
import { forget, keepTrip } from "@/lib/memoria";
import type { Booking } from "@/lib/types";
import { BoatTop } from "./BoatTop";
import { Login, ping, post } from "./Login";

export type MyBooking = Omit<Booking, "unitId" | "email" | "phone" | "crew"> & { expired: boolean; crew?: { id: string; name: string; state: string }[] };
export const inDays = (day: string, d: Dict) => { const n = Math.round((Date.parse(day) - Date.parse(todayRome())) / 864e5); return n === 0 ? d.gu_today : n === 1 ? d.gu_tom : fill(d.gu_in, { n: String(n) }); };

export const dueOf = (b: Pick<Booking, "way" | "deposit">) => (b.way === "cash" ? 0 : b.deposit);
/** "Paga 48 €", oppure "Verifica la carta" per chi paga in contanti: le stesse parole ovunque. */
export const payText = (d: Dict, lang: Lang, due?: number) => (due === undefined ? d.qb_pay : due ? fill(d.pay_x, { eur: eur(due, lang) }) : d.pw_cardh);

/** Le prenotazioni del cliente: nella pagina dedicata e dentro la chat. */
export function MyTrips({ lang, d, open }: { lang: Lang; d: Dict; open?: () => void }) {
  const [me, setMe] = useState<{ email: string | null; bookings: MyBooking[] } | null>(null);
  const load = useCallback(async () => { try { const j = await (await fetch("/api/me")).json(); setMe(j); for (const b of (j.bookings ?? []) as MyBooking[]) if (b.day >= todayRome() && b.status !== "cancelled" && !b.expired) keepTrip({ code: b.code, q: `t=${b.token}`, day: b.day, start: b.start, boat: b.boat, tour: b.tour, pax: b.pax, status: b.status, holdUntil: b.holdUntil, due: dueOf(b) }); } catch { setMe({ email: null, bookings: [] }); } }, []);
  useEffect(() => { void load(); const f = () => void load(); addEventListener("squalo:me", f); return () => removeEventListener("squalo:me", f); }, [load]);
  if (!me) return <div className="mine" aria-busy="true"><span className="ghost" /></div>;
  if (!me.email) return <div className="mine"><Login lang={lang} d={d} done={(r) => setMe(r)} /></div>;
  const t = todayRome(), live = me.bookings.filter((b) => b.day >= t && b.status !== "cancelled" && !b.expired), old = me.bookings.filter((b) => !live.includes(b)).reverse();
  const dead = (b: MyBooking) => b.status === "cancelled" || b.expired;
  return (
    <div className="mine">
      {live.map((b, i) => (
        <Link key={b.code} className="mt" href={`/${lang}/viaggio/${b.code}?t=${b.token}`} onClick={open} data-st={b.status} style={{ "--k": i } as React.CSSProperties}>
          <span className="mt-b" aria-hidden="true"><BoatTop id={b.boat} pax={b.pax} /></span>
          <span className="mt-t"><em>{b.status === "weather" ? d.st_w : b.status === "hold" ? payText(d, lang, dueOf(b)) : inDays(b.day, d)}</em><b>{fmtDay(b.day, lang, { weekday: "long", day: "numeric", month: "long" })}</b><small>{b.tour ? d[`t_${b.tour}` as Key] : BOATS[b.boat].name}, {b.start}, {BOARDING_NAME[b.boarding]}, {b.pax} {ppl(d, lang, b.pax)}</small></span>
          <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </Link>
      ))}
      {!live.length && <div className="none"><p>{d.gu_empty}</p><Link className="bow" href={`/${lang}/prenota`} onClick={open}><span>{d.book}</span></Link></div>}
      {old.length > 0 && <details><summary>{d.gu_past} ({old.length})</summary><ul>{old.map((b) => <li key={b.code}><Link href={`/${lang}/viaggio/${b.code}?t=${b.token}`} onClick={open}>{fmtDay(b.day, lang, { day: "numeric", month: "short", year: "numeric" })}, {b.tour ? d[`t_${b.tour}` as Key] : BOATS[b.boat].name}{dead(b) ? ` (${d.tr_cancel.toLowerCase()})` : ""}</Link></li>)}</ul></details>}
      <p className="who">{me.email} <button type="button" className="lnk" onClick={async () => { await post("/api/me", { do: "out" }); forget(); setMe({ email: null, bookings: [] }); ping(); }}>{d.gu_out}</button></p>
    </div>
  );
}
