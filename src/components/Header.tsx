"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CONTACT } from "@/lib/fleet";
import { LANG_NAME, LANGS, type Dict, type Key, type Lang } from "@/lib/i18n";
import { Logo } from "./Logo";

const NAV: [string, Key][] = [["flotta", "nav_fleet"], ["rotte", "nav_map"], ["tour", "nav_tours"], ["concaverde", "nav_beach"], ["mare", "nav_sea"], ["contatti", "nav_contact"]];

export function Header({ lang, d }: { lang: Lang; d: Dict }) {
  const [open, setOpen] = useState(false);
  const path = usePathname(), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  const rest = path.replace(/^\/[a-z]{2}(?=\/|$)/, "");
  useEffect(() => {
    if (!open) return;
    const b = btn.current;
    const ft = setTimeout(() => box.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }), 60);
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !box.current) return;
      const f = [btn.current!, ...box.current.querySelectorAll<HTMLElement>("a,button")], i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    };
    addEventListener("keydown", k);
    document.documentElement.classList.add("lock");
    return () => { clearTimeout(ft); removeEventListener("keydown", k); document.documentElement.classList.remove("lock"); b?.focus({ preventScroll: true }); };
  }, [open]);
  return (
    <>
      <header id="head" data-tone="sea" data-open={open || undefined}>
        <Link href={`/${lang}`} className="h-logo" aria-label="Lo Squalo Bianco"><Logo /></Link>
        {/* la pagina è una giornata: il gommone va dalle 9 alle 17 mentre scorri */}
        <div id="track" aria-hidden="true">
          <div className="t-line">
            <svg viewBox="0 0 300 16" preserveAspectRatio="none"><path d="M0 9Q12.5 3 25 9T50 9T75 9T100 9T125 9T150 9T175 9T200 9T225 9T250 9T275 9T300 9" /></svg>
            <div className="t-boat"><b id="clock">9:00</b><svg viewBox="0 0 34 14"><path d="M1 4H24C29 4 32 7 33 9.5C30 12.5 26 13 22 13H5C2 13 1 10 1 7Z" /><path d="M10 4V0H16L18 4" /></svg></div>
          </div>
          <span>17:00</span>
        </div>
        <div className="h-right">
          <button ref={btn} type="button" className="h-menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><i /><span>{open ? d.close : d.menu}</span></button>
          <Link href={`/${lang}/prenota`} className="bow sm"><span>{d.book}</span></Link>
        </div>
      </header>
      <div id="menu" ref={box} data-open={open || undefined} inert={!open} role="dialog" aria-label={d.menu}>
        <nav>
          {NAV.map(([id, k], i) => <Link key={id} href={`/${lang}#${id}`} style={{ transitionDelay: `${open ? 120 + i * 45 : 0}ms` }} onClick={() => setOpen(false)}>{d[k]}</Link>)}
        </nav>
        <div className="m-foot">
          <div className="m-lang">{LANGS.map((l) => <Link key={l} href={`/${l}${rest}`} hrefLang={l} lang={l} aria-current={l === lang ? "true" : undefined} onClick={() => setOpen(false)}>{LANG_NAME[l]}</Link>)}</div>
          <p><a href={`tel:${CONTACT.phone1.replace(/ /g, "")}`}>{CONTACT.phone1}</a><a href={`https://wa.me/${CONTACT.wa}`}>WhatsApp</a><a href={CONTACT.ig}>Instagram</a></p>
        </div>
      </div>
    </>
  );
}
