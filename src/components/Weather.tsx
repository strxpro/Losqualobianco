"use client";
import { useEffect, useState } from "react";
import { fmtDay, type Dict, type Key, type Lang } from "@/lib/i18n";

type D = { day: string; wind: number; gust: number; dir: number; wave: number | null; v: "go" | "maybe" | "no" };
export function Weather({ lang, d }: { lang: Lang; d: Dict }) {
  const [days, setDays] = useState<D[] | null | undefined>(undefined), [i, setI] = useState(0);
  useEffect(() => { let a = true; fetch("/api/weather").then((r) => r.json()).then((j) => a && setDays(j.days)).catch(() => a && setDays(null)); return () => { a = false; }; }, []);
  const c = days?.[i], n = (x: number, f = 1) => x.toLocaleString(lang, { minimumFractionDigits: f, maximumFractionDigits: f });
  return (
    <section id="mare" className="sea-say" data-zone="sea:a21:0.55">
      <div className="wrap we-grid">
        <div><h2 className="rv">{d.we_h}</h2><p className="rv lead">{d.we_p}</p></div>
        <div className="gauge rv" aria-busy={days === undefined}>
          <h3>{d.we_now}</h3>
          {c ? (
            <>
              <div className="dial">
                <svg viewBox="-100 -100 200 200" aria-hidden="true">
                  <circle r="92" />{Array.from({ length: 32 }, (_, k) => <line key={k} y1="-92" y2={k % 8 ? "-86" : "-78"} transform={`rotate(${k * 11.25})`} />)}
                  {["N", "E", "S", "O"].map((t, k) => <text key={t} transform={`rotate(${k * 90}) translate(0 -64) rotate(${-k * 90})`} dy="4">{lang === "it" || lang === "es" || lang === "fr" ? t : lang === "pl" ? ["N", "E", "S", "W"][k] : lang === "de" ? ["N", "O", "S", "W"][k] : ["N", "E", "S", "W"][k]}</text>)}
                  <path d="M0 -50L11 40L0 30L-11 40Z" style={{ transform: `rotate(${c.dir + 180}deg)` }} />
                </svg>
                <p><b>{c.wind}</b> {d.we_kn}<small>{d.we_wind}</small></p>
                {c.wave != null && <p><b>{n(c.wave)}</b> m<small>{d.we_wave}</small></p>}
              </div>
              <p className="verdict" data-v={c.v}>{d[`we_${c.v}` as Key]}</p>
              <div className="week">{days!.map((x, k) => <button key={x.day} type="button" aria-pressed={k === i} data-v={x.v} onClick={() => setI(k)}><i style={{ height: `${Math.min(100, 14 + x.wind * 2.6)}%` }} /><span>{fmtDay(x.day, lang, { weekday: "short" })}</span></button>)}</div>
              <p className="fine">Open-Meteo</p>
            </>
          ) : <p className="off">{days === undefined ? "…" : d.we_off}</p>}
        </div>
      </div>
    </section>
  );
}
