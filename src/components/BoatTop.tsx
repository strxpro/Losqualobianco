import type { BoatId } from "@/lib/types";
import { BOATS } from "@/lib/fleet";

/** Vista dall'alto in scala: 1 unità = 1 cm. Prua in alto. I posti si riempiono con le persone. */
const SEATS: Record<BoatId, [number, number][]> = {
  // x dal centro, y dalla prua (cm)
  lomac: [[-32, 330], [32, 330], [-52, 438], [0, 438], [52, 438], [0, 118], [-36, 178], [36, 178]],
  c735: [[-34, 392], [34, 392], [-62, 540], [0, 540], [62, 540], [0, 130], [-44, 205], [44, 205]],
  c960: [[-38, 505], [38, 505], [-78, 735], [-26, 735], [26, 735], [78, 735], [0, 150], [-52, 235], [52, 235], [-52, 325], [52, 325], [0, 280]],
  jet: [[0, 168], [0, 212], [0, 254]],
};
const r = (n: number) => Math.round(n * 10) / 10;

function hull(W: number, L: number, inset: number, bow: number) {
  const w = W / 2 - inset, top = inset * 1.25, b = bow, y1 = L - 30;
  return `M${r(-w)} ${r(y1)}V${r(b + 40)}C${r(-w)} ${r(b * 0.45 + top * 0.6)} ${r(-w * 0.52)} ${r(top)} 0 ${r(top)}C${r(w * 0.52)} ${r(top)} ${r(w)} ${r(b * 0.45 + top * 0.6)} ${r(w)} ${r(b + 40)}V${r(y1)}`;
}

export function BoatTop({ id, pax, className }: { id: BoatId; pax: number; className?: string }) {
  const b = BOATS[id], L = b.len * 100, W = b.beam * 100, seats = SEATS[id];
  const vb = `${-W / 2 - 14} -8 ${W + 28} ${L + (id === "jet" ? 16 : 62)}`;
  const dots = seats.map(([x, y], i) => (
    <g key={i} className={i < pax ? "seat on" : "seat"} style={{ transitionDelay: `${i * 28}ms` }}>
      <circle cx={x} cy={y} r={id === "jet" ? 17 : 21} />
      {i < pax && <path d={`M${x - 26} ${y + 15}q26 -20 52 0`} className="shoulders" />}
    </g>
  ));
  if (id === "jet")
    return (
      <svg viewBox={vb} className={className} aria-hidden="true">
        <path className="tube" d="M0 2C34 14 58 78 60 150V300Q60 328 34 330H-34Q-60 328 -60 300V150C-58 78 -34 14 0 2Z" />
        <path className="deck" d="M0 24C20 34 34 84 36 140L30 178H-30L-36 140C-34 84 -20 34 0 24Z" />
        <path className="line" d="M-46 132Q0 108 46 132M-60 186V296M60 186V296" />
        <rect className="pad" x="-23" y="146" width="46" height="136" rx="20" />
        {dots}
      </svg>
    );
  const t = id === "lomac" ? 44 : id === "c735" ? 50 : 56, bow = L * 0.2;
  const cy = id === "lomac" ? 262 : id === "c735" ? 318 : 425, cw = id === "c960" ? 92 : 74, aft = seats[2][1], bw = W - t * 2 - 26;
  return (
    <svg viewBox={vb} className={className} aria-hidden="true">
      {/* tubolari */}
      <path className="tube" d={`${hull(W, L, 0, bow)}Q${W / 2} ${L} ${W / 2 - t * 0.55} ${L + 8}Q${W / 2 - t} ${L} ${W / 2 - t} ${L - 40}H${-W / 2 + t}Q${-W / 2 + t} ${L} ${-W / 2 + t * 0.55} ${L + 8}Q${-W / 2} ${L} ${-W / 2} ${L - 30}Z`} />
      <path className="stripe" d={hull(W, L, 9, bow)} />
      {/* pozzetto */}
      <path className="deck" d={`${hull(W, L - 12, t, bow + 12)}Z`} />
      {/* prendisole di prua */}
      <path className="pad" d={`${hull(W, L * 0.4, t + 13, bow + 20)}Z`} />
      <path className="line" d={`M${-(W / 2 - t - 13)} ${L * 0.27}H${W / 2 - t - 13}M0 ${t * 1.6}V${L * 0.27}`} />
      {/* consolle e parabrezza */}
      <rect className="console" x={-cw / 2} y={cy} width={cw} height={id === "c960" ? 62 : 46} rx="12" />
      <path className="glass" d={`M${-cw / 2 - 2} ${cy + 10}Q0 ${cy - 24} ${cw / 2 + 2} ${cy + 10}`} />
      {/* panca di guida e divano di poppa */}
      <rect className="pad" x={-(seats[1][0] + 28)} y={seats[0][1] - 25} width={(seats[1][0] + 28) * 2} height="50" rx="14" />
      <rect className="pad" x={-bw / 2} y={aft - 28} width={bw} height="58" rx="16" />
      {id === "c960" && (
        <>
          <rect className="pad" x={-bw / 2} y={aft - 118} width="34" height="92" rx="12" />
          <rect className="tavolo" x="-28" y={aft - 104} width="72" height="52" rx="8" />
        </>
      )}
      {/* rollbar e motore */}
      <path className="roll" d={`M${-W / 2 + t * 0.6} ${aft + 46}Q0 ${aft + 26} ${W / 2 - t * 0.6} ${aft + 46}`} />
      <rect className="engine" x={-(id === "lomac" ? 19 : 27)} y={L - 34} width={id === "lomac" ? 38 : 54} height={id === "lomac" ? 62 : 82} rx="15" />
      {dots}
    </svg>
  );
}
