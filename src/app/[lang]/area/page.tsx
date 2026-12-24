import type { Metadata } from "next";
import { Area } from "@/components/Area";
import { Shell } from "@/components/Shell";
import { dict, type Lang } from "@/lib/i18n";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang, d = dict(lang);
  return <><Shell water={false} skipLabel={d.skip} /><main id="main" data-zone="paper" data-dark><Area lang={lang} d={d} /></main></>;
}
