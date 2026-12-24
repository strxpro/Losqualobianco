import Image from "next/image";
import { CONTACT } from "@/lib/fleet";
import type { Dict } from "@/lib/i18n";
import { Tx } from "./Tx";

/** Il punto di partenza: la foto si apre a tutto schermo mentre arrivi. */
export function Beach({ d }: { d: Dict }) {
  return (
    <section id="concaverde" className="beach" data-zone="paper">
      <div className="bc-ph" data-v><Image src="/foto/conca-verde.webp" alt="Conca Verde, Santa Teresa di Gallura" fill sizes="100vw" /></div>
      <div className="bc-t">
        <Tx text={d.cv_h} />
        <p className="rv">Conca Verde, Santa Teresa di Gallura <a className="lnk" href={CONTACT.maps} target="_blank" rel="noreferrer">{d.way}</a></p>
      </div>
    </section>
  );
}
