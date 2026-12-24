import { Beach } from "@/components/Beach";
import { Fleet } from "@/components/Fleet";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { MapSection } from "@/components/MapSection";
import { Shell } from "@/components/Shell";
import { Steps } from "@/components/Steps";
import { Ways } from "@/components/Ways";
import { BOAT_IDS, fromPrice } from "@/lib/fleet";
import { dict, type Lang } from "@/lib/i18n";
import { store } from "@/lib/server/store";

/** Una domanda per schermata: cosa fate, chi guida, quale gommone, dove si va, da dove si parte, come funziona. */
export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang, d = dict(lang), s = await store().settings();
  return (
    <>
      <Shell intro skipLabel={d.skip} />
      <main id="main">
        <Hero lang={lang} d={d} from={Math.min(...BOAT_IDS.map((b) => fromPrice(s, b)))} custom={s.hero[lang]} />
        <Ways lang={lang} d={d} s={s} />
        <Fleet lang={lang} d={d} s={s} />
        <MapSection lang={lang} d={d} />
        <Beach d={d} />
        <Steps d={d} pct={s.depositPct} />
      </main>
      <Footer lang={lang} d={d} />
    </>
  );
}
