import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { CrewTrip, Trip } from "@/components/Trip";
import { dict, type Lang } from "@/lib/i18n";
import { canCancel, canMove, crewOf, expired, guest, refundOf } from "@/lib/server/service";
import { guestEmail } from "@/lib/server/session";
import { store } from "@/lib/server/store";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false, follow: false } };
export default async function Page({ params, searchParams }: { params: Promise<{ lang: string; code: string }>; searchParams: Promise<{ t?: string; g?: string }> }) {
  const { code, ...p } = await params, lang = p.lang as Lang, { t, g } = await searchParams, d = dict(lang), email = await guestEmail();
  const wrap = (x: React.ReactNode) => <><Shell water={false} skipLabel={d.skip} /><main id="main" data-zone="paper" data-dark>{x}</main></>;
  if (g) {
    const c = await crewOf(code, String(g));
    if (!c) notFound();
    // all'invitato arriva solo l'indispensabile
    const { kind, boat, tour, day, start, end, pax, boarding, route, name, status } = c.b;
    return wrap(<CrewTrip lang={lang} d={d} g={g} me={{ name: c.me.name, state: c.me.state }} b={{ code: c.b.code, kind, boat, tour, day, start, end, pax, boarding, route, name: name.split(" ")[0], status, lang, total: 0, deposit: 0, paid: 0, createdAt: "" }} />);
  }
  let b = await guest(code, String(t ?? ""));
  if (!b && email) { const k = await store().booking(code.toUpperCase()); if (k?.email === email && k.status !== "block") b = k; }
  if (!b) notFound();
  const { token, unitId: _u, payments: _p, ...pub } = b;
  return wrap(<Trip lang={lang} d={d} b={pub} token={token} expired={expired(b)} logged={email === b.email} can={{ cancel: canCancel(b), move: canMove(b), back: refundOf(b), cash: (await store().settings()).cashOk }} />);
}
