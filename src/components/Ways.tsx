import Image from "next/image";
import Link from "next/link";
import { BOATS, eur, fromPrice, TOUR_IDS } from "@/lib/fleet";
import type { Dict, Lang } from "@/lib/i18n";
import type { Settings } from "@/lib/types";
import { Tx } from "./Tx";

/** La prima scelta vera: chi guida. Tre foto, tre risposte. */
export function Ways({ lang, d, s }: { lang: Lang; d: Dict; s: Settings }) {
  const W = [
    { who: "no", t: d.nolic, img: "baia", pos: "54% 100%", max: BOATS.lomac.max, from: fromPrice(s, "lomac") },
    { who: "yes", t: d.withlic, img: "navigazione", pos: "44% 60%", max: BOATS.c960.max, from: fromPrice(s, "c735") },
    { who: "sk", t: d.nav_tours, img: "cala", pos: "30% 45%", max: BOATS.c960.max, from: Math.min(...TOUR_IDS.map((t) => s.tours[t].low)) },
  ];
  return (
    <section id="guida" className="ways" data-zone="paper">
      <Tx text={d.bk_who} className="wrap" />
      <div className="wy">
        {W.map((w, i) => (
          <Link key={w.who} href={`/${lang}/prenota?who=${w.who}`} className="way rv" style={{ "--k": i } as React.CSSProperties}>
            <span className="wy-c"><span className="wy-ph" data-v><Image src={`/foto/${w.img}.webp`} alt="" fill sizes="(max-width: 900px) 100vw, 50vw" style={{ objectPosition: w.pos }} /></span></span>
            <span className="wy-t"><b>{w.t}</b><span>{d.upto} {w.max} {d.people} · {d.from} {eur(w.from, lang)}</span></span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </Link>
        ))}
      </div>
    </section>
  );
}
