"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BOARDING, BOARDING_NAME } from "@/lib/fleet";
import { BASE, BOARD_GEO, LABELS, STOPS } from "@/lib/geo";
import type { Dict, Key, Lang } from "@/lib/i18n";
import type { ArchiMap } from "@/gl/map";

const SIDE: Record<string, string> = { razzoli: "l", madonna: "t", budelli: "l", smaria: "r", spargi: "l", maddalena: "b", caprera: "b", lavezzi: "r", bonifacio: "r" };
export function MapSection({ lang, d }: { lang: Lang; d: Dict }) {
  const r = useRouter(), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), pins = useRef<HTMLDivElement>(null), map = useRef<ArchiMap | null>(null);
  const [route, setRoute] = useState<string[]>(["spargi", "budelli", "smaria"]), [nm, setNm] = useState(0), [tab, setTab] = useState<"stops" | "board">("stops"), [ok, setOk] = useState<boolean | null>(null);
  const cur = useRef(route);
  cur.current = route;

  useEffect(() => {
    let raf = 0, dead = false, vis = false, last = 0;
    const el = box.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = () => { const m = map.current; if (!m) return; const b = cv.current!.getBoundingClientRect(); m.resize(b.width, b.height, b.width > 1000 ? Math.min(680, b.width * 0.40) : 0); };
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
    const ro = new ResizeObserver(size); ro.observe(cv.current!);
    let px = 0, py = 0, down = false;
    const c = cv.current!;
    const dn = (e: PointerEvent) => { down = true; px = e.clientX; py = e.clientY; c.setPointerCapture(e.pointerId); };
    const mv = (e: PointerEvent) => { if (!down) return; map.current?.drag(e.clientX - px, e.pointerType === "touch" ? 0 : e.clientY - py); px = e.clientX; py = e.clientY; };
    const up = () => { down = false; };
    c.addEventListener("pointerdown", dn); c.addEventListener("pointermove", mv); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    return () => { dead = true; cancelAnimationFrame(raf); near.disconnect(); ro.disconnect(); map.current?.dispose(); map.current = null; };
  }, []);

  const change = (n: string[]) => { setRoute(n); if (map.current && ok) setNm(map.current.setRoute(n)); };
  const toggle = (id: string) => change(route.includes(id) ? route.filter((x) => x !== id) : [...route, id]);
  const mins = Math.round((nm / 18) * 60), left = 480 - mins, hm = (m: number) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
  const corsica = route.some((x) => STOPS.find((s) => s.id === x)?.corsica);
  return (
    <section id="rotte" className="map" data-zone="sea:a25:0.72" ref={box}>
      <canvas ref={cv} aria-hidden="true" data-ok={ok || undefined} />
      <div className="pins" ref={pins} data-tab={tab}>
        {LABELS.map((l) => <span key={l.t} className={l.water ? "wl" : "ll"} data-lon={l.lon} data-lat={l.lat} aria-hidden="true"><i>{l.t}</i></span>)}
        <span className="base" data-lon={BASE.lon} data-lat={BASE.lat} aria-hidden="true"><i>Conca Verde</i></span>
        {tab === "stops" ? STOPS.map((s) => { const i = route.indexOf(s.id); return <span key={s.id} className="pin" data-side={SIDE[s.id]} data-lon={s.lon} data-lat={s.lat}><button type="button" tabIndex={-1} aria-hidden="true" data-on={i >= 0 || undefined} onClick={() => toggle(s.id)}>{i >= 0 ? i + 1 : ""}</button><i>{d[`p_${s.id}` as Key].split(" · ")[0]}</i></span>; })
          : Object.entries(BOARD_GEO).filter(([k]) => k !== "concaverde").map(([k, [lon, lat]]) => <span key={k} className="base alt" data-lon={lon} data-lat={lat} aria-hidden="true"><i>{BOARDING_NAME[k]}</i></span>)}
      </div>
      <div className="panel">
        <h2 className="rv">{d.mp_h}</h2>
        <p>{d.mp_p}</p>
        <div className="tabs" role="group"><button type="button" aria-pressed={tab === "stops"} onClick={() => setTab("stops")}>{d.mp_tab1}</button><button type="button" aria-pressed={tab === "board"} onClick={() => setTab("board")}>{d.mp_tab2}</button></div>
        {tab === "stops" ? (
          <>
            <ul className="stops">{STOPS.map((s) => { const i = route.indexOf(s.id), [a, b] = d[`p_${s.id}` as Key].split(" · "); return <li key={s.id}><button type="button" aria-pressed={i >= 0} onClick={() => toggle(s.id)}><b>{i >= 0 ? i + 1 : ""}</b><span>{a}{b && <small>{b}</small>}{s.park && i >= 0 && <small>{d.p_park}</small>}</span></button></li>; })}</ul>
            <div className="log" aria-live="polite">
              {route.length ? <><p><b>{nm ? nm.toLocaleString(lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : "–"}</b> {d.mp_nm}</p><p>{hm(mins)} {d.mp_time}<br />{hm(Math.max(0, left))} {d.mp_left}</p></> : <p>{d.mp_empty}</p>}
              {corsica && <p className="note">{d.mp_corsica}</p>}
            </div>
            <div className="acts"><button type="button" className="bow" disabled={!route.length} onClick={() => r.push(`/${lang}/prenota?${corsica ? "who=sk&tour=corsicafull&" : ""}route=${route.join(".")}`)}><span>{d.mp_use}</span></button>{route.length > 0 && <button type="button" className="lnk" onClick={() => change([])}>{d.mp_clear}</button>}</div>
          </>
        ) : <><ul className="boardl">{BOARDING.map((b) => <li key={b}>{BOARDING_NAME[b]}</li>)}</ul><p className="note">{d.mp_board}</p></>}
      </div>
      <p className="hint" aria-hidden="true">{d.mp_drag}</p>
    </section>
  );
}
