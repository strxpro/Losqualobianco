import type { Dict } from "@/lib/i18n";

export function Rules({ d }: { d: Dict }) {
  const tide: [number, string][] = [[100, d.ru_72], [50, d.ru_48], [0, d.ru_24]];
  return (
    <section id="regole" className="wrap rules" data-zone="paper">
      <h2 className="rv">{d.ru_h}</h2>
      <div className="ru-grid">
        <div className="rv">
          <h3>{d.ru_c}</h3>
          <ol className="tide">{tide.map(([p, t]) => <li key={p}><div style={{ "--h": `${p}%` } as React.CSSProperties}><i /><b>{p}%</b><span>{d.ru_back}</span></div><p>{t}</p></li>)}</ol>
        </div>
        <div className="rv"><h3>{d.ru_b}</h3><ul className="bring"><li>{d.ru_b1}</li><li>{d.ru_b2}</li><li>{d.ru_b3}</li></ul></div>
      </div>
    </section>
  );
}
