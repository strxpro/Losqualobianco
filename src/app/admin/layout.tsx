import type { Metadata, Viewport } from "next";
import "../globals.css";
import "./admin.css";
import { LogoDefs } from "@/components/Logo";

export const metadata: Metadata = { title: "Pannello · Lo Squalo Bianco", robots: { index: false, follow: false }, icons: { icon: "/brand/icon.svg" } };
export const viewport: Viewport = { themeColor: "#1d4a80" };
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="it"><body className="adm"><LogoDefs />{children}</body></html>;
}
