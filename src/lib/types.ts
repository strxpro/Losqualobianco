import type { Lang } from "./i18n";

export type BoatId = "lomac" | "c735" | "c960" | "jet";
export type SeasonId = "low" | "mid" | "high";
export type PriceRow = { pax: number; low: number; mid: number; high: number };
export type Unit = { id: string; boat: BoatId; name: string; active: boolean; note?: string };
export type TourId = "half" | "halfplus" | "corsicahalf" | "full" | "fullplus" | "corsicafull";
export type Status = "hold" | "confirmed" | "weather" | "out" | "done" | "cancelled" | "block";
export type Kind = "rental" | "tour";

export type Booking = {
  code: string;
  token: string;
  kind: Kind;
  boat: BoatId;
  unitId: string;
  tour?: TourId;
  day: string; // YYYY-MM-DD
  start: string;
  end: string;
  pax: number;
  boarding: string;
  route: string[];
  name: string;
  email: string;
  phone: string;
  lang: Lang;
  note?: string;
  total: number;
  deposit: number;
  paid: number;
  status: Status;
  altDays?: string[]; // giorni proposti dallo staff per maltempo
  createdAt: string;
  holdUntil?: string;
  demo?: boolean;
};

export type Message = { id: string; at: string; code?: string; channel: "email" | "whatsapp" | "telegram"; to: string; subject: string; body: string; state: "sent" | "simulated" | "failed" };
export type LogEntry = { at: string; who: string; text: string };

export type Settings = {
  prices: Record<BoatId, PriceRow[]>;
  tours: Record<TourId, { low: number; high: number }>;
  depositPct: number;
  bookingOpen: boolean;
  windMax: number; // nodi
  waveMax: number; // metri
  banner: Partial<Record<Lang, string>>;
  hero: Partial<Record<Lang, string>>;
};

export type DayAvail = Record<BoatId, number>;
