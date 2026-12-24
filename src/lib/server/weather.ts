import "server-only";
import { BOARDING, PORTS } from "../fleet";
import { read, type Sea, type Spot } from "../meteo";
export { verdict, type Now, type Sea, type SeaDay, type Sky, type Spot } from "../meteo";
/**
 * Mare e vento nei sei punti di imbarco, dati veri di Open-Meteo (modelli meteo, non un termometro in spiaggia).
 * Una richiesta sola per tutti i punti, tenuta 15 minuti: anche con molte visite si resta a circa 200 richieste al giorno.
 * Gratis e senza chiave per prove e usi non commerciali; per il sito vero si mette OPEN_METEO_KEY.
 */
const KEY = process.env.OPEN_METEO_KEY, host = (h: string) => `https://${KEY ? "customer-" : ""}${h}.open-meteo.com/v1/`, tail = `&timezone=Europe%2FRome&forecast_days=7${KEY ? `&apikey=${KEY}` : ""}`;
const where = `latitude=${BOARDING.map((b) => PORTS[b].lat).join(",")}&longitude=${BOARDING.map((b) => PORTS[b].lon).join(",")}`;
let kept: { at: number; ok: boolean; data: Spot[] | null } | null = null, busy: Promise<Spot[] | null> | null = null;
/** Conca Verde è sempre la prima. Se la fonte non risponde si tiene l'ultima lettura buona, al massimo per tre ore. */
export function coast(): Promise<Spot[] | null> {
  if (kept && Date.now() - kept.at < (kept.ok ? 120_000 : 60_000)) return Promise.resolve(kept.data);
  return (busy ??= (async () => {
    const get = async (u: string) => { try { const r = await fetch(u, { next: { revalidate: 900 }, signal: AbortSignal.timeout(6000) } as RequestInit); return r.ok ? await r.json() : null; } catch { return null; } };
    const [a, m] = await Promise.all([
      get(`${host("api")}forecast?${where}&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,is_day&daily=weather_code,temperature_2m_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant&wind_speed_unit=kn${tail}`),
      get(`${host("marine-api")}marine?${where}&current=wave_height,sea_surface_temperature&daily=wave_height_max&hourly=sea_surface_temperature&cell_selection=sea${tail}`),
    ]);
    const good = Boolean(a), old = kept?.data && last && Date.now() - last < 3 * 36e5 ? kept.data : null;
    if (good) last = Date.now();
    kept = { at: Date.now(), ok: good, data: good ? read(BOARDING, a, m) : old };
    return kept.data;
  })().finally(() => { busy = null; }));
}
let last = 0;
/** I sette giorni davanti a Conca Verde: servono al pannello, ai promemoria e alle offerte. */
export async function forecast(): Promise<Sea[] | null> {
  const d = (await coast())?.[0]?.days;
  return d?.length ? d.map(({ day, wind, gust, dir, wave }) => ({ day, wind, gust, dir, wave })) : null;
}
