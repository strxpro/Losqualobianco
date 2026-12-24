import gsap from "gsap";
import { LOGO_ARC, LOGO_H, LOGO_SHARK, LOGO_TEXT, LOGO_W } from "@/lib/logo";

/**
 * Preloader: lo squalo del logo (proprio quel tracciato, piegato lungo una circonferenza) fa un giro,
 * la sua scia diventa l'arco del logo, lui si ferma al suo posto e arrivano le lettere.
 * Poi il cerchio si apre sul mare e il logo vola nella testata.
 * Tutto vettoriale su canvas 2D: parte subito, è nitido ovunque e non dipende da WebGL.
 */
const TAU = Math.PI * 2;
const CX = 1130, CY = 880, R = 870;          // la circonferenza dell'arco del logo
const HX = 950, HY = 600;                    // il centro dello squalo, a riposo
// sagoma dello squalo: copre l'arco quando ci passa davanti
const BODY = Float32Array.from([1264, 40, 1350, 130, 1430, 270, 1480, 420, 1555, 520, 1596, 640, 1585, 760, 1515, 870, 1400, 925, 1150, 935, 1010, 890, 910, 770, 770, 735, 700, 690, 290, 606, 285, 592, 560, 588, 850, 566, 1150, 490, 1290, 450, 1335, 380, 1352, 250, 1312, 110]);
const BLU = "#1d4a80", PAPER = "#f3f6f8";

type Sub = { p: Float32Array; x0: number; x1: number; y0: number; y1: number };   // M + cubiche, coppie x,y
function parse(d: string): Sub[] {
  return d.split(/(?=M)/).filter((s) => s.trim()).map((s) => {
    const out: number[] = [];
    let x = 0, y = 0;
    for (const [, c, a] of s.matchAll(/([MCLZ])([^MCLZ]*)/g)) {
      const n = (a.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      if (c === "M") { [x, y] = n; out.push(x, y); }
      else if (c === "C") for (let i = 0; i + 5 < n.length; i += 6) { out.push(...n.slice(i, i + 6)); x = n[i + 4]; y = n[i + 5]; }
      else if (c === "L") for (let i = 0; i + 1 < n.length; i += 2) { const X = n[i], Y = n[i + 1]; out.push(x + (X - x) / 3, y + (Y - y) / 3, x + ((X - x) * 2) / 3, y + ((Y - y) * 2) / 3, X, Y); x = X; y = Y; }
    }
    const p = Float32Array.from(out);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    return { p, x0, x1, y0, y1 };
  });
}
function trace(g: CanvasRenderingContext2D, p: Float32Array, dx = 0, dy = 0) {
  g.moveTo(p[0] + dx, p[1] + dy);
  for (let i = 2; i + 5 < p.length; i += 6) g.bezierCurveTo(p[i] + dx, p[i + 1] + dy, p[i + 2] + dx, p[i + 3] + dy, p[i + 4] + dx, p[i + 5] + dy);
  g.closePath();
}

export type Intro = { step(dt: number): void; swim(): Promise<void>; open(to: DOMRect | null, onReveal: () => void): Promise<void>; dispose(): void };

export function createIntro(canvas: HTMLCanvasElement, opts?: { manual?: boolean }): Intro {
  const g = canvas.getContext("2d")!;
  const W = window.innerWidth, H = canvas.clientHeight || window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);

  const shark = parse(LOGO_SHARK), arc = parse(LOGO_ARC), warped = shark.map((s) => new Float32Array(s.p.length));
  // lettere: i buchi (O, A, R…) viaggiano con la loro lettera
  const subs = parse(LOGO_TEXT), inside = (a: Sub, b: Sub) => a !== b && a.x0 >= b.x0 && a.x1 <= b.x1 && a.y0 >= b.y0 && a.y1 <= b.y1;
  const letters = subs.filter((s) => !subs.some((o) => inside(s, o))).map((s) => ({ s, parts: [s, ...subs.filter((o) => inside(o, s))], row: s.y0 < 1050 ? 0 : s.y0 < 1450 ? 1 : 2, k: 0 }));
  letters.sort((a, b) => a.row - b.row || a.s.x0 - b.s.x0);
  const ROW = [[805, 1020], [1085, 1425], [1495, 1765]];

  const lw = Math.min(W * 0.62, H * 0.5, 400), z1 = lw / LOGO_W;
  const S = {
    arc: 0,           // giri percorsi dal centro dello squalo (0 = lato sinistro del cerchio)
    k: 0.5,           // scala dello squalo in viaggio
    land: 0,          // 0 in viaggio, 1 al suo posto nel logo
    wave: 1,          // quanto si muove il corpo
    speed: 9,
    trail: 1,         // opacità della scia
    cut: 0,           // la parte bassa del cerchio si ritira e resta l'arco
    z: z1 * 1.28, cx: CX, cy: CY,
    rip: 0, hole: 0, fly: 0,
  };
  // parte appena sotto il bordo dello schermo
  S.arc = -Math.min(1.1, (H / 2 / S.z + 330) / R / TAU);
  const body = new Float32Array(BODY.length);
  let ph = 0, time = 0, raf = 0, dead = false, home: DOMRect | null = null;

  /** Porta un punto del logo sullo squalo in movimento. */
  const warp = (x: number, y: number, o: Float32Array, i: number, a0: number) => {
    const tail = Math.min(1, Math.max(0, (1250 - x) / 1250)), t = tail * tail;
    const wv = (Math.sin(ph - tail * 2.5) * 150 * t + Math.sin(ph + 0.6) * 12 * (1 - tail)) * S.wave;
    const s = (x - HX) * S.k, n = (y - HY + wv) * S.k, q = a0 * R + s;
    let px: number, py: number;
    if (q < 0) { px = CX - R + n; py = CY - q; }               // arriva dal basso, in verticale
    else { const a = Math.PI + q / R, r = R - n; px = CX + Math.cos(a) * r; py = CY + Math.sin(a) * r; }
    const m = S.land;
    o[i] = px + (x - px) * m;
    o[i + 1] = py + (y + wv - py) * m;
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
          g.globalAlpha = 0.2 * S.trail * Math.min(1, (i + 1) / 10) * Math.min(1, (N - i) / 4 + 0.2);
          g.lineWidth = 16;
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
    if (S.fly < 0.001 || S.land < 1) { const a0 = S.arc * TAU; shark.forEach((s, j) => { const o = warped[j]; for (let i = 0; i < s.p.length; i += 2) warp(s.p[i], s.p[i + 1], o, i, a0); }); }
    if (col === BLU && S.land < 1) {
      for (let i = 0; i < BODY.length; i += 2) warp(BODY[i], BODY[i + 1], body, i, S.arc * TAU);
      g.fillStyle = PAPER;
      g.beginPath(); for (let i = 0; i < body.length; i += 2) g.lineTo(body[i], body[i + 1]); g.closePath(); g.fill();
      g.fillStyle = col;
    }
    g.beginPath();
    for (const p of warped) trace(g, p);
    g.fill("evenodd");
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
    ph += dt * S.speed;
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
        // un quarto per arrivare in cima, poi il giro completo
        .to(S, { arc: 1.27, duration: 2.3, ease: "sine.inOut" }, 0)
        .to(S, { speed: 12, duration: 0.8 }, 0.2)
        .to(S, { land: 1, k: 1, duration: 0.85, ease: "power2.inOut" }, 1.62)
        .to(S, { cut: 1, duration: 0.75, ease: "power2.inOut" }, 1.7)
        .to(S, { trail: 0, duration: 0.5, ease: "power1.in" }, 2.05)
        .to(S, { z: z1, cx: 1000, cy: 875, duration: 0.95, ease: "power3.inOut" }, 1.62)
        .to(S, { wave: 0, duration: 0.75, ease: "power2.out" }, 2.15)
        .to(S, { rip: 1, duration: 1.1, ease: "power2.out" }, 2.3)
        .to(letters, { k: 1, duration: 0.62, stagger: 0.034, ease: "power4.out" }, 2.3);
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
