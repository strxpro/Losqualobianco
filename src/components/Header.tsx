"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createSwimmer, type Swimmer } from "@/gl/swimmer";
import { CONTACT } from "@/lib/fleet";
import type { Shot } from "@/gl/photo";
import { PH } from "@/lib/photos";
import { LANG_NAME, LANGS, type Dict, type Key, type Lang } from "@/lib/i18n";
import { Flag } from "./Flag";
import { Logo } from "./Logo";
import { Go } from "./Wave";

const NAV: { to: string; k: Key; ph: Shot }[] = [
  { to: "#flotta", k: "nav_fleet", ph: PH.navigazione },
  { to: "#rotte", k: "nav_map", ph: PH.cala },
  { to: "#concaverde", k: "nm_where", ph: PH.conca },
  { to: "/area", k: "nm_area", ph: PH.rada },
  { to: "#contatti", k: "nav_contact", ph: PH.staff },
];
const sharkSize = () => (innerWidth < 760 ? 84 : Math.min(230, innerWidth * 0.15));

/** Menu a tutto schermo: sale come l'acqua, scorri il dito sui nomi, la foto cambia e lo squalo ti segue. */
export function Header({ lang, d }: { lang: Lang; d: Dict }) {
  const [open, setOpen] = useState(false), [made, setMade] = useState(false), [on, setOn] = useState(0), [quick, setQuick] = useState(false);
  const path = usePathname(), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), cv = useRef<HTMLCanvasElement>(null), sw = useRef<Swimmer | null>(null), down = useRef(-1);
  const links = () => [...(box.current?.querySelectorAll<HTMLElement>("nav a") ?? [])];
  const chase = useCallback((i: number) => {
    const a = links()[i]?.querySelector("span"), c = cv.current; if (!a || !c || !sw.current) return;
    const r = a.getBoundingClientRect(), top = box.current!.querySelector(".m-in")!.getBoundingClientRect().top, size = sharkSize();
    sw.current.to(r.left + size * 0.5, r.top - top + r.height * 0.5);
  }, []);
  useEffect(() => { if (open) chase(on); }, [on, open, chase]);
  // le foto del menu si preparano con calma, prima che serva aprirlo
  useEffect(() => { const t = setTimeout(() => setMade(true), 4200); return () => clearTimeout(t); }, []);
  // coperto dall'onda si chiude di colpo: nessuno lo vede, e la pagina sotto è già libera
  useEffect(() => { const f = () => { setQuick(true); setOpen(false); setTimeout(() => setQuick(false), 500); }; addEventListener("squalo:cover", f); return () => removeEventListener("squalo:cover", f); }, []);
  useEffect(() => {
    if (!open) return;
    const b = btn.current, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let s: Swimmer | null = null;
    // lo squalo entra a menu aperto: prima l'acqua, poi lui
    const t = setTimeout(() => {
      if (!still && cv.current) { s = sw.current = createSwimmer(cv.current, sharkSize(), { look: true }); s.from(-160, innerHeight * 0.8); }
      chase(0); links()[0]?.focus({ preventScroll: true });
    }, 430);
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !box.current) return;
      const f = [btn.current!, ...box.current.querySelectorAll<HTMLElement>("a,button")], i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    };
    addEventListener("keydown", k);
    document.documentElement.classList.add("lock", "menu");
    return () => { clearTimeout(t); removeEventListener("keydown", k); document.documentElement.classList.remove("lock", "menu"); sw.current = null; setTimeout(() => s?.stop(), 520); b?.focus({ preventScroll: true }); };
  }, [open, chase]);
  const at = (e: React.PointerEvent) => links().findIndex((a) => { const r = a.getBoundingClientRect(); return e.clientY >= r.top && e.clientY < r.bottom; });
  return (
    <>
      <header id="head" data-tone="sea" data-open={open || undefined}>
        <Link href={`/${lang}`} className="h-logo" aria-label="Lo Squalo Bianco"><Logo /></Link>
        <div className="h-right">
          <Go href={`/${lang}/area`} label={d.nm_area} className="h-area">{d.nm_area}</Go>
          <Langs lang={lang} d={d} path={path} />
          <button ref={btn} type="button" className="h-menu" aria-expanded={open} aria-controls="menu" onClick={() => { setMade(true); setOn(0); setOpen(!open); }}><i /><span>{open ? d.close : d.menu}</span></button>
          <Go href={`/${lang}/prenota`} label={d.book} className="bow sm"><span>{d.book}</span></Go>
        </div>
      </header>
      <div id="menu" ref={box} data-open={open || undefined} data-quick={quick || undefined} inert={!open} role="dialog" aria-label={d.menu}>
        <div className="m-in">
          <svg className="wv-e" viewBox="0 0 1620 120" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 60C120 60 150 14 270 14S420 74 540 74 690 22 810 22 960 66 1080 66 1230 10 1350 10 1500 60 1620 60V140H0Z" /></svg>
          <div className="m-ph" aria-hidden="true">{made && NAV.map((n, i) => <Image key={n.k} src={n.ph.src} alt="" fill sizes="100vw" quality={60} loading="eager" data-on={i === on || undefined} style={{ objectPosition: `${(n.ph.x ?? 0.5) * 100}% ${(n.ph.y ?? 0.5) * 100}%` }} />)}</div>
          <canvas ref={cv} className="m-shark" aria-hidden="true" />
          <nav style={{ "--len": Math.max(...NAV.map((n) => d[n.k].length)) } as React.CSSProperties} onPointerDown={(e) => { down.current = at(e); if (down.current >= 0) setOn(down.current); }}
            onPointerMove={(e) => { if (e.pointerType === "mouse" || down.current >= 0) { const i = at(e); if (i >= 0 && i !== on) setOn(i); } }}
            onPointerUp={(e) => { const i = at(e), slid = down.current >= 0 && i >= 0 && i !== down.current; down.current = -1; if (slid && e.pointerType !== "mouse") links()[i].click(); }} onPointerCancel={() => { down.current = -1; }}>
            {NAV.map((n, i) => <Go key={n.k} draggable={false} href={`/${lang}${n.to}`} label={d[n.k]} data-on={i === on || undefined} style={{ "--k": i } as React.CSSProperties} onFocus={() => setOn(i)}><span><b>{d[n.k]}</b></span></Go>)}
          </nav>
          <p className="m-foot"><a href={`tel:${CONTACT.phone1.replace(/ /g, "")}`}>{CONTACT.phone1}</a><a href={`https://wa.me/${CONTACT.wa}`} target="_blank" rel="noreferrer">WhatsApp</a><a href={CONTACT.ig} target="_blank" rel="noreferrer">Instagram</a></p>
        </div>
      </div>
    </>
  );
}

/** La lingua: una bandierina sempre in vista, le altre a un tocco. */
function Langs({ lang, d, path }: { lang: Lang; d: Dict; path: string }) {
  const [o, setO] = useState(false), box = useRef<HTMLDivElement>(null), r = useRouter(), rest = path.replace(/^\/[a-z]{2}(?=\/|$)/, "");
  useEffect(() => {
    if (!o) return;
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setO(false); }, k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setO(false); } };
    addEventListener("pointerdown", out); addEventListener("keydown", k, true);
    return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", k, true); };
  }, [o]);
  return (
    <div className="h-lang" ref={box}>
      <button type="button" aria-expanded={o} aria-label={`${d.h_lang}: ${LANG_NAME[lang]}`} onClick={() => setO(!o)}><Flag l={lang} /></button>
      <div className="lg-pop glass" data-open={o || undefined} inert={!o}>
        {LANGS.map((l, i) => <Link key={l} href={`/${l}${rest}`} hrefLang={l} lang={l} aria-current={l === lang ? "true" : undefined} style={{ "--k": i } as React.CSSProperties} onClick={(e) => { e.preventDefault(); setO(false); if (l !== lang) r.push(`/${l}${rest}${location.search}${location.hash}`); }}><Flag l={l} />{LANG_NAME[l]}</Link>)}
      </div>
    </div>
  );
}
