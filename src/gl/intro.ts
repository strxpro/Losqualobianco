import gsap from "gsap";
import { LOGO_ARC, LOGO_H, LOGO_TEXT, LOGO_W } from "@/lib/logo";
import { bend, createShark, W as P } from "./squalo";
import { parse, trace, type Sub } from "./vector";

/**
 * Preloader: lo squalo del logo nuota in cerchio con la testa dritta davanti a sé; la sua scia diventa l'arco del logo.
 * Quando arriva al suo posto gira la testa verso chi guarda, e in quel momento è il marchio. Poi arrivano le lettere.
 * Poi il cerchio si apre sul mare e il logo vola nella testata.
 * Tutto vettoriale su canvas 2D: parte subito, è nitido ovunque e non dipende da WebGL.
 */
const TAU = Math.PI * 2;
const CX = 1130, CY = 880, R = 870;          // la circonferenza dell'arco del logo
const HX = 950, HY = 600;                    // il centro dello squalo, a riposo
const BLU = "#1d4a80", PAPER = "#f3f6f8";

export type Intro = { step(dt: number): void; swim(): Promise<void>; open(to: DOMRect | null, onReveal: () => void): Promise<void>; dispose(): void };

export function createIntro(canvas: HTMLCanvasElement, opts?: { manual?: boolean }): Intro {
  const g = canvas.getContext("2d")!;
  const W = window.innerWidth, H = canvas.clientHeight || window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);

  const shark = createShark(), arc = parse(LOGO_ARC);
  // lettere: i buchi (O, A, R…) viaggiano con la loro lettera
  const subs = parse(LOGO_TEXT), inside = (a: Sub, b: Sub) => a !== b && a.x0 >= b.x0 && a.x1 <= b.x1 && a.y0 >= b.y0 && a.y1 <= b.y1;
  const letters = subs.filter((s) => !subs.some((o) => inside(s, o))).map((s) => ({ s, parts: [s, ...subs.filter((o) => inside(o, s))], row: s.y0 < 1050 ? 0 : s.y0 < 1450 ? 1 : 2, k: 0 }));
  letters.sort((a, b) => a.row - b.row || a.s.x0 - b.s.x0);
  const ROW = [[805, 1020], [1085, 1425], [1495, 1765]];

  const lw = Math.min(W * 0.62, H * 0.5, 400), z1 = lw / LOGO_W;
  const S = {
    arc: 0,           // giri percorsi dal centro dello squalo (0 = lato sinistro del cerchio)
    t: 0,             // tempo della nuotata, 0…1
    k: 0.45,          // scala dello squalo in viaggio
    land: 0,          // 0 in viaggio, 1 al suo posto nel logo
    turn: 0,          // 0 testa in linea col corpo, 1 testa girata come nel logo
    wave: 1,          // quanto si muove il corpo
    trail: 1,         // opacità della scia
    cut: 0,           // la parte bassa del cerchio si ritira e resta l'arco
    z: z1 * 1.28, cx: CX, cy: CY,
    rip: 0, hole: 0, fly: 0,
  };
  // parte appena sotto il bordo dello schermo
  S.arc = -Math.min(1.1, (H / 2 / S.z + 330) / R / TAU);
  /*
   * Speed ramp: entra di scatto, rallenta quasi fino a fermarsi mentre la camera gli va addosso,
   * riparte fortissimo per il giro e frena sul suo posto. La curva è la velocità; la posizione è il suo integrale.
   */
  const V: [number, number][] = [[0, 3.1], [0.13, 2.1], [0.24, 0.3], [0.43, 0.24], [0.53, 1.5], [0.64, 3.9], [0.76, 2.9], [0.89, 0.8], [1, 0]];
  const speedAt = (t: number) => { let i = 0; while (i < V.length - 2 && t > V[i + 1][0]) i++; const [a, u] = V[i], [b, w] = V[i + 1], k = Math.min(1, Math.max(0, (t - a) / (b - a))); return u + (w - u) * k * k * (3 - 2 * k); };
  const N = 240, sum = new Float32Array(N + 1);
  for (let i = 1; i <= N; i++) sum[i] = sum[i - 1] + (speedAt((i - 1) / N) + speedAt(i / N)) / 2;
  const A0 = S.arc, A1 = 1.27, arcAt = (t: number) => { const x = Math.min(1, Math.max(0, t)) * N, i = Math.min(N - 1, Math.floor(x)); return A0 + ((A1 - A0) * (sum[i] + (sum[i + 1] - sum[i]) * (x - i))) / sum[N]; };
  let vel = 0;
  let ph = 0, time = 0, raf = 0, dead = false, home: DOMRect | null = null;

  /** Porta un punto del logo sullo squalo in movimento. */
  const warp = (x: number, y: number, o: Float32Array, i: number, a0: number) => {
    bend(x, y, ph, S.wave);
    // in curva la testa entra per prima: il muso stringe un po' più del corpo
    const h = Math.max(0, (x - 1300) / 800), bx = P[0], by = P[1], s = (bx - HX) * S.k, q = a0 * R + s, n = (by - HY + h * h * 46 * Math.min(1, Math.max(0, q / 500)) * (1 - S.land)) * S.k;
    let px: number, py: number;
    if (q < 0) { px = CX - R + n; py = CY - q; }               // arriva dal basso, in verticale
    else { const a = Math.PI + q / R, r = R - n; px = CX + Math.cos(a) * r; py = CY + Math.sin(a) * r; }
    const m = S.land;
    // finché guarda avanti il muso è lungo: sta un po' indietro, e gira la testa mentre prende il suo posto
    o[i] = px + (bx - 215 * (1 - S.turn) - px) * m;
    o[i + 1] = py + (by - py) * m;
  };
  const blob = (cx: number, cy: number, r: number, wob: number) => {
    g.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * TAU, k = r * (1 + wob * (Math.sin(a * 3 + time * 2.1) * 0.05 + Math.sin(a * 5 - time * 2.9) * 0.03 + Math.sin(a * 8 + time * 3.7) * 0.016));
      const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
  };
  const cam = () => {
    let z = S.z, ox = W / 2 - S.cx * S.z, oy = H / 2 - S.cy * S.z;
    if (home) { const zz = home.width / LOGO_W, f = S.fly; const x = ox + (home.left - ox) * f, y = oy + (home.top - oy) * f; z = z * Math.pow(zz / z, f); ox = x; oy = y; }
    return [z, ox, oy] as const;
  };
  const drawLogo = (col: string) => {
    g.fillStyle = col;
    // scia e arco: si scoprono dietro la coda
    const from = Math.PI, tail = Math.PI + S.arc * TAU - ((HX - 40) * S.k) / R, to = Math.min(from + TAU, tail);
    if (to > from) {
      if (S.trail > 0.002) {
        const lo = from + S.cut * 0.62, hi = Math.min(to, from + TAU - S.cut * (Math.PI + 0.12));
        g.strokeStyle = col;
        g.lineCap = "round";
        const N = 40;
        for (let i = 0; i < N; i++) {
          const a = lo + ((hi - lo) * i) / N, b = lo + ((hi - lo) * (i + 1)) / N;
          if (b <= a) break;
          g.globalAlpha = 0.2 * S.trail * Math.min(1, (hi - lo) / 0.3) * Math.min(1, (i + 1) / 10) * Math.min(1, (N - i) / 4 + 0.2);
          g.lineWidth = 16 * (1 + Math.min(1.8, vel * 0.32));
          g.lineCap = "butt";
          g.beginPath(); g.arc(CX, CY, R, a, b + 0.0015); g.stroke();
        }
        g.globalAlpha = 1;
      }
      g.save();
      g.beginPath(); g.moveTo(CX, CY); g.arc(CX, CY, R * 1.4, from, Math.min(to, from + TAU - 0.001)); g.closePath(); g.clip();
      g.beginPath(); for (const s of arc) trace(g, s.p); g.fill();
      g.restore();
    }
    // echi: quando va forte si lascia dietro la propria sagoma
    if (vel > 1.5 && S.land < 0.5) for (let e = 3; e >= 1; e--) {
      g.globalAlpha = Math.min(1, (vel - 1.5) / 1.5) * (0.2 - e * 0.045);
      const a0 = (S.arc - e * vel * 0.0085) * TAU;
      shark.ghost(g, S.turn, (x, y, o, i) => warp(x, y, o, i, a0));
      g.globalAlpha = 1;
    }
    const a0 = S.arc * TAU, at = (x: number, y: number, o: Float32Array, i: number) => warp(x, y, o, i, a0);
    if (S.fly < 0.001 || S.land < 1) shark.pose(S.turn, at);
    if (col === BLU && S.turn < 1) { g.fillStyle = PAPER; shark.cover(g, S.turn, at); g.fillStyle = col; }
    shark.fill(g, S.turn);
    for (const l of letters) {
      if (l.k <= 0) continue;
      const [a, b] = ROW[l.row];
      g.save();
      g.beginPath(); g.rect(-80, a, LOGO_W + 160, b - a); g.clip();
      g.beginPath(); for (const q of l.parts) trace(g, q.p, 0, (1 - l.k) * (b - a) * 1.05); g.fill("evenodd");
      g.restore();
    }
  };
  const step = (dt: number) => {
    time += dt;
    vel = S.t < 1 ? speedAt(S.t) : 0;
    S.arc = arcAt(S.t);
    ph += dt * (4.5 + vel * 5.2);
    const [z, ox, oy] = cam();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = PAPER;
    g.fillRect(0, 0, W, H);
    // l'acqua si increspa quando lo squalo prende posto
    if (S.rip > 0 && S.rip < 1) {
      g.strokeStyle = "#7fc4d3";
      for (let i = 0; i < 3; i++) { const e = S.rip * 1.25 - i * 0.14; if (e <= 0 || e >= 1) continue; g.globalAlpha = (1 - e) ** 2 * 0.5; g.lineWidth = 2.5 - i * 0.6; blob(W / 2 + (HX - S.cx) * S.z, H / 2 + (HY - S.cy) * S.z, lw * (0.4 + e * 1.1), 0.14); g.stroke(); }
      g.globalAlpha = 1;
    }
    g.save(); g.translate(ox, oy); g.scale(z, z); drawLogo(BLU); g.restore();
    if (S.hole > 0) {
      const hx = W / 2 + (CX - 1000) * z1, hy = H / 2, r = S.hole * Math.hypot(W, H) * 0.6, w = 0.75 / (1 + r / 260), e = Math.min(1, r / 170);
      g.strokeStyle = "#a9dbe2"; g.globalAlpha = 0.55; g.lineWidth = 26 * e; blob(hx, hy, r + 12 * e, w); g.stroke(); g.globalAlpha = 1;
      g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; blob(hx, hy, r, w); g.fill();
      g.globalCompositeOperation = "source-over";
      g.save(); blob(hx, hy, r, w); g.clip(); g.translate(ox, oy); g.scale(z, z); drawLogo("#fff"); g.restore();
      g.strokeStyle = "#fff"; g.lineWidth = 7 * e; blob(hx, hy, r, w); g.stroke();
      g.globalAlpha = 0.45; g.lineWidth = 2.5; blob(hx, hy, Math.max(0, r - 24 * e), w * 1.6); g.stroke(); g.globalAlpha = 1;
    }
  };
  let last = 0;
  const loop = (ms: number) => { if (dead) return; raf = requestAnimationFrame(loop); step(Math.min(0.04, last ? (ms - last) / 1000 : 0.016)); last = ms; };
  if (!opts?.manual) raf = requestAnimationFrame(loop);

  return {
    step,
    swim: () => new Promise((done) => {
      gsap.timeline({ onComplete: done })
        .to(S, { t: 1, duration: 3, ease: "none" }, 0)
        // la camera: addosso durante il rallentatore, via di colpo quando riparte
        .to(S, { z: z1 * 3.05, cx: 620, cy: 330, duration: 0.95, ease: "power2.inOut" }, 0.32)
        .to(S, { k: 0.5, duration: 0.95, ease: "power2.inOut" }, 0.32)
        .to(S, { z: z1 * 1.12, cx: CX, cy: CY, k: 0.46, duration: 0.62, ease: "power3.inOut" }, 1.28)
        .to(S, { land: 1, k: 1, duration: 0.8, ease: "power2.inOut" }, 2.24)
        .to(S, { cut: 1, duration: 0.7, ease: "power2.inOut" }, 2.3)
        .to(S, { trail: 0, duration: 0.45, ease: "power1.in" }, 2.6)
        .to(S, { z: z1, cx: 1000, cy: 875, duration: 0.9, ease: "power3.inOut" }, 2.24)
        // è arrivato: solo adesso gira la testa verso di te, e diventa il logo
        .to(S, { turn: 1, duration: 0.72, ease: "power2.inOut" }, 2.72)
        .to(S, { wave: 0, duration: 0.7, ease: "power2.out" }, 2.72)
        .to(S, { rip: 1, duration: 1.1, ease: "power2.out" }, 3.0)
        .to(letters, { k: 1, duration: 0.6, stagger: 0.03, ease: "power4.out" }, 3.08);
    }),
    open: (to, onReveal) => new Promise((done) => {
      home = to;
      const tl = gsap.timeline({ onComplete: done });
      tl.to(S, { hole: 1.08, duration: 1.25, ease: "power2.inOut" }, 0).add(onReveal, 0.35);
      if (to) tl.to(S, { fly: 1, duration: 1.05, ease: "power3.inOut" }, 0.2);
    }),
    dispose() { dead = true; cancelAnimationFrame(raf); gsap.killTweensOf(S); gsap.killTweensOf(letters); },
  };
}
