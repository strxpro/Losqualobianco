import type { Dict } from "@/lib/i18n";
import { fill } from "@/lib/i18n";

/** Come funziona, in tre righe: si riempiono d'acqua mentre scorri. */
export function Steps({ d, pct }: { d: Dict; pct: number }) {
  return (
    <section id="come" className="wrap steps3" data-zone="paper">
      <ol>{[d.st_1, fill(d.st_2, { p: String(pct) }), d.st_3].map((t) => <li key={t} data-v>{t}</li>)}</ol>
      <p className="rv">{d.st_w}</p>
    </section>
  );
}
