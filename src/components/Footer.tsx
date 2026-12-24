"use client";
import Link from "next/link";
import { useState } from "react";
import { CONTACT } from "@/lib/fleet";
import type { Dict, Lang } from "@/lib/i18n";
import { askDock } from "./ChatDock";
import { Tx } from "./Tx";

/** Contatti: scrivi qui e la squadra ti risponde nella chat del sito. */
export function Footer({ lang, d }: { lang: Lang; d: Dict }) {
  const [t, setT] = useState(""), tel = (n: string) => `tel:${n.replace(/ /g, "")}`;
  return (
    <footer id="contatti" className="foot" data-zone="sea:a22:0.1">
      <div className="wrap">
        <Tx text={d.fo_h} />
        <form className="fo-msg rv" onSubmit={(e) => { e.preventDefault(); const v = t.trim(); if (!v) return askDock({ open: true }); setT(""); askDock({ open: true, to: "staff", text: v }); }}>
          <input value={t} maxLength={1000} placeholder={d.fo_ask} aria-label={d.fo_ask} onChange={(e) => setT(e.target.value)} autoComplete="off" /><button className="bow"><span>{d.ch_send}</span></button>
        </form>
        <div className="fo-act rv"><a className="lnk" href={`https://wa.me/${CONTACT.wa}`} target="_blank" rel="noreferrer">WhatsApp</a><a className="lnk" href={tel(CONTACT.phone1)}>{CONTACT.phone1}</a><Link className="lnk" href={`/${lang}/area`}>{d.gu_nav}</Link></div>
        <div className="fo-end">
          <p><a href={CONTACT.maps} target="_blank" rel="noreferrer">{CONTACT.addr}</a><br />{d.fo_season}</p>
          <p><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><br /><a href={CONTACT.ig} target="_blank" rel="noreferrer">Instagram</a> · <a href={CONTACT.fb} target="_blank" rel="noreferrer">Facebook</a></p>
          <p>{d.demo}. {d.fo_by}.<br />Map © OpenStreetMap contributors, Terrain Tiles.</p>
        </div>
      </div>
    </footer>
  );
}
