"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CONTACT } from "@/lib/fleet";
import { LANG_NAME, LANGS, type Dict, type Key, type Lang } from "@/lib/i18n";
import { Logo } from "./Logo";

const NAV: [string, Key][] = [["flotta", "nav_fleet"], ["rotte", "nav_map"], ["concaverde", "nav_beach"], ["contatti", "nav_contact"]];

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
