"use client";
import { useEffect, useState } from "react";

/** Azione delicata: il primo tocco chiede, il secondo esegue. Se non confermi, torna com'era. */
export function Sure({ children, ask, yes, onYes, disabled, className = "btn" }: { children: React.ReactNode; ask: string; yes: string; onYes: () => void; disabled?: boolean; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => { if (!on) return; const t = setTimeout(() => setOn(false), 6000); return () => clearTimeout(t); }, [on]);
  if (!on) return <button type="button" className={className} disabled={disabled} onClick={() => setOn(true)}>{children}</button>;
  return <div className="sure" role="alertdialog" aria-label={ask}><p>{ask}</p><button type="button" className="cta red" autoFocus onClick={() => { setOn(false); onYes(); }}>{yes}</button><button type="button" className="cta" onClick={() => setOn(false)}>No</button></div>;
}
