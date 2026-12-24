"use client";
import { type RefObject, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { Logo } from "../Logo";
import { Ico } from "./kit";

export const BAR = [["home", "Home", "home"], ["msg", "Messaggi", "msg"], ["cal", "Flotta", "cal"], ["more", "Altro", "more"]] as const;
export type Main = (typeof BAR)[number][0];
export type LensCtl = { follow: (x: number) => void; drop: () => void };
/**
 * La barra: la goccia di vetro si prende col dito e si porta sulla voce che vuoi. Appena la tocchi si solleva,
 * si allarga oltre la barra, diventa trasparente e ingrandisce quello che ha sotto, come una lente.
 * È una molla, non una transizione: puoi afferrarla a metà strada, tiene la velocità del dito, si allunga quando corre.
 */
export function Lens({ at, go, unread, ctl }: { at: Main; go: (k: Main) => void; unread: number; ctl: RefObject<LensCtl | null> }) {
  const nav = useRef<HTMLElement>(null), lens = useRef<HTMLElement>(null), glass = useRef<HTMLElement>(null), i = BAR.findIndex((x) => x[0] === at), m = useRef({ x: 0, v: 0, to: i, grab: false, hold: false, raf: 0, cell: 1, tall: false, lift: 0, lv: 0, t: 0, over: i });
  const g = useRef(go); useEffect(() => { g.current = go; });
  const run = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    const n = nav.current!, l = lens.current!, s = m.current, B = [...n.querySelectorAll<HTMLElement>("button")], calm = matchMedia("(prefers-reduced-motion: reduce)");
    const clear = glass.current!;
    const paint = () => {
      const k = Math.min(0.24, Math.abs(s.v) / 4600), a = 1 + k + s.lift * 0.17, b = 1 - k * 0.55 + s.lift * 0.36, u = Math.max(0, Math.min(1, s.lift * 1.5));
      l.style.transform = clear.style.transform = s.tall ? `translate3d(0, ${s.x}px, 0) scale(${1 + s.lift * 0.04}, ${1 + k + s.lift * 0.12})` : `translate3d(${s.x}px, 0, 0) scale(${a}, ${b})`;
      l.style.opacity = String(1 - u * 0.94); clear.style.opacity = String(u);
      B.forEach((e, j) => { const near = Math.max(0, 1 - Math.abs(s.x / s.cell - j)), q = near * near * (3 - 2 * near); (e.firstElementChild as HTMLElement).style.transform = `scale(${1 + q * (0.05 + s.lift * (s.tall ? 0.06 : 0.24))})`; });
    };
    const size = () => { s.tall = innerWidth >= 900; s.cell = (s.tall ? l.offsetHeight : l.offsetWidth) || 1; s.x = s.to * s.cell; s.v = 0; paint(); };
    const tick = (now: number) => {
      const dt = Math.min(0.034, (now - s.t) / 1000 || 0.016), want = s.grab ? 1 : s.hold ? 0.6 : Math.min(0.55, Math.abs(s.v) / 1900); s.t = now;
      for (let q = 0; q < 2; q++) {
        const h = dt / 2, wl = 2 * Math.PI / 0.3; s.lv += (-wl * wl * (s.lift - want) - 2 * 0.72 * wl * s.lv) * h; s.lift += s.lv * h;
        if (!s.grab) { const w = 2 * Math.PI / 0.36, z = 0.74; s.v += (-w * w * (s.x - s.to * s.cell) - 2 * z * w * s.v) * h; s.x += s.v * h; }
      }
      if (s.grab) s.v *= 0.88;
      const rest = !s.grab && !s.hold && Math.abs(s.v) < 4 && Math.abs(s.x - s.to * s.cell) < 0.3 && Math.abs(s.lift) < 0.004 && Math.abs(s.lv) < 0.05;
      if (rest || (calm.matches && !s.grab)) { s.x = s.to * s.cell; s.v = s.lift = s.lv = 0; paint(); s.raf = 0; return; }
      paint(); s.raf = requestAnimationFrame(tick);
    };
    run.current = () => { if (!s.raf) { s.t = performance.now(); s.raf = requestAnimationFrame(tick); } };
    size(); addEventListener("resize", size);
    const mark = (o: number) => { if (o === s.over) return; s.over = o; navigator.vibrate?.(6); B.forEach((b, j) => b.toggleAttribute("data-over", j === o)); };
    let id = -1, p0 = 0, x0 = 0, last = 0, lt = 0, vel = 0, moved = false;
    const P = (e: PointerEvent) => (s.tall ? e.clientY : e.clientX), max = () => (BAR.length - 1) * s.cell;
    const down = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.button) return; id = e.pointerId; p0 = last = P(e); lt = e.timeStamp; vel = 0; moved = false; x0 = s.x; const r = l.getBoundingClientRect(); if (p0 >= (s.tall ? r.top : r.left) - 4 && p0 <= (s.tall ? r.bottom : r.right) + 4) { s.hold = true; run.current(); } };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return; const p = P(e);
      if (!moved) { if (Math.abs(p - p0) < 7) return; moved = true; s.hold = false; s.grab = true; s.over = s.to; try { n.setPointerCapture(id); } catch { /* dito già alzato */ }
        // se il dito parte lontano dalla goccia, la goccia lo raggiunge
        const r = n.getBoundingClientRect(), c = p - (s.tall ? l.offsetTop + r.top : r.left + l.offsetLeft) - s.cell / 2; if (Math.abs(c - s.x) > s.cell * 0.6) x0 = c - (p - p0); run.current(); }
      vel = 0.7 * ((p - last) / Math.max(1, e.timeStamp - lt)) * 1000 + 0.3 * vel; last = p; lt = e.timeStamp;
      const w = x0 + p - p0, M = max(); s.x = w < 0 ? w * 0.28 : w > M ? M + (w - M) * 0.28 : w; s.v = vel;
      mark(Math.max(0, Math.min(BAR.length - 1, Math.round(s.x / s.cell))));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return; id = -1; s.hold = false; run.current(); if (!moved) return;
      s.grab = false; s.v = vel; const land = s.x + (vel / 1000) * 90, k = Math.max(0, Math.min(BAR.length - 1, Math.round(land / s.cell)));
      B.forEach((b) => b.removeAttribute("data-over")); s.over = k; s.to = k; if (e.type === "pointerup") g.current(BAR[k][0]);
      const stop = (c: MouseEvent) => { c.stopPropagation(); c.preventDefault(); }; n.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => n.removeEventListener("click", stop, true), 60);
    };
    n.addEventListener("pointerdown", down); n.addEventListener("pointermove", move); n.addEventListener("pointerup", up); n.addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(s.raf); s.raf = 0; removeEventListener("resize", size); n.removeEventListener("pointerdown", down); n.removeEventListener("pointermove", move); n.removeEventListener("pointerup", up); n.removeEventListener("pointercancel", up); };
  }, []);
  // quando si sfoglia la pagina col dito, la goccia va con lei
  useImperativeHandle(ctl, () => ({ follow: (x) => { const s = m.current, w = x * s.cell; s.grab = true; s.v = (w - s.x) * 30; s.x = Math.max(-0.12, Math.min(BAR.length - 0.88, x)) * s.cell; run.current(); }, drop: () => { m.current.grab = false; run.current(); } }), []);
  useEffect(() => { m.current.to = i; m.current.over = i; run.current(); }, [i]);
  return (
    <nav ref={nav} className="bar glass" aria-label="Sezioni">
      <Logo /><i ref={lens} className="lens" aria-hidden="true" />
      {BAR.map(([k, t, n]) => <button key={k} type="button" aria-current={at === k ? "page" : undefined} onClick={() => { navigator.vibrate?.(8); go(k); }}><span className="bi"><Ico n={n} /><span>{t}</span>{k === "msg" && unread > 0 && <i className="n">{unread}</i>}</span></button>)}
      <i ref={glass} className="lens lente" aria-hidden="true" />
    </nav>
  );
}
