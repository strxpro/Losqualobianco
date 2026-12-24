"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createSwimmer, type Swimmer } from "@/gl/swimmer";
import { CONTACT } from "@/lib/fleet";
import type { Shot } from "@/gl/photo";
import { PH } from "@/lib/photos";
import { LANG_NAME, LANGS, type Dict, type Key, type Lang } from "@/lib/i18n";
import { LivePhoto } from "./LivePhoto";
import { Logo } from "./Logo";

const NAV: { to: string; k: Key; ph: Shot }[] = [
  { to: "#flotta", k: "nav_fleet", ph: PH.navigazione },
  { to: "#rotte", k: "nav_map", ph: PH.cala },
  { to: "#concaverde", k: "nm_where", ph: PH.conca },
  { to: "/area", k: "nm_area", ph: PH.rada },
  { to: "#contatti", k: "nav_contact", ph: PH.staff },
];

const sharkSize = () => (innerWidth < 760 ? 74 : Math.min(230, innerWidth * 0.15));

/** Menu a tutto schermo: scorri il dito sui nomi, la foto cambia e lo squalo del logo ti segue. */
export function Header({ lang, d }: { lang: Lang; d: Dict }) {
  const [open, setOpen] = useState(false), [made, setMade] = useState(false), [on, setOn] = useState(0);
  const path = usePathname(), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), cv = useRef<HTMLCanvasElement>(null), sw = useRef<Swimmer | null>(null), down = useRef(-1);
  const rest = path.replace(/^\/[a-z]{2}(?=\/|$)/, "");
  const links = () => [...(box.current?.querySelectorAll<HTMLElement>("nav a") ?? [])];
  const chase = useCallback((i: number) => {
    const a = links()[i]?.querySelector("span"), c = cv.current; if (!a || !c || !sw.current) return;
    const r = a.getBoundingClientRect(), size = sharkSize();
    sw.current.to(r.left + size * 0.5, r.top + r.height * 0.5);
  }, []);
  useEffect(() => { if (open) chase(on); }, [on, open, chase]);
  useEffect(() => {
    if (!open) return;
    const b = btn.current, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = b!.getBoundingClientRect(); box.current!.style.setProperty("--x", `${r.left + r.width / 2}px`); box.current!.style.setProperty("--y", `${r.top + r.height / 2}px`);
    if (!still && cv.current) { sw.current = createSwimmer(cv.current, sharkSize()); sw.current.from(-220, innerHeight * 0.72); }
    const t = setTimeout(() => { chase(0); links()[0]?.focus({ preventScroll: true }); }, 380);
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !box.current) return;
      const f = [btn.current!, ...box.current.querySelectorAll<HTMLElement>("a,button")], i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    };
    addEventListener("keydown", k);
    document.documentElement.classList.add("lock", "menu");
    return () => { clearTimeout(t); removeEventListener("keydown", k); document.documentElement.classList.remove("lock", "menu"); const s = sw.current; sw.current = null; setTimeout(() => s?.stop(), 700); b?.focus({ preventScroll: true }); };
  }, [open, chase]);
  const at = (e: React.PointerEvent) => links().findIndex((a) => { const r = a.getBoundingClientRect(); return e.clientY >= r.top && e.clientY < r.bottom; });
  return (
    <>
      <header id="head" data-tone="sea" data-open={open || undefined}>
        <Link href={`/${lang}`} className="h-logo" aria-label="Lo Squalo Bianco"><Logo /></Link>
        <div className="h-right">
          <button ref={btn} type="button" className="h-menu" aria-expanded={open} aria-controls="menu" onClick={() => { setMade(true); setOn(0); setOpen(!open); }}><i /><span>{open ? d.close : d.menu}</span></button>
          <Link href={`/${lang}/prenota`} className="bow sm" onClick={() => setOpen(false)}><span>{d.book}</span></Link>
        </div>
      </header>
      <div id="menu" ref={box} data-open={open || undefined} inert={!open} role="dialog" aria-label={d.menu}>
        <div className="m-in">
          {made && <LivePhoto shot={NAV[on].ph} preload={NAV.map((n) => n.ph.src)} />}
          <canvas ref={cv} className="m-shark" aria-hidden="true" />
          <nav style={{ "--len": Math.max(...NAV.map((n) => d[n.k].length)) } as React.CSSProperties} onPointerDown={(e) => { down.current = at(e); if (down.current >= 0) setOn(down.current); }}
            onPointerMove={(e) => { if (e.pointerType === "mouse" || down.current >= 0) { const i = at(e); if (i >= 0 && i !== on) setOn(i); } }}
            onPointerUp={(e) => { const i = at(e), slid = down.current >= 0 && i >= 0 && i !== down.current; down.current = -1; if (slid && e.pointerType !== "mouse") links()[i].click(); }} onPointerCancel={() => { down.current = -1; }}>
            {NAV.map((n, i) => <Link key={n.k} draggable={false} href={`/${lang}${n.to}`} data-on={i === on || undefined} style={{ "--k": i } as React.CSSProperties} onFocus={() => setOn(i)} onClick={() => setOpen(false)}><span><b>{d[n.k]}</b></span></Link>)}
          </nav>
          <div className="m-foot">
            <div className="m-lang">{LANGS.map((l) => <Link key={l} href={`/${l}${rest}`} hrefLang={l} lang={l} aria-label={LANG_NAME[l]} aria-current={l === lang ? "true" : undefined} onClick={() => setOpen(false)}>{l.toUpperCase()}</Link>)}</div>
            <p><a href={`tel:${CONTACT.phone1.replace(/ /g, "")}`}>{CONTACT.phone1}</a><a href={`https://wa.me/${CONTACT.wa}`} target="_blank" rel="noreferrer">WhatsApp</a><a href={CONTACT.ig} target="_blank" rel="noreferrer">Instagram</a></p>
          </div>
        </div>
      </div>
    </>
  );
}
