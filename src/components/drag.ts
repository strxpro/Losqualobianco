"use client";
import { type RefObject, useEffect, useRef } from "react";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)", INPUT = "input, textarea, select, [data-still]", BUSY = "input[type=range], select, [data-still], input:focus, textarea:focus";
/**
 * Foglio che segue il dito. Si prende dalla maniglia, oppure da qualsiasi punto quando l'elenco è già in cima
 * (come i commenti su TikTok): tiri giù e, se superi un quarto o lo lanci, si chiude. Il velo dietro si schiarisce insieme.
 * `list` = parti che scorrono dentro il foglio; per una finestra <dialog> scorre il foglio stesso.
 */
export function useDrag(ref: RefObject<HTMLElement | null>, grip: string, close: () => void, on = true, list?: string) {
  const shut = useRef(close); useEffect(() => { shut.current = close; });
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const dlg = el instanceof HTMLDialogElement, veil = dlg ? null : (el.previousElementSibling as HTMLElement | null)?.matches(".veil, .scrim") ? (el.previousElementSibling as HTMLElement) : null;
    let y0 = 0, y = 0, t = 0, v = 0;
    const start = (py: number, at: number) => { y0 = py; y = 0; v = 0; t = at; el.style.transition = "none"; if (veil) veil.style.transition = "none"; };
    const pull = (py: number, at: number) => { const d = py - y0, n = d > 0 ? d : d / 6; v = 0.7 * ((n - y) / Math.max(1, at - t)) + 0.3 * v; y = n; t = at; el.style.transform = `translate3d(0, ${y}px, 0)`; if (veil) veil.style.opacity = String(Math.max(0, 1 - Math.max(0, y) / el.offsetHeight)); };
    const drop = (ok: boolean) => {
      const go = ok && (y > el.offsetHeight / 4 || (v > 0.45 && y > 18));
      el.style.transition = ""; if (veil) { veil.style.transition = ""; veil.style.opacity = ""; }
      if (go) shut.current(); else if (dlg) { el.animate([{ transform: `translate3d(0, ${y}px, 0)` }, { transform: "none" }], { duration: 420, easing: EASE }); el.style.transform = ""; }
      requestAnimationFrame(() => { if (!dlg || !go) el.style.transform = ""; });
    };
    // maniglia: dito, penna o mouse
    let id = -1;
    const down = (e: PointerEvent) => { const q = e.target as Element; if (innerWidth >= 900 || !q.closest(grip) || q.closest("button, a, label, " + INPUT)) return; id = e.pointerId; start(e.clientY, e.timeStamp); el.setPointerCapture(id); };
    const move = (e: PointerEvent) => { if (e.pointerId === id) pull(e.clientY, e.timeStamp); };
    const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; drop(e.type === "pointerup"); };
    // contenuto: solo tocco, solo se è già in cima e si tira verso il basso
    let mode: "" | "ask" | "pull" = "", box: HTMLElement | null = null, tx = 0, ty = 0;
    const ts = (e: TouchEvent) => { mode = ""; const q = e.target as Element; if (innerWidth >= 900 || e.touches.length > 1 || q.closest(grip) || q.closest(BUSY)) return; box = dlg ? el : list ? q.closest<HTMLElement>(list) : null; if (!box || !el.contains(box)) return; mode = "ask"; tx = e.touches[0].clientX; ty = e.touches[0].clientY; };
    const tm = (e: TouchEvent) => {
      if (!mode) return; const p = e.touches[0], dy = p.clientY - ty, dx = p.clientX - tx;
      if (mode === "ask") { if (!dx && !dy) return; if (dy <= 0 || Math.abs(dx) > dy || box!.scrollTop > 0 || !e.cancelable) { mode = ""; return; } mode = "pull"; (document.activeElement as HTMLElement | null)?.blur?.(); start(p.clientY, e.timeStamp); }
      e.preventDefault(); pull(p.clientY, e.timeStamp);
    };
    const te = (e: TouchEvent) => { if (mode === "pull") drop(e.type === "touchend"); mode = ""; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("touchstart", ts, { passive: true }); el.addEventListener("touchmove", tm, { passive: false }); el.addEventListener("touchend", te); el.addEventListener("touchcancel", te);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("touchstart", ts); el.removeEventListener("touchmove", tm); el.removeEventListener("touchend", te); el.removeEventListener("touchcancel", te); };
  }, [ref, grip, on, list]);
}
/** Chiude una finestra facendola uscire dal lato da cui è entrata. */
export function leave(el: HTMLDialogElement | null) {
  if (!el?.open) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return el.close();
  const side = innerWidth >= 900 && !el.classList.contains("small"), a = el.animate([{ transform: el.style.transform || "none" }, { transform: side ? "translateX(105%)" : "translateY(105%)" }], { duration: 260, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" });
  const end = () => el.close();
  a.onfinish = end; setTimeout(end, 340);
}
/** Un pannello che non è una finestra <dialog>: scende e poi avvisa. */
export function sink(el: HTMLElement | null, done: () => void) {
  if (!el || innerWidth >= 900 || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
  let once = false; const end = () => { if (!once) { once = true; done(); } }, a = el.animate([{ transform: el.style.transform || "none" }, { transform: "translate3d(0, 105%, 0)" }], { duration: 260, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" });
  a.onfinish = end; setTimeout(end, 340);
}
/**
 * Pagine affiancate: il dito porta via quella attuale e quella vicina arriva insieme. Vive solo sul telefono.
 * `side(-1|1)` prepara la pagina a sinistra o a destra (falso se non c'è), `done(go)` conclude.
 */
const SCROLL = ".gantt, .strip14, .seas, .chips";
export function useSwipe(ref: RefObject<HTMLElement | null>, h: { can: () => boolean; side: (s: -1 | 1) => boolean; follow: (k: number) => void; done: (go: boolean, s: -1 | 1, v: number) => void }, on: boolean) {
  const H = useRef(h); useEffect(() => { H.current = h; });
  useEffect(() => {
    const el = ref.current; if (!el || !on) return;
    let mode: "" | "ask" | "go" = "", x0 = 0, y0 = 0, x = 0, v = 0, t = 0, s: -1 | 1 = 1, has = false, sc: HTMLElement | null = null;
    const ts = (e: TouchEvent) => { mode = ""; const q = e.target as Element, p = e.touches[0]; if (innerWidth >= 900 || e.touches.length > 1 || p.clientX < 22 || p.clientX > innerWidth - 14 || q.closest(`${INPUT}, .tr-b, .mon, .talk, dialog`) || !H.current.can()) return; sc = q.closest<HTMLElement>(SCROLL); mode = "ask"; x0 = p.clientX; y0 = p.clientY; x = v = 0; t = e.timeStamp; };
    const tm = (e: TouchEvent) => {
      if (!mode) return; const p = e.touches[0], dx = p.clientX - x0, dy = p.clientY - y0;
      if (mode === "ask") {
        if (Math.hypot(dx, dy) < 8) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.25 || !e.cancelable || (sc && sc.scrollWidth > sc.clientWidth + 2 && !(dx > 0 ? sc.scrollLeft <= 0 : sc.scrollLeft >= sc.scrollWidth - sc.clientWidth - 1))) { mode = ""; return; }
        s = dx > 0 ? -1 : 1; has = H.current.side(s); mode = "go"; x0 = p.clientX; t = e.timeStamp; e.preventDefault(); return;
      }
      e.preventDefault();
      let n = p.clientX - x0; if (s === 1 ? n > 0 : n < 0) n *= 0.12; else if (!has) n *= 0.22;
      v = 0.7 * ((n - x) / Math.max(1, e.timeStamp - t)) + 0.3 * v; x = n; t = e.timeStamp; H.current.follow(x);
    };
    const te = (e: TouchEvent) => { if (mode === "go") { const w = innerWidth, k = -s * x; H.current.done(e.type === "touchend" && has && k > 12 && (k > w * 0.3 || -s * v > 0.3), s, v); } mode = ""; };
    el.addEventListener("touchstart", ts, { passive: true }); el.addEventListener("touchmove", tm, { passive: false }); el.addEventListener("touchend", te); el.addEventListener("touchcancel", te);
    return () => { el.removeEventListener("touchstart", ts); el.removeEventListener("touchmove", tm); el.removeEventListener("touchend", te); el.removeEventListener("touchcancel", te); };
  }, [ref, on]);
}
