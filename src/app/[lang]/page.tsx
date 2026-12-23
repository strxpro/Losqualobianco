import { Beach } from "@/components/Beach";
import { Fleet } from "@/components/Fleet";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { MapSection } from "@/components/MapSection";
import { Rules } from "@/components/Rules";
import { Shell } from "@/components/Shell";
import { Tours } from "@/components/Tours";
import { Weather } from "@/components/Weather";
import { dict, type Lang } from "@/lib/i18n";
import { nextSeasonDay, store } from "@/lib/server/store";

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang, d = dict(lang), s = await store().settings();
  return (
    <>
      <Shell intro skipLabel={d.skip} />
      <main id="main">
        <Hero lang={lang} d={d} first={nextSeasonDay()} custom={s.hero[lang]} />
        <Fleet lang={lang} d={d} prices={s.prices} />
        <MapSection lang={lang} d={d} />
        <Tours lang={lang} d={d} tours={s.tours} />
        <Beach d={d} />
        <Weather lang={lang} d={d} />
        <Rules d={d} />
      </main>
      <Footer lang={lang} d={d} />
    </>
  );
}
