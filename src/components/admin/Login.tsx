"use client";
import { useState } from "react";
import { Logo } from "../Logo";

export function Login({ off, dev }: { off: boolean; dev: boolean }) {
  const [pw, setPw] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg("");
    try { const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }) }); if (r.ok) return location.reload(); setMsg(r.status === 429 ? "Troppi tentativi: riprova tra dieci minuti." : "Password non corretta."); } catch { setMsg("Connessione interrotta. Riprova."); }
    setBusy(false);
  };
  return (
    <main className="login">
      <form onSubmit={go}>
        <Logo />
        <h1>Pannello</h1>
        {off ? <p>Il pannello è chiuso: imposta <code>ADMIN_PASSWORD</code> tra le variabili del server e ricarica.</p> : (
          <><label className="inp"><span>Password</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus /></label>
            <button className="bow" disabled={busy || !pw}><span>Entra</span></button>{dev && <p className="fine">In locale la password è «demo».</p>}{msg && <p className="warn" role="alert">{msg}</p>}</>)}
      </form>
    </main>
  );
}
