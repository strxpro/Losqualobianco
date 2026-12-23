"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { eur, TOUR_IDS, TOURS } from "@/lib/fleet";
import type { Dict, Key, Lang } from "@/lib/i18n";
import type { Settings } from "@/lib/types";

const PH = [...new Set(TOUR_IDS.map((t) => TOURS[t].photo))];
export function Tours({ lang, d, tours }: { lang: Lang; d: Dict; tours: Settings["tours"] }) {
  const [on, setOn] = useState(TOUR_IDS[0]);
  return (
    <section id="tour" className="tours" data-zone="sea:a25:0.5">
      <div className="wrap to-grid">
        <div>
          <h2 className="rv">{d.to_h}</h2>
          <p className="rv lead">{d.to_p}</p>
        </div>
        <div className="porthole rv" aria-hidden="true">{PH.map((p) => <Image key={p} src={`/foto/${p}.webp`} alt="" fill sizes="(max-width: 900px) 90vw, 40vw" data-on={TOURS[on].photo === p || undefined} />)}</div>
        <ul>
          {TOUR_IDS.map((t) => (
            <li key={t}>
              <Link href={`/${lang}/prenota?who=sk&tour=${t}`} onPointerEnter={() => setOn(t)} onFocus={() => setOn(t)} data-on={on === t || undefined}>
                <span className="n">{d[`t_${t}` as Key]}</span>
                <span className="h">{TOURS[t].start}–{TOURS[t].end}</span>
                <span className="p">{eur(tours[t].low, lang)}<i>/</i>{eur(tours[t].high, lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="fine">{d.t_season}</p>
      </div>
    </section>
  );
}
