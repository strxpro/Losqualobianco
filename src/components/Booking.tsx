"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays, BOARDING, BOARDING_NAME, BOAT_IDS, BOATS, CONTACT, eur, isDay, rentalPrice, season, TOUR_IDS, tourPrice, TOURS, tourSeason } from "@/lib/fleet";
import { STOPS } from "@/lib/geo";
import { fmtDay, ppl, type Dict, type Key, type Lang } from "@/lib/i18n";
import type { BoatId, DayAvail, Settings, TourId } from "@/lib/types";
import { hit } from "@/lib/hit";
import { keepDraft } from "@/lib/memoria";
import { PH } from "@/lib/photos";
import { BoatTop } from "./BoatTop";
import { LivePhoto } from "./LivePhoto";
import { Code, PayWays, type Way } from "./PayCard";
import { Tx } from "./Tx";

type Who = "no" | "yes" | "sk";
type Step = "who" | "pax" | "day" | "what" | "data";
const STEPS: Step[] = ["who", "pax", "day", "what", "data"];
type Init = { from?: string; code?: string; step?: string; who?: string; pax?: string; day?: string; boat?: string; tour?: string; route?: string };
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
  const [boarding, setBoarding] = useState<string>((BOARDING as readonly string[]).includes(init.from ?? "") ? init.from! : "concaverde");
  const [f, setF] = useState({ name: "", email: "", phone: "", note: "" }), [ok, setOk] = useState(false), [okL, setOkL] = useState(false);
  const [av, setAv] = useState<Record<string, DayAvail>>({}), [bad, setBad] = useState<string[]>([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [step, setStep] = useState<Step>(() => { const s = STEPS.indexOf(init.step as Step); return s > 0 && (init.who || it) && (s < 3 || day) ? STEPS[s] : init.who || it ? "pax" : "who"; }), [dir, setDir] = useState(1);
  const [chose, setChose] = useState(Boolean(init.who || it)), form = useRef<HTMLFormElement>(null), first0 = useRef(true);

  const [way, setWay] = useState<Way>("online"), [cp, setCp] = useState<{ code: string; off: number } | null>(null), seen = useRef(new Set<string>()), [linked, setLinked] = useState(Boolean(init.code));

  const load = useCallback(async (m: string) => {
    const a = `${m}-01`, z = addDays(`${shift(m, 1)}-01`, -1);
    try { const j = await (await fetch(`/api/availability?from=${a}&to=${z}`)).json(); if (j.days) setAv((o) => ({ ...o, ...j.days })); } catch { setMsg(d.bk_net); }
  }, [d]);
  useEffect(() => { void load(month); }, [month, load]);

  const sk = who === "sk", fit = useMemo(() => BOAT_IDS.filter((b) => pax <= BOATS[b].max && (who === "yes" || !BOATS[b].licence)), [pax, who]);
  const pick = sk ? "c960" : boat && fit.includes(boat) ? boat : fit.find((b) => !day || !av[day] || av[day][b] > 0) ?? fit[0] ?? null;
  const left = day && pick && av[day] ? av[day][pick] : null;
  const list = day && pick ? (sk ? tourPrice(settings, tour, day) : rentalPrice(settings, pick, pax, day)) : null;
  const total = list && cp ? list - cp.off : list;
  const dep = total ? Math.max(1, Math.round((total * settings.depositPct) / 100)) : 0;
  const lic = pick ? BOATS[pick].licence && !sk : false;
  const freeOn = (x: string) => { const a = av[x]; if (!a) return null; if (sk) return tourSeason(x) ? a.c960 : 0; return season(x) ? fit.reduce((s, b) => s + a[b], 0) : 0; };

  // cambia barca, giorno o persone? Il codice va riprovato sul nuovo prezzo
  useEffect(() => { setCp(null); }, [pick, day, pax, sk, tour]);
  useEffect(() => { const s = step === "pax" ? "start" : step === "day" || step === "data" ? step : null; if (s && !seen.current.has(s)) { seen.current.add(s); hit({ s }); } }, [step]);
  // si interrompe? Il telefono se lo ricorda (scelte, non dati personali) e lo ripropone alla prossima visita
  useEffect(() => { if (chose && (step !== "pax" || day)) keepDraft({ who, pax, day, boat: sk ? null : pick, tour: sk ? tour : null, step, price: total }); }, [chose, who, pax, day, pick, sk, tour, step, total]);

  /** Una domanda per volta; se la risposta è una sola, la domanda si salta. */
  const go = (to: Step) => { setDir(STEPS.indexOf(to) >= STEPS.indexOf(step) ? 1 : -1); setMsg(""); setStep(to); };
  const only = (w: Who, n: number) => w !== "sk" && (BOAT_IDS.filter((b) => n <= BOATS[b].max && (w === "yes" || !BOATS[b].licence)).length === 1 || (ib !== null && boat === ib && n <= BOATS[ib].max && (w === "yes" || !BOATS[ib].licence)));
  const next = () => go(step === "day" && only(who, pax) ? "data" : STEPS[STEPS.indexOf(step) + 1]);
  const back = () => go(step === "data" && only(who, pax) ? "day" : STEPS[STEPS.indexOf(step) - 1]);
  const later = (f: () => void) => { navigator.vibrate?.(8); setTimeout(f, 460); };           // il tempo di vedere il segno di spunta
  useEffect(() => {
    if (first0.current) { first0.current = false; return; }
    const el = form.current?.querySelector<HTMLElement>("[data-q]");
    window.scrollTo({ top: 0, behavior: scrollY > 90 ? "smooth" : "instant" }); el?.focus({ preventScroll: true });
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
      const res = await fetch("/api/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, day, pax, boat: pick, tour: sk ? tour : undefined, boarding, route, ok, okLicence: okL, lang, way, coupon: cp?.code }) });
      const j = await res.json();
      if (res.ok) { keepDraft(null); return r.push(`/${lang}/viaggio/${j.code}?t=${j.token}`); }
      if (j.error === "coupon") { setCp(null); setMsg(d[`cp_${(j.fields?.[0] ?? "no") as "no" | "old" | "used" | "cond"}`]); } else if (j.error === "taken") { void load(month); fail(["boat"], d.bk_taken); } else if (j.error === "closed") setMsg(d.bk_closed); else fail(j.fields ?? [], d.bk_err);
    } catch { setMsg(d.bk_net); }
    setBusy(false);
  };
  const fix = (k: string) => { if (bad.includes(k)) { const b = bad.filter((x) => x !== k); setBad(b); if (!b.length) setMsg(""); } };
  const B = (k: string) => ({ "data-bad": bad.includes(k) || undefined });
  const inp = (k: "name" | "email" | "phone", type: string, ac: string) => (
    <label className="inp" {...B(k)}><span>{d[`bk_${k}`]}</span><input type={type} autoComplete={ac} value={f[k]} aria-invalid={bad.includes(k) || undefined} onChange={(e) => { setF({ ...f, [k]: e.target.value }); fix(k); }} /></label>
  );
  if (!settings.bookingOpen) return <div className="wrap closed"><Tx as="h1" text={d.bk_title} now /><p className="lead">{d.bk_closed}</p><a className="bow" href={`https://wa.me/${CONTACT.wa}`}><span>{d.fo_wa}</span></a></div>;
  const n = STEPS.indexOf(step), BP = { lomac: PH.lomac, c735: PH.c735, c960: PH.c960, jet: PH.scia }, mainBoat: BoatId = sk ? "c960" : pick ?? "c960";
  const shot = { who: PH.arcipelago, pax: BP[mainBoat], day: PH.spargi, what: sk ? PH.rada : PH.navigazione, data: PH.scia }[step];
  const label: Record<Step, string> = { who: d.sp_who, pax: d.sp_pax, day: d.sp_day, what: sk ? d.sp_tour : d.sp_boat, data: d.sp_data };
  const ask: Record<Step, string> = { who: d.bk_who, pax: d.bk_many, day: d.bk_when, what: sk ? d.bk_tour : d.bk_which, data: d.bk_data };
  const ready = { who: chose, pax: sk || fit.length > 0, day: Boolean(day) && !(only(who, pax) && left === 0), what: Boolean(pick) && left !== 0, data: Boolean(pick && day) && left !== 0 }[step];
  const low = sk ? Math.min(...TOUR_IDS.map((t) => settings.tours[t].low)) : pick ? Math.min(...settings.prices[pick].filter((x) => x.pax >= pax).map((x) => x.low)) : 0;
  const tick = <svg className="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.4" /></svg>;
  const K = (i: number) => ({ "--k": i }) as React.CSSProperties;
  return (
    <form ref={form} className="bk" onSubmit={send} noValidate data-step={step}>
      <div className="bk-ph">
        <LivePhoto shot={shot} preload={[BP[mainBoat].src, PH.spargi.src, PH.navigazione.src, PH.scia.src]} />
        <div data-q tabIndex={-1} className="bk-q"><Tx key={ask[step]} as="h1" text={ask[step]} now /></div>
      </div>
      <div className="bk-sheet">
        <ol className="bk-steps" style={{ "--n": n } as React.CSSProperties}>
          {STEPS.map((k, i) => <li key={k} data-st={i < n ? "done" : i === n ? "now" : undefined}><button type="button" disabled={i >= n} aria-current={i === n ? "step" : undefined} onClick={() => go(k)}><i>{i < n ? tick : i + 1}</i><span>{label[k]}</span></button></li>)}
          <li className="bk-boat" aria-hidden="true"><svg viewBox="0 0 44 24"><path className="w" d="M1 7h9M3 12h5M1 17h9" /><path d="M14 4.5h13c8 0 14 4 15.5 7.5C41 15.5 35 19.500 27 19.500H14a2.500 2.500 0 0 1-2.500-2.500V7A2.500 2.500 0 0 1 14 4.500z" /></svg></li>
        </ol>
        <div className="bk-s" key={step} data-dir={dir}>
          {step === "who" && <div className="opts">{([["no", d.nolic, PH.baia, `${d.upto} ${BOATS.lomac.max} ${d.people}`], ["yes", d.withlic, PH.navigazione, `${d.upto} ${BOATS.c960.max} ${d.people}`], ["sk", d.nav_tours, PH.cala, d.to_p]] as const).map(([w, t, ph, sub], i) => (
            <button key={w} type="button" className="opt" style={K(i)} aria-pressed={chose && who === w} onClick={() => { setWho(w); setChose(true); later(() => { setDir(1); setStep("pax"); }); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ph.src} alt="" style={{ objectPosition: `${ph.x! * 100}% ${ph.y! * 100}%` }} /><span><b>{t}</b><small>{sub}</small></span><i className="dot">{tick}</i>
            </button>))}</div>}
          {step === "pax" && <>
            <div className="pax">
              <button type="button" aria-label="−" disabled={pax <= 1} onClick={() => setPax(pax - 1)}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>
              <output aria-live="polite"><b key={pax}>{pax}</b></output>
              <button type="button" aria-label="+" disabled={pax >= 12} onClick={() => setPax(pax + 1)}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg></button>
            </div>
            <div className="pax-b" aria-hidden="true"><BoatTop key={mainBoat} id={mainBoat} pax={pax} /></div>
            {!sk && !fit.length && <p className="warn">{d.bk_nofit}</p>}
          </>}
          {step === "day" && <div className="cal" {...B("day")}>
            <div className="cal-h"><button type="button" aria-label={d.prev} disabled={month <= monthOf(today)} onClick={() => setMonth(shift(month, -1))}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" /></svg></button><b aria-live="polite">{fmtDay(`${month}-15`, lang, { month: "long", year: "numeric" })}</b><button type="button" aria-label={d.next} disabled={month >= shift(monthOf(today), 17)} onClick={() => setMonth(shift(month, 1))}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg></button></div>
            <div className="cal-g" key={month}>
              {wd.map((x) => <i key={x}>{x}</i>)}
              {cells.map((x, i) => {
                if (!x) return <span key={i} />;
                const q = freeOn(x), off = x < today || !season(x) || q === 0 || (sk && !tourSeason(x)), p = off ? null : sk ? tourPrice(settings, tour, x) : pick ? rentalPrice(settings, pick, pax, x) : null;
                return <button key={x} type="button" disabled={off} aria-pressed={x === day} aria-label={`${fmtDay(x, lang)}${p ? `, ${eur(p, lang)}` : ""}`} onClick={() => { setDay(x); later(next); }}>{+x.slice(8)}<small>{p ? `${p} €` : ""}</small></button>;
              })}
            </div>
          </div>}
          {step === "what" && (sk
            ? <div className="opts">{TOUR_IDS.map((t, i) => { const p = tourPrice(settings, t, day || first); return <button key={t} type="button" className="opt slim" style={K(i)} aria-pressed={tour === t} onClick={() => { setTour(t); later(next); }}><span><b>{d[`t_${t}` as Key]}</b><small>{TOURS[t].start}–{TOURS[t].end}</small></span><em>{p ? eur(p, lang) : ""}</em><i className="dot">{tick}</i></button>; })}</div>
            : <div className="boats" {...B("boat")}>{fit.map((b, i) => { const q = day && av[day] ? av[day][b] : null, p = day ? rentalPrice(settings, b, pax, day) : null, ph = BP[b]; return (
              <button key={b} type="button" style={K(i)} disabled={q === 0} aria-pressed={pick === b} onClick={() => { setBoat(b); later(next); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <div className="bt-ph">{b === "jet" ? <BoatTop id={b} pax={pax} /> : <img src={ph.src} alt={BOATS[b].model} style={{ objectPosition: `${ph.x! * 100}% ${ph.y! * 100}%` }} />}<i className="dot">{tick}</i></div>
                <span><b>{BOATS[b].name}</b><em>{p ? eur(p, lang) : `${d.from} ${eur(Math.min(...settings.prices[b].map((r) => r.low)), lang)}`}</em><small>{BOATS[b].gear.slice(0, 5).map((g) => d[`g_${g}` as Key]).join(", ")}</small>{q === 0 ? <small>{d.bk_full}</small> : q === 1 ? <small className="warn">{d.bk_left1}</small> : null}</span>
              </button>); })}</div>)}
          {step === "data" && <div className="last">
            <div className="inps">{inp("name", "text", "name")}{inp("email", "email", "email")}{inp("phone", "tel", "tel")}
              <label className="inp"><span>{d.bk_where}</span><select value={boarding} onChange={(e) => setBoarding(e.target.value)}>{BOARDING.map((b) => <option key={b} value={b}>{BOARDING_NAME[b]}</option>)}</select></label>
              <label className="inp"><span>{d.bk_note}</span><textarea rows={1} maxLength={400} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
              {settings.cashOk && <PayWays d={d} lang={lang} dep={dep} way={way} set={setWay} />}
              <Code key={`${pick}${day}${pax}${tour}${cp ? 1 : 0}`} d={d} lang={lang} first={cp || !linked ? undefined : init.code} body={{ day, pax, boat: pick, tour: sk ? tour : undefined, email: f.email }} code={cp} set={(c) => { if (!c) setLinked(false); setCp(c); }} />
              <label className="chk" {...B("ok")}><input type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); fix("ok"); }} /><span>{d.bk_ok}</span></label>
              {lic && <label className="chk" {...B("okLicence")}><input type="checkbox" checked={okL} onChange={(e) => { setOkL(e.target.checked); fix("okLicence"); }} /><span>{d.bk_oklic}</span></label>}
            </div>
            <aside className="ticket">
              <p className="tk-d">{day && fmtDay(day, lang, { weekday: "long", day: "numeric", month: "long" })}</p>
              <dl>
                <div><dt>{sk ? d.sp_tour : d.sp_boat}</dt><dd>{sk ? d[`t_${tour}` as Key] : pick ? BOATS[pick].name : "–"}</dd></div>
                <div><dt>{d.tr_time}</dt><dd>{sk ? `${TOURS[tour].start}–${TOURS[tour].end}` : "9:00–17:00"}</dd></div>
                <div><dt>{d.sp_pax}</dt><dd>{pax}</dd></div>
                {route.length > 0 && <div><dt>{d.nav_map}</dt><dd>{route.map((x) => d[`p_${x}` as Key].split(" · ")[0]).join(" → ")}</dd></div>}
                {cp && list && <div className="tk-off"><dt>{d.cp_off} {cp.code}</dt><dd>−{eur(cp.off, lang)}</dd></div>}
                <div className="sum"><dt>{d.bk_total}</dt><dd>{total ? eur(total, lang) : "–"}</dd></div>
                <div><dt>{way === "cash" && settings.cashOk ? d.pw_cash : d.bk_dep}</dt><dd>{total ? eur(way === "cash" && settings.cashOk ? total : dep, lang) : "–"}</dd></div>
              </dl>
              <p className="fine">{!sk && `${d.nofuel}. `}{d.st_c}</p>
              <p className="fine">{d.bk_demo}</p>
            </aside>
          </div>}
          {msg && <p className="warn" role="alert">{msg}</p>}
          {left === 0 && step !== "day" && <p className="warn" role="alert">{d.bk_full}</p>}
        </div>
      </div>
      <div className="bk-bar">
        <button type="button" className="bk-back" disabled={n === 0} onClick={back} aria-label={d.back}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" /></svg></button>
        <p><span>{!chose ? "" : `${sk ? (n > 3 ? d[`t_${tour}` as Key] : d.nav_tours) : pick ? BOATS[pick].name : ""}, ${pax} ${ppl(d, lang, pax)}`}</span><b>{!chose ? "" : total && n > 1 ? <Roll n={total} lang={lang} /> : low ? `${d.from} ${eur(low, lang)}` : ""}</b></p>
        {step === "data" ? <button key="pay" className="bow" disabled={busy || !ready}><span>{d.bk_pay}</span></button> : <button key="next" type="button" className="bow" disabled={!ready} onClick={next}><span>{d.onward}</span></button>}
      </div>
    </form>
  );
}

/** Il prezzo scorre fino al nuovo valore. */
function Roll({ n, lang }: { n: number; lang: Lang }) {
  const [v, setV] = useState(n), cur = useRef(n);
  useEffect(() => {
    const a = cur.current, t0 = performance.now(); let raf = 0;
    const f = () => { const k = Math.min(1, (performance.now() - t0) / 700); cur.current = a + (n - a) * (1 - (1 - k) ** 4); setV(Math.round(cur.current)); if (k < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return <>{eur(v, lang)}</>;
}
