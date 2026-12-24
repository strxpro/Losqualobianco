import { CONTACT } from "@/lib/fleet";
import type { Dict } from "@/lib/i18n";
import { Tx } from "./Tx";

export function Footer({ d }: { d: Dict }) {
  const tel = (n: string) => `tel:${n.replace(/ /g, "")}`;
  return (
    <footer id="contatti" className="foot" data-zone="sea:a22:0.1">
      <div className="wrap">
        <Tx text={d.fo_h} />
        <div className="fo-act rv"><a className="bow" href={`https://wa.me/${CONTACT.wa}`} target="_blank" rel="noreferrer"><span>{d.fo_wa}</span></a><a className="lnk" href={tel(CONTACT.phone1)}>{CONTACT.phone1}</a></div>
        <div className="fo-end">
          <p><a href={CONTACT.maps} target="_blank" rel="noreferrer">{CONTACT.addr}</a><br />{d.fo_season}</p>
          <p><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><br /><a href={CONTACT.ig} target="_blank" rel="noreferrer">Instagram</a> · <a href={CONTACT.fb} target="_blank" rel="noreferrer">Facebook</a></p>
          <p>{d.demo}. {d.fo_by}.<br />Map © OpenStreetMap contributors, Terrain Tiles.</p>
        </div>
      </div>
    </footer>
  );
}
