import { LOGO_SHARK } from "@/lib/logo";
import { parse, trace } from "./vector";

/** Lo squalo del logo che nuota nel menu: insegue la voce che stai toccando. */
export type Swimmer = { to(x: number, y: number): void; from(x: number, y: number): void; stop(): void };
export function createSwimmer(canvas: HTMLCanvasElement, size: number, color = "#fff"): Swimmer {
  const g = canvas.getContext("2d")!, dpr = Math.min(devicePixelRatio || 1, 2), subs = parse(LOGO_SHARK), out = subs.map((s) => new Float32Array(s.p.length));
  let W = 0, H = 0, raf = 0, last = 0, ph = 0, x = -size, y = 0, tx = 0, ty = 0, vx = 0, vy = 0, tilt = 0;
  const fit = () => { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; };
  fit();
  const ro = new ResizeObserver(fit); ro.observe(canvas);
  const k = size / 1900;
  const step = (ms: number) => {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.033, last ? (ms - last) / 1000 : 0.016); last = ms;
    // molla morbida: parte piano, arriva senza rimbalzi
    vx += ((tx - x) * 26 - vx * 8.6) * dt; vy += ((ty - y) * 30 - vy * 8.8) * dt;
    x += vx * dt; y += vy * dt;
    const sp = Math.hypot(vx, vy);
    ph += dt * (4.2 + Math.min(16, sp * 0.03));
    tilt += (Math.atan2(vy, Math.max(160, Math.abs(vx) + 160)) - tilt) * Math.min(1, dt * 9);
    const amp = 0.55 + Math.min(0.7, sp * 0.0016), c = Math.cos(tilt), s = Math.sin(tilt);
    subs.forEach((q, j) => {
      const o = out[j], p = q.p;
      for (let i = 0; i < p.length; i += 2) {
        const t = Math.min(1, Math.max(0, (1250 - p[i]) / 1250)), w = (Math.sin(ph - t * 2.5) * 130 * t * t + Math.sin(ph + 0.6) * 10 * (1 - t)) * amp;
        const a = (p[i] - 950) * k, b = (p[i + 1] - 600 + w) * k;
        o[i] = x + a * c - b * s; o[i + 1] = y + a * s + b * c;
      }
    });
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = color;
    g.beginPath(); for (const o of out) trace(g, o); g.fill("evenodd");
  };
  raf = requestAnimationFrame(step);
  return { to: (a, b) => { tx = a; ty = b; }, from: (a, b) => { x = a; y = b; vx = vy = 0; }, stop: () => { cancelAnimationFrame(raf); ro.disconnect(); } };
}
