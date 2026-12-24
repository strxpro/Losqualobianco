"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createSwimmer } from "@/gl/swimmer";

type Trip = { href: string; label?: string };
/** Porta a una pagina o a una sezione passando sott'acqua. */
export const waveTo = (href: string, label?: string) => dispatchEvent(new CustomEvent<Trip>("squalo:go", { detail: { href, label } }));
/** Un collegamento interno che parte con l'onda. Con ctrl/cmd si comporta da collegamento normale. */
export function Go({ href, label, onClick, ...p }: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string; label?: string }) {
  return <Link {...p} href={href} onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); navigator.vibrate?.(8); waveTo(href, label); }} />;
}

const EDGE = "M0 60C120 60 150 14 270 14S420 74 540 74 690 22 810 22 960 66 1080 66 1230 10 1350 10 1500 60 1620 60V140H0Z";
const Edge = ({ flip }: { flip?: boolean }) => <svg className="wv-e" data-flip={flip || undefined} viewBox="0 0 1620 120" preserveAspectRatio="none" aria-hidden="true"><path d={EDGE} fill="currentColor" /></svg>;
const IO = "cubic-bezier(0.6, 0, 0.2, 1)", OUT = "cubic-bezier(0.22, 0.8, 0.24, 1)";
const pause = (ms: number) => new Promise<void>((q) => setTimeout(q, ms));
const frames = () => new Promise<void>((q) => { requestAnimationFrame(() => requestAnimationFrame(() => q())); setTimeout(q, 120); });

/**
 * L'onda: sale dal basso, lo squalo la attraversa, e quando scende sei arrivato.
 * Si muovono solo livelli già pronti (transform), quindi resta fluida anche mentre la pagina nuova si carica.
 */
export function Wave() {
  const r = useRouter(), path = usePathname(), [on, setOn] = useState<Trip | null>(null), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), now = useRef(path), busy = useRef(false);
  useEffect(() => { now.current = path; }, [path]);
  useEffect(() => { const f = (e: Event) => { if (busy.current) return; busy.current = true; setOn((e as CustomEvent<Trip>).detail); }; addEventListener("squalo:go", f); return () => removeEventListener("squalo:go", f); }, []);
  useEffect(() => {
    if (!on) return;
    let dead = false;
    const html = document.documentElement, u = new URL(on.href, "http://x"), to = u.pathname, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const find = () => (u.hash ? document.querySelector<HTMLElement>(u.hash) : null);
    /** cambia pagina (se serve) e aspetta che la sezione esista */
    const travel = async () => {
      dispatchEvent(new Event("squalo:cover"));                     // il menu si chiude, coperto dall'acqua
      const same = now.current === to;
      if (!same || u.search || (!u.hash && scrollY > 0 && !same)) r.push(on.href);
      const t0 = performance.now();
      while (!dead && performance.now() - t0 < 5000 && (now.current !== to || (u.hash && !find()))) await pause(30);
      await frames();
      const el = find(), end = el ? el.getBoundingClientRect().top + scrollY : 0;
      scrollTo({ top: Math.max(0, end - (el && !still ? innerHeight * 0.22 : 0)), behavior: "instant" });
      if (el) { if (!el.hasAttribute("tabindex")) el.tabIndex = -1; el.focus({ preventScroll: true }); if (same) history.replaceState(null, "", u.hash); el.querySelectorAll(".tx, .rv").forEach((x) => x.classList.remove("in")); }
      return { el, end };
    };
    /** la pagina scivola fino al punto giusto mentre l'acqua scende */
    const settle = ({ el, end }: { el: HTMLElement | null; end: number }) => {
      if (!el) return;
      const t0 = performance.now(), a = scrollY;
      const f = () => { if (dead || touched) return; const k = Math.min(1, (performance.now() - t0) / 1050), goal = el.getBoundingClientRect().top + scrollY; scrollTo({ top: a + ((Math.abs(goal - end) > 4 ? goal : end) - a) * (1 - (1 - k) ** 4), behavior: "instant" }); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
      setTimeout(() => el.querySelectorAll(".tx, .rv").forEach((x) => x.classList.add("in")), 220);
    };
    let touched = false;
    const stop = () => { touched = true; };
    (async () => {
      if (still) { await travel().then(({ el }) => el?.querySelectorAll(".tx, .rv").forEach((x) => x.classList.add("in"))); return; }
      html.classList.add("wave");
      const b = box.current!, L = [...b.querySelectorAll<HTMLElement>(".wv")], word = b.querySelector<HTMLElement>(".wv-t"), size = Math.min(innerWidth * 0.62, 460), sw = createSwimmer(cv.current!, size), my = innerHeight * 0.44;
      const kf = (x: string, y: string) => [{ transform: `translate3d(0, ${x}, 0)` }, { transform: `translate3d(0, ${y}, 0)` }];
      L.forEach((e, i) => e.animate(kf("118%", "0%"), { duration: 560, delay: i * 70, easing: IO, fill: "both" }));
      word?.animate([{ transform: "translate3d(0, 110%, 0)" }, { transform: "none" }], { duration: 520, delay: 380, easing: OUT, fill: "both" });
      sw.from(-size * 0.6, my + 40); sw.to(innerWidth * 0.5, my);
      await pause(660);
      const [there] = await Promise.all([travel(), pause(230)]);
      if (dead) return sw.stop();
      addEventListener("touchstart", stop, { passive: true, once: true }); addEventListener("wheel", stop, { passive: true, once: true });
      sw.to(innerWidth + size, my - innerHeight * 0.3);
      word?.animate([{ transform: "none" }, { transform: "translate3d(0, -120%, 0)" }], { duration: 300, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "both" });
      settle(there);
      L.forEach((e, i) => e.animate(kf("0%", "-118%"), { duration: 820, delay: 60 + (L.length - 1 - i) * 80, easing: OUT, fill: "both" }));
      html.classList.remove("wave");
      await pause(1000);
      sw.stop();
    })().catch((e) => console.warn(e)).finally(() => { html.classList.remove("wave"); if (!dead) setOn(null); busy.current = false; setTimeout(() => { removeEventListener("touchstart", stop); removeEventListener("wheel", stop); }, 200); });
    return () => { dead = true; };
  }, [on, r]);
  if (!on) return null;
  return (
    <div className="wave-box" ref={box} aria-hidden="true">
      <div className="wv wv-a"><Edge /><Edge flip /></div>
      <div className="wv wv-b"><Edge /><Edge flip /></div>
      <canvas ref={cv} className="wv-s" />
      {on.label && <p className="wv-l"><span className="wv-t">{on.label}</span></p>}
    </div>
  );
}
