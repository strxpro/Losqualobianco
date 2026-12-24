"use client";
import type { Dict, Lang } from "@/lib/i18n";
import { PH } from "@/lib/photos";
import { askDock } from "./ChatDock";
import { MyTrips } from "./MyTrips";
import { Frame } from "./Trip";

export function Area({ lang, d }: { lang: Lang; d: Dict }) {
  return <Frame shot={PH.rada} h={d.gu_h}><MyTrips lang={lang} d={d} /><p className="area-ask"><button type="button" className="lnk" onClick={() => askDock({ open: true })}>{d.gu_ask}</button></p></Frame>;
}
