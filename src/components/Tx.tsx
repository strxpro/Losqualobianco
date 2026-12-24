/** Titolo animato: le lettere salgono una dopo l'altra come su un'onda. Per i lettori di schermo resta una frase sola. */
export function Tx({ text, lines, as: Tag = "h2", now = false, className = "" }: { text: string; lines?: string[]; as?: "h1" | "h2" | "p"; now?: boolean; className?: string }) {
  let n = 0;
  const words = (t: string) => t.split(" ").map((w, i) => (
    <span key={i}>{i > 0 && " "}<span className="tw">{[...w].map((c, k) => <span key={k} className="tc" style={{ "--i": n++ } as React.CSSProperties}>{c}</span>)}</span></span>
  ));
  return (
    <Tag className={`tx ${now ? "in" : ""} ${className}`}>
      <span className="sr">{text}</span>
      <span aria-hidden="true">{lines ? lines.map((l) => <span key={l} className="tl">{words(l)}</span>) : words(text)}</span>
    </Tag>
  );
}

/** Divide una frase in due righe il più possibile uguali (tre se è lunga). */
export function split(t: string): string[] {
  const w = t.trim().split(/\s+/), max = (a: string[]) => Math.max(...a.map((x) => x.length));
  if (w.length < 2) return [t];
  let best = [t];
  for (let i = 1; i < w.length; i++) {
    const two = [w.slice(0, i).join(" "), w.slice(i).join(" ")];
    if (best.length === 1 || max(two) < max(best)) best = two;
    if (t.length > 34) for (let j = i + 1; j < w.length; j++) { const three = [w.slice(0, i).join(" "), w.slice(i, j).join(" "), w.slice(j).join(" ")]; if (max(three) < max(best)) best = three; }
  }
  return best;
}
