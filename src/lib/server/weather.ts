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
export function verdict(s: Sea, windMax: number, waveMax: number): "go" | "maybe" | "no" {
  const k = Math.max(s.wind / windMax, (s.wave ?? 0) / waveMax);
  return k >= 1.25 ? "no" : k >= 0.85 ? "maybe" : "go";
}
