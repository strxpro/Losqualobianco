import { LOGO_SHARK } from "@/lib/logo";
import { EXTRA, HEAD_A, HEAD_B, HEAD_B_AT, MOVE } from "@/lib/squalo";
import { BODY, parse, trace } from "./vector";

/**
 * Uno squalo, due pose dello stesso tracciato: "nuota" (testa dritta, in linea col corpo) e "logo" (testa girata verso chi guarda).
 * Quando è fermo nel logo i punti sono esattamente quelli del marchio.
 */
type Part = { logo: Float32Array; swim: Float32Array; now: Float32Array };
type Place = (x: number, y: number, o: Float32Array, i: number) => void;
const nums = (s: string) => s.split(" ").map(Number);
// il corpo che copre la scia quando ci passa davanti, nella posa di nuoto (stessi punti di BODY)
const BODY_SWIM = Float32Array.from([1264, 40, 1350, 130, 1430, 270, 1485, 430, 1760, 522, 2092, 700, 1960, 775, 1780, 862, 1500, 925, 1150, 938, 1000, 905, 890, 790, 770, 735, 700, 690, ...BODY.slice(28)]);
export const NOSE = 2098;

export function createShark() {
  const parts: Part[] = parse(LOGO_SHARK).map(({ p }, j) => {
    const swim = Float32Array.from(p), m = MOVE[j];
    if (m) for (let i = 0; i < p.length; i += 2) { swim[i] = p[i] * m[0] + p[i + 1] * m[1] + m[2]; swim[i + 1] = p[i] * m[3] + p[i + 1] * m[4] + m[5]; }
    if (j === 2) { swim.set(nums(HEAD_A)); swim.set(nums(HEAD_B), HEAD_B_AT * 2); }
    return { logo: p, swim, now: new Float32Array(p.length) };
  });
  const extra = EXTRA.map(([x, y, d]) => { const { p, x0, x1, y0, y1 } = parse(d)[0]; return { p, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, x, y, now: new Float32Array(p.length) }; });
  const body = { logo: BODY, swim: BODY_SWIM, now: new Float32Array(BODY.length) };
  const put = (q: Part, m: number, place: Place) => { const { logo: a, swim: b, now: o } = q; for (let i = 0; i < a.length; i += 2) place(b[i] + (a[i] - b[i]) * m, b[i + 1] + (a[i + 1] - b[i + 1]) * m, o, i); };
  return {
    /** turn: 0 nuota dritto, 1 posa del logo. place porta ogni punto dove serve. */
    pose(turn: number, place: Place) {
      for (const q of parts) put(q, turn, place);
      const k = Math.max(0, 1 - turn * 1.15);
      for (const e of extra) for (let i = 0; i < e.p.length; i += 2) place(e.cx + (e.x - e.cx) * turn + (e.p[i] - e.cx) * k, e.cy + (e.y - e.cy) * turn + (e.p[i + 1] - e.cy) * k, e.now, i);
    },
    /** la sagoma piena, per coprire quello che sta dietro */
    cover(g: CanvasRenderingContext2D, turn: number, place: Place) { put(body, turn, place); g.beginPath(); for (let i = 0; i < body.now.length; i += 2) g.lineTo(body.now[i], body.now[i + 1]); g.closePath(); g.fill(); },
    fill(g: CanvasRenderingContext2D, turn: number) {
      g.beginPath(); trace(g, parts[2].now); if (turn < 0.86) { trace(g, extra[0].now); trace(g, extra[1].now); } g.fill("evenodd");
      g.beginPath(); parts.forEach((q, j) => { if (j !== 2) trace(g, q.now); }); if (turn < 0.86) for (const e of extra.slice(2)) trace(g, e.now); g.fill();
    },
    /** solo il corpo, leggero: per gli echi della velocità */
    ghost(g: CanvasRenderingContext2D, turn: number, place: Place) { put(parts[2], turn, place); g.beginPath(); trace(g, parts[2].now); g.fill("evenodd"); },
  };
}

/**
 * Come si muove uno squalo: la spinta la dà la coda, che spazza di lato; la testa ondeggia appena, in controtempo.
 * Il disegno è di profilo, quindi il movimento laterale si vede come scorcio della pinna e poco come su e giù.
 * Scrive in W: [x, y] del punto piegato.
 */
export const W = [0, 0];
const PED = 300;                             // qui comincia la pinna di coda, che ruota tutta insieme
export function bend(x: number, y: number, ph: number, amp: number) {
  const a = Math.min(1, Math.max(0, (1500 - Math.max(x, PED)) / 1500)), h = Math.max(0, (x - 1250) / 850);
  let z = amp * (190 * a * a * Math.sin(ph - a * 2.6) + 30 * h * h * Math.sin(ph + 0.5)), px = x;
  if (x < PED) { const th = amp * 0.85 * Math.sin(ph - 0.8 * 2.6 - 1.1); px = PED + (x - PED) * Math.cos(th); z += (x - PED) * Math.sin(th) * 0.8; }
  W[0] = px; W[1] = y + z * 0.46;
}
