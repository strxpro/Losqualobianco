import "server-only";
import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { addDays, DEFAULT_SETTINGS, DEFAULT_UNITS, todayRome } from "../fleet";
import type { Booking, LogEntry, Message, Settings, Unit } from "../types";
import { demoBookings } from "./seed";

/**
 * Un solo contratto, due archivi:
 *  – Supabase, se ci sono NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (produzione)
 *  – file .data/db.json (o memoria, se il disco è in sola lettura) per la demo
 */
export class Conflict extends Error {}
export interface Store {
  kind: "supabase" | "file";
  settings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
  units(): Promise<Unit[]>;
  saveUnit(u: Unit): Promise<void>;
  bookings(from: string, to: string): Promise<Booking[]>;
  booking(code: string): Promise<Booking | null>;
  insert(b: Booking): Promise<void>;
  update(b: Booking): Promise<void>;
  messages(limit?: number): Promise<Message[]>;
  addMessage(m: Omit<Message, "id" | "at">): Promise<void>;
  log(limit?: number): Promise<LogEntry[]>;
  addLog(who: string, text: string): Promise<void>;
  setPending(id: string, data: unknown): Promise<void>;
  takePending<T>(id: string): Promise<T | null>;
}

const mergeSettings = (s: Partial<Settings> | null | undefined): Settings => ({ ...DEFAULT_SETTINGS, ...s, prices: { ...DEFAULT_SETTINGS.prices, ...s?.prices }, tours: { ...DEFAULT_SETTINGS.tours, ...s?.tours } });
export const uid = (n = 9) => randomBytes(n).toString("base64url");
const PENDING_TTL = 10 * 60_000;

/** Un blocco scaduto libera il gommone: qui lo consideriamo annullato ovunque. */
export const expired = (b: Booking) => b.status === "hold" && !!b.holdUntil && Date.parse(b.holdUntil) < Date.now();
export const live = (b: Booking) => b.status !== "cancelled" && !expired(b);

// ───────────────────────── file / memoria
type Db = { settings: Partial<Settings>; units: Unit[]; bookings: Booking[]; messages: Message[]; log: LogEntry[]; pending: Record<string, { at: number; data: unknown }> };
const G = globalThis as unknown as { __lsb?: { db: Db | null; queue: Promise<unknown> } };
G.__lsb ??= { db: null, queue: Promise.resolve() };
const mem = G.__lsb;
const FILE = path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "db.json");

async function open(): Promise<Db> {
  if (mem.db) return mem.db;
  try {
    mem.db = JSON.parse(await fs.readFile(FILE, "utf8")) as Db;
  } catch {
    mem.db = { settings: {}, units: structuredClone(DEFAULT_UNITS), bookings: process.env.DEMO_DATA === "0" ? [] : demoBookings(), messages: [], log: [], pending: {} };
  }
  mem.db.pending ??= {};
  return mem.db;
}
/** Tutte le scritture passano in coda: due richieste insieme non possono prendere lo stesso gommone. */
function write<T>(fn: (d: Db) => T): Promise<T> {
  const run = mem.queue.then(async () => {
    const d = await open();
    const out = fn(d);
    try {
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE + ".tmp", JSON.stringify(d));
      await fs.rename(FILE + ".tmp", FILE);
    } catch {
      /* disco in sola lettura (Vercel): restiamo in memoria */
    }
    return out;
  });
  mem.queue = run.catch(() => undefined);
  return run;
}
const clash = (d: Db, b: Booking) => d.bookings.some((x) => x.code !== b.code && x.unitId === b.unitId && x.day === b.day && live(x));
const fileStore: Store = {
  kind: "file",
  settings: async () => mergeSettings((await open()).settings),
  saveSettings: (s) => write((d) => void (d.settings = s)),
  units: async () => (await open()).units,
  saveUnit: (u) => write((d) => { const i = d.units.findIndex((x) => x.id === u.id); if (i < 0) d.units.push(u); else d.units[i] = u; }),
  bookings: async (a, z) => (await open()).bookings.filter((b) => b.day >= a && b.day <= z).sort((x, y) => (x.day + x.start).localeCompare(y.day + y.start)),
  booking: async (c) => (await open()).bookings.find((b) => b.code === c) ?? null,
  insert: (b) => write((d) => { if (clash(d, b)) throw new Conflict(); d.bookings.push(b); }),
  update: (b) => write((d) => { if (b.status !== "cancelled" && clash(d, b)) throw new Conflict(); const i = d.bookings.findIndex((x) => x.code === b.code); if (i >= 0) d.bookings[i] = b; }),
  messages: async (n = 60) => (await open()).messages.slice(-n).reverse(),
  addMessage: (m) => write((d) => { d.messages.push({ ...m, id: uid(), at: new Date().toISOString() }); d.messages = d.messages.slice(-400); }),
  log: async (n = 60) => (await open()).log.slice(-n).reverse(),
  addLog: (who, text) => write((d) => { d.log.push({ who, text, at: new Date().toISOString() }); d.log = d.log.slice(-400); }),
  setPending: (id, data) => write((d) => { for (const k of Object.keys(d.pending)) if (Date.now() - d.pending[k].at > PENDING_TTL) delete d.pending[k]; d.pending[id] = { at: Date.now(), data }; }),
  takePending: <T,>(id: string) => write((d) => { const p = d.pending[id]; delete d.pending[id]; return p && Date.now() - p.at < PENDING_TTL ? (p.data as T) : null; }),
};

// ───────────────────────── Supabase
function supaStore(c: SupabaseClient): Store {
  const ok = <T,>(r: { data: T; error: { message: string; code?: string } | null }): T => {
    if (r.error) { if (r.error.code === "23505") throw new Conflict(); throw new Error("supabase: " + r.error.message); }
    return r.data;
  };
  const row = (b: Booking) => ({ code: b.code, token: b.token, unit_id: b.unitId, day: b.day, status: b.status, hold_until: b.holdUntil ?? null, data: b, created_at: b.createdAt });
  const freeExpired = async (b: Booking) => { ok(await c.from("lsb_bookings").update({ status: "cancelled" }).eq("unit_id", b.unitId).eq("day", b.day).eq("status", "hold").lt("hold_until", new Date().toISOString()).neq("code", b.code)); };
  const read = (r: { data: Booking; status: string }): Booking => ({ ...r.data, status: r.status as Booking["status"] });
  return {
    kind: "supabase",
    settings: async () => mergeSettings((ok(await c.from("lsb_settings").select("data").eq("id", 1).maybeSingle()) as { data: Settings } | null)?.data),
    saveSettings: async (s) => { ok(await c.from("lsb_settings").upsert({ id: 1, data: s, updated_at: new Date().toISOString() })); },
    units: async () => {
      const u = ok(await c.from("lsb_units").select("id,boat,name,active,note").order("id")) as Unit[];
      if (u.length) return u;
      ok(await c.from("lsb_units").upsert(DEFAULT_UNITS));
      return DEFAULT_UNITS;
    },
    saveUnit: async (u) => { ok(await c.from("lsb_units").upsert(u)); },
    bookings: async (a, z) => (ok(await c.from("lsb_bookings").select("data,status").gte("day", a).lte("day", z).order("day").limit(2000)) as { data: Booking; status: string }[]).map(read),
    booking: async (code) => { const r = ok(await c.from("lsb_bookings").select("data,status").eq("code", code).maybeSingle()) as { data: Booking; status: string } | null; return r && read(r); },
    insert: async (b) => { await freeExpired(b); ok(await c.from("lsb_bookings").insert(row(b))); },
    update: async (b) => { if (b.status !== "cancelled") await freeExpired(b); ok(await c.from("lsb_bookings").update(row(b)).eq("code", b.code)); },
    messages: async (n = 60) => (ok(await c.from("lsb_messages").select("id,at,data").order("at", { ascending: false }).limit(n)) as { id: string; at: string; data: Message }[]).map((r) => ({ ...r.data, id: r.id, at: r.at })),
    addMessage: async (m) => { ok(await c.from("lsb_messages").insert({ id: uid(), data: m })); },
    log: async (n = 60) => ok(await c.from("lsb_log").select("at,who,text").order("at", { ascending: false }).limit(n)) as LogEntry[],
    addLog: async (who, text) => { ok(await c.from("lsb_log").insert({ who, text })); },
    setPending: async (id, data) => { ok(await c.from("lsb_pending").upsert({ id, data, at: new Date().toISOString() })); },
    takePending: async <T,>(id: string) => { const r = ok(await c.from("lsb_pending").delete().eq("id", id).select("data,at")) as { data: T; at: string }[]; return r[0] && Date.now() - Date.parse(r[0].at) < PENDING_TTL ? r[0].data : null; },
  };
}

let supa: Store | null = null;
export function store(): Store {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) return (supa ??= supaStore(createClient(url, key, { auth: { persistSession: false } })));
  return fileStore;
}
export const nextSeasonDay = () => { const t = todayRome(), y = +t.slice(0, 4); return t < `${y}-05-01` ? `${y}-05-01` : t > `${y}-10-15` ? `${y + 1}-05-01` : t; };
export { addDays };
