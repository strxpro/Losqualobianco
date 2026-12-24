-- Lo Squalo Bianco · schema Supabase
-- Incolla tutto in Supabase → SQL Editor → Run. Si può rilanciare senza perdere dati.
create table if not exists lsb_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists lsb_units (
  id text primary key,
  boat text not null check (boat in ('lomac','c735','c960','jet')),
  name text not null,
  active boolean not null default true,
  note text
);
create table if not exists lsb_bookings (
  code text primary key,
  token text not null,
  unit_id text not null references lsb_units(id),
  day date not null,
  status text not null check (status in ('hold','confirmed','weather','out','done','cancelled','block')),
  hold_until timestamptz,
  data jsonb not null,
  created_at timestamptz not null default now()
);
-- la regola che evita le doppie prenotazioni vive nel database: un gommone, un giorno, un solo impegno attivo
create unique index if not exists lsb_one_boat_one_day on lsb_bookings (unit_id, day) where status <> 'cancelled';
create index if not exists lsb_bookings_day on lsb_bookings (day);
create index if not exists lsb_bookings_email on lsb_bookings ((data->>'email'));
-- chat con i clienti: una conversazione per cliente
create table if not exists lsb_threads (id text primary key, updated_at timestamptz not null default now(), data jsonb not null);
create index if not exists lsb_threads_updated on lsb_threads (updated_at desc);
create table if not exists lsb_lines (id text primary key, thread text not null, at timestamptz not null default now(), data jsonb not null);
create index if not exists lsb_lines_thread on lsb_lines (thread, at);
-- sconti, commenti con foto, iscritti alle novità, campagne, note sui clienti
create table if not exists lsb_docs (kind text not null, id text not null, at timestamptz not null default now(), data jsonb not null, primary key (kind, id));
create index if not exists lsb_docs_at on lsb_docs (kind, at desc);
create index if not exists lsb_bookings_coupon on lsb_bookings ((data->'discount'->>'code'));
-- visite: solo numeri per giorno, nessun dato sulle persone
create table if not exists lsb_stats (day date not null, k text not null, n int not null default 0, primary key (day, k));
create or replace function lsb_hit(d date, ks text[]) returns void language sql set search_path = public as $$
  insert into lsb_stats (day, k, n) select d, x, 1 from unnest(ks) x on conflict (day, k) do update set n = lsb_stats.n + 1;
$$;
revoke all on function lsb_hit(date, text[]) from public, anon, authenticated;
grant execute on function lsb_hit(date, text[]) to service_role;
create table if not exists lsb_messages (id text primary key, at timestamptz not null default now(), data jsonb not null);
create table if not exists lsb_log (id bigint generated always as identity primary key, at timestamptz not null default now(), who text not null, text text not null);
create table if not exists lsb_pending (id text primary key, at timestamptz not null default now(), data jsonb not null);

-- nessun accesso dal browser: legge e scrive solo il server con la service role
alter table lsb_settings enable row level security;
alter table lsb_units enable row level security;
alter table lsb_bookings enable row level security;
alter table lsb_threads enable row level security;
alter table lsb_lines enable row level security;
alter table lsb_docs enable row level security;
alter table lsb_stats enable row level security;
alter table lsb_messages enable row level security;
alter table lsb_log enable row level security;
alter table lsb_pending enable row level security;
