"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Dict, Lang } from "@/lib/i18n";
import type { ChatCard, ChatLine } from "@/lib/types";
import { useDrag } from "./drag";
import { Login, ping, post } from "./Login";
import { MyTrips } from "./MyTrips";

type Line = Pick<ChatLine, "id" | "at" | "from" | "text" | "cards">;
type State = { email: string | null; mode: "ai" | "staff"; unread: number; lines: Line[] };
type Ask = { open?: boolean; tab?: "chat" | "mine"; to?: "staff"; text?: string; trip?: { code: string; t: string } | null };
/** Qualsiasi pagina può aprire la chat, dire di quale prenotazione si parla o mandare già un messaggio. */
export const askDock = (detail: Ask) => dispatchEvent(new CustomEvent("squalo:chat", { detail }));
export const Fin = () => <svg viewBox="0 0 48 48" aria-hidden="true"><path className="f" d="M12 33C15 20 22 11 34 8c-3 6-3.500 11-1 16 1.500 3.500 3.500 6 6 9z" /><path className="w" d="M5 35.500c3 0 3-2 6.300-2s3.300 2 6.400 2 3.200-2 6.300-2 3.200 2 6.400 2 3.200-2 6.300-2 3.300 2 6.300 2" /></svg>;

export function ChatDock({ lang, d }: { lang: Lang; d: Dict }) {
  const [open, setOpen] = useState(false), [tab, setTab] = useState<"chat" | "mine">("chat"), [s, setS] = useState<State>({ email: null, mode: "ai", unread: 0, lines: [] }), [t, setT] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [mine, setMine] = useState<string | null>(null);
  const trip = useRef<Ask["trip"]>(null), box = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), fab = useRef<HTMLButtonElement>(null), was = useRef(false);
  const load = useCallback(async (seen: boolean) => {
    try { const q = new URLSearchParams({ lang, ...(seen ? { open: "1" } : {}), ...(trip.current ? { code: trip.current.code } : {}) }), r = await fetch(`/api/chat?${q}`, { headers: trip.current ? { "x-trip": trip.current.t } : undefined }); if (r.ok) { const j = (await r.json()) as State; setS((o) => (o.lines.at(-1)?.id === j.lines.at(-1)?.id && o.mode === j.mode && o.unread === j.unread && o.email === j.email ? o : j)); } } catch { /* riprova al prossimo giro */ }
  }, [lang]);
  const send = useCallback(async (body: Record<string, unknown>, show?: string) => {
    setBusy(true); setErr(""); if (show) setMine(show);
    try { const r = await post("/api/chat", { lang, ...(trip.current ?? {}), ...body }); if (r.ok) setS(r.j as State); else setErr(r.status === 429 ? d.gu_slow : d.bk_net); if (r.ok && body.do === "confirm") ping(); } catch { setErr(d.bk_net); }
    setBusy(false); setMine(null);
  }, [lang, d]);
  useEffect(() => {
    const f = (e: Event) => { const a = (e as CustomEvent<Ask>).detail; if (a.trip !== undefined) { trip.current = a.trip; void load(false); } if (a.tab) setTab(a.tab); if (a.open) { if (!a.tab) setTab("chat"); setOpen(true); } if (a.text) void send({ text: a.text, to: a.to }, a.text); };
    const me = () => void load(false);
    addEventListener("squalo:chat", f); addEventListener("squalo:me", me);
    const first = setTimeout(() => void load(false), 3500);
    return () => { removeEventListener("squalo:chat", f); removeEventListener("squalo:me", me); clearTimeout(first); };
  }, [load, send]);
  const has = s.lines.length > 0, shut = useCallback(() => setOpen(false), []);
  useDrag(box, "header", shut, true, ".dk-b"); // si chiude tirandola giù col dito
  useEffect(() => {
    if (open) void load(true);
    if (!open && !has) return;
    const i = setInterval(() => { if (!document.hidden) void load(open); }, open ? (s.mode === "staff" ? 3500 : 9000) : 30_000);
    return () => clearInterval(i);
  }, [open, has, s.mode, load]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [s.lines, mine, open, tab]);
  // la tastiera del telefono non deve coprire il campo
  useEffect(() => {
    if (!open) { if (was.current) fab.current?.focus({ preventScroll: true }); was.current = false; return; }
    was.current = true;
    const v = visualViewport, el = box.current, small = innerWidth < 760;
    const f = () => { if (v && el) { el.style.setProperty("--vh", `${v.height}px`); el.style.setProperty("--kb", `${Math.max(0, innerHeight - v.height - v.offsetTop)}px`); } };
    f(); v?.addEventListener("resize", f); v?.addEventListener("scroll", f);
    if (small) document.documentElement.classList.add("lock");
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; addEventListener("keydown", k);
    if (!small) setTimeout(() => el?.querySelector<HTMLElement>("input")?.focus(), 350); else el?.focus({ preventScroll: true });
    return () => { v?.removeEventListener("resize", f); v?.removeEventListener("scroll", f); removeEventListener("keydown", k); if (small) document.documentElement.classList.remove("lock"); };
  }, [open]);

  const card = (c: ChatCard, k: string, last: boolean) => {
    if (c.type === "book" || c.type === "trip") return <Link key={k} className="cc" href={c.href} onClick={() => innerWidth < 760 && setOpen(false)}><span><b>{c.title}</b>{c.sub && <small>{c.sub}</small>}</span><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></Link>;
    if (c.type === "link") return <a key={k} className="cc" href={c.href} target="_blank" rel="noreferrer"><span><b>{c.title}</b></span><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg></a>;
    if (!last) return null;
    if (c.type === "confirm") return <div key={k} className="cy"><button type="button" className="on" disabled={busy} onClick={() => send({ do: "confirm", id: c.id, yes: true })}>{d.ch_yes}</button><button type="button" disabled={busy} onClick={() => send({ do: "confirm", id: c.id, yes: false })}>{d.ch_no}</button></div>;
    if (c.type === "login") return s.email ? null : <Login key={k} lang={lang} d={d} done={async () => { await load(true); void send({ text: d.gu_nav }, d.gu_nav); }} />;
    return s.mode === "staff" ? null : <button key={k} type="button" className="ch" disabled={busy} onClick={() => send({ do: "human" })}>{d.ch_person}</button>;
  };
  const say = (q: string) => { const v = q.trim(); if (v && !busy) { setT(""); void send({ text: v }, v); } };
  return (
    <>
      <button ref={fab} type="button" className="fin" data-open={open || undefined} aria-expanded={open} aria-label={d.ch_open} onClick={() => setOpen(true)}><Fin />{s.unread > 0 && <i>{s.unread}</i>}</button>
      <div className="scrim" data-open={open || undefined} onClick={() => setOpen(false)} />
      <div ref={box} className="dock" data-open={open || undefined} inert={!open} role="dialog" aria-label={d.ch_open} tabIndex={-1}>
        <header><i className="grip" />
          <span className="av"><Fin /></span><p><b>{s.mode === "staff" ? "Lo Squalo Bianco" : d.ch_name}</b><small>{s.mode === "staff" ? d.ch_staff : d.ch_now}</small></p>
          <button type="button" aria-label={d.close} onClick={() => setOpen(false)}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          <div className="seg" data-tab={tab}><button type="button" aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>{d.ch_chat}</button><button type="button" aria-pressed={tab === "mine"} onClick={() => setTab("mine")}>{d.gu_nav}</button></div>
        </header>
        {tab === "mine" ? <div className="dk-b">{open && <MyTrips lang={lang} d={d} open={() => innerWidth < 760 && setOpen(false)} />}</div> : (
          <>
            <div className="dk-b talk" aria-live="polite">
              {!has && !mine && <div className="ln" data-f="ai"><p>{d.ch_hi}</p></div>}
              {s.lines.map((l, i) => <div key={l.id} className="ln" data-f={l.from}>{l.from === "staff" && s.lines[i - 1]?.from !== "staff" && <small>Lo Squalo Bianco</small>}<p>{l.text}</p>{l.cards?.map((c, k) => card(c, l.id + k, i === s.lines.length - 1))}</div>)}
              {mine && <div className="ln" data-f="guest"><p>{mine}</p></div>}
              {busy && s.mode === "ai" && <div className="ln" data-f="ai"><p className="dots3"><i /><i /><i /></p></div>}
              {!has && !mine && <div className="qs">{[d.ch_q1, d.ch_q2, d.ch_q3].map((q) => <button key={q} type="button" onClick={() => say(q)}>{q}</button>)}<button type="button" onClick={() => setTab("mine")}>{d.gu_nav}</button></div>}
              {err && <p className="warn" role="alert">{err}</p>}
              <div ref={end} />
            </div>
            <form onSubmit={(e) => { e.preventDefault(); say(t); }}>
              <input value={t} onChange={(e) => setT(e.target.value)} maxLength={1000} placeholder={d.ch_write} aria-label={d.ch_write} enterKeyHint="send" autoComplete="off" />
              <button aria-label={d.ch_send} disabled={busy || !t.trim()}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.500 11.500L12 5l6.500 6.500" /></svg></button>
              <button type="button" className="sw2" disabled={busy} onClick={() => send({ do: s.mode === "staff" ? "ai" : "human" })}>{s.mode === "staff" ? d.ch_bot : d.ch_person}</button>
            </form>
          </>
        )}
      </div>
    </>
  );
}
