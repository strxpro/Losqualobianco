import Link from "next/link";
import { BOARDING, BOARDING_NAME, CONTACT } from "@/lib/fleet";
import type { Dict, Lang } from "@/lib/i18n";
import { Logo } from "./Logo";

export function Footer({ lang, d }: { lang: Lang; d: Dict }) {
  return (
    <footer id="contatti" className="foot" data-zone="sea:a22:0.12">
      <div className="wrap">
        <h2 className="rv">{d.fo_h}</h2>
        <div className="fo-grid">
          <div className="fo-act"><a className="bow" href={`https://wa.me/${CONTACT.wa}`} target="_blank" rel="noreferrer"><span>{d.fo_wa}</span></a><Link className="lnk" href={`/${lang}/prenota`}>{d.book}</Link></div>
          <address>{CONTACT.addr}<br /><a href={CONTACT.maps} target="_blank" rel="noreferrer">{d.way}</a></address>
          <p><a href={`tel:${CONTACT.phone1.replace(/ /g, "")}`}>{CONTACT.phone1}</a><br /><a href={`tel:${CONTACT.phone2.replace(/ /g, "")}`}>{CONTACT.phone2}</a><br /><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
          <p>{d.fo_season}<br /><a href={CONTACT.ig} target="_blank" rel="noreferrer">Instagram</a> · <a href={CONTACT.fb} target="_blank" rel="noreferrer">Facebook</a></p>
          <p className="fo-b">{d.mp_tab2}: {BOARDING.map((b) => BOARDING_NAME[b]).join(", ")}</p>
        </div>
        <div className="fo-end"><Logo className="fo-logo" /><p>{d.demo}.<br />{d.fo_by}. © OpenStreetMap contributors, Terrain Tiles.</p></div>
      </div>
    </footer>
  );
}
