"use client";
import Image from "next/image";
import { useState } from "react";
import { BOATS, eur, fromPrice, TOUR_IDS } from "@/lib/fleet";
import type { Dict, Lang } from "@/lib/i18n";
import type { Settings } from "@/lib/types";
import { Tx } from "./Tx";
import { Go } from "./Wave";

/** Chi guida? Tre carte in una schermata sola: ne tocchi una e si apre. Si muovono solo trasformazioni, niente salti. */
export function Ways({ lang, d, s }: { lang: Lang; d: Dict; s: Settings }) {
  const [on, setOn] = useState(0);
  const W = [
    { who: "no", t: d.nolic, img: "baia", pos: "54% 100%", max: BOATS.lomac.max, from: fromPrice(s, "lomac") },
    { who: "yes", t: d.withlic, img: "navigazione", pos: "44% 60%", max: BOATS.c960.max, from: fromPrice(s, "c735") },
    { who: "sk", t: d.nav_tours, img: "cala", pos: "30% 45%", max: BOATS.c960.max, from: Math.min(...TOUR_IDS.map((t) => s.tours[t].low)) },
  ];
  return (
    <section id="guida" className="ways" data-zone="paper">
      <Tx text={d.bk_who} className="wrap" />
      <div className="wy rv" style={{ "--on": on } as React.CSSProperties}>
        {W.map((w, i) => (
          <article key={w.who} className="way" data-on={i === on || undefined} data-after={i > on || undefined} style={{ "--k": i } as React.CSSProperties} onMouseEnter={() => setOn(i)}>
            <Image src={`/foto/${w.img}.webp`} alt="" fill sizes="(max-width: 900px) 100vw, 60vw" style={{ objectPosition: w.pos }} />
            <button type="button" className="wy-h" aria-expanded={i === on} onClick={() => setOn(i)}><b>{w.t}</b><span>{d.from} {eur(w.from, lang)}</span></button>
            <div className="wy-b" inert={i !== on}><p>{d.upto} {w.max} {d.people}</p><Go className="bow" href={`/${lang}/prenota?who=${w.who}`} label={w.t}><span>{d.cta}</span></Go></div>
          </article>
        ))}
      </div>
    </section>
  );
}
