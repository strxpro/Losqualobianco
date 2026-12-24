import type { BoatId, Coupon } from "./types";

export const normal = (x: unknown) => String(x ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
export type Why = "no" | "old" | "used" | "cond";
/** Vale per questa uscita? Torna il motivo del no, oppure null. `mine` = quante volte l'ha già usato questo cliente. */
export function refuse(c: Coupon | null, x: { today: string; day: string; pax: number; boat: BoatId; uses: number; mine: number }): Why | null {
  if (!c || !c.active) return "no";
  if (c.until && x.today > c.until) return "old";
  if (c.max && x.uses >= c.max) return "used";
  if (c.once && x.mine > 0) return "used";
  if ((c.tripFrom && x.day < c.tripFrom) || (c.tripTo && x.day > c.tripTo) || (c.minPax && x.pax < c.minPax) || (c.maxPax && x.pax > c.maxPax) || (c.boats?.length && !c.boats.includes(x.boat))) return "cond";
  return null;
}
/** Quanto toglie: mai più del prezzo, e resta sempre almeno 1 €. */
export const cut = (c: Pick<Coupon, "kind" | "value">, total: number) => Math.max(0, Math.min(total - 1, Math.round(c.kind === "pct" ? (total * c.value) / 100 : c.value)));
