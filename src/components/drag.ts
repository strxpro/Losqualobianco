"use client";
import { type RefObject, useEffect } from "react";

/** Foglio che segue il dito: trascini giù la maniglia e, se superi un quarto o lo lanci, si chiude. */
export function useDrag(ref: RefObject<HTMLElement | null>, grip: string, close: () => void, on = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    let y0 = 0, y = 0, t = 0, v = 0, id = -1;
    const down = (e: PointerEvent) => { if (innerWidth >= 900 || !(e.target as Element).closest(grip) || (e.target as Element).closest("button, a, input, label")) return; id = e.pointerId; y0 = e.clientY; y = 0; v = 0; t = e.timeStamp; el.setPointerCapture(id); el.style.transition = "none"; };
    const move = (e: PointerEvent) => { if (e.pointerId !== id) return; const d = e.clientY - y0, n = d > 0 ? d : d / 6; v = 0.7 * ((n - y) / Math.max(1, e.timeStamp - t)) + 0.3 * v; y = n; t = e.timeStamp; el.style.transform = `translateY(${y}px)`; };
    const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; el.style.transition = ""; if (e.type === "pointerup" && (y > el.offsetHeight / 4 || (v > 0.5 && y > 24))) close(); else if (el instanceof HTMLDialogElement) el.animate([{ transform: `translateY(${y}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }); requestAnimationFrame(() => { if (!(el instanceof HTMLDialogElement) || y <= el.offsetHeight / 4) el.style.transform = ""; }); };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [ref, grip, close, on]);
}
/** Chiude una finestra facendola uscire dal lato da cui è entrata. */
export function leave(el: HTMLDialogElement | null) {
  if (!el?.open) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return el.close();
  const side = innerWidth >= 900 && !el.classList.contains("small"), a = el.animate([{ transform: el.style.transform || "none" }, { transform: side ? "translateX(105%)" : "translateY(105%)" }], { duration: 260, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" });
  const end = () => el.close();
  a.onfinish = end; setTimeout(end, 340);
}
