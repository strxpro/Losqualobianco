"use client";
import { useState } from "react";
import { fill, type Dict, type Lang } from "@/lib/i18n";
import type { MyBooking } from "./MyTrips";

export const post = async (url: string, body: object) => { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return { ok: r.ok, status: r.status, j: await r.json().catch(() => ({})) }; };
/** Avvisa il resto della pagina che il cliente è entrato, uscito o ha cambiato qualcosa. */
export const ping = () => dispatchEvent(new Event("squalo:me"));

/** Entrare senza password: email, codice di 6 cifre, fatto. */
export function Login({ lang, d, done }: { lang: Lang; d: Dict; done: (r: { email: string; bookings: MyBooking[] }) => void }) {
  const [email, setEmail] = useState(""), [code, setCode] = useState(""), [sent, setSent] = useState(false), [demo, setDemo] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const err = (s: number) => setMsg(s === 429 ? d.gu_slow : sent ? d.gu_bad : d.bk_err);
  const ask = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return; setBusy(true); setMsg("");
    try { const r = await post("/api/me", { do: "code", email, lang }); if (r.ok) { setSent(true); setDemo(r.j.demo ?? ""); } else err(r.status); } catch { setMsg(d.bk_net); }
    setBusy(false);
  };
  const check = async (c: string) => {
    setBusy(true); setMsg("");
    try { const r = await post("/api/me", { do: "verify", email, code: c, lang }); if (r.ok) { done(r.j); ping(); return; } err(r.status); setCode(""); } catch { setMsg(d.bk_net); }
    setBusy(false);
  };
  return !sent ? (
    <form className="log-in" onSubmit={ask} noValidate>
      <label className="inp"><span>{d.gu_mail}</span><input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <button className="bow" disabled={busy || !/\S+@\S+\.\S+/.test(email)}><span>{d.gu_send}</span></button>
      {msg && <p className="warn" role="alert">{msg}</p>}
    </form>
  ) : (
    <form className="log-in" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) void check(code); }} noValidate>
      <p>{demo ? "" : fill(d.gu_sent, { email })}</p>
      <label className="inp six"><span>{d.gu_code}</span><input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code} aria-invalid={msg ? true : undefined} onChange={(e) => { const c = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(c); setMsg(""); if (c.length === 6 && !busy) void check(c); }} /></label>
      {demo && <button type="button" className="demo" onClick={() => { setCode(demo); void check(demo); }}>{fill(d.gu_demo, { code: demo })}</button>}
      {msg && <p className="warn" role="alert">{msg}</p>}
      <button type="button" className="lnk" onClick={() => { setSent(false); setCode(""); setMsg(""); }}>{d.gu_again}</button>
    </form>
  );
}
