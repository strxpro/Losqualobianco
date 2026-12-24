# Lo Squalo Bianco · demo

Strona i system rezerwacji dla wypożyczalni gommoni w Conca Verde (Santa Teresa di Gallura).
Next.js 16, React 19, Three.js, GSAP, Lenis. Projekt demonstracyjny: `noindex`, zaliczka jest symulowana.

## Start

```bash
npm install
npm run dev        # http://localhost:3000, panel: /admin (hasło lokalnie: demo)
npm run build && npm start
npm test           # ceny, sezony, zwroty, kody rabatowe, rozpoznawanie dat, komplet tłumaczeń
```

Karta przy gotówce jest tylko narysowana: strona nigdzie nie przyjmuje numeru karty. Na prawdziwej stronie w tym miejscu wchodzi formularz banku (Stripe SetupIntent dla karty, PaymentIntent dla zaliczki), w `src/lib/server/service.ts` podmienia się `verifyCard` i `payDeposit`.

Bez żadnych kluczy działa wszystko oprócz prawdziwej wysyłki: maile i Telegram zapisują się w panelu jako „simulato”.

## Co jest w środku

- **Rezerwacja** `/pl/prenota`: pięć kroków, zdjęcia klienta, cena na bieżąco, blokada łodzi na 15 minut. Na końcu kod rabatowy i wybór: zaliczka online albo gotówka na pomoście z kartą na potwierdzenie (obie symulowane).
- **Strona główna**: morze w sześciu miejscach odbioru łodzi (woda, fala, wiatr, powietrze, 7 dni, najspokojniejszy dzień), komentarze gości ze zdjęciem, zapis na nowości z potwierdzeniem w e-mailu.
- **Strefa gościa** `/pl/area`: logowanie kodem z e-maila, bez hasła. Rezerwacje, zmiana dnia, rezygnacja z wyliczonym zwrotem, wiadomości, zaproszenia dla znajomych (każdy dostaje własny link i nie widzi cen).
- **Czat** (płetwa na każdej stronie): asystent podaje ceny i wolne łodzie, pokazuje rezerwacje po potwierdzeniu e-maila, a zmianę lub anulowanie robi dopiero po kliknięciu. Jedno kliknięcie przekazuje rozmowę ludziom.
- **Panel** `/admin`: Home (wpływy, wizyty, rezerwacje, zapełnienie, lista zadań, dzisiejsze rejsy), Messaggi, Flotta (14 dni albo miesiąc, rezerwacja telefoniczna, postój łodzi), Altro: Pagamenti, Clienti, Statistiche, Sconti, Commenti, Novità, ustawienia. Żółta płetwa otwiera asystenta załogi.
- **Kody rabatowe**: procent albo kwota, limit użyć, raz na klienta, liczba osób, ważność, dni rejsu, wybrane łodzie. Link `/pl/prenota?code=KOD` wpisuje kod sam.
- **Komentarze**: po powrocie łodzi gość dostaje e-mail z prośbą, komentarz pokazuje się dopiero po akceptacji w panelu. Dopóki nie ma prawdziwych, demo pokazuje kartki oznaczone „Przykład”.
- **Statystyki** liczą się bez cookies i bez zapisywania adresów IP. Liczby w demo są zmyślone i panel to pisze; `DEMO_DATA=0` je usuwa.
- Zwroty: 100% do 72 h przed, 50% do 48 h, potem 0. Zła pogoda: zawsze 100%. Reguły: `src/lib/rules.ts`. Same przelewy robi człowiek, panel pilnuje listy.

## Na serwer

1. Vercel: zaimportuj repo. Własny serwer: `npm run build && npm start`, dane w `.data/db.json` (albo `DATA_DIR`).
2. Ustaw `ADMIN_PASSWORD` (bez niego panel na produkcji jest zamknięty) i `SESSION_SECRET` (podpisuje logowanie gości).
   Bez SMTP i bez bazy kod logowania pokazuje się na ekranie: to dobre na demo, nie na prawdziwych klientów.
3. Na Vercelu podłącz Supabase (`supabase/schema.sql` → SQL Editor; plik można uruchomić ponownie, dodaje tylko to, czego brakuje). Bez bazy serverless gubi rezerwacje między instancjami.
4. Reszta zmiennych: `.env.example`. Nazwy jak w Spabi2.

## Pogoda i morze

Dane z Open-Meteo dla współrzędnych, które klient podaje na swojej stronie (`PORTS` w `src/lib/fleet.ts`). Bez klucza i bez konta, jedno zapytanie na 15 minut dla wszystkich gości. Szybkie sprawdzenie na serwerze: otwórz `/api/weather`, w `spots` powinno być sześć miejsc z liczbami.

- To prognoza z modelu (siatka kilku kilometrów), nie termometr na plaży: sąsiednie miejsca mogą mieć te same wartości.
- Darmowe API jest do prób i użytku niekomercyjnego. Strona, która zarabia, potrzebuje płatnego planu: klucz wpisz w `OPEN_METEO_KEY`, reszta zmieni się sama.

## Telegram + Groq

1. Wpisz `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_ADMIN_CHAT_IDS`, `GROQ_API_KEY`.
2. Panel → Altro → Collegamenti → „Collega il bot a questo sito”.
3. Pisz lub nagrywaj głosówki, też po polsku. Każda zmiana czeka na przycisk „Conferma”.

Bot i panel używają tej samej listy akcji: `src/lib/bot/tools.ts`. Bez `GROQ_API_KEY` oba asystenty rozumieją tylko najczęstsze pytania i proste polecenia.

## Gdzie co jest

| | |
|---|---|
| `src/gl/intro.ts` | intro: rekin z logo robi kółko i siada na swoim miejscu |
| `src/gl/shark.ts` | model 3D rekina: jego cień pływa pod wodą w hero (komputer) |
| `src/gl/sea.ts` | tło: morze, linia brzegu, morf między zdjęciami |
| `src/components/Tx.tsx` | tytuły, w których litery wchodzą jak na fali |
| `src/components/Booking.tsx` | rezerwacja: jedno pytanie na ekran |
| `src/gl/photo.ts` | zdjęcia z falującą wodą i przejściem jak fala |
| `src/components/ChatDock.tsx`, `Trip.tsx`, `Area.tsx` | czat i strefa gościa |
| `src/lib/bot/concierge.ts` | asystent klientów i jego narzędzia |
| `src/components/drag.ts` | gesty: arkusze i czaty chowane palcem w dół, przesuwanie stron panelu na boki |
| `src/components/admin/`, `src/app/admin/admin.css` | panel Liquid Glass (`Lens.tsx`: pigułka przesuwana palcem, `DayPick.tsx`: włoski kalendarz) |
| `src/components/SeaNow.tsx`, `Reviews.tsx`, `News.tsx`, `PayCard.tsx` | morze teraz, komentarze, nowości, płatność i kod |
| `src/lib/meteo.ts`, `src/lib/server/weather.ts` | odczyt pogody i morza, limity bezpieczeństwa |
| `src/lib/coupon.ts`, `src/lib/server/insight.ts` | zasady kodów, statystyki i klienci |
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
- czy przyjmują gotówkę bez zaliczki i co się dzieje z kartą, gdy ktoś nie przyjdzie
- kto akceptuje komentarze i kto decyduje o wysłaniu oferty na ładną pogodę
- zasady zwrotów i to, czy goście mają sami zmieniać dzień (72 h przed, ta sama cena)
- godziny: noleggio 9:00–17:00 z cennika, obecny widget pokazuje 18:00

## Prawa

Zdjęcia i logo należą do Lo Squalo Bianco: przed publikacją potrzebna zgoda. Linia brzegowa © OpenStreetMap contributors (ODbL), wysokości: Terrain Tiles. Pogoda: Open-Meteo (CC BY 4.0, podpis z linkiem jest w sekcji).
