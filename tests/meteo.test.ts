import assert from "node:assert/strict";
import { test } from "node:test";
import { BOARDING, PORTS } from "../src/lib/fleet";
import { read, verdict } from "../src/lib/meteo";

// forma delle risposte come da documentazione di Open-Meteo: più punti = una lista, nello stesso ordine
const air = (t: number, w: number) => ({ current: { time: "2027-07-05T12:45", temperature_2m: t, weather_code: 0, wind_speed_10m: w, wind_gusts_10m: w + 4.4, wind_direction_10m: 312, is_day: 1 }, daily: { time: ["2027-07-05", "2027-07-06"], weather_code: [1, 95], temperature_2m_max: [28.6, 24.1], wind_speed_10m_max: [11.2, 25.7], wind_gusts_10m_max: [17, 38], wind_direction_10m_dominant: [300, 285] } });
const sea = (t: number | null) => ({ current: { time: "2027-07-05T12:45", wave_height: 0.36, sea_surface_temperature: t }, daily: { time: ["2027-07-05", "2027-07-06"], wave_height_max: [0.44, null] }, hourly: { time: ["2027-07-05T11:00", "2027-07-05T12:00", "2027-07-06T12:00"], sea_surface_temperature: [23.1, 23.6, 22.9] } });
test("sei punti di imbarco, tutti sulla costa tra Santa Teresa e Palau", () => { assert.equal(BOARDING.length, 6); for (const b of BOARDING) { assert.ok(PORTS[b].lat > 41.18 && PORTS[b].lat < 41.26, b); assert.ok(PORTS[b].lon > 9.18 && PORTS[b].lon < 9.34, b); } });
test("le risposte finiscono sul punto giusto", () => {
  const S = read(["a", "b"], [air(27.4, 8.6), air(25, 14.2)], [sea(23.7), sea(null)]);
  assert.deepEqual(S[0].now, { at: "12:45", air: 27, water: 24, wave: 0.4, wind: 9, gust: 13, dir: 312, sky: "sun", day: true });
  assert.equal(S[1].now?.water, null); assert.equal(S[1].now?.wind, 14);
  assert.deepEqual(S[0].days[1], { day: "2027-07-06", wind: 26, gust: 38, dir: 285, wave: null, air: 24, water: 23, sky: "storm" });
});
test("se il mare o l'aria mancano, niente numeri inventati", () => {
  const S = read(["a"], air(20, 5), null); assert.equal(S[0].now?.water, null); assert.equal(S[0].now?.wave, null); assert.equal(S[0].days[0].wave, null);
  assert.deepEqual(read(["a"], null, null), [{ id: "a", now: null, days: [] }]);
});
test("giudizio sui limiti della squadra", () => { assert.equal(verdict({ wind: 9, wave: 0.4 }, 18, 1), "go"); assert.equal(verdict({ wind: 16, wave: 0.4 }, 18, 1), "maybe"); assert.equal(verdict({ wind: 9, wave: 1.3 }, 18, 1), "no"); });
