import assert from "node:assert/strict";
import { test } from "node:test";
import { cut, normal, refuse } from "../src/lib/coupon";
import type { Coupon } from "../src/lib/types";

const c = (x: Partial<Coupon> = {}): Coupon => ({ code: "MARE10", kind: "pct", value: 10, active: true, createdAt: "", ...x });
const x = { today: "2027-06-01", day: "2027-07-10", pax: 4, boat: "lomac" as const, uses: 0, mine: 0 };
test("il codice si scrive come viene", () => { assert.equal(normal(" mare-10 "), "MARE10"); assert.equal(normal(null), ""); assert.equal(normal("<script>a</script>"), "SCRIPTASCRIPT"); });
test("quando un codice vale e quando no", () => {
  assert.equal(refuse(c(), x), null); assert.equal(refuse(null, x), "no"); assert.equal(refuse(c({ active: false }), x), "no");
  assert.equal(refuse(c({ until: "2027-05-31" }), x), "old"); assert.equal(refuse(c({ until: "2027-06-01" }), x), null);
  assert.equal(refuse(c({ max: 3 }), { ...x, uses: 3 }), "used"); assert.equal(refuse(c({ max: 3 }), { ...x, uses: 2 }), null);
  assert.equal(refuse(c({ once: true }), { ...x, mine: 1 }), "used");
  assert.equal(refuse(c({ minPax: 5 }), x), "cond"); assert.equal(refuse(c({ maxPax: 3 }), x), "cond"); assert.equal(refuse(c({ boats: ["jet"] }), x), "cond"); assert.equal(refuse(c({ boats: ["lomac"] }), x), null);
  assert.equal(refuse(c({ tripFrom: "2027-07-11" }), x), "cond"); assert.equal(refuse(c({ tripTo: "2027-07-09" }), x), "cond"); assert.equal(refuse(c({ tripFrom: "2027-07-10", tripTo: "2027-07-10" }), x), null);
});
test("lo sconto non supera mai il prezzo", () => {
  assert.equal(cut(c(), 245), 25); assert.equal(cut(c({ kind: "eur", value: 30 }), 245), 30);
  assert.equal(cut(c({ kind: "eur", value: 999 }), 245), 244); assert.equal(cut(c({ value: 100 }), 245), 244);
});
