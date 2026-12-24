import { Booking } from "@/components/Booking";
import { Shell } from "@/components/Shell";
import { todayRome } from "@/lib/fleet";
import { dict, type Lang } from "@/lib/i18n";
import { nextSeasonDay, store } from "@/lib/server/store";

type Q = Record<string, string | string[] | undefined>;
export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<Q> }) {
  const lang = (await params).lang as Lang, q = await searchParams, d = dict(lang), one = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : undefined);
  const settings = await store().settings();
  return (
    <>
      <Shell water={false} skipLabel={d.skip} />
      <main id="main" data-zone="paper" data-dark={settings.bookingOpen || undefined}><Booking lang={lang} d={d} first={nextSeasonDay()} today={todayRome()} settings={settings} init={{ from: one("from"), code: one("code"), step: one("step"), who: one("who"), pax: one("pax"), day: one("day"), boat: one("boat"), tour: one("tour"), route: one("route") }} /></main>
    </>
  );
}
