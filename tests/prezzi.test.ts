import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SETTINGS as S, isDay, rentalPrice, season, tourPrice, tourSeason } from "../src/lib/fleet";
import { dict, LANGS } from "../src/lib/i18n";

test("listino 2026 pubblicato dal cliente", () => {
  const L: [Parameters<typeof rentalPrice>[1], number, number, number, number][] = [["lomac", 5, 160, 220, 310], ["lomac", 6, 180, 245, 330], ["lomac", 7, 200, 270, 350], ["lomac", 8, 220, 300, 370], ["c735", 8, 245, 330, 420], ["c960", 10, 350, 520, 690], ["c960", 12, 500, 720, 900], ["jet", 3, 500, 500, 600]];
  for (const [b, p, lo, mi, hi] of L) assert.deepEqual([rentalPrice(S, b, p, "2027-05-20"), rentalPrice(S, b, p, "2027-06-20"), rentalPrice(S, b, p, "2027-08-01")], [lo, mi, hi]);
  assert.equal(rentalPrice(S, "lomac", 3, "2027-08-01"), 310);
  assert.equal(rentalPrice(S, "c960", 11, "2027-08-01"), 900);
  assert.equal(rentalPrice(S, "lomac", 9, "2027-08-01"), null);
});
test("confini delle stagioni", () => {
  const C: [string, string | null][] = [["04-30", null], ["05-01", "low"], ["05-31", "low"], ["06-01", "mid"], ["07-09", "mid"], ["07-10", "high"], ["08-31", "high"], ["09-01", "mid"], ["09-20", "mid"], ["09-21", "low"], ["10-15", "low"], ["10-16", null]];
  for (const [d, s] of C) assert.equal(season("2027-" + d), s, d);
  assert.equal(tourSeason("2027-05-14"), null);
  assert.equal(tourPrice(S, "half", "2027-05-15"), 640);
  assert.equal(tourPrice(S, "corsicafull", "2027-08-10"), 1350);
});
test("date valide", () => { assert.ok(isDay("2028-02-29")); assert.ok(!isDay("2027-02-29")); assert.ok(!isDay("2027-7-1")); });
test("sei lingue complete, con gli stessi segnaposto", () => {
  const it = dict("it"), ph = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  for (const l of LANGS) for (const [k, v] of Object.entries(dict(l))) { assert.ok(v.trim(), `${l}.${k}`); assert.equal(ph(v), ph(it[k as keyof typeof it]), `${l}.${k}`); }
});
