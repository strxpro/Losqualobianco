"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BOAT_IDS, BOATS, eur } from "@/lib/fleet";
import { ppl, type Dict, type Key, type Lang } from "@/lib/i18n";
import type { BoatId, SeasonId, Settings } from "@/lib/types";
import { BoatTop } from "./BoatTop";

const SE: SeasonId[] = ["low", "mid", "high"];
export function Fleet({ lang, d, prices }: { lang: Lang; d: Dict; prices: Settings["prices"] }) {
  const [pax, setPax] = useState(5), [se, setSe] = useState<SeasonId>("high"), [sel, setSel] = useState<BoatId>("lomac");
  const price = (id: BoatId) => [...prices[id]].sort((a, b) => a.pax - b.pax).find((r) => pax <= r.pax)?.[se];
  const b = BOATS[sel], fits = pax <= b.max;
  const m = (n: number) => n.toLocaleString(lang, { minimumFractionDigits: 2 });
  return (
    <section id="flotta" className="wrap fleet" data-zone="paper">
      <div className="fl-top">
        <h2 className="rv">{d.fl_h}</h2>
        <p className="rv">{d.fl_p}</p>
      </div>
      <div className="fl-ctl">
        <div className="count">
          <button type="button" aria-label="−" disabled={pax <= 1} onClick={() => setPax(pax - 1)}>−</button>
          <output aria-live="polite"><b key={pax}>{pax}</b><span>{ppl(d, lang, pax)}</span></output>
          <button type="button" aria-label="+" disabled={pax >= 12} onClick={() => setPax(pax + 1)}>+</button>
        </div>
        <input type="range" min={1} max={12} value={pax} aria-label={d.bk_many} style={{ "--v": (pax - 1) / 11 } as React.CSSProperties} onChange={(e) => setPax(+e.target.value)} />
        <fieldset className="seg"><legend>{d.season}</legend>
          {SE.map((s) => <label key={s}><input type="radio" name="se" checked={se === s} onChange={() => setSe(s)} /><span>{d[`se_${s}` as Key]}<small>{d[`se_${s}_d` as Key]}</small></span></label>)}
        </fieldset>
      </div>
      <div className="dock" role="group" aria-label={d.nav_fleet}>
        {BOAT_IDS.map((id) => {
          const q = BOATS[id], ok = pax <= q.max, p = price(id);
          return (
            <button type="button" key={id} className="berth" data-off={!ok || undefined} aria-pressed={sel === id} onClick={() => setSel(id)} style={{ "--L": q.len, "--B": q.beam } as React.CSSProperties}>
              <span className="draw"><i className="dim"><em>{m(q.len)} m</em></i><BoatTop id={id} pax={ok ? pax : 0} /></span>
              <span className="plate">
                <strong>{q.name}</strong>
                <span>{q.licence ? d.lic : d.nolic}</span>
                <span className="pr">{ok && p ? eur(p, lang) : <small>{d.toosmall} {pax}</small>}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="sheet" key={sel}>
        {b.photo ? <div className="ph"><Image src={`/foto/${b.photo}.webp`} alt={b.model} width={898} height={504} sizes="(max-width: 900px) 100vw, 50vw" /></div> : <div className="ph water" aria-hidden="true"><BoatTop id="jet" pax={Math.min(3, pax)} /></div>}
        <div className="spec">
          <h3>{b.model}</h3>
          <p>{m(b.len)} m{b.hp ? ` · Yamaha ${b.hp} CV` : ""} · {d.upto} {b.max} {d.people} · {b.licence ? d.lic : d.nolic}</p>
          <table>
            <thead><tr><th scope="col"><span className="sr">{d.people}</span></th>{SE.map((s) => <th scope="col" key={s} data-on={s === se || undefined}>{d[`se_${s}` as Key]}</th>)}</tr></thead>
            <tbody>{prices[sel].map((r) => <tr key={r.pax} data-on={(fits && pax <= r.pax && pax > (prices[sel].filter((x) => x.pax < r.pax).at(-1)?.pax ?? 0)) || undefined}><th scope="row">{d.upto} {r.pax}</th>{SE.map((s) => <td key={s} data-on={s === se || undefined}>{eur(r[s], lang)}</td>)}</tr>)}</tbody>
          </table>
          <p className="fine">{d.perday}. {d.nofuel}.</p>
          <p className="gear"><b>{d.onboard}:</b> {b.gear.map((g) => d[`g_${g}` as Key]).join(", ")}.</p>
          {fits ? <Link className="bow" href={`/${lang}/prenota?who=${b.licence ? "yes" : "no"}&boat=${sel}&pax=${pax}`}><span>{d.choose}</span></Link> : <p className="warn">{d.toosmall} {pax} {d.people}.</p>}
        </div>
      </div>
    </section>
  );
}
