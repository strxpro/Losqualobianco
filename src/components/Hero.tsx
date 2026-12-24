import { eur } from "@/lib/fleet";
import type { Dict, Lang } from "@/lib/i18n";
import { split, Tx } from "./Tx";
import { Go } from "./Wave";

/** Una frase, un bottone. */
export function Hero({ lang, d, from, custom }: { lang: Lang; d: Dict; from: number; custom?: string }) {
  const h = custom || d.h1, lines = split(h), len = Math.max(...lines.map((l) => l.length), 6);
  return (
    <section id="top" className="hero" data-zone="sea:a7:0">
      <div className="hero-in" style={{ "--len": len } as React.CSSProperties}>
        <Tx as="h1" text={h} lines={lines} />
        <p className="lead">{d.hero_p}</p>
        <p className="hero-go"><Go className="bow" href={`/${lang}/prenota`} label={d.book}><span>{d.cta}</span></Go><span>{d.from} <b>{eur(from, lang)}</b> {d.aday}</span></p>
      </div>
    </section>
  );
}
