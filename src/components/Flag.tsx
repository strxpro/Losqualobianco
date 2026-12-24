import type { Lang } from "@/lib/i18n";

/** Bandierine disegnate, tonde. L'inglese usa quella britannica. */
const S: Record<Lang, React.ReactNode> = {
  it: <><path fill="#fff" d="M0 0h30v30H0z" /><path fill="#138d4a" d="M0 0h10v30H0z" /><path fill="#ce2b37" d="M20 0h10v30H20z" /></>,
  en: <><path fill="#1f3f8c" d="M0 0h30v30H0z" /><path stroke="#fff" strokeWidth="6" d="M0 0l30 30M30 0L0 30" /><path stroke="#d3202f" strokeWidth="2.2" d="M0 0l30 30M30 0L0 30" /><path stroke="#fff" strokeWidth="9" d="M15 0v30M0 15h30" /><path stroke="#d3202f" strokeWidth="5" d="M15 0v30M0 15h30" /></>,
  de: <><path fill="#1c1c1c" d="M0 0h30v10H0z" /><path fill="#dd1f26" d="M0 10h30v10H0z" /><path fill="#ffce00" d="M0 20h30v10H0z" /></>,
  fr: <><path fill="#fff" d="M0 0h30v30H0z" /><path fill="#24469c" d="M0 0h10v30H0z" /><path fill="#e1303c" d="M20 0h10v30H20z" /></>,
  es: <><path fill="#c8202c" d="M0 0h30v30H0z" /><path fill="#ffc72c" d="M0 7.5h30v15H0z" /></>,
  pl: <><path fill="#fff" d="M0 0h30v15H0z" /><path fill="#dc2440" d="M0 15h30v15H0z" /></>,
};
export const Flag = ({ l }: { l: Lang }) => <svg className="flag" viewBox="0 0 30 30" aria-hidden="true">{S[l]}</svg>;
