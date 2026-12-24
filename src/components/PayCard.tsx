"use client";
import { useEffect, useRef, useState } from "react";
import { eur } from "@/lib/fleet";
import { fill, type Dict, type Lang } from "@/lib/i18n";

export type Way = "online" | "cash";
const Tick = () => <svg className="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.4" /></svg>;
/** Due modi di pagare, spiegati in una riga. */
export function PayWays({ d, lang, dep, way, set }: { d: Dict; lang: Lang; dep: number; way: Way; set: (w: Way) => void }) {
  return (
    <fieldset className="pw"><legend>{d.pw_h}</legend>
      {([["online", d.pw_on, fill(d.pw_onp, { eur: eur(dep, lang) }), "M3 7h18v11H3zM3 11h18M7 15h4"], ["cash", d.pw_cash, d.pw_cashp, "M3 7h18v10H3zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6 10v.01M18 14v.01"]] as const).map(([w, t, p, ico]) => (
        <label key={w} data-on={way === w || undefined}><input type="radio" name="way" checked={way === w} onChange={() => { navigator.vibrate?.(8); set(w); }} /><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={ico} /></svg><span><b>{t}</b><small>{p}</small></span><i className="dot"><Tick /></i></label>
      ))}
    </fieldset>
  );
}
/** "Ho un codice": si apre, si prova, dice subito quanto togli. */
export function Code({ d, lang, body, code, set, first }: { d: Dict; lang: Lang; body: Record<string, unknown>; code: { code: string; off: number } | null; set: (c: { code: string; off: number } | null) => void; first?: string }) {
  const [open, setOpen] = useState(Boolean(first)), [t, setT] = useState(first ?? ""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const go = async () => {
    if (!t.trim() || busy) return;
    setBusy(true); setMsg("");
    try { const r = await fetch("/api/coupon", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, code: t }) }), j = await r.json(); if (r.ok) { navigator.vibrate?.([8, 40, 14]); set({ code: j.code, off: j.off }); } else setMsg(j.why === "slow" ? d.gu_slow : d[`cp_${(["no", "old", "used", "cond"].includes(j.why) ? j.why : "no") as "no" | "old" | "used" | "cond"}`]); } catch { setMsg(d.bk_net); }
    setBusy(false);
  };
  // arrivi da un link con il codice: si prova da solo
  const auto = useRef(false); useEffect(() => { if (first && !auto.current) { auto.current = true; void go(); } });
  if (code) return <p className="cp-ok" role="status"><Tick /><span><b>{code.code}</b> {fill(d.cp_ok, { eur: eur(code.off, lang) })}</span><button type="button" aria-label={d.cp_x} onClick={() => set(null)}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg></button></p>;
  if (!open) return <button type="button" className="lnk cp-open" onClick={() => setOpen(true)}>{d.cp_have}</button>;
  return <div className="cp"><label className="inp"><span>{d.cp_have}</span><input value={t} maxLength={20} placeholder={d.cp_ph} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => { setT(e.target.value.toUpperCase()); setMsg(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void go(); } }} /></label><button type="button" className="send" disabled={busy || !t.trim()} onClick={go}>{d.cp_go}</button>{msg && <p className="warn" role="alert">{msg}</p>}</div>;
}
/**
 * La carta di garanzia, SOLO illustrata: è una carta di prova già scritta, non c'è nessun campo dove inserirne una vera.
 * Nel sito definitivo qui va il modulo della banca (Stripe), che resta fuori dai nostri server.
 */
export function CardShow({ d, ok }: { d: Dict; ok: boolean }) {
  return <div className="cardz" data-ok={ok || undefined} aria-hidden="true"><div><p className="cz-f"><i /><span>4242 4242 4242 4242</span><b>DEMO</b></p><p className="cz-b"><Tick />{d.pw_ok}</p></div></div>;
}
