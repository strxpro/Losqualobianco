"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BOATS, eur } from "@/lib/fleet";
import { fill, fmtDay, ppl, type Dict, type Key, type Lang } from "@/lib/i18n";
import { usePasso } from "@/lib/barra";
import { dropTrip, keepDraft, keepTrip, onMemory, recall, recent, type Draft, type Held } from "@/lib/memoria";
import { BoatTop } from "./BoatTop";
import { post } from "./Login";
import { inDays, payText } from "./MyTrips";
import { Go } from "./Wave";

const clock = (iso?: string) => { const s = Math.max(0, Math.floor((Date.parse(iso ?? "") - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const Ticket = () => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v3.500a1.800 1.800 0 0 0 0 3.500V17H4v-3a1.800 1.800 0 0 0 0-3.500zM14.500 7.500v2M14.500 11.200v1.800M14.500 14.700v2" /></svg>;

/**
 * Due bottoni sempre sotto il pollice. Se su questo telefono c'è una prenotazione (o una lasciata a metà),
 * sopra compare la scheda che la ricorda, fino al giorno dell'uscita.
 */
export function QuickBar({ lang, d }: { lang: Lang; d: Dict }) {
  const path = usePathname(), rest = path.replace(/^\/[a-z]{2}(?=\/|$)/, ""), panel = rest.startsWith("/area") || rest.startsWith("/viaggio"), off = rest.startsWith("/prenota"), passo = usePasso();
  const [m, setM] = useState<{ draft: Draft | null; trips: Held[]; past: Held | null } | null>(null), [low, setLow] = useState(false), [hid, setHid] = useState(false), [, tick] = useState(0);
  useEffect(() => { const f = () => setM({ ...recall(), past: recent() }); f(); return onMemory(f); }, [path]);
  // la squadra può aver spostato o annullato: si ricontrolla sul server, senza disturbare
  useEffect(() => {
    let ok = true;
    const t = setTimeout(async () => {
      const old = recent();
      for (const x of [...recall().trips, ...(old ? [old] : [])]) {
        const p = new URLSearchParams(x.q);
        try { const r = await post(`/api/bookings/${x.code}`, { do: "peek", t: p.get("t") ?? undefined, g: p.get("g") ?? undefined }); if (!ok) return; const j = r.j as Partial<Held> & { status?: Held["status"]; reviewed?: boolean }; if (r.status === 404 || j.status === "cancelled" || j.reviewed) dropTrip(x.code); else if (r.ok && (j.status !== x.status || j.day !== x.day || j.start !== x.start)) keepTrip({ ...x, ...j }); } catch { /* senza rete resta il ricordo */ }
      }
    }, 2500);
    return () => { ok = false; clearTimeout(t); };
  }, []);
  // scorrendo la scheda si ritira e restano i due bottoni
  useEffect(() => { let was = false; const f = () => { const n = scrollY > innerHeight * 0.45; if (n !== was) { was = n; setLow(n); } }; f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, [path]);
  const ask = Boolean(m && !m.trips.length && m.past), trip = m?.trips.find((x) => x.status === "hold") ?? m?.trips[0] ?? m?.past ?? undefined, hold = trip?.status === "hold";
  useEffect(() => { if (!hold) return; const i = setInterval(() => { tick((n) => n + 1); if (Date.parse(trip?.holdUntil ?? "") < Date.now()) setM({ ...recall(), past: recent() }); }, 1000); return () => clearInterval(i); }, [hold, trip?.holdUntil]);
  if (off || !m) return null;
  const dr = trip ? null : m.draft, to = trip ? `/${lang}/viaggio/${trip.code}?${trip.q}` : "", on = !panel && Boolean(trip || dr);
  const back = dr ? `/${lang}/prenota?${new URLSearchParams({ who: dr.who, pax: String(dr.pax), ...(dr.day ? { day: dr.day } : {}), ...(dr.boat ? { boat: dr.boat } : {}), ...(dr.tour ? { tour: dr.tour } : {}), step: dr.step })}` : "";
  const name = (b: Held["boat"] | null, t?: Held["tour"] | null) => (t ? d[`t_${t}` as Key] : b ? BOATS[b].name : ""), long = (x: string) => fmtDay(x, lang, { weekday: "long", day: "numeric", month: "long" });
  const cta = trip ? { href: to, t: ask ? d.rv_btn : hold ? payText(d, lang, trip.due) : d.qb_trip } : dr ? { href: back, t: d.qb_resume } : { href: `/${lang}/prenota`, t: d.book };
  return (
    <aside className="qb" data-on={on || undefined} data-low={low || hid || undefined} aria-label={d.qb_trip}>
      {on && (
        <div className="qb-card glass">
          <Go className="qb-i" href={trip ? to : back} label={trip ? d.qb_trip : d.qb_resume} tabIndex={low || hid ? -1 : undefined}>
            <span className="qb-b" aria-hidden="true"><BoatTop id={trip?.boat ?? dr?.boat ?? "c960"} pax={trip?.pax ?? dr?.pax ?? 4} /></span>
            <span className="qb-t"><em>{trip ? (ask ? d.rv_ask : hold ? fill(d.qb_hold, { t: clock(trip.holdUntil) }) : trip.status === "weather" ? d.qb_weather : inDays(trip.day, d)) : d.qb_draft}</em>
              <b>{trip ? long(trip.day) : dr!.day ? long(dr!.day) : `${dr!.pax} ${ppl(d, lang, dr!.pax)}`}</b>
              <small>{trip ? `${name(trip.boat, trip.tour)}, ${trip.start}` : [name(dr!.boat, dr!.tour), dr!.day ? `${dr!.pax} ${ppl(d, lang, dr!.pax)}` : "", dr!.price ? eur(dr!.price, lang) : ""].filter(Boolean).join(", ")}</small></span>
          </Go>
          <button type="button" className="qb-x" aria-label={trip ? d.qb_hide : d.qb_drop} onClick={() => { if (ask && trip) dropTrip(trip.code); else if (trip) setHid(true); else keepDraft(null); }}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg></button>
        </div>
      )}
      <div className="qb-2 glass">
        {panel ? <><Go href={`/${lang}/area`} label={d.nm_area} className={passo ? "qb-s solo" : "qb-s"} aria-current="page"><Ticket /><span className={passo ? "sr" : undefined}>{d.nm_area}</span></Go>{passo ? <button type="button" className="qb-p" data-st={passo.st} aria-disabled={Boolean(passo.st) || undefined} onClick={() => { if (!passo.st) passo.go(); }}>{passo.st === "ok" && <svg className="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.4" /></svg>}<span key={passo.t}>{passo.t}</span></button>
          : hold && rest.startsWith("/area") ? <Go href={cta.href} label={cta.t} className="qb-p">{cta.t}</Go> : <Go href={`/${lang}/prenota`} label={d.book} className="qb-p">{d.book}</Go>}</>
          : <><Go href={cta.href} label={cta.t} className="qb-p">{cta.t}</Go><Go href={`/${lang}/area`} label={d.nm_area} className="qb-s"><Ticket />{d.nm_area}</Go></>}
      </div>
    </aside>
  );
}
