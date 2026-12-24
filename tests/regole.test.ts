import assert from "node:assert/strict";
import { test } from "node:test";
import { findDay, findMonth, findPax } from "../src/lib/bot/when";
import { addDays, todayRome } from "../src/lib/fleet";
import { canCancel, canMove, expired, refundOf } from "../src/lib/rules";
import type { Booking } from "../src/lib/types";

test("il giorno scritto alla buona, in sei lingue", () => {
  const C: [string, string][] = [["Prenotazioni 15 luglio", "07-15"], ["quanto costa il 3 agosto per 5", "08-03"], ["ile kosztuje 15 lipca dla 5 osób?", "07-15"], ["Was kostet der 20. August?", "08-20"], ["le 9 août pour 4 personnes", "08-09"], ["para el 7 de junio", "06-07"], ["June 21 for 6 people", "06-21"], ["dispo il 12/6?", "06-12"], ["1 września", "09-01"]];
  for (const [q, d] of C) assert.equal(findDay(q)?.slice(5), d, q);
  const t = todayRome();
  for (const [q, n] of [["domani", 1], ["jutro", 1], ["dopodomani", 2], ["heute", 0], ["demain matin", 1]] as const) assert.equal(findDay(q), addDays(t, n), q);
  for (const q of ["com'è il mare?", "quanto costa?", "la marea sale", "siamo in 5"]) assert.equal(findDay(q), null, q);
});
test("un mese senza giorno", () => {
  for (const [q, m] of [["Quanto costa a luglio per 5?", "07"], ["Ile kosztuje w lipcu dla 5?", "07"], ["How much in July for 5?", "07"], ["Was kostet es im August?", "08"], ["prix en juin ?", "06"], ["¿precio en mayo?", "05"], ["quanto costa la barca?", null], ["com'è il mare questa settimana", null], ["tariffe per il martedì", null]] as const) assert.equal(findMonth(q)?.slice(5) ?? null, m, q);
});
test("una data trovata non è mai nel passato", () => { const t = todayRome(); for (const q of ["1 gennaio", "30 giugno", "31 dicembre"]) assert.ok(findDay(q)! >= t, q); });
test("il numero di persone", () => {
  const C: [string, number | null][] = [["siamo in 5", 5], ["dla 5 osób", 5], ["for 6 people", 6], ["für 4 Personen", 4], ["pour 8", 8], ["15 luglio", null], ["il 15 luglio per 5 persone", 5], ["quanto costa?", null]];
  for (const [q, n] of C) assert.equal(findPax(q), n, q);
});

const at = (h: number, x: Partial<Booking> = {}) => { const d = new Date(Date.now() + (h + 2) * 36e5).toISOString(); return { status: "confirmed", paid: 100, day: d.slice(0, 10), start: d.slice(11, 16), ...x } as Booking; };
test("rimborso: tutto fino a 72 ore, metà fino a 48, poi nulla; maltempo sempre tutto", () => {
  assert.deepEqual([100, 73, 71, 49, 47, 5].map((h) => refundOf(at(h))), [100, 100, 50, 50, 0, 0]);
  assert.equal(refundOf(at(5, { status: "weather" })), 100);
});
test("chi può annullare o spostare", () => {
  assert.ok(canCancel(at(10))); assert.ok(!canCancel(at(-1))); assert.ok(!canCancel(at(100, { status: "done" }))); assert.ok(!canCancel(at(100, { status: "cancelled" })));
  assert.ok(canMove(at(80))); assert.ok(!canMove(at(60))); assert.ok(!canMove(at(80, { status: "hold" })));
  const old = at(100, { status: "hold", holdUntil: new Date(Date.now() - 1000).toISOString() });
  assert.ok(expired(old)); assert.ok(!canCancel(old));
});
