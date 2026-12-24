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
  way?: PayWay; // come ha scelto di pagare
  list?: number; // prezzo di listino, se c'è uno sconto
  discount?: { code: string; off: number };
  card?: { brand: string; last4: string; at: string; sim: true }; // carta di garanzia verificata: mai il numero
  payments?: Payment[];
  asked?: string; // quando gli abbiamo chiesto un commento
  reviewed?: boolean;
};
export type PayWay = "online" | "cash";
export type Method = "online" | "cash" | "pos" | "transfer";
export type Payment = { id: string; at: string; kind: "deposit" | "balance" | "refund"; method: Method; amount: number; sim?: boolean };

/** Codice sconto. Gli usi si contano sulle prenotazioni vive: se una si annulla, l'uso torna libero. */
export type Coupon = {
  code: string; kind: "pct" | "eur"; value: number; active: boolean; note?: string; createdAt: string;
  until?: string; // ultimo giorno in cui si può usare
  tripFrom?: string; tripTo?: string; // uscite per cui vale
  max?: number; // quanti usi in tutto
  once?: boolean; // una volta per cliente
  minPax?: number; maxPax?: number;
  boats?: BoatId[];
};
export type Review = { id: string; at: string; name: string; stars: number; text: string; lang: Lang; photo?: string; code?: string; state: "new" | "on" | "off"; reply?: string };
export type Subscriber = { email: string; lang: Lang; at: string; state: "wait" | "on" | "off"; token: string };
export type Campaign = { id: string; at: string; kind: "sun" | "news"; subject: string; sent: number; coupon?: string; days?: string[] };
export type Hits = { day: string; k: string; n: number }[];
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
  cashOk: boolean; // si può scegliere "contanti sul molo"
  windMax: number; // nodi
  waveMax: number; // metri
  banner: Partial<Record<Lang, string>>;
  hero: Partial<Record<Lang, string>>;
};

export type DayAvail = Record<BoatId, number>;
