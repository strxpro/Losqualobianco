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
  crew?: Crew[]; // amici invitati dal cliente
  refund?: { due: number; done: boolean }; // rimborso da fare a mano
};
/** Un invitato: vede giorno, ora e posto, mai prezzi o contatti. */
export type Crew = { id: string; name: string; token: string; state: "invited" | "in" | "out" };

/** Una conversazione per cliente (email verificata, prenotazione o visitatore anonimo). */
export type Thread = { id: string; email?: string; name?: string; code?: string; lang: Lang; mode: "ai" | "staff"; staffUnread: number; guestUnread: number; createdAt: string; updatedAt: string; last: string; lastFrom: ChatLine["from"] };
export type ChatCard =
  | { type: "book"; href: string; title: string; sub?: string }
  | { type: "link"; href: string; title: string }
  | { type: "trip"; code: string; href: string; title: string; sub: string }
  | { type: "confirm"; id: string; title: string }
  | { type: "login" }
  | { type: "human" };
export type ChatLine = { id: string; thread: string; at: string; from: "guest" | "ai" | "staff" | "system"; text: string; cards?: ChatCard[] };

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
