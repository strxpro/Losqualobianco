/** Il tracciato vero del logo, letto come curve: lo usano il preloader e lo squalo del menu. */
export type Sub = { p: Float32Array; x0: number; x1: number; y0: number; y1: number };   // M + cubiche, coppie x,y
export function parse(d: string): Sub[] {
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
export function trace(g: CanvasRenderingContext2D, p: Float32Array, dx = 0, dy = 0) {
  g.moveTo(p[0] + dx, p[1] + dy);
  for (let i = 2; i + 5 < p.length; i += 6) g.bezierCurveTo(p[i] + dx, p[i + 1] + dy, p[i + 2] + dx, p[i + 3] + dy, p[i + 4] + dx, p[i + 5] + dy);
  g.closePath();
}

// sagoma dello squalo: copre l'arco quando ci passa davanti
export const BODY = Float32Array.from([1264, 40, 1350, 130, 1430, 270, 1480, 420, 1555, 520, 1596, 640, 1585, 760, 1515, 870, 1400, 925, 1150, 935, 1010, 890, 910, 770, 770, 735, 700, 690, 290, 606, 285, 592, 560, 588, 850, 566, 1150, 490, 1290, 450, 1335, 380, 1352, 250, 1312, 110]);
