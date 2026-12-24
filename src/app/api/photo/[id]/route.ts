import { isAdmin } from "@/lib/server/auth";
import { store } from "@/lib/server/store";
import type { Review } from "@/lib/types";

/** Foto dei commenti: pubbliche solo quando il commento è pubblicato. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params, st = store(), r = await st.doc<Review>("review", id), on = r?.state === "on";
  if (!r || (!on && !(await isAdmin()))) return new Response(null, { status: 404 });
  const p = await st.doc<{ type: string; b64: string }>("photo", id);
  if (!p) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(p.b64, "base64")), { headers: { "content-type": p.type, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'", "cache-control": on ? "public, max-age=3600" : "private, no-store" } });
}
