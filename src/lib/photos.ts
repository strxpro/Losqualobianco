import type { Shot } from "@/gl/photo";

/** Le foto vere del cliente: dove guardare e da che altezza comincia l'acqua. */
const P = (n: string, x: number, y: number, sea = 0): Shot => ({ src: `/foto/${n}.webp`, x, y, sea: sea || -0.1 });
export const PH = {
  arcipelago: P("arcipelago", 0.36, 0.5), baia: P("baia", 0.54, 0.9, 0.1), cala: P("cala", 0.36, 0.5, 0.1), scia: P("scia", 0.86, 0.6),
  navigazione: P("navigazione", 0.44, 0.6, 0.5), spargi: P("spargi", 0.5, 0.5, 0.42), rada: P("spiaggia-rada", 0.4, 0.86, 0.55), conca: P("conca-verde", 0.5, 0.5, 0.46), staff: P("staff", 0.3, 0.6, 0.99),
  lomac: P("lomac-600", 0.3, 0.6, 0.4), c735: P("capelli-700", 0.46, 0.55), c960: P("capelli-900", 0.52, 0.6, 0.55),
} satisfies Record<string, Shot>;
