# Lo Squalo Bianco · demo

Strona i system rezerwacji dla wypożyczalni gommoni w Conca Verde (Santa Teresa di Gallura).
Next.js 16, React 19, Three.js, GSAP, Lenis. Projekt demonstracyjny: `noindex`, zaliczka jest symulowana.

## Start

```bash
npm install
npm run dev        # http://localhost:3000, panel: /admin (hasło lokalnie: demo)
npm run build && npm start
npm test           # ceny z cennika 2026, sezony, komplet tłumaczeń
```

Bez żadnych kluczy działa wszystko oprócz prawdziwej wysyłki: maile i Telegram zapisują się w panelu jako „simulato”.

## Na serwer

1. Vercel: zaimportuj repo. Własny serwer: `npm run build && npm start`, dane w `.data/db.json` (albo `DATA_DIR`).
2. Ustaw `ADMIN_PASSWORD`. Bez niej panel na produkcji jest zamknięty.
3. Na Vercelu podłącz Supabase (`supabase/schema.sql` → SQL Editor). Bez bazy serverless gubi rezerwacje między instancjami.
4. Reszta zmiennych: `.env.example`. Nazwy jak w Spabi2.

## Telegram + Groq

1. Wpisz `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_ADMIN_CHAT_IDS`, `GROQ_API_KEY`.
2. Panel → Assistente → „Collega il bot a questo sito”.
3. Pisz lub nagrywaj głosówki, też po polsku. Każda zmiana czeka na przycisk „Conferma”.

Bot i panel używają tej samej listy akcji: `src/lib/bot/tools.ts`.

## Gdzie co jest

| | |
|---|---|
| `src/gl/intro.ts` | intro: rekin z logo robi kółko i siada na swoim miejscu |
| `src/gl/shark.ts` | model 3D rekina: jego cień pływa pod wodą w hero (komputer) |
| `src/gl/sea.ts` | tło: morze, linia brzegu, morf między zdjęciami |
| `src/components/Tx.tsx` | tytuły, w których litery wchodzą jak na fali |
| `src/components/Booking.tsx` | rezerwacja: jedno pytanie na ekran |
| `src/gl/map.ts` | mapa 3D i trasy omijające ląd |
| `src/lib/fleet.ts` | flota, cennik, sezony |
| `src/lib/i18n.ts` | it, en, de, fr, es, pl |
| `src/lib/server/` | rezerwacje, wiadomości, pogoda, logowanie |
| `assets-src/squalo.glb` | model rekina do otwarcia w Blenderze |

## Do potwierdzenia z klientem

- podział 12 gommoni na modele (w demo 8 + 2 + 2) i liczba skuterów (2)
- zaliczka 30%
- Capelli 7.35: cennik mówi 8 osób, strona 10. Demo trzyma się cennika
- ceny Exclusive Tour pochodzą z listy 2025
- godziny: noleggio 9:00–17:00 z cennika, obecny widget pokazuje 18:00

## Prawa

Zdjęcia i logo należą do Lo Squalo Bianco: przed publikacją potrzebna zgoda. Linia brzegowa © OpenStreetMap contributors (ODbL), wysokości: Terrain Tiles. Pogoda: Open-Meteo, przy użyciu komercyjnym wymaga płatnego planu.
