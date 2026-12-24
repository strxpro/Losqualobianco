import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { ChatDock } from "@/components/ChatDock";
import { Header } from "@/components/Header";
import { QuickBar } from "@/components/QuickBar";
import { Wave } from "@/components/Wave";
import { LogoDefs } from "@/components/Logo";
import { dict, isLang, LANGS } from "@/lib/i18n";
import { store } from "@/lib/server/store";

type P = { params: Promise<{ lang: string }> };
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#0b7f99", viewportFit: "cover" };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const d = dict(lang), base = process.env.SITE_URL;
  return { metadataBase: base ? new URL(base) : undefined, title: d.title, description: d.desc, robots: { index: false, follow: false }, icons: { icon: "/brand/icon.svg" }, alternates: { languages: Object.fromEntries(LANGS.map((l) => [l, `/${l}`])) }, openGraph: { title: d.title, description: d.desc, images: ["/foto/arcipelago.webp"], locale: lang, type: "website" } };
}
export default async function Layout({ children, params }: P & { children: React.ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = dict(lang), s = await store().settings(), banner = s.banner[lang] ?? s.banner.it;
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{sessionStorage.getItem('lsb')&&document.documentElement.classList.add('seen')}catch(e){}" }} />
      </head>
      <body className={banner ? "has-banner" : undefined}>
        <a className="skipto" href="#main">{d.tocontent}</a>
        <LogoDefs />
        {banner && <p className="banner" role="status">{banner}</p>}
        <Header lang={lang} d={d} />
        {children}
        <QuickBar lang={lang} d={d} />
        <ChatDock lang={lang} d={d} />
        <Wave />
      </body>
    </html>
  );
}
