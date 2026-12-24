"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Dict, Lang } from "@/lib/i18n";
import type { PubReview } from "@/lib/server/reviews";
import { useDrag } from "./drag";
import { ReviewForm, Star } from "./ReviewForm";
import { Tx } from "./Tx";

const FOTO = ["/foto/baia.webp", "/foto/spargi.webp", "/foto/lomac-600.webp"];
/**
 * I commenti sono cartoline che galleggiano: ne lanci via una e arriva la prossima.
 * Finché non ce ne sono di veri, la demo mostra cartoline segnate "Esempio": mai commenti inventati spacciati per veri.
 */
export function Reviews({ lang, d, list, samples }: { lang: Lang; d: Dict; list: PubReview[]; samples: boolean }) {
  const L = list.length ? list.map((r) => ({ ...r, ex: false })) : samples ? FOTO.map((photo, i) => ({ id: "ex" + i, name: d.rv_name, stars: 5, text: d.rv_samplet, photo, reply: undefined, at: "", real: false, ex: true })) : [];
  const [top, setTop] = useState(0), [out, setOut] = useState<string[]>([]), [form, setForm] = useState(false), deck = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null), fly = useRef(new Map<string, (now?: boolean) => void>()), n = L.length;
  const next = useCallback((dir = 1, vx = 0) => {
    const e = deck.current?.querySelector<HTMLElement>("[data-p='0']"); if (!e || n < 2) return;
    // la cartolina vola via restando in cima, mentre le altre salgono; solo quando è fuori ricompare in fondo al mazzo
    // chi tocca in fretta: la prima lanciata torna subito in fondo, così sotto resta sempre una cartolina piena
    for (const f of [...fly.current.values()].slice(0, Math.max(0, fly.current.size - n + 2))) f(true);
    const id = e.dataset.id!, from = getComputedStyle(e).transform; e.style.transform = "";
    flushSync(() => { setOut((o) => [...o, id]); setTop((t) => (t + 1) % n); });
    deck.current?.querySelector("[data-p='0']")?.getAnimations().forEach((k) => { if (k.id === "su") k.finish(); });
    const a = e.animate([{ transform: from }, { transform: `translate3d(${dir * (innerWidth * 0.5 + 260)}px, ${-40 - Math.abs(vx) * 40}px, 0) rotate(${dir * 22}deg)` }], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : Math.max(240, 430 - Math.abs(vx) * 130), easing: "cubic-bezier(0.32, 0.55, 0.6, 1)", fill: "forwards" });
    const end = (now = false) => { if (fly.current.get(id) !== end) return; fly.current.delete(id); flushSync(() => setOut((o) => o.filter((k) => k !== id))); if (!now) e.animate([{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 1 }], { duration: 380, easing: "ease-out", id: "su" }); a.cancel(); };
    fly.current.set(id, end); a.onfinish = () => end(); setTimeout(end, 700, false);
  }, [n]);
  useEffect(() => {
    const el = deck.current; if (!el || n < 2) return;
    let id = -1, x0 = 0, y0 = 0, x = 0, v = 0, t = 0, c: HTMLElement | null = null, go = false;
    const down = (e: PointerEvent) => { c = (e.target as Element).closest<HTMLElement>("[data-p='0']"); if (!c || (e.pointerType === "mouse" && e.button)) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; x = v = 0; go = false; t = e.timeStamp; };
    const move = (e: PointerEvent) => { if (e.pointerId !== id || !c) return; const dx = e.clientX - x0; if (!go) { if (Math.abs(dx) < 8) return; if (Math.abs(e.clientY - y0) > Math.abs(dx)) { id = -1; return; } go = true; try { el.setPointerCapture(id); } catch { /* già perso */ } c.style.transition = "none"; } v = 0.7 * ((dx - x) / Math.max(1, e.timeStamp - t)) + 0.3 * v; x = dx; t = e.timeStamp; c.style.transform = `translate3d(${x}px, ${Math.abs(x) * -0.06}px, 0) rotate(${x * 0.05}deg)`; };
    const up = (e: PointerEvent) => { if (e.pointerId !== id || !c) return; id = -1; c.style.transition = ""; if (!go) { if (e.type === "pointerup") next(1); return; } if (e.type === "pointerup" && Math.abs(x + v * 180) > 110) next(Math.sign(x + v * 180), v); else c.style.transform = ""; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [n, next]);
  // le foto si aprono prima di servire: girando il mazzo non resta mai un riquadro vuoto
  useEffect(() => { const el = deck.current; if (!el) return; const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); el.querySelectorAll("img").forEach((i) => { i.loading = "eager"; void i.decode?.().catch(() => undefined); }); }, { rootMargin: "900px 0px" }); io.observe(el); return () => io.disconnect(); }, [n]);
  const shut = useCallback(() => { const e = dlg.current; if (!e?.open) return; const a = e.animate([{ transform: e.style.transform || "none" }, { transform: "translate3d(0, 110%, 0)" }], { duration: 260, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" }); const f = () => { a.cancel(); e.close(); }; a.onfinish = f; setTimeout(f, 330); }, []);
  useDrag(dlg, ".grip, h3", shut, form);
  useEffect(() => { if (form) { dlg.current?.showModal(); document.documentElement.classList.add("lock"); } return () => document.documentElement.classList.remove("lock"); }, [form]);
  const day = (iso: string) => new Date(iso).toLocaleDateString(lang, { month: "long", year: "numeric" });
  return (
    <section id="commenti" className="rv-s" data-zone="paper">
      <div className="wrap">
        <div className="rv-t"><Tx text={d.rv_h} />{!L.length && <p className="lead rv">{d.rv_first}</p>}<button type="button" className="bow rv" onClick={() => setForm(true)}><span>{d.rv_btn}</span></button></div>
        {L.length > 0 && (
          <div className="deck rv" ref={deck} role="group" aria-roledescription="carousel" aria-label={d.rv_h}>
            {L.map((r, i) => { const p = (i - top + n) % n; return (
              <article key={r.id} data-id={r.id} className="pola" data-out={out.includes(r.id) || undefined} data-p={p < 4 ? p : "x"} style={{ "--p": Math.min(p, 3), "--r": `${[-2.4, 3.2, -5, 4][Math.min(p, 3)]}deg` } as React.CSSProperties} aria-hidden={p !== 0 || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.photo && <img src={r.photo} alt="" draggable={false} loading="lazy" decoding="sync" />}
                <p className="po-s" role="img" aria-label={`${r.stars}/5`}>{[1, 2, 3, 4, 5].map((k) => <Star key={k} on={k <= r.stars} />)}</p>
                <p className="po-t">{r.text}</p>
                {r.reply && <p className="po-r"><b>{d.rv_reply}</b>{r.reply}</p>}
                <p className="po-n"><b>{r.name}</b>{r.at && <span>{day(r.at)}</span>}{r.real && <em>{d.rv_real}</em>}</p>
                {r.ex && <i className="po-x">{d.rv_sample}</i>}
              </article>); })}
            {n > 1 && <button type="button" className="deck-n" aria-label={d.next} onClick={() => next(1)}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg></button>}
          </div>
        )}
      </div>
      {form && <dialog ref={dlg} className="sheet" onClose={() => setForm(false)} onCancel={(e) => { e.preventDefault(); shut(); }} onClick={(e) => { if (e.target === dlg.current) shut(); }}><div className="sh-in"><i className="grip" /><button type="button" className="sh-x" aria-label={d.close} onClick={shut}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button><h3>{d.rv_ask}</h3><ReviewForm lang={lang} d={d} /></div></dialog>}
    </section>
  );
}
