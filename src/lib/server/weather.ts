import "server-only";
/** Vento (nodi, massimo diurno) e onda (m) davanti a Conca Verde. Fonte: Open-Meteo. */
export type Sea = { day: string; wind: number; gust: number; dir: number; wave: number | null };
const LAT = 41.225, LON = 9.31;
export async function forecast(): Promise<Sea[] | null> {
  try {
    const o = { next: { revalidate: 1800 }, signal: AbortSignal.timeout(6000) } as RequestInit;
    const [a, b] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&daily=wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant&wind_speed_unit=kn&timezone=Europe%2FRome&forecast_days=7`, o),
      fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${LAT}&longitude=${LON}&daily=wave_height_max&timezone=Europe%2FRome&forecast_days=7`, o),
    ]);
    if (!a.ok) return null;
    const w = (await a.json()).daily, m = b.ok ? (await b.json()).daily : null;
    if (!w?.time?.length) return null;
    return w.time.map((day: string, i: number) => ({ day, wind: Math.round(w.wind_speed_10m_max[i] ?? 0), gust: Math.round(w.wind_gusts_10m_max[i] ?? 0), dir: w.wind_direction_10m_dominant[i] ?? 0, wave: m?.time?.[i] === day && m.wave_height_max[i] != null ? m.wave_height_max[i] : null }));
  } catch {
    return null;
  }
}
/** Adesso: aria, acqua, onda, vento e cielo. Se un dato manca resta null: non si inventa niente. */
export type Now = { at: string; air: number | null; water: number | null; wave: number | null; wind: number | null; gust: number | null; dir: number | null; sky: "sun" | "cloud" | "rain" | "storm" | "fog" | "snow" | null; day: boolean };
const sky = (c: number): Now["sky"] => (c <= 1 ? "sun" : c <= 3 ? "cloud" : c <= 48 ? "fog" : c >= 95 ? "storm" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : "rain");
export async function seaNow(): Promise<Now | null> {
  const o = { next: { revalidate: 900 }, signal: AbortSignal.timeout(6000) } as RequestInit, get = async (u: string) => { try { const r = await fetch(u, o); return r.ok ? (await r.json()).current : null; } catch { return null; } };
  const [w, m] = await Promise.all([
    get(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,is_day&wind_speed_unit=kn&timezone=Europe%2FRome`),
    get(`https://marine-api.open-meteo.com/v1/marine?latitude=${LAT}&longitude=${LON}&current=wave_height,sea_surface_temperature&timezone=Europe%2FRome`),
  ]);
  if (!w && !m) return null;
  const n = (x: unknown, k = 1) => (typeof x === "number" ? Math.round(x * k) / k : null);
  return { at: String((w ?? m).time ?? "").slice(11, 16), air: n(w?.temperature_2m), water: n(m?.sea_surface_temperature), wave: n(m?.wave_height, 10), wind: n(w?.wind_speed_10m), gust: n(w?.wind_gusts_10m), dir: n(w?.wind_direction_10m), sky: typeof w?.weather_code === "number" ? sky(w.weather_code) : null, day: w?.is_day !== 0 };
}
export function verdict(s: Sea, windMax: number, waveMax: number): "go" | "maybe" | "no" {
  const k = Math.max(s.wind / windMax, (s.wave ?? 0) / waveMax);
  return k >= 1.25 ? "no" : k >= 0.85 ? "maybe" : "go";
}
