"use client";
import { useEffect, useState } from "react";
import type { Dict, Lang } from "@/lib/i18n";
import { post } from "./Login";
import { Tx } from "./Tx";

/** Lasci l'email, la lettera diventa una barchetta e parte. */
export function News({ lang, d }: { lang: Lang; d: Dict }) {
  const [t, setT] = useState(""), [st, setSt] = useState<"" | "sent" | "on" | "no" | "bye" | "off">(""), [demo, setDemo] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [bye, setBye] = useState("");
  useEffect(() => { const q = new URLSearchParams(location.search), n = q.get("novita"), c = q.get("ciao"); if (c) { setBye(c); setSt("bye"); } else if (n === "on" || n === "no") setSt(n); if (c || n) { history.replaceState(null, "", location.pathname + location.hash); setTimeout(() => document.getElementById("novita")?.scrollIntoView({ block: "center" }), 600); } }, []);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t.trim())) return setMsg(d.bk_err);
    setBusy(true); setMsg("");
    try { const r = await post("/api/news", { email: t.trim(), lang }); if (r.ok) { navigator.vibrate?.(12); setDemo(typeof r.j.demo === "string" ? r.j.demo : ""); setSt("sent"); } else setMsg(r.status === 429 ? d.gu_slow : d.bk_err); } catch { setMsg(d.bk_net); }
    setBusy(false);
  };
  return (
    <section id="novita" className="nw" data-zone="paper" data-st={st || undefined}>
      <div className="nw-in">
        <div className="nw-boat" aria-hidden="true"><svg viewBox="0 0 220 150"><g className="nb"><path className="p1" d="M110 8L62 92h96z" /><path className="p2" d="M110 8v84H62z" /><path className="p3" d="M18 84h184l-30 44H48z" /><path className="p4" d="M18 84l44 0 48 44H48z" /></g><path className="nl" d="M0 132c18 0 18-9 37-9s18 9 37 9 18-9 37-9 18 9 37 9 18-9 37-9 18 9 37 9" /></svg></div>
        <div className="nw-t">
          <Tx text={st === "bye" || st === "off" ? d.nw_bye : d.nw_h} />
          {st === "bye" ? <button type="button" className="bow" onClick={async () => { const r = await post("/api/news", { do: "out", token: bye }); setSt(r.ok && r.j.ok ? "off" : "no"); }}><span>{d.nw_out}</span></button>
            : st ? <p className="lead" role="status">{st === "sent" ? d.nw_ok : st === "on" ? d.nw_in : st === "off" ? d.nw_done : d.nw_old}</p>
              : <><p className="lead">{d.nw_p}</p><form onSubmit={go} noValidate><input type="email" inputMode="email" autoComplete="email" value={t} placeholder="email" aria-label="Email" onChange={(e) => { setT(e.target.value); setMsg(""); }} /><button className="bow" disabled={busy}><span>{d.nw_go}</span></button></form></>}
          {st === "sent" && demo && <button type="button" className="lnk" onClick={async () => { await fetch(demo.replace(/^https?:\/\/[^/]+/, ""), { redirect: "manual" }); setSt("on"); }}>{d.nw_demo}</button>}
          {msg && <p className="warn" role="alert">{msg}</p>}
        </div>
      </div>
    </section>
  );
}
