"use client";
import Image from "next/image";
import { useState } from "react";
import { CONTACT } from "@/lib/fleet";
import type { Dict, Key } from "@/lib/i18n";

/** I punti indicano cose che si vedono davvero nella foto aerea del cliente. */
const SPOTS: { k: string; x: number; y: number }[] = [{ k: "bar", x: 40, y: 37 }, { k: "umb", x: 50.8, y: 61.5 }, { k: "walk", x: 12.8, y: 21 }, { k: "pad", x: 80.2, y: 80 }];
export function Beach({ d }: { d: Dict }) {
  const [on, setOn] = useState("umb");
  return (
    <section id="concaverde" className="beach" data-zone="paper">
      <div className="wrap cv-head"><h2 className="rv">{d.cv_h}</h2><p className="rv">{d.cv_p}</p></div>
      <div className="aerial rv"><div className="air">
        <Image src="/foto/conca-dallalto.webp" alt="Conca Verde" width={1191} height={896} sizes="100vw" />
        {SPOTS.map((s) => (
          <button key={s.k} type="button" className="spot" style={{ left: `${s.x}%`, top: `${s.y}%` }} aria-expanded={on === s.k} aria-label={d[`cv_${s.k}` as Key]} onClick={() => setOn(s.k)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(s.k)}><i /></button>
        ))}
        </div>
        <div className="tag" key={on} aria-live="polite"><h3>{d[`cv_${on}` as Key]}</h3><p>{d[`cv_${on}_d` as Key]}</p></div>
      </div>
      <div className="wrap cv-foot"><p>{d.cv_free}</p><a className="lnk" href={CONTACT.maps} target="_blank" rel="noreferrer">{d.way}</a></div>
    </section>
  );
}
