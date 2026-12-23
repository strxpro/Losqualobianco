"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { addDays, isDay } from "@/lib/fleet";
import { fmtDay, ppl, type Dict, type Lang } from "@/lib/i18n";

/** Il modulo è una frase da completare, non una griglia di campi. */
export function Hero({ lang, d, first, custom }: { lang: Lang; d: Dict; first: string; custom?: string }) {
  const r = useRouter(), dateRef = useRef<HTMLInputElement>(null);
  const [pax, setPax] = useState(4), [day, setDay] = useState(""), [who, setWho] = useState("no");
  const b = custom ? null : d.h1b, len = Math.max(d.h1a.length, d.h1b.length);
  const go = () => r.push(`/${lang}/prenota?who=${who}&pax=${pax}${isDay(day) ? `&day=${day}` : ""}`);
  const pick = () => { const i = dateRef.current; if (!i) return; try { i.showPicker(); } catch { i.focus(); } };
  return (
    <section id="top" className="hero" data-zone="sea:a7:0">
      <div className="hero-in">
        <h1 style={{ "--len": custom ? Math.max(14, custom.length / 1.8) : len } as React.CSSProperties} data-custom={custom ? "" : undefined}>
          {custom ? <span className="ln"><span>{custom}</span></span> : <><span className="ln"><span>{d.h1a}</span></span> <span className="ln"><span>{b}</span></span></>}
        </h1>
        <p className="lead">{d.hero_p}</p>
        <form className="hull" onSubmit={(e) => { e.preventDefault(); go(); }}>
          <p>
            {d.s_we}{" "}
            <label className="fill"><span aria-hidden="true">{pax} {ppl(d, lang, pax)}</span>
              <select aria-label={d.bk_many} value={pax} onChange={(e) => setPax(+e.target.value)}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1} {ppl(d, lang, i + 1)}</option>)}</select></label>{" "}
            {d.s_on}{" "}
            <label className="fill" onClick={pick}><span aria-hidden="true">{day ? fmtDay(day, lang, { day: "numeric", month: "long" }) : fmtDay(first, lang, { day: "numeric", month: "long" }) + " ?"}</span>
              <input ref={dateRef} type="date" aria-label={d.bk_when} min={first} max={addDays(first, 400)} value={day} onChange={(e) => setDay(e.target.value)} /></label>{" "}
            {d.s_lic}{" "}
            <label className="fill"><span aria-hidden="true">{who === "no" ? d.s_no : who === "yes" ? d.s_yes : d.s_skip}</span>
              <select aria-label={d.bk_who} value={who} onChange={(e) => setWho(e.target.value)}><option value="no">{d.s_no}</option><option value="yes">{d.s_yes}</option><option value="sk">{d.s_skip}</option></select></label>
          </p>
          <button className="bow" type="submit"><span>{d.s_go}</span></button>
        </form>
      </div>
    </section>
  );
}
