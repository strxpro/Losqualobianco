/** Lettura delle risposte di Open-Meteo: niente rete qui dentro, così si può provare da sola. */
export type Sea = { day: string; wind: number; gust: number; dir: number; wave: number | null };
export type Sky = "sun" | "cloud" | "rain" | "storm" | "fog" | "snow";
export type Now = { at: string; air: number | null; water: number | null; wave: number | null; wind: number | null; gust: number | null; dir: number | null; sky: Sky | null; day: boolean };
export type SeaDay = Sea & { air: number | null; water: number | null; sky: Sky | null };
export type Spot = { id: string; now: Now | null; days: SeaDay[] };

const sky = (c: unknown): Sky | null => (typeof c !== "number" ? null : c <= 1 ? "sun" : c <= 3 ? "cloud" : c <= 48 ? "fog" : c >= 95 ? "storm" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : "rain");
const n = (x: unknown, k = 1) => (typeof x === "number" && Number.isFinite(x) ? Math.round(x * k) / k : null);
type Raw = { current?: Record<string, unknown>; daily?: Record<string, unknown[]>; hourly?: Record<string, unknown[]> };
/** Dalle due risposte (aria e mare) a una riga per punto. Se un dato manca resta null: non si inventa niente. */
export function read(ids: readonly string[], air: unknown, sea: unknown): Spot[] {
  const list = (x: unknown) => (Array.isArray(x) ? x : x ? [x] : []) as Raw[], A = list(air), M = list(sea);
  return ids.map((id, i) => {
    const w = A[i], m = M[i], c = w?.current, s = m?.current, D = w?.daily, W = m?.daily, H = m?.hourly;
    const at = (o: Record<string, unknown[]> | undefined, k: string, j: number) => o?.[k]?.[j];
    return {
      id,
      now: c || s ? { at: String(c?.time ?? s?.time ?? "").slice(11, 16), air: n(c?.temperature_2m), water: n(s?.sea_surface_temperature), wave: n(s?.wave_height, 10), wind: n(c?.wind_speed_10m), gust: n(c?.wind_gusts_10m), dir: n(c?.wind_direction_10m), sky: sky(c?.weather_code), day: c?.is_day !== 0 } : null,
      days: ((D?.time ?? []) as string[]).map((day, j) => { const k = (W?.time ?? []).indexOf(day), h = (H?.time ?? []).indexOf(`${day}T12:00`); return { day, wind: n(at(D, "wind_speed_10m_max", j)) ?? 0, gust: n(at(D, "wind_gusts_10m_max", j)) ?? 0, dir: n(at(D, "wind_direction_10m_dominant", j)) ?? 0, wave: k < 0 ? null : n(at(W, "wave_height_max", k), 10), air: n(at(D, "temperature_2m_max", j)), water: h < 0 ? null : n(at(H, "sea_surface_temperature", h)), sky: sky(at(D, "weather_code", j)) }; }),
    };
  });
}
export function verdict(s: Pick<Sea, "wind" | "wave">, windMax: number, waveMax: number): "go" | "maybe" | "no" {
  const k = Math.max(s.wind / windMax, (s.wave ?? 0) / waveMax);
  return k >= 1.25 ? "no" : k >= 0.85 ? "maybe" : "go";
}
