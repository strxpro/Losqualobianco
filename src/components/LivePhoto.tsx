"use client";
import { useEffect, useRef, useState } from "react";
import { PhotoStage, type Shot } from "@/gl/photo";

/** Foto del cliente con l'acqua che si muove. Senza WebGL resta la foto normale. */
export function LivePhoto({ shot, preload = [], alt = "" }: { shot: Shot; preload?: string[]; alt?: string }) {
  const cv = useRef<HTMLCanvasElement>(null), st = useRef<PhotoStage | null>(null), [on, setOn] = useState(false), pre = preload.join("|");
  useEffect(() => {
    let s: PhotoStage | null = null;
    try { s = new PhotoStage(cv.current!, matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { return; }
    st.current = s;
    return () => { st.current = null; s?.dispose(); };
  }, []);
  useEffect(() => { let ok = true; st.current?.show(shot).then(() => ok && setOn(true)).catch(() => undefined); return () => { ok = false; }; }, [shot]);
  useEffect(() => { const t = setTimeout(() => pre.split("|").filter(Boolean).forEach((p) => void st.current?.load(p).catch(() => undefined)), 900); return () => clearTimeout(t); }, [pre]);
  return (
    <div className="live">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={shot.src} alt={alt} style={{ objectPosition: `${(shot.x ?? 0.5) * 100}% ${(shot.y ?? 0.5) * 100}%` }} />
      <canvas ref={cv} aria-hidden="true" data-on={on || undefined} />
    </div>
  );
}
