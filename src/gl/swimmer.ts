import { bend, createShark, NOSE, W } from "./squalo";

/**
 * Lo squalo del menu e delle onde. Il disegno sta in una tela piccola che si sposta con una trasformazione:
 * lo schermo intero non si ridisegna mai. Mentre nuota guarda avanti; quando si ferma gira la testa verso di te, come nel logo.
 */
export type Swimmer = { to(x: number, y: number): void; from(x: number, y: number): void; stop(): void };
export function createSwimmer(canvas: HTMLCanvasElement, size: number, opt: { color?: string; look?: boolean } = {}): Swimmer {
  const g = canvas.getContext("2d")!, dpr = Math.min(devicePixelRatio || 1, 2), k = size / NOSE, shark = createShark(), w = size * 1.12, h = size * 0.82;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  let raf = 0, last = 0, ph = 0, x = -size, y = 0, tx = 0, ty = 0, vx = 0, vy = 0, tilt = 0, turn = 0, amp = 1;
  const place = (px: number, py: number, o: Float32Array, i: number) => { bend(px, py, ph, amp); o[i] = W[0]; o[i + 1] = W[1]; };
  const step = (ms: number) => {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.033, last ? (ms - last) / 1000 : 0.016); last = ms;
    // molla critica: parte subito, arriva senza rimbalzi
    vx += ((tx - x) * 60 - vx * 15) * dt; vy += ((ty - y) * 60 - vy * 15) * dt;
    x += vx * dt; y += vy * dt;
    const sp = Math.hypot(vx, vy), still = opt.look && sp < 26 && Math.abs(tx - x) + Math.abs(ty - y) < 14;
    ph += dt * (3.4 + Math.min(17, sp * 0.03));
    turn += ((still ? 1 : 0) - turn) * Math.min(1, dt * (still ? 4.2 : 13));
    amp += ((still ? 0.32 : 0.75 + Math.min(0.5, sp * 0.0008)) - amp) * Math.min(1, dt * 6);
    tilt += (Math.atan2(vy, Math.max(220, Math.abs(vx) + 220)) - tilt) * Math.min(1, dt * 11);
    canvas.style.transform = `translate3d(${(x - w / 2).toFixed(2)}px, ${(y - h / 2).toFixed(2)}px, 0) rotate(${tilt.toFixed(4)}rad)`;
    shark.pose(turn, place);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (w - size) / 2, dpr * (h / 2 - 590 * k));
    g.fillStyle = opt.color ?? "#fff";
    shark.fill(g, turn);
  };
  raf = requestAnimationFrame(step);
  return { to: (a, b) => { tx = a; ty = b; }, from: (a, b) => { x = a; y = b; vx = vy = 0; turn = 0; }, stop: () => cancelAnimationFrame(raf) };
}
