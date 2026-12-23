import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Shell } from "@/components/Shell";
import { Trip } from "@/components/Trip";
import { dict, type Lang } from "@/lib/i18n";
import { expired, guest } from "@/lib/server/service";

export const metadata: Metadata = { referrer: "no-referrer" };
export default async function Page({ params, searchParams }: { params: Promise<{ lang: string; code: string }>; searchParams: Promise<{ t?: string }> }) {
  const { lang, code } = await params, { t } = await searchParams, d = dict(lang as Lang);
  const b = await guest(code, String(t ?? ""));
  if (!b) notFound();
  const { token, unitId: _u, ...pub } = b;
  return (
    <>
      <Shell skipLabel={d.skip} />
      <main id="main" data-zone="paper"><Trip lang={lang as Lang} d={d} b={pub} token={token} expired={expired(b)} /></main>
      <Footer lang={lang as Lang} d={d} />
    </>
  );
}
