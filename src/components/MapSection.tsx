"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BASE, STOPS } from "@/lib/geo";
import type { Dict, Key, Lang } from "@/lib/i18n";
import type { ArchiMap } from "@/gl/map";
import { Tx } from "./Tx";

const SIDE: Record<string, string> = { razzoli: "l", madonna: "t", budelli: "l", smaria: "r", spargi: "l", maddalena: "b", caprera: "b", lavezzi: "r", bonifacio: "r" };
export function MapSection({ lang, d }: { lang: Lang; d: Dict }) {
  const r = useRouter(), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), pins = useRef<HTMLDivElement>(null), map = useRef<ArchiMap | null>(null);
  const [route, setRoute] = useState<string[]>(["spargi", "budelli", "smaria"]), [nm, setNm] = useState(0), [ok, setOk] = useState<boolean | null>(null);
  const cur = useRef(route);
  cur.current = route;

  useEffect(() => {
    let raf = 0, dead = false, vis = false, last = 0;
    const el = box.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = () => { const m = map.current; if (!m || !cv.current) return; const b = cv.current.getBoundingClientRect(); m.resize(b.width, b.height, b.width > 1000 ? b.width * 0.3 : 0); };
    const loop = (ms: number) => {
      raf = 0;
      if (dead || !vis || !map.current) return;
      const t = ms / 1000; map.current.frame(still ? 3 : t, Math.min(0.05, t - last)); last = t;
      pins.current?.querySelectorAll<HTMLElement>("[data-lon]").forEach((p) => { const [x, y] = map.current!.screen(+p.dataset.lon!, +p.dataset.lat!); p.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; });
      raf = requestAnimationFrame(loop);
    };
    const near = new IntersectionObserver(async ([e]) => {
      vis = e.isIntersecting;
      if (vis && !map.current && !dead) {
        try { const { ArchiMap: M } = await import("@/gl/map"); if (dead || map.current) return; const m = new M(cv.current!); map.current = m; size(); await m.ready; if (dead) return; setNm(m.setRoute(cur.current)); setOk(true); } catch { setOk(false); return; }
      }
      if (vis && !raf) raf = requestAnimationFrame(loop);
    }, { rootMargin: "300px 0px" });
    near.observe(el);
    // la rotta si disegna quando la guardi, non prima
    const eye = new IntersectionObserver(async ([e]) => { if (!e.isIntersecting) return; eye.disconnect(); for (let i = 0; i < 60 && !dead; i++) { if (map.current) { await map.current.ready.catch(() => undefined); if (!dead) map.current?.setRoute(cur.current); break; } await new Promise((q) => setTimeout(q, 100)); } }, { threshold: 0.45 });
    eye.observe(el);
    const ro = new ResizeObserver(size); ro.observe(cv.current!);
    let px = 0, py = 0, down = false;
    const c = cv.current!;
    const dn = (e: PointerEvent) => { down = true; px = e.clientX; py = e.clientY; c.setPointerCapture(e.pointerId); };
    const mv = (e: PointerEvent) => { if (!down) return; map.current?.drag(e.clientX - px, e.pointerType === "touch" ? 0 : e.clientY - py); px = e.clientX; py = e.clientY; };
    const up = () => { down = false; };
    c.addEventListener("pointerdown", dn); c.addEventListener("pointermove", mv); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    return () => { dead = true; cancelAnimationFrame(raf); near.disconnect(); eye.disconnect(); ro.disconnect(); map.current?.dispose(); map.current = null; };
  }, []);

  const change = (n: string[]) => { setRoute(n); if (map.current && ok) setNm(map.current.setRoute(n)); };
  const toggle = (id: string) => change(route.includes(id) ? route.filter((x) => x !== id) : [...route, id]);
  const mins = Math.round((nm / 18) * 60), corsica = route.some((x) => STOPS.find((s) => s.id === x)?.corsica);
  return (
    <section id="rotte" className="map" data-zone="paper" data-off={ok === false || undefined} ref={box}>
      <canvas ref={cv} aria-hidden="true" data-ok={ok || undefined} />
      <div className="pins" ref={pins}>
        <span className="base" data-lon={BASE.lon} data-lat={BASE.lat} aria-hidden="true"><i>Conca Verde</i></span>
        {STOPS.map((s) => { const i = route.indexOf(s.id); return <span key={s.id} className="pin" data-side={SIDE[s.id]} data-lon={s.lon} data-lat={s.lat}><button type="button" aria-pressed={i >= 0} onClick={() => toggle(s.id)}><b>{i >= 0 ? i + 1 : ""}</b><i>{d[`p_${s.id}` as Key].split(" · ")[0]}</i></button></span>; })}
      </div>
      <div className="mp-t"><Tx text={d.mp_h} /><p className="rv">{d.mp_p}</p></div>
      <div className="mp-b">
        <p className="log" data-off={!route.length || undefined}><b><Count to={nm} lang={lang} /></b> {d.mp_nm}<span>{Math.floor(mins / 60)} h {String(mins % 60).padStart(2, "0")}</span></p>
        <button type="button" className="bow" disabled={!route.length} onClick={() => r.push(`/${lang}/prenota?${corsica ? "who=sk&tour=corsicafull&" : ""}route=${route.join(".")}`)}><span>{d.mp_use}</span></button>
        {corsica && <p className="note">{d.mp_corsica}</p>}
      </div>
    </section>
  );
}

/** Numero che scorre fino al nuovo valore. */
function Count({ to, lang }: { to: number; lang: Lang }) {
  const [n, setN] = useState(0), cur = useRef(0);
  useEffect(() => {
    const a = cur.current, t0 = performance.now(), D = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 900;
    let raf = 0;
    const f = () => { const k = Math.min(1, (performance.now() - t0) / D); cur.current = a + (to - a) * (1 - (1 - k) ** 4); setN(cur.current); if (k < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n.toLocaleString(lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</>;
}
