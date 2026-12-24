"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Logo } from "../Logo";
import { Ico } from "./kit";

export const BAR = [["home", "Home", "home"], ["msg", "Messaggi", "msg"], ["cal", "Flotta", "cal"], ["more", "Altro", "more"]] as const;
export type Main = (typeof BAR)[number][0];
/**
 * La barra: la goccia di vetro si prende col dito e si porta sulla voce che vuoi.
 * È una molla, non una transizione: puoi afferrarla a metà strada, tiene la velocità del dito, si allunga quando corre.
 */
export function Lens({ at, go, unread }: { at: Main; go: (k: Main) => void; unread: number }) {
  const nav = useRef<HTMLElement>(null), lens = useRef<HTMLElement>(null), i = BAR.findIndex((x) => x[0] === at), m = useRef({ x: 0, v: 0, to: i, grab: false, raf: 0, cell: 1, tall: false, lift: 0, t: 0, over: i });
  const g = useRef(go); useEffect(() => { g.current = go; });
  const run = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    const n = nav.current!, l = lens.current!, s = m.current, ic = [...n.querySelectorAll<SVGElement>("button > .ic")], calm = matchMedia("(prefers-reduced-motion: reduce)");
    const size = () => { s.tall = innerWidth >= 900; s.cell = s.tall ? l.offsetHeight : l.offsetWidth; s.x = s.to * s.cell; s.v = 0; paint(); };
    const paint = () => {
      const k = Math.min(0.2, Math.abs(s.v) / 5200), a = 1 + k + s.lift * 0.05, b = 1 - k * 0.7 + s.lift * 0.09;
      l.style.transform = s.tall ? `translate3d(0, ${s.x}px, 0) scale(${b > 1 ? 1 + (b - 1) / 4 : b}, ${a})` : `translate3d(${s.x}px, 0, 0) scale(${a}, ${b})`;
      ic.forEach((e, j) => { const near = Math.max(0, 1 - Math.abs(s.x / s.cell - j)); e.style.transform = `translate3d(0, ${s.tall ? 0 : near * -1.5}px, 0) scale(${1 + near * (0.1 + s.lift * 0.16)})`; });
    };
    const tick = (now: number) => {
      const dt = Math.min(0.034, (now - s.t) / 1000 || 0.016); s.t = now; s.lift += ((s.grab ? 1 : 0) - s.lift) * Math.min(1, dt * 14);
      if (!s.grab) { const w = 2 * Math.PI / 0.36, z = 0.74; for (let q = 0; q < 2; q++) { s.v += (-w * w * (s.x - s.to * s.cell) - 2 * z * w * s.v) * dt / 2; s.x += s.v * dt / 2; } } else s.v *= 0.9;
      const rest = !s.grab && Math.abs(s.v) < 4 && Math.abs(s.x - s.to * s.cell) < 0.3 && s.lift < 0.01;
      if (rest || (calm.matches && !s.grab)) { s.x = s.to * s.cell; s.v = 0; s.lift = 0; paint(); s.raf = 0; return; }
      paint(); s.raf = requestAnimationFrame(tick);
    };
    run.current = () => { if (!s.raf) { s.t = performance.now(); s.raf = requestAnimationFrame(tick); } };
    size(); addEventListener("resize", size);
    let id = -1, p0 = 0, x0 = 0, last = 0, lt = 0, vel = 0, moved = false;
    const P = (e: PointerEvent) => (s.tall ? e.clientY : e.clientX), max = () => (BAR.length - 1) * s.cell;
    const down = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.button) return; id = e.pointerId; p0 = last = P(e); lt = e.timeStamp; vel = 0; moved = false; x0 = s.x; };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return; const p = P(e);
      if (!moved) { if (Math.abs(p - p0) < 7) return; moved = true; s.grab = true; try { n.setPointerCapture(id); } catch { /* dito già alzato */ }
        // se il dito parte lontano dalla goccia, la goccia lo raggiunge
        const r = n.getBoundingClientRect(), c = p - (s.tall ? l.offsetTop + r.top : r.left + l.offsetLeft) - s.cell / 2; if (Math.abs(c - s.x) > s.cell * 0.6) x0 = c - (p - p0); run.current(); }
      vel = 0.7 * ((p - last) / Math.max(1, e.timeStamp - lt)) * 1000 + 0.3 * vel; last = p; lt = e.timeStamp;
      const w = x0 + p - p0, M = max(); s.x = w < 0 ? w * 0.28 : w > M ? M + (w - M) * 0.28 : w; s.v = vel;
      const o = Math.max(0, Math.min(BAR.length - 1, Math.round(s.x / s.cell))); if (o !== s.over) { s.over = o; navigator.vibrate?.(6); n.style.setProperty("--over", String(o)); [...n.querySelectorAll("button")].forEach((b, j) => b.toggleAttribute("data-over", j === o)); }
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return; id = -1; if (!moved) return;
      s.grab = false; s.v = vel; const land = s.x + (vel / 1000) * 90, k = Math.max(0, Math.min(BAR.length - 1, Math.round(land / s.cell)));
      n.querySelectorAll("[data-over]").forEach((b) => b.removeAttribute("data-over")); s.over = k; s.to = k; run.current(); if (e.type === "pointerup") g.current(BAR[k][0]);
      const stop = (c: MouseEvent) => { c.stopPropagation(); c.preventDefault(); }; n.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => n.removeEventListener("click", stop, true), 60);
    };
    n.addEventListener("pointerdown", down); n.addEventListener("pointermove", move); n.addEventListener("pointerup", up); n.addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(s.raf); s.raf = 0; removeEventListener("resize", size); n.removeEventListener("pointerdown", down); n.removeEventListener("pointermove", move); n.removeEventListener("pointerup", up); n.removeEventListener("pointercancel", up); };
  }, []);
  useEffect(() => { m.current.to = i; m.current.over = i; run.current(); }, [i]);
  return (
    <nav ref={nav} className="bar glass" aria-label="Sezioni">
      <Logo /><i ref={lens} className="lens" aria-hidden="true" />
      {BAR.map(([k, t, n]) => <button key={k} type="button" aria-current={at === k ? "page" : undefined} onClick={() => { navigator.vibrate?.(8); go(k); }}><Ico n={n} /><span>{t}</span>{k === "msg" && unread > 0 && <i className="n">{unread}</i>}</button>)}
    </nav>
  );
}
