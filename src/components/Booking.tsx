"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays, BOARDING, BOARDING_NAME, BOAT_IDS, BOATS, CONTACT, eur, isDay, rentalPrice, season, TOUR_IDS, tourPrice, TOURS, tourSeason } from "@/lib/fleet";
import { STOPS } from "@/lib/geo";
import { fmtDay, type Dict, type Key, type Lang } from "@/lib/i18n";
import type { BoatId, DayAvail, Settings, TourId } from "@/lib/types";
import { BoatTop } from "./BoatTop";
import { Logo } from "./Logo";

type Who = "no" | "yes" | "sk";
type Init = { who?: string; pax?: string; day?: string; boat?: string; tour?: string; route?: string };
const monthOf = (d: string) => d.slice(0, 7);
const shift = (m: string, n: number) => { const [y, k] = m.split("-").map(Number); return new Date(Date.UTC(y, k - 1 + n, 15)).toISOString().slice(0, 7); };

export function Booking({ lang, d, first, today, settings, init }: { lang: Lang; d: Dict; first: string; today: string; settings: Settings; init: Init }) {
  const r = useRouter();
  const it = TOUR_IDS.includes(init.tour as TourId) ? (init.tour as TourId) : null;
  const ib = BOAT_IDS.includes(init.boat as BoatId) ? (init.boat as BoatId) : null;
  const [who, setWho] = useState<Who>(it ? "sk" : init.who === "yes" || init.who === "sk" ? init.who : "no");
  const [day, setDay] = useState(isDay(init.day) && init.day >= today ? init.day : "");
  const [month, setMonth] = useState(monthOf(day || first));
  const [pax, setPax] = useState(Math.min(12, Math.max(1, Number(init.pax) || 4)));
  const [boat, setBoat] = useState<BoatId | null>(ib), [tour, setTour] = useState<TourId>(it ?? "half");
  const [route] = useState(() => (init.route ?? "").split(".").filter((x) => STOPS.some((s) => s.id === x)));
  const [boarding, setBoarding] = useState("concaverde");
  const [f, setF] = useState({ name: "", email: "", phone: "", note: "" }), [ok, setOk] = useState(false), [okL, setOkL] = useState(false);
  const [av, setAv] = useState<Record<string, DayAvail>>({}), [bad, setBad] = useState<string[]>([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const load = useCallback(async (m: string) => {
    const a = `${m}-01`, z = addDays(`${shift(m, 1)}-01`, -1);
    try { const j = await (await fetch(`/api/availability?from=${a}&to=${z}`)).json(); if (j.days) setAv((o) => ({ ...o, ...j.days })); } catch { setMsg(d.bk_net); }
  }, [d]);
  useEffect(() => { void load(month); }, [month, load]);

  const sk = who === "sk", fit = useMemo(() => BOAT_IDS.filter((b) => pax <= BOATS[b].max && (who === "yes" || !BOATS[b].licence)), [pax, who]);
  const pick = sk ? "c960" : boat && fit.includes(boat) ? boat : fit.find((b) => !day || !av[day] || av[day][b] > 0) ?? fit[0] ?? null;
  const left = day && pick && av[day] ? av[day][pick] : null;
  const total = day && pick ? (sk ? tourPrice(settings, tour, day) : rentalPrice(settings, pick, pax, day)) : null;
  const dep = total ? Math.max(1, Math.round((total * settings.depositPct) / 100)) : 0;
  const lic = pick ? BOATS[pick].licence && !sk : false;
  const freeOn = (x: string) => { const a = av[x]; if (!a) return null; if (sk) return tourSeason(x) ? a.c960 : 0; return season(x) ? fit.reduce((s, b) => s + a[b], 0) : 0; };

  const cells = useMemo(() => {
    const f0 = `${month}-01`, pad = (new Date(f0 + "T12:00:00Z").getUTCDay() + 6) % 7, out: (string | null)[] = Array(pad).fill(null);
    for (let x = f0; monthOf(x) === month; x = addDays(x, 1)) out.push(x);
    return out;
  }, [month]);
  const wd = useMemo(() => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i, 12)))), [lang]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const b: string[] = [];
    if (!day) b.push("day");
    if (!pick) b.push("boat");
    if (f.name.trim().length < 3) b.push("name");
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim())) b.push("email");
    if (f.phone.replace(/\D/g, "").length < 8) b.push("phone");
    if (!ok) b.push("ok");
    if (lic && !okL) b.push("okLicence");
    const fail = (x: string[], m: string) => { setBad(x); setMsg(m); requestAnimationFrame(() => { const el = form.current?.querySelector<HTMLElement>("[data-bad]"); el?.scrollIntoView({ block: "center", behavior: "smooth" }); el?.querySelector<HTMLElement>("input,button")?.focus({ preventScroll: true }); }); };
    if (b.length) return fail(b, d.bk_err);
    setBad([]); setMsg(""); setBusy(true);
    try {
      const res = await fetch("/api/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, day, pax, boat: pick, tour: sk ? tour : undefined, boarding, route, ok, okLicence: okL, lang }) });
      const j = await res.json();
      if (res.ok) return r.push(`/${lang}/viaggio/${j.code}?t=${j.token}`);
      if (j.error === "taken") { void load(month); fail(["boat"], d.bk_taken); } else if (j.error === "closed") setMsg(d.bk_closed); else fail(j.fields ?? [], d.bk_err);
    } catch { setMsg(d.bk_net); }
    setBusy(false);
  };
  const B = (k: string) => ({ "data-bad": bad.includes(k) || undefined });
  const inp = (k: "name" | "email" | "phone", type: string, ac: string) => (
    <label className="inp" {...B(k)}><span>{d[`bk_${k}`]}</span><input type={type} autoComplete={ac} value={f[k]} aria-invalid={bad.includes(k) || undefined} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
  );
  if (!settings.bookingOpen) return <div className="wrap closed"><h1>{d.bk_h}</h1><p className="lead">{d.bk_closed}</p><a className="bow" href={`https://wa.me/${CONTACT.wa}`}><span>{d.fo_wa}</span></a></div>;
  return (
    <form ref={form} className="wrap book" onSubmit={send} noValidate>
      <div className="steps">
        <h1>{d.bk_h}</h1>
        <fieldset><legend>{d.bk_who}</legend>
          <div className="opts three">{(["no", "yes", "sk"] as const).map((w) => <label key={w} className="opt"><input type="radio" name="who" checked={who === w} onChange={() => setWho(w)} /><span>{d[w === "no" ? "bk_no" : w === "yes" ? "bk_yes" : "bk_sk"]}</span></label>)}</div>
        </fieldset>
        <fieldset><legend>{d.bk_many}</legend>
          <div className="heads" role="group" aria-label={d.bk_many}>{Array.from({ length: 12 }, (_, i) => <button key={i} type="button" data-on={i < pax || undefined} aria-pressed={pax === i + 1} aria-label={`${i + 1}`} onClick={() => setPax(i + 1)}><svg viewBox="0 0 24 30" aria-hidden="true"><circle cx="12" cy="8" r="6.4" /><path d="M1 30C1 20 6 17 12 17s11 3 11 13Z" /></svg></button>)}<output>{pax}</output></div>
        </fieldset>
        <fieldset {...B("day")}><legend>{d.bk_when}</legend>
          <div className="cal">
            <div className="cal-h"><button type="button" aria-label="←" disabled={month <= monthOf(today)} onClick={() => setMonth(shift(month, -1))}>←</button><b aria-live="polite">{fmtDay(`${month}-15`, lang, { month: "long", year: "numeric" })}</b><button type="button" aria-label="→" disabled={month >= shift(monthOf(today), 17)} onClick={() => setMonth(shift(month, 1))}>→</button></div>
            <div className="cal-g">
              {wd.map((x) => <i key={x}>{x}</i>)}
              {cells.map((x, i) => {
                if (!x) return <span key={i} />;
                const n = freeOn(x), se = season(x), off = x < today || !se || n === 0 || (sk && !tourSeason(x));
                return <button key={x} type="button" disabled={off} aria-pressed={x === day} data-se={se ?? undefined} aria-label={`${fmtDay(x, lang)}${off ? "" : `, ${n ?? ""} ${d.bk_left}`}`} onClick={() => setDay(x)}>{+x.slice(8)}<small>{off ? (se && x >= today ? "–" : "") : n === null ? "·" : n === 1 ? "1" : n}</small></button>;
              })}
            </div>
            <p className="cal-k"><span data-se="low">{d.se_low}</span><span data-se="mid">{d.se_mid}</span><span data-se="high">{d.se_high}</span><em>{d.bk_left}</em></p>
          </div>
        </fieldset>
        {sk ? (
          <fieldset><legend>{d.bk_tour}</legend>
            <div className="opts">{TOUR_IDS.map((t) => { const p = tourPrice(settings, t, day || first.slice(0, 5) + "05-20"); return <label key={t} className="opt row"><input type="radio" name="tour" checked={tour === t} onChange={() => setTour(t)} /><span><b>{d[`t_${t}` as Key]}</b><small>{TOURS[t].start}–{TOURS[t].end}</small><em>{p ? eur(p, lang) : ""}</em></span></label>; })}</div>
          </fieldset>
        ) : (
          <fieldset {...B("boat")}><legend>{d.bk_which}</legend>
            {fit.length ? (
              <div className="opts boats">{fit.map((b) => { const n = day && av[day] ? av[day][b] : null, p = day ? rentalPrice(settings, b, pax, day) : null; return (
                <label key={b} className="opt boat" data-full={n === 0 || undefined}><input type="radio" name="boat" checked={pick === b} disabled={n === 0} onChange={() => setBoat(b)} />
                  <span><BoatTop id={b} pax={pax} /><span><b>{BOATS[b].name}</b><small>{BOATS[b].hp ? `${BOATS[b].hp} CV · ` : ""}{d.upto} {BOATS[b].max}</small><em>{p ? eur(p, lang) : `${d.from} ${eur(Math.min(...settings.prices[b].map((q) => q.low)), lang)}`}</em>{n !== null && <small className="lf">{n === 0 ? d.bk_full : n === 1 ? d.bk_left1 : `${n} ${d.bk_left}`}</small>}</span></span></label>); })}</div>
            ) : <p className="warn">{d.bk_nofit}</p>}
          </fieldset>
        )}
        <fieldset><legend>{d.bk_where} <small>{d.bk_free}</small></legend>
          <div className="opts three">{BOARDING.map((b) => <label key={b} className="opt"><input type="radio" name="brd" checked={boarding === b} onChange={() => setBoarding(b)} /><span>{BOARDING_NAME[b]}</span></label>)}</div>
        </fieldset>
        <fieldset><legend>{d.bk_data}</legend>
          <div className="inps">{inp("name", "text", "name")}{inp("email", "email", "email")}{inp("phone", "tel", "tel")}
            <label className="inp"><span>{d.bk_note}</span><textarea rows={2} maxLength={400} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label></div>
          <label className="chk" {...B("ok")}><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>{d.bk_ok}</span></label>
          {lic && <label className="chk" {...B("okLicence")}><input type="checkbox" checked={okL} onChange={(e) => setOkL(e.target.checked)} /><span>{d.bk_oklic}</span></label>}
        </fieldset>
      </div>
      <aside className="ticket" aria-live="polite">
        <div className="tk-top"><Logo /><span>{d.tr_pass}</span></div>
        <div className="tk-boat">{pick ? <BoatTop id={pick} pax={Math.min(pax, BOATS[pick].max)} key={pick} /> : null}</div>
        <dl>
          <div><dt>{d.tr_day}</dt><dd>{day ? fmtDay(day, lang, { weekday: "short", day: "numeric", month: "long" }) : d.bk_pick}</dd></div>
          <div><dt>{d.tr_time}</dt><dd>{sk ? `${TOURS[tour].start}–${TOURS[tour].end}` : "9:00–17:00"}</dd></div>
          <div><dt>{sk ? d.nav_tours : d.nav_fleet}</dt><dd>{sk ? d[`t_${tour}` as Key] : pick ? BOATS[pick].name : "–"}</dd></div>
          <div><dt>{d.tr_from}</dt><dd>{BOARDING_NAME[boarding]}</dd></div>
          {route.length > 0 && <div className="wide"><dt>{d.nav_map}</dt><dd>{route.map((x) => d[`p_${x}` as Key].split(" · ")[0]).join(" → ")}</dd></div>}
        </dl>
        <div className="tk-sum">
          <p><span>{d.bk_total}</span><b>{total ? eur(total, lang) : "–"}</b></p>
          <p><span>{d.bk_dep} ({settings.depositPct}%)</span><b>{total ? eur(dep, lang) : "–"}</b></p>
          <p><span>{d.bk_rest}</span><b>{total ? eur(total - dep, lang) : "–"}</b></p>
          {!sk && <p className="fine">{d.nofuel}</p>}
          <button className="bow" disabled={busy || left === 0 || !pick}><span>{d.bk_pay}</span></button>
          {msg && <p className="warn" role="alert">{msg}</p>}
          <p className="fine">{d.bk_demo}</p>
        </div>
      </aside>
    </form>
  );
}
