import { LOGO_ARC, LOGO_H, LOGO_SHARK, LOGO_TEXT, LOGO_W } from "@/lib/logo";

/** Il tracciato vive una volta sola nella pagina (<LogoDefs/>) e si riusa con <use>. */
export function LogoDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <symbol id="logo" viewBox={`0 0 ${LOGO_W} ${LOGO_H}`}>
        <path fillRule="evenodd" d={LOGO_ARC + LOGO_SHARK + LOGO_TEXT} />
      </symbol>
    </svg>
  );
}
export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${LOGO_W} ${LOGO_H}`} role="img" aria-label="Lo Squalo Bianco" fill="currentColor">
      <use href="#logo" />
    </svg>
  );
}
