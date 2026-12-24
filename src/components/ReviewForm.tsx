"use client";
import { useRef, useState } from "react";
import type { Dict, Lang } from "@/lib/i18n";
import { post } from "./Login";

export const Star = ({ on = true }: { on?: boolean }) => <svg className="star" data-on={on || undefined} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.600l2.900 6 6.500.900-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.900z" /></svg>;
/** Rimpicciolisce la foto sul telefono: parte leggera e senza i dati nascosti (posizione, modello). */
async function shrink(f: File): Promise<string> {
  const b = await createImageBitmap(f, { imageOrientation: "from-image" }), k = Math.min(1, 1200 / Math.max(b.width, b.height)), c = document.createElement("canvas");
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); b.close();
  for (const q of [0.82, 0.7, 0.55]) { const u = c.toDataURL("image/jpeg", q); if (u.length < 780_000) return u; }
  throw new Error("big");
}
export function ReviewForm({ lang, d, trip, name: n0 = "", done }: { lang: Lang; d: Dict; trip?: { code: string; t: string }; name?: string; done?: () => void }) {
  const [stars, setStars] = useState(0), [name, setName] = useState(n0), [text, setText] = useState(""), [img, setImg] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [ok, setOk] = useState(false), file = useRef<HTMLInputElement>(null);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    if (!stars || name.trim().length < 2 || text.trim().length < 5) return setMsg(d.rv_err);
    setBusy(true); setMsg("");
    try { const r = await post("/api/reviews", { ...trip, stars, name, text, photo: img || undefined, lang }); if (r.ok) { navigator.vibrate?.([10, 50, 10, 50, 24]); setOk(true); done?.(); } else setMsg(r.status === 429 ? d.gu_slow : r.j.error === "photo" ? d.rv_bad : d.rv_err); } catch { setMsg(d.bk_net); }
    setBusy(false);
  };
  if (ok) return <div className="rf-ok" role="status"><p className="rf-pop" aria-hidden="true">{Array.from({ length: stars }, (_, i) => <span key={i} style={{ "--k": i } as React.CSSProperties}><Star /></span>)}</p><p>{d.rv_ok}</p></div>;
  return (
    <form className="rf" onSubmit={send} noValidate>
      <div className="rf-s" role="radiogroup" aria-label={d.rv_stars}>{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={stars === i} aria-label={String(i)} data-on={i <= stars || undefined} style={{ "--k": i } as React.CSSProperties} onClick={() => { navigator.vibrate?.(8); setStars(i); setMsg(""); }}><Star on={i <= stars} /></button>)}</div>
      <label className="inp"><span>{d.rv_name}</span><input value={name} maxLength={40} autoComplete="given-name" onChange={(e) => setName(e.target.value)} /></label>
      <label className="inp"><span>{d.rv_text}</span><textarea rows={3} maxLength={700} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { setImg(await shrink(f)); setMsg(""); } catch { setMsg(d.rv_bad); } }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img ? <div className="rf-p"><img src={img} alt="" /><button type="button" aria-label={d.rv_photox} onClick={() => setImg("")}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg></button></div>
        : <button type="button" className="rf-add" onClick={() => file.current?.click()}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.500-2.500h7L17 8h3v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z" /></svg>{d.rv_photo}</button>}
      {msg && <p className="warn" role="alert">{msg}</p>}
      <button className="bow" disabled={busy}><span>{d.rv_send}</span></button>
    </form>
  );
}
