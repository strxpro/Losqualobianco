"use client";
import { useSyncExternalStore } from "react";

/** Il passo da fare adesso, deciso dalla pagina aperta: la barra in basso lo mostra al posto di "Prenota". */
export type Passo = { t: string; go: () => void; st?: "busy" | "ok" };
let now: Passo | null = null;
const ears = new Set<() => void>();
export const setPasso = (p: Passo | null) => { if (p === now) return; now = p; ears.forEach((f) => f()); };
const hear = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
export const usePasso = () => useSyncExternalStore(hear, () => now, () => null);
