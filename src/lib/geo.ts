/** Coordinate reali; la mappa 3D usa costa e quote vere (OpenStreetMap + Terrain Tiles). */
export const MAP = { W: 9.1, E: 9.525, S: 41.155, N: 41.415, w: 1024, h: 834, metersPerPx: 34.72 };
const my = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
export function project(lon: number, lat: number): [number, number] {
  return [(lon - MAP.W) / (MAP.E - MAP.W), (my(MAP.N) - my(lat)) / (my(MAP.N) - my(MAP.S))];
}
export type Stop = { id: string; lon: number; lat: number; corsica?: boolean; park?: boolean };
export const BASE = { id: "concaverde", lon: 9.2812, lat: 41.2186 };
export const STOPS: Stop[] = [
  { id: "spargi", lon: 9.3424, lat: 41.2284 },
  { id: "budelli", lon: 9.3602, lat: 41.2768, park: true },
  { id: "madonna", lon: 9.3602, lat: 41.2915 },
  { id: "smaria", lon: 9.3795, lat: 41.2925 },
  { id: "razzoli", lon: 9.3372, lat: 41.2985 },
  { id: "maddalena", lon: 9.4040, lat: 41.2100 },
  { id: "caprera", lon: 9.4862, lat: 41.2128, park: true },
  { id: "lavezzi", lon: 9.2498, lat: 41.3392, corsica: true },
  { id: "bonifacio", lon: 9.1480, lat: 41.3850, corsica: true },
];
export const LABELS: { t: string; lon: number; lat: number; water?: boolean }[] = [
  { t: "Bocche di Bonifacio", lon: 9.235, lat: 41.303, water: true },
  { t: "Sardegna", lon: 9.215, lat: 41.19 },
  { t: "Corse", lon: 9.205, lat: 41.403 },
];
export const BOARD_GEO: Record<string, [number, number]> = { concaverde: [9.2812, 41.2186], marmorata: [9.236, 41.254], portopozzo: [9.2785, 41.1962], santateresa: [9.1965, 41.2455], gabbiani: [9.317, 41.198] };
