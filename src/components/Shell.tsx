"use client";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { Logo } from "./Logo";
import type { Intro } from "@/gl/preloader";
import type { Sea, Zone } from "@/gl/sea";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sfondo vivo, scroll morbido, orologio della giornata (9:00 → 17:00) e preloader. */
export function Shell({ intro = false, skipLabel }: { intro?: boolean; skipLabel: string }) {
  const seaRef = useRef<HTMLCanvasElement>(null);
  const introRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"wait" | "play" | "done">(intro ? "wait" : "done");
  const skip = useRef<() => void>(() => undefined);

  useEffect(() => {
    const html = document.documentElement, still = reduced(), touch = matchMedia("(pointer: coarse)").matches;
    let sea: Sea | null = null, raf = 0, dead = false, lenis: Lenis | null = null, y = -1, dirty = true, holdSea = false;
    let zones: (Zone & { el: HTMLElement })[] = [], tones: { top: number; dark: boolean }[] = [], docH = 1;
    const track = document.getElementById("track"), clock = document.getElementById("clock"), head = document.getElementById("head");

    const measure = () => {
      zones = [...document.querySelectorAll<HTMLElement>("[data-zone]")].map((el) => {
        const [k, tex, sh] = (el.dataset.zone ?? "paper").split(":");
        return { el, top: el.getBoundingClientRect().top + scrollY, tex: k === "sea" ? tex : null, shade: Number(sh ?? 0) };
      });
      tones = zones.map((z) => ({ top: z.top, dark: z.tex !== null }));
      docH = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      if (sea) { sea.zones = zones; sea.resize(); }
      dirty = true;
    };
    const ro = new ResizeObserver(() => measure());
    ro.observe(document.body);

    // rivelazione dei blocchi
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    document.querySelectorAll(".rv").forEach((e) => io.observe(e));

    if (!touch && !still) {
      lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
      if (intro && !html.classList.contains("seen")) lenis.stop();
    }
    const jump = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href*='#']") as HTMLAnchorElement | null;
      if (!a || a.pathname !== location.pathname || !a.hash) return;
      const t = document.querySelector<HTMLElement>(a.hash);
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { duration: 1.5 }); else t.scrollIntoView({ behavior: still ? "auto" : "smooth" });
      history.replaceState(null, "", a.hash);
      if (!t.hasAttribute("tabindex")) t.tabIndex = -1;
      t.focus({ preventScroll: true });
    };
    document.addEventListener("click", jump);

    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      lenis?.raf(ms);
      const s = scrollY, p = Math.min(1, Math.max(0, s / docH));
      if (s !== y || dirty) {
        y = s;
        track?.style.setProperty("--p", String(p));
        const m = Math.round((540 + p * 480) / 5) * 5, txt = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
        if (clock && clock.textContent !== txt) clock.textContent = txt;
        if (head) head.toggleAttribute("data-solid", s > 70);
        if (head && tones.length) { let d = tones[0].dark; for (const t of tones) if (t.top <= s + 44) d = t.dark; head.dataset.tone = d ? "sea" : "paper"; }
      } else if (still) return;
      if (sea && !holdSea && !document.hidden) sea.frame(ms / 1000, Math.max(0, s), Math.max(0, (p - 0.72) / 0.28), still);
      dirty = false;
    };
    const onMove = (e: PointerEvent) => { if (sea && e.pointerType !== "touch") sea.pointer(e.clientX, e.clientY, performance.now() / 1000); };
    const onDown = (e: PointerEvent) => sea?.ripple(e.clientX, e.clientY, 1);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });

    (async () => {
      const seen = html.classList.contains("seen") || still || !intro;
      let i: Intro | null = null;
      const finish = () => { if (dead) return; html.classList.add("go", "seen"); lenis?.start(); setPhase("done"); try { sessionStorage.setItem("lsb", "1"); } catch { /* storage disattivato */ } setTimeout(() => { i?.dispose(); i = null; }, 60); };
      skip.current = () => { holdSea = false; gsap.to("#intro", { opacity: 0, duration: 0.45, onComplete: finish }); html.classList.add("go"); };
      const bail = setTimeout(() => skip.current(), 9000);
      try {
        const { Sea: S } = await import("@/gl/sea");
        if (dead) return;
        sea = new S(seaRef.current!);
        measure();
        const first = zones[0]?.tex;
        const seaReady = first ? sea.ready(first) : Promise.resolve();
        if (!seen) {
          const { createIntro } = await import("@/gl/preloader");
          const px = document.getElementById("intro-logo")!.getBoundingClientRect().width;
          i = await createIntro(introRef.current!, px);
          if (dead) { i.dispose(); return; }
          holdSea = true;
          setPhase("play");
          i.progress(0.55);
          await seaReady;
          i.progress(1);
          await new Promise((r) => setTimeout(r, 620));
          html.classList.add("gl");
          clearTimeout(bail);
          holdSea = false;
          requestAnimationFrame(loop);
          await i.play(() => html.classList.add("go"));
          finish();
        } else {
          await seaReady;
          clearTimeout(bail);
          html.classList.add("gl");
          raf = requestAnimationFrame(loop);
          finish();
        }
        if (!still && zones[0]?.tex === "a7") sea.addShark().catch(() => undefined);
      } catch (e) {
        console.warn("WebGL non disponibile, uso le foto statiche", e);
        clearTimeout(bail);
        sea = null;
        raf = requestAnimationFrame(loop);
        finish();
      }
    })();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect(); lenis?.destroy();
      document.removeEventListener("click", jump);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      sea?.dispose();
      html.classList.remove("gl");
    };
  }, [intro]);

  return (
    <>
      <canvas id="sea" ref={seaRef} aria-hidden="true" />
      {intro && phase !== "done" && (
        <div id="intro" data-phase={phase}>
          <Logo className="intro-logo" />
          <span id="intro-logo" aria-hidden="true" />
          <canvas ref={introRef} aria-hidden="true" />
          <button type="button" onClick={() => skip.current()}>{skipLabel}</button>
        </div>
      )}
    </>
  );
}
