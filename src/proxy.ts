import { NextResponse, type NextRequest } from "next/server";
import { LANGS } from "@/lib/i18n";

/** "/" porta alla lingua del browser. */
export function proxy(req: NextRequest) {
  const want = (req.headers.get("accept-language") ?? "").split(",").map((s) => s.trim().slice(0, 2).toLowerCase());
  const lang = want.find((l) => (LANGS as readonly string[]).includes(l)) ?? "it";
  const u = req.nextUrl.clone();
  u.pathname = `/${lang}`;
  return NextResponse.redirect(u);
}
export const config = { matcher: ["/"] };
