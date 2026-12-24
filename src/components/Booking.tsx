"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays, BOARDING, BOARDING_NAME, BOAT_IDS, BOATS, CONTACT, eur, isDay, rentalPrice, season, TOUR_IDS, tourPrice, TOURS, tourSeason } from "@/lib/fleet";
import { STOPS } from "@/lib/geo";
import { fmtDay, ppl, type Dict, type Key, type Lang } from "@/lib/i18n";
import type { BoatId, DayAvail, Settings, TourId } from "@/lib/types";
import { BoatTop } from "./BoatTop";
import { Logo } from "./Logo";
import { Tx } from "./Tx";

type Who = "no" | "yes" | "sk";
type Step = "who" | "pax" | "day" | "what" | "data";
const STEPS: Step[] = ["who", "pax", "day", "what", "data"];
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
  const [step, setStep] = useState<Step>(init.who || it ? "pax" : "who"), [dir, setDir] = useState(1);
  const form = useRef<HTMLFormElement>(null), first0 = useRef(true);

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

  /** Una domanda per volta; se la risposta è una sola, la domanda si salta. */
  const go = (to: Step) => { setDir(STEPS.indexOf(to) >= STEPS.indexOf(step) ? 1 : -1); setMsg(""); setStep(to); };
  const only = (w: Who, n: number) => w !== "sk" && (BOAT_IDS.filter((b) => n <= BOATS[b].max && (w === "yes" || !BOATS[b].licence)).length === 1 || (ib !== null && boat === ib && n <= BOATS[ib].max && (w === "yes" || !BOATS[ib].licence)));
  const next = () => go(step === "day" && only(who, pax) ? "data" : STEPS[STEPS.indexOf(step) + 1]);
  const back = () => go(step === "data" && only(who, pax) ? "day" : STEPS[STEPS.indexOf(step) - 1]);
  const later = (f: () => void) => setTimeout(f, 260);           // il tempo di vedere la scelta
  useEffect(() => {
    if (first0.current) { first0.current = false; return; }
    const el = form.current?.querySelector<HTMLElement>("[data-q]");
    window.scrollTo({ top: 0, behavior: "instant" }); el?.focus({ preventScroll: true });
  }, [step]);

  const cells = useMemo(() => {
    const f0 = `${month}-01`, pad = (new Date(f0 + "T12:00:00Z").getUTCDay() + 6) % 7, out: (string | null)[] = Array(pad).fill(null);
    for (let x = f0; monthOf(x) === month; x = addDays(x, 1)) out.push(x);
    return out;
  }, [month]);
  const wd = useMemo(() => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i, 12)))), [lang]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step !== "data") return;
    const b: string[] = [];
    if (!day) b.push("day");
    if (!pick) b.push("boat");
    if (f.name.trim().length < 3) b.push("name");
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim())) b.push("email");
    if (f.phone.replace(/\D/g, "").length < 8) b.push("phone");
    if (!ok) b.push("ok");
    if (lic && !okL) b.push("okLicence");
    const fail = (x: string[], m: string) => { setBad(x); if (x.includes("day")) go("day"); else if (x.includes("boat")) go("what"); setMsg(m); requestAnimationFrame(() => { const el = form.current?.querySelector<HTMLElement>("[data-bad]"); el?.scrollIntoView({ block: "center", behavior: "smooth" }); el?.querySelector<HTMLElement>("input,button")?.focus({ preventScroll: true }); }); };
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
  const fix = (k: string) => { if (bad.includes(k)) { const b = bad.filter((x) => x !== k); setBad(b); if (!b.length) setMsg(""); } };
  const B = (k: string) => ({ "data-bad": bad.includes(k) || undefined });
  const inp = (k: "name" | "email" | "phone", type: string, ac: string) => (
    <label className="inp" {...B(k)}><span>{d[`bk_${k}`]}</span><input type={type} autoComplete={ac} value={f[k]} aria-invalid={bad.includes(k) || undefined} onChange={(e) => { setF({ ...f, [k]: e.target.value }); fix(k); }} /></label>
  );
  if (!settings.bookingOpen) return <div className="wrap closed"><Tx as="h1" text={d.bk_title} now /><p className="lead">{d.bk_closed}</p><a className="bow" href={`https://wa.me/${CONTACT.wa}`}><span>{d.fo_wa}</span></a></div>;
  const n = STEPS.indexOf(step), whoT = { no: d.nolic, yes: d.withlic, sk: d.nav_tours }[who];
  const said: [Step, string][] = [["who", whoT], ["pax", `${pax} ${ppl(d, lang, pax)}`], ["day", day ? fmtDay(day, lang, { day: "numeric", month: "long" }) : ""], ["what", sk ? d[`t_${tour}` as Key] : pick ? BOATS[pick].name : ""]];
  const Q = (t: string) => <div data-q tabIndex={-1} className="bk-q"><Tx key={t} as="h1" text={t} now /></div>;
  return (
    <form ref={form} className="wrap book" onSubmit={send} noValidate data-step={step}>
      <div className="bk-top">
        <button type="button" className="bk-back" disabled={n === 0} onClick={back}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" /></svg><span className="sr">{d.back}</span></button>
        <div className="bk-line" role="progressbar" aria-label={d.bk_title} aria-valuemin={1} aria-valuemax={5} aria-valuenow={n + 1} style={{ "--p": n / 4 } as React.CSSProperties}><i /></div>
        <div className="said">{said.slice(0, n).map(([k, t]) => <button key={k} type="button" onClick={() => go(k)}>{t}</button>)}</div>
      </div>
      <div className="bk-s" key={step} data-dir={dir}>
        {step === "who" && <>{Q(d.bk_who)}
          <div className="big">{(["no", "yes", "sk"] as const).map((w, i) => <button key={w} type="button" style={{ "--k": i } as React.CSSProperties} aria-pressed={who === w} onClick={() => { setWho(w); later(next); }}><b>{{ no: d.nolic, yes: d.withlic, sk: d.nav_tours }[w]}</b><small>{w === "sk" ? d.to_p : `${d.upto} ${w === "no" ? BOATS.lomac.max : BOATS.c960.max} ${d.people}`}</small></button>)}</div>
        </>}
        {step === "pax" && <>{Q(d.bk_many)}
          <div className="pax">
            <button type="button" aria-label="−" disabled={pax <= 1} onClick={() => setPax(pax - 1)}>−</button>
            <output aria-live="polite"><b key={pax}>{pax}</b></output>
            <button type="button" aria-label="+" disabled={pax >= 12} onClick={() => setPax(pax + 1)}>+</button>
          </div>
          <div className="pax-b" aria-hidden="true">{(sk || pick) && <BoatTop key={sk ? "c960" : pick!} id={sk ? "c960" : pick!} pax={pax} />}</div>
          {!sk && !fit.length ? <p className="warn">{d.bk_nofit}</p> : <button type="button" className="bow" onClick={next}><span>{d.onward}</span></button>}
        </>}
        {step === "day" && <>{Q(d.bk_when)}
          <div className="cal" {...B("day")}>
            <div className="cal-h"><button type="button" aria-label="←" disabled={month <= monthOf(today)} onClick={() => setMonth(shift(month, -1))}>←</button><b aria-live="polite">{fmtDay(`${month}-15`, lang, { month: "long", year: "numeric" })}</b><button type="button" aria-label="→" disabled={month >= shift(monthOf(today), 17)} onClick={() => setMonth(shift(month, 1))}>→</button></div>
            <div className="cal-g" key={month}>
              {wd.map((x) => <i key={x}>{x}</i>)}
              {cells.map((x, i) => {
                if (!x) return <span key={i} />;
                const q = freeOn(x), off = x < today || !season(x) || q === 0 || (sk && !tourSeason(x)), p = off ? null : sk ? tourPrice(settings, tour, x) : pick ? rentalPrice(settings, pick, pax, x) : null;
                return <button key={x} type="button" disabled={off} aria-pressed={x === day} aria-label={`${fmtDay(x, lang)}${p ? `, ${eur(p, lang)}` : ""}`} onClick={() => { setDay(x); later(next); }}>{+x.slice(8)}<small>{p ? `${p} €` : ""}</small></button>;
              })}
            </div>
          </div>
        </>}
        {step === "what" && (sk ? <>{Q(d.bk_tour)}
          <div className="big rows">{TOUR_IDS.map((t, i) => { const p = tourPrice(settings, t, day || first); return <button key={t} type="button" style={{ "--k": i } as React.CSSProperties} aria-pressed={tour === t} onClick={() => { setTour(t); later(next); }}><b>{d[`t_${t}` as Key]}</b><small>{TOURS[t].start}–{TOURS[t].end}</small><em>{p ? eur(p, lang) : ""}</em></button>; })}</div>
        </> : <>{Q(d.bk_which)}
          <div className="boats" {...B("boat")}>{fit.map((b, i) => { const q = day && av[day] ? av[day][b] : null, p = day ? rentalPrice(settings, b, pax, day) : null; return (
            <button key={b} type="button" style={{ "--k": i } as React.CSSProperties} disabled={q === 0} aria-pressed={pick === b} onClick={() => { setBoat(b); later(next); }}>
              <BoatTop id={b} pax={pax} />
              <span><b>{BOATS[b].name}</b><small>{BOATS[b].gear.slice(0, 5).map((g) => d[`g_${g}` as Key]).join(", ")}</small><em>{p ? eur(p, lang) : `${d.from} ${eur(Math.min(...settings.prices[b].map((r) => r.low)), lang)}`}</em>{q === 0 ? <small>{d.bk_full}</small> : q === 1 ? <small className="warn">{d.bk_left1}</small> : null}</span>
            </button>); })}</div>
        </>)}
        {step === "data" && <>{Q(d.bk_data)}
          <div className="last">
            <div className="inps">{inp("name", "text", "name")}{inp("email", "email", "email")}{inp("phone", "tel", "tel")}
              <label className="inp"><span>{d.bk_where}</span><select value={boarding} onChange={(e) => setBoarding(e.target.value)}>{BOARDING.map((b) => <option key={b} value={b}>{BOARDING_NAME[b]}</option>)}</select></label>
              <label className="inp"><span>{d.bk_note}</span><textarea rows={1} maxLength={400} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
              <label className="chk" {...B("ok")}><input type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); fix("ok"); }} /><span>{d.bk_ok}</span></label>
              {lic && <label className="chk" {...B("okLicence")}><input type="checkbox" checked={okL} onChange={(e) => { setOkL(e.target.checked); fix("okLicence"); }} /><span>{d.bk_oklic}</span></label>}
            </div>
            <aside className="ticket">
              <div className="tk-top"><Logo /><span>{day && fmtDay(day, lang, { weekday: "short", day: "numeric", month: "long" })}</span></div>
              <div className="tk-boat">{pick && <BoatTop id={pick} pax={Math.min(pax, BOATS[pick].max)} />}</div>
              <p className="tk-l"><b>{sk ? d[`t_${tour}` as Key] : pick ? BOATS[pick].name : "–"}</b>{sk ? `${TOURS[tour].start}–${TOURS[tour].end}` : "9:00–17:00"}{route.length > 0 && <><br />{route.map((x) => d[`p_${x}` as Key].split(" · ")[0]).join(" → ")}</>}</p>
              <div className="tk-sum">
                <p><span>{d.bk_total}</span><b>{total ? eur(total, lang) : "–"}</b></p>
                <p><span>{d.bk_dep}</span><b>{total ? eur(dep, lang) : "–"}</b></p>
                <button className="bow" disabled={busy || left === 0 || !pick || !day}><span>{d.bk_pay}</span></button>
                {left === 0 && <p className="warn" role="alert">{d.bk_full}</p>}
                {msg && <p className="warn" role="alert">{msg}</p>}
                <p className="fine">{!sk && `${d.nofuel}. `}{d.st_c}</p>
                <p className="fine">{d.bk_demo}</p>
              </div>
            </aside>
          </div>
        </>}
        {msg && step !== "data" && <p className="warn" role="alert">{msg}</p>}
      </div>
    </form>
  );
}
