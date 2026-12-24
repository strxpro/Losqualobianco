"use client";
/** Una riga al contatore delle visite. Nessun cookie: "prima visita" vale solo finché la scheda resta aperta. */
export function hit(x: { p?: string; s?: "start" | "day" | "data" }) {
  let v = false;
  try { if (x.p && !sessionStorage.getItem("lsb:v")) { sessionStorage.setItem("lsb:v", "1"); v = true; } } catch { v = false; }
  let r = ""; try { const h = document.referrer ? new URL(document.referrer).hostname : ""; r = h === location.hostname ? "" : h; } catch { /* referrer illeggibile */ }
  void fetch("/api/hit", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ ...x, ...(v ? { v, r, l: document.documentElement.lang, m: matchMedia("(pointer: coarse)").matches } : {}) }) }).catch(() => undefined);
}
