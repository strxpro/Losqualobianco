"use client";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { createIntro, type Intro } from "@/gl/intro";
import type { Mood, Sea, Zone } from "@/gl/sea";
import { hit } from "@/lib/hit";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sfondo vivo, scroll morbido, rivelazioni e preloader. */
export function Shell({ intro = false, water = true, skipLabel }: { intro?: boolean; water?: boolean; skipLabel: string }) {
  const seaRef = useRef<HTMLCanvasElement>(null);
  const introRef = useRef<HTMLCanvasElement>(null);
  const [show, setShow] = useState(intro);
  const skip = useRef<() => void>(() => undefined);
  useEffect(() => { hit({ p: location.pathname.split("/")[2] || "home" }); }, []);

  useEffect(() => {
    const html = document.documentElement, still = reduced(), touch = matchMedia("(pointer: coarse)").matches;
    let sea: Sea | null = null, raf = 0, dead = false, lenis: Lenis | null = null, y = -1, dirty = true;
    let zones: (Zone & { el: HTMLElement })[] = [], tones: { top: number; dark: boolean }[] = [], docH = 1;
    const head = document.getElementById("head"), wait = (ms: number) => new Promise((q) => setTimeout(q, ms));

    const measure = () => {
      zones = [...document.querySelectorAll<HTMLElement>("[data-zone]")].map((el) => {
        const [k, tex, sh] = (el.dataset.zone ?? "paper").split(":");
        return { el, top: el.getBoundingClientRect().top + scrollY, tex: k === "sea" ? tex : null, shade: Number(sh ?? 0) };
      });
      tones = zones.map((z) => ({ top: z.top, dark: z.tex !== null || z.el.hasAttribute("data-dark") }));
      docH = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      // due sezioni di carta di fila sono una sola carta: altrimenti, se la seconda è più bassa dello schermo, il mare dopo di lei compare di colpo
      if (sea) { sea.zones = zones.filter((z, i) => i === 0 || z.tex !== null || zones[i - 1].tex !== null); sea.resize(); }
      dirty = true;
    };
    const ro = new ResizeObserver(() => measure());
    ro.observe(document.body);

    // elementi che seguono lo scroll: --v va da 0 (entra dal basso) a 1 (esce in alto)
    const moving = new Set<HTMLElement>();
    const near = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) moving.add(e.target as HTMLElement); else moving.delete(e.target as HTMLElement); }); dirty = true; }, { rootMargin: "20% 0px" });
    if (!still) document.querySelectorAll("[data-v]").forEach((e) => near.observe(e));
    // rivelazione dei blocchi e dei titoli
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    document.querySelectorAll(".rv, .tx:not(.in)").forEach((e) => io.observe(e));

    if (!touch && !still) {
      lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
    }
    if (intro && !still && !html.classList.contains("seen")) { lenis?.stop(); if (touch) html.classList.add("lock"); }
    const jump = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href*='#']") as HTMLAnchorElement | null;
      if (e.defaultPrevented || !a || a.pathname !== location.pathname || !a.hash) return;
      const t = document.querySelector<HTMLElement>(a.hash);
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { duration: 1.5 }); else t.scrollIntoView({ behavior: still ? "auto" : "smooth" });
      history.replaceState(null, "", a.hash);
      if (!t.hasAttribute("tabindex")) t.tabIndex = -1;
      t.focus({ preventScroll: true });
    };
    document.addEventListener("click", jump);

    const mapEl = document.getElementById("rotte");
    let tick = 0;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      lenis?.raf(ms);
      const s = scrollY, p = Math.min(1, Math.max(0, s / docH)), moved = s !== y || dirty;
      if (moved) {
        y = s;
        const vh = innerHeight;
        moving.forEach((e) => { const b = e.getBoundingClientRect(); e.style.setProperty("--v", Math.min(1, Math.max(0, (vh - b.top) / (vh + b.height))).toFixed(4)); });
        if (head) head.toggleAttribute("data-solid", s > 70);
        if (head && tones.length) { let d = tones[0].dark; for (const t of tones) if (t.top <= s + 44) d = t.dark; head.dataset.tone = d ? "sea" : "paper"; }
      } else if (still) return;
      // niente lavoro inutile: fermo dietro la mappa, a un terzo dei fotogrammi sulla carta
      const m = mapEl?.getBoundingClientRect(), covered = m && m.top <= 0 && m.bottom >= innerHeight;
      tick = (tick + 1) % 3;
      if (sea && !document.hidden && !covered && !html.classList.contains("menu") && !html.classList.contains("wave") && (!sea.calm || moved || tick === 0)) sea.frame(ms / 1000, Math.max(0, s), Math.max(0, (p - 0.72) / 0.28), still);
      dirty = false;
    };
    const onMove = (e: PointerEvent) => { if (sea && e.pointerType !== "touch") sea.pointer(e.clientX, e.clientY, performance.now() / 1000); };
    let mood: Mood | null = null;
    const onMood = (e: Event) => { mood = (e as CustomEvent<Mood | null>).detail; if (sea) sea.want = mood ?? { ...sea.want, swell: 0, grey: 0, night: 0 }; };
    addEventListener("squalo:mare", onMood);
    const onDown = (e: PointerEvent) => sea?.ripple(e.clientX, e.clientY, 1);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });

    const finish = () => {
      if (dead || done) return;
      done = true;
      html.classList.add("go", "seen");
      html.classList.remove("lock");
      lenis?.start();
      try { sessionStorage.setItem("lsb", "1"); } catch { /* storage disattivato */ }
      setShow(false);
      setTimeout(() => ani?.dispose(), 60);
    };
    let ani: Intro | null = null, done = false, hurry: () => void = () => undefined;
    const skipped = new Promise<void>((q) => { hurry = q; });
    skip.current = () => hurry();

    (async () => {
      const mod = water ? import("@/gl/sea") : new Promise<never>(() => undefined), bail = setTimeout(() => { finish(); }, 10000);
      const wake = async () => {
        if (!water) return measure();
        const { Sea: S } = await mod;
        if (dead) return;
        sea = new S(seaRef.current!);
        if (mood) sea.want = mood;
        measure();
        const first = zones.find((z) => z.top + z.el.offsetHeight > scrollY)?.tex;
        if (first) await sea.ready(first);
        sea.frame(performance.now() / 1000, Math.max(0, scrollY), 0, still);
        html.classList.add("gl");
      };
      const quiet = (e: unknown) => { console.warn("WebGL non disponibile, uso le foto statiche", e); sea = null; };
      if (intro && !still && !html.classList.contains("seen")) {
        // la foto arriva mentre lo squalo nuota; il mare si accende a logo fermo, così l'animazione non scatta
        new Image().src = `/sea/a7${Math.min(innerWidth, innerHeight) < 700 ? "-m" : ""}.webp`;
        mod.catch(() => undefined);
        try {
          ani = createIntro(introRef.current!);
          await Promise.race([ani.swim(), skipped]);
          await Promise.race([wake().catch(quiet), wait(5000)]);
          raf = requestAnimationFrame(loop);
          await wait(120);
          if (dead || done) return;
          await Promise.race([ani.open(document.querySelector(".h-logo svg")?.getBoundingClientRect() ?? null, () => html.classList.add("go")), wait(3000)]);
        } catch (e) { console.warn(e); if (!raf) raf = requestAnimationFrame(loop); }
      } else {
        html.classList.add("go");
        await wake().catch(quiet);
        if (!dead) raf = requestAnimationFrame(loop);
      }
      clearTimeout(bail);
      finish();
      if (sea && !still && !touch && zones[0]?.tex === "a7") (sea as Sea).addShark().catch(() => undefined);
    })();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect(); near.disconnect(); lenis?.destroy(); ani?.dispose();
      document.removeEventListener("click", jump);
      removeEventListener("pointermove", onMove);
      removeEventListener("squalo:mare", onMood);
      removeEventListener("pointerdown", onDown);
      sea?.dispose();
      html.classList.remove("gl", "lock");
    };
  }, [intro, water]);

  return (
    <>
      <canvas id="sea" ref={seaRef} aria-hidden="true" />
      {show && (
        <div id="intro" onClick={() => skip.current()}>
          <canvas ref={introRef} aria-hidden="true" />
          <button type="button">{skipLabel}</button>
        </div>
      )}
    </>
  );
}
