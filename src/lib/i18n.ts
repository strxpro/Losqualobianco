export const LANGS = ["it", "en", "de", "fr", "es", "pl"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_NAME: Record<Lang, string> = { it: "Italiano", en: "English", de: "Deutsch", fr: "Français", es: "Español", pl: "Polski" };
export const isLang = (x: string): x is Lang => (LANGS as readonly string[]).includes(x);

type Row = readonly [string, string, string, string, string, string];
const T = {
  // ── meta e intestazione
  title: ["Lo Squalo Bianco · Noleggio gommoni a Santa Teresa di Gallura", "Lo Squalo Bianco · Boat rental in Santa Teresa di Gallura", "Lo Squalo Bianco · Bootsverleih in Santa Teresa di Gallura", "Lo Squalo Bianco · Location de semi-rigides à Santa Teresa di Gallura", "Lo Squalo Bianco · Alquiler de lanchas en Santa Teresa di Gallura", "Lo Squalo Bianco · Wypożyczalnia łodzi w Santa Teresa di Gallura"],
  desc: ["Gommoni con e senza patente ed escursioni con skipper da Conca Verde all'arcipelago della Maddalena. Dal 1986.", "RIBs with or without a licence and skippered trips from Conca Verde to the La Maddalena archipelago. Since 1986.", "Schlauchboote mit und ohne Führerschein und Ausflüge mit Skipper von Conca Verde zum Archipel La Maddalena. Seit 1986.", "Semi-rigides avec ou sans permis et excursions avec skipper de Conca Verde à l'archipel de La Maddalena. Depuis 1986.", "Lanchas con y sin licencia y excursiones con patrón desde Conca Verde al archipiélago de La Maddalena. Desde 1986.", "Łodzie z patentem i bez oraz wycieczki ze skipperem z Conca Verde na archipelag La Maddalena. Od 1986 roku."],
  nav_fleet: ["Gommoni", "Boats", "Boote", "Bateaux", "Lanchas", "Łodzie"],
  nav_map: ["Isole", "Islands", "Inseln", "Îles", "Islas", "Wyspy"],
  nav_tours: ["Con skipper", "With skipper", "Mit Skipper", "Avec skipper", "Con patrón", "Ze skipperem"],
  nav_beach: ["Dove siamo", "Where we are", "Wo wir sind", "Où nous sommes", "Dónde estamos", "Gdzie jesteśmy"],
  nav_contact: ["Contatti", "Contact", "Kontakt", "Contact", "Contacto", "Kontakt"],
  book: ["Prenota", "Book", "Buchen", "Réserver", "Reservar", "Rezerwuj"],
  menu: ["Menu", "Menu", "Menü", "Menu", "Menú", "Menu"],
  close: ["Chiudi", "Close", "Schließen", "Fermer", "Cerrar", "Zamknij"],
  skip: ["Salta", "Skip", "Überspringen", "Passer", "Saltar", "Pomiń"],
  tocontent: ["Vai al contenuto", "Skip to content", "Zum Inhalt", "Aller au contenu", "Ir al contenido", "Przejdź do treści"],
  demo: ["Concept dimostrativo, non è il sito ufficiale", "Demo concept, not the official website", "Demo-Konzept, nicht die offizielle Website", "Concept de démonstration, pas le site officiel", "Concepto de demostración, no es la web oficial", "Projekt demonstracyjny, nie oficjalna strona"],
  // ── hero
  h1: ["Noleggia un gommone.", "Rent a boat.", "Miete ein Boot.", "Louez un bateau.", "Alquila una lancha.", "Wynajmij łódź."],
  hero_p: ["Alle isole della Maddalena, anche senza patente.", "To the islands of La Maddalena, no licence needed.", "Zu den Inseln von La Maddalena, auch ohne Führerschein.", "Vers les îles de La Maddalena, même sans permis.", "A las islas de La Maddalena, también sin licencia.", "Na wyspy La Maddalena, nawet bez patentu."],
  cta: ["Scegli il giorno", "Pick your day", "Tag wählen", "Choisir le jour", "Elige el día", "Wybierz dzień"],
  aday: ["al giorno", "per day", "pro Tag", "par jour", "al día", "za dzień"],
  withlic: ["Con patente", "With a licence", "Mit Führerschein", "Avec permis", "Con licencia", "Z patentem"],
  onward: ["Avanti", "Continue", "Weiter", "Continuer", "Continuar", "Dalej"],
  // ── flotta
  fl_h: ["Scegli il gommone.", "Choose your boat.", "Wähle dein Boot.", "Choisissez votre bateau.", "Elige tu lancha.", "Wybierz łódź."],
  prev: ["Precedente", "Previous", "Zurück", "Précédent", "Anterior", "Poprzednia"],
  next: ["Successivo", "Next", "Weiter", "Suivant", "Siguiente", "Następna"],
  people1: ["persona", "person", "Person", "personne", "persona", "osoba"],
  people: ["persone", "people", "Personen", "personnes", "personas", "osób"],
  nolic: ["Senza patente", "No licence needed", "Ohne Führerschein", "Sans permis", "Sin licencia", "Bez patentu"],
  lic: ["Serve la patente", "Licence required", "Führerschein nötig", "Permis obligatoire", "Requiere licencia", "Wymagany patent"],
  upto: ["fino a", "up to", "bis zu", "jusqu'à", "hasta", "do"],
  nofuel: ["Carburante escluso", "Fuel not included", "Ohne Kraftstoff", "Carburant non inclus", "Combustible no incluido", "Bez paliwa"],
  g_stereo: ["stereo Bluetooth", "Bluetooth stereo", "Bluetooth-Stereo", "stéréo Bluetooth", "estéreo Bluetooth", "stereo Bluetooth"],
  g_shower: ["doccia d'acqua dolce", "freshwater shower", "Süßwasserdusche", "douche d'eau douce", "ducha de agua dulce", "prysznic ze słodką wodą"],
  g_ladder: ["scaletta", "swim ladder", "Badeleiter", "échelle de bain", "escalerilla", "drabinka"],
  g_bowpad: ["prendisole a prua", "bow sunpad", "Liegefläche am Bug", "bain de soleil avant", "solárium en proa", "materac na dziobie"],
  g_bowstern: ["prendisole a prua e poppa", "bow and stern sunpads", "Liegeflächen an Bug und Heck", "bains de soleil avant et arrière", "solárium en proa y popa", "materace na dziobie i rufie"],
  g_sofa: ["divanetto con tavolo", "sofa with table", "Sofa mit Tisch", "banquette avec table", "sofá con mesa", "sofa ze stolikiem"],
  g_awning: ["tendalino", "sun canopy", "Sonnendach", "taud de soleil", "toldo", "daszek"],
  g_vests: ["giubbotti di salvataggio", "life jackets", "Rettungswesten", "gilets de sauvetage", "chalecos salvavidas", "kamizelki ratunkowe"],
  g_winch: ["salpancora elettrico", "electric anchor winch", "elektrische Ankerwinde", "guindeau électrique", "molinete eléctrico", "elektryczna winda kotwiczna"],
  g_gps: ["GPS", "GPS", "GPS", "GPS", "GPS", "GPS"],
  g_icebox: ["ghiacciaia", "cool box", "Kühlbox", "glacière", "nevera", "lodówka"],
  g_map: ["mappa del Parco", "marine park map", "Karte des Nationalparks", "carte du Parc", "mapa del Parque", "mapa Parku"],
  // ── mappa
  mp_h: ["Dove andiamo?", "Where to?", "Wohin geht's?", "On va où ?", "¿Adónde vamos?", "Dokąd płyniemy?"],
  mp_p: ["Tocca le isole.", "Tap the islands.", "Tippe auf die Inseln.", "Touchez les îles.", "Toca las islas.", "Dotknij wysp."],
  mp_nm: ["miglia", "miles", "Seemeilen", "milles", "millas", "mil"],
  mp_use: ["Prenota questa rotta", "Book this route", "Route buchen", "Réserver cette route", "Reservar esta ruta", "Zarezerwuj trasę"],
  mp_corsica: ["In Corsica si va con lo skipper", "Corsica is a skippered trip", "Nach Korsika geht es mit Skipper", "La Corse se fait avec skipper", "A Córcega se va con patrón", "Na Korsykę płynie się ze skipperem"],
  p_spargi: ["Spargi · Cala Corsara", "Spargi · Cala Corsara", "Spargi · Cala Corsara", "Spargi · Cala Corsara", "Spargi · Cala Corsara", "Spargi · Cala Corsara"],
  p_budelli: ["Budelli", "Budelli", "Budelli", "Budelli", "Budelli", "Budelli"],
  p_madonna: ["Porto Madonna", "Porto Madonna", "Porto Madonna", "Porto Madonna", "Porto Madonna", "Porto Madonna"],
  p_smaria: ["Santa Maria", "Santa Maria", "Santa Maria", "Santa Maria", "Santa Maria", "Santa Maria"],
  p_razzoli: ["Razzoli · Cala Lunga", "Razzoli · Cala Lunga", "Razzoli · Cala Lunga", "Razzoli · Cala Lunga", "Razzoli · Cala Lunga", "Razzoli · Cala Lunga"],
  p_maddalena: ["La Maddalena · Cala Gavetta", "La Maddalena · Cala Gavetta", "La Maddalena · Cala Gavetta", "La Maddalena · Cala Gavetta", "La Maddalena · Cala Gavetta", "La Maddalena · Cala Gavetta"],
  p_caprera: ["Caprera · Cala Coticcio", "Caprera · Cala Coticcio", "Caprera · Cala Coticcio", "Caprera · Cala Coticcio", "Caprera · Cala Coticcio", "Caprera · Cala Coticcio"],
  p_lavezzi: ["Lavezzi", "Lavezzi", "Lavezzi", "Lavezzi", "Lavezzi", "Lavezzi"],
  p_bonifacio: ["Bonifacio", "Bonifacio", "Bonifacio", "Bonifacio", "Bonifacio", "Bonifacio"],
  // ── tour
  to_p: ["Skipper, carburante, bibite e ticket del Parco inclusi.", "Skipper, fuel, drinks and Park ticket included.", "Skipper, Kraftstoff, Getränke und Parkticket inklusive.", "Skipper, carburant, boissons et ticket du Parc inclus.", "Patrón, combustible, bebidas y ticket del Parque incluidos.", "Skipper, paliwo, napoje i bilet do Parku w cenie."],
  t_half: ["Mezza giornata, 3 isole", "Half day, 3 islands", "Halber Tag, 3 Inseln", "Demi-journée, 3 îles", "Medio día, 3 islas", "Pół dnia, 3 wyspy"],
  t_halfplus: ["Mezza giornata Plus, 4 isole", "Half day Plus, 4 islands", "Halber Tag Plus, 4 Inseln", "Demi-journée Plus, 4 îles", "Medio día Plus, 4 islas", "Pół dnia Plus, 4 wyspy"],
  t_corsicahalf: ["Corsica, mezza giornata", "Corsica, half day", "Korsika, halber Tag", "Corse, demi-journée", "Córcega, medio día", "Korsyka, pół dnia"],
  t_full: ["Giornata intera, 5 isole", "Full day, 5 islands", "Ganzer Tag, 5 Inseln", "Journée entière, 5 îles", "Día completo, 5 islas", "Cały dzień, 5 wysp"],
  t_fullplus: ["Giornata intera Plus, 5 isole", "Full day Plus, 5 islands", "Ganzer Tag Plus, 5 Inseln", "Journée entière Plus, 5 îles", "Día completo Plus, 5 islas", "Cały dzień Plus, 5 wysp"],
  t_corsicafull: ["Corsica, giornata intera", "Corsica, full day", "Korsika, ganzer Tag", "Corse, journée entière", "Córcega, día completo", "Korsyka, cały dzień"],
  from: ["da", "from", "ab", "dès", "desde", "od"],
  // ── conca verde
  cv_h: ["Si parte da qui.", "We leave from here.", "Hier geht's los.", "On part d'ici.", "Se sale de aquí.", "Startujemy stąd."],
  way: ["Come arrivare", "Get directions", "Anfahrt", "Itinéraire", "Cómo llegar", "Jak dojechać"],
  // ── come funziona
  st_1: ["Scegli il giorno.", "Pick a day.", "Tag wählen.", "Choisissez le jour.", "Elige el día.", "Wybierasz dzień."],
  st_2: ["Blocchi con il {p}%.", "Pay {p}% now.", "{p} % anzahlen.", "Réservez avec {p} %.", "Reservas con el {p} %.", "Wpłacasz {p}%."],
  st_3: ["Sali a bordo.", "Step aboard.", "Einsteigen.", "Montez à bord.", "Subes a bordo.", "Wchodzisz na pokład."],
  st_w: ["Mare mosso? Nuova data o rimborso.", "Rough sea? New date or refund.", "Raue See? Neuer Termin oder Geld zurück.", "Mer agitée ? Nouvelle date ou remboursement.", "¿Mala mar? Nueva fecha o reembolso.", "Wzburzone morze? Nowa data albo zwrot."],
  st_c: ["Annulli gratis fino a 72 ore prima, al 50% fino a 48. Dopo non c'è rimborso.", "Cancel free up to 72 hours before, 50% up to 48. After that there is no refund.", "Kostenlos stornieren bis 72 Stunden vorher, bis 48 Stunden zu 50 %. Danach keine Erstattung.", "Annulation gratuite jusqu'à 72 h avant, à 50 % jusqu'à 48 h. Ensuite, pas de remboursement.", "Cancela gratis hasta 72 horas antes, al 50 % hasta 48. Después no hay reembolso.", "Bezpłatna anulacja do 72 godzin przed, 50% zwrotu do 48. Później zwrotu nie ma."],
  // ── footer
  fo_h: ["Ci vediamo sul molo.", "See you on the pier.", "Wir sehen uns am Steg.", "Rendez-vous sur le ponton.", "Nos vemos en el muelle.", "Widzimy się na pomoście."],
  fo_wa: ["Scrivici su WhatsApp", "Message us on WhatsApp", "Schreib uns auf WhatsApp", "Écrivez-nous sur WhatsApp", "Escríbenos por WhatsApp", "Napisz na WhatsApp"],
  fo_season: ["Aperti da aprile a ottobre", "Open April to October", "Geöffnet von April bis Oktober", "Ouvert d'avril à octobre", "Abierto de abril a octubre", "Otwarte od kwietnia do października"],
  fo_by: ["Concept e sviluppo: Shardana Nuragici", "Concept and development: Shardana Nuragici", "Konzept und Entwicklung: Shardana Nuragici", "Concept et développement : Shardana Nuragici", "Concepto y desarrollo: Shardana Nuragici", "Projekt i wykonanie: Shardana Nuragici"],
  // ── prenotazione
  bk_who: ["Chi guida?", "Who drives?", "Wer fährt?", "Qui pilote ?", "¿Quién conduce?", "Kto steruje?"],
  back: ["Indietro", "Back", "Zurück", "Retour", "Atrás", "Wstecz"],
  bk_title: ["Prenotazione", "Booking", "Buchung", "Réservation", "Reserva", "Rezerwacja"],
  bk_when: ["Quando?", "When?", "Wann?", "Quand ?", "¿Cuándo?", "Kiedy?"],
  bk_many: ["In quanti siete?", "How many of you?", "Wie viele seid ihr?", "Vous êtes combien ?", "¿Cuántos sois?", "Ile was będzie?"],
  bk_which: ["Quale gommone?", "Which boat?", "Welches Boot?", "Quel bateau ?", "¿Qué lancha?", "Która łódź?"],
  bk_tour: ["Quale rotta?", "Which trip?", "Welche Tour?", "Quelle sortie ?", "¿Qué excursión?", "Która trasa?"],
  bk_where: ["Dove salite?", "Where do you board?", "Wo steigt ihr ein?", "Où embarquez-vous ?", "¿Dónde embarcáis?", "Gdzie wsiadacie?"],
  bk_data: ["Ci siamo quasi.", "Almost there.", "Fast geschafft.", "On y est presque.", "Ya casi está.", "Już prawie."],
  bk_name: ["Nome e cognome", "Full name", "Vor- und Nachname", "Nom et prénom", "Nombre y apellidos", "Imię i nazwisko"],
  bk_email: ["Email", "Email", "E-Mail", "E-mail", "Email", "E-mail"],
  bk_phone: ["Telefono (con prefisso)", "Phone (with country code)", "Telefon (mit Vorwahl)", "Téléphone (avec indicatif)", "Teléfono (con prefijo)", "Telefon (z kierunkowym)"],
  bk_note: ["Note (facoltative)", "Notes (optional)", "Notizen (optional)", "Notes (facultatif)", "Notas (opcional)", "Uwagi (opcjonalnie)"],
  bk_left1: ["l'ultimo", "last one", "das letzte", "le dernier", "la última", "ostatni"],
  bk_full: ["Tutto prenotato", "Fully booked", "Ausgebucht", "Complet", "Completo", "Brak wolnych"],
  bk_nofit: ["Per questo gruppo serve un gommone con patente o lo skipper.", "This group needs a boat that requires a licence, or a skipper.", "Diese Gruppe braucht ein führerscheinpflichtiges Boot oder einen Skipper.", "Ce groupe demande un bateau avec permis ou un skipper.", "Este grupo necesita una lancha con licencia o un patrón.", "Dla tej grupy potrzebna jest łódź z patentem albo skipper."],
  bk_total: ["Totale", "Total", "Gesamt", "Total", "Total", "Razem"],
  bk_dep: ["Acconto ora", "Deposit now", "Anzahlung jetzt", "Acompte maintenant", "Depósito ahora", "Zaliczka teraz"],
  bk_rest: ["Saldo sul molo", "Balance on the pier", "Rest am Steg", "Solde sur le ponton", "Resto en el muelle", "Reszta na pomoście"],
  bk_ok: ["Porto documento e carta di credito, accetto le condizioni.", "I'll bring ID and a credit card, and I accept the terms.", "Ich bringe Ausweis und Kreditkarte mit und akzeptiere die Bedingungen.", "J'apporte pièce d'identité et carte de crédit, j'accepte les conditions.", "Llevo documento y tarjeta de crédito, acepto las condiciones.", "Zabiorę dokument i kartę kredytową, akceptuję warunki."],
  bk_oklic: ["Porto la patente nautica.", "I'll bring my boating licence.", "Ich bringe den Bootsführerschein mit.", "J'apporte le permis bateau.", "Llevo la licencia náutica.", "Zabiorę patent."],
  bk_pay: ["Blocca il gommone", "Hold the boat", "Boot sichern", "Bloquer le bateau", "Bloquear la lancha", "Zarezerwuj łódź"],
  bk_paydemo: ["Paga l'acconto (simulato)", "Pay deposit (simulated)", "Anzahlung zahlen (simuliert)", "Payer l'acompte (simulé)", "Pagar el depósito (simulado)", "Zapłać zaliczkę (symulacja)"],
  bk_demo: ["Demo: nessun addebito reale. Usa dati di prova.", "Demo: nothing is charged. Please use test details.", "Demo: keine echte Zahlung. Bitte Testdaten verwenden.", "Démo : aucun débit réel. Utilisez des données de test.", "Demo: sin cargo real. Usa datos de prueba.", "Demo: nic nie zostanie pobrane. Użyj danych testowych."],
  bk_err: ["Controlla i campi segnati.", "Please check the marked fields.", "Bitte die markierten Felder prüfen.", "Vérifiez les champs signalés.", "Revisa los campos marcados.", "Sprawdź zaznaczone pola."],
  bk_taken: ["Qualcuno è stato più veloce: quel gommone non è più libero. Scegline un altro.", "Someone was faster: that boat has just gone. Pick another one.", "Jemand war schneller: Das Boot ist gerade weg. Wähle ein anderes.", "Quelqu'un a été plus rapide : ce bateau n'est plus libre. Choisissez-en un autre.", "Alguien fue más rápido: esa lancha ya no está libre. Elige otra.", "Ktoś był szybszy: tej łodzi już nie ma. Wybierz inną."],
  bk_net: ["Connessione interrotta. Riprova: non hai perso i dati.", "Connection lost. Try again: nothing you typed is gone.", "Verbindung unterbrochen. Versuch es noch einmal, deine Daten sind noch da.", "Connexion interrompue. Réessayez : vos données sont conservées.", "Conexión interrumpida. Inténtalo de nuevo: tus datos siguen ahí.", "Połączenie przerwane. Spróbuj ponownie, dane zostały."],
  bk_closed: ["Le prenotazioni online sono chiuse. Scrivici su WhatsApp.", "Online booking is closed. Message us on WhatsApp.", "Online-Buchung geschlossen. Schreib uns auf WhatsApp.", "Réservation en ligne fermée. Écrivez-nous sur WhatsApp.", "Reservas online cerradas. Escríbenos por WhatsApp.", "Rezerwacje online zamknięte. Napisz na WhatsApp."],
  // ── carta d'imbarco
  tr_pass: ["Carta d'imbarco", "Boarding pass", "Bordkarte", "Carte d'embarquement", "Tarjeta de embarque", "Karta pokładowa"],
  tr_hold: ["Bloccato per 15 minuti in attesa dell'acconto", "Held for 15 minutes awaiting the deposit", "15 Minuten reserviert, Anzahlung ausstehend", "Bloqué 15 minutes en attente de l'acompte", "Bloqueada 15 minutos a la espera del depósito", "Trzymamy łódź przez 15 minut, czekamy na zaliczkę"],
  tr_ok: ["Confermato. Ci vediamo sul molo.", "Confirmed. See you on the pier.", "Bestätigt. Wir sehen uns am Steg.", "Confirmé. Rendez-vous sur le ponton.", "Confirmado. Nos vemos en el muelle.", "Potwierdzone. Widzimy się na pomoście."],
  tr_weather: ["Mare mosso previsto. Scegli un'altra data o il rimborso.", "Rough sea forecast. Pick another date or a refund.", "Raue See erwartet. Neuer Termin oder Erstattung?", "Mer agitée prévue. Autre date ou remboursement ?", "Se prevé mala mar. Elige otra fecha o el reembolso.", "Zapowiada się wzburzone morze. Wybierz inny termin albo zwrot."],
  tr_cancel: ["Annullato", "Cancelled", "Storniert", "Annulé", "Cancelado", "Anulowane"],
  tr_refund: ["Preferisco il rimborso completo", "I'd rather have a full refund", "Ich möchte die volle Erstattung", "Je préfère le remboursement total", "Prefiero el reembolso completo", "Wolę pełny zwrot"],
  tr_time: ["Orario", "Time", "Zeit", "Horaire", "Horario", "Godziny"],
  tr_from: ["Imbarco", "Boarding", "Einstieg", "Embarquement", "Embarque", "Wejście"],
  tr_cal: ["Aggiungi al calendario", "Add to calendar", "In den Kalender", "Ajouter au calendrier", "Añadir al calendario", "Dodaj do kalendarza"],
  tr_expired: ["Il blocco è scaduto e il gommone è tornato libero.", "The hold expired and the boat is available again.", "Die Reservierung ist abgelaufen, das Boot ist wieder frei.", "Le blocage a expiré, le bateau est de nouveau libre.", "El bloqueo caducó y la lancha vuelve a estar libre.", "Blokada wygasła i łódź znów jest wolna."],
  tr_paid: ["Pagato", "Paid", "Bezahlt", "Payé", "Pagado", "Zapłacono"],
  tr_new: ["Nuova prenotazione", "New booking", "Neue Buchung", "Nouvelle réservation", "Nueva reserva", "Nowa rezerwacja"],
  // ── messaggi automatici
  ms_conf_s: ["Confermato: {boat}, {day}", "Confirmed: {boat}, {day}", "Bestätigt: {boat}, {day}", "Confirmé : {boat}, {day}", "Confirmado: {boat}, {day}", "Potwierdzone: {boat}, {day}"],
  ms_conf: ["Ciao {name},\n\n{boat} è vostro {day}, dalle {start} alle {end}. Vi aspettiamo a {place}.\n\nAcconto ricevuto: {paid}. Saldo sul molo: {rest}.\nPortate un documento, una carta di credito{lic}.\n\nLa vostra carta d'imbarco: {link}\n\nLo Squalo Bianco", "Hi {name},\n\n{boat} is yours on {day}, from {start} to {end}. We'll be waiting at {place}.\n\nDeposit received: {paid}. Balance on the pier: {rest}.\nBring an ID, a credit card{lic}.\n\nYour boarding pass: {link}\n\nLo Squalo Bianco", "Hallo {name},\n\n{boat} gehört euch am {day}, von {start} bis {end}. Wir warten in {place} auf euch.\n\nAnzahlung erhalten: {paid}. Rest am Steg: {rest}.\nBitte Ausweis und Kreditkarte mitbringen{lic}.\n\nEure Bordkarte: {link}\n\nLo Squalo Bianco", "Bonjour {name},\n\n{boat} est à vous le {day}, de {start} à {end}. Nous vous attendons à {place}.\n\nAcompte reçu : {paid}. Solde sur le ponton : {rest}.\nApportez une pièce d'identité, une carte de crédit{lic}.\n\nVotre carte d'embarquement : {link}\n\nLo Squalo Bianco", "Hola {name}:\n\n{boat} es vuestra el {day}, de {start} a {end}. Os esperamos en {place}.\n\nDepósito recibido: {paid}. Resto en el muelle: {rest}.\nTraed un documento, una tarjeta de crédito{lic}.\n\nVuestra tarjeta de embarque: {link}\n\nLo Squalo Bianco", "Cześć {name},\n\n{boat} jest wasz {day}, od {start} do {end}. Czekamy w {place}.\n\nOtrzymana zaliczka: {paid}. Reszta na pomoście: {rest}.\nZabierzcie dokument, kartę kredytową{lic}.\n\nWasza karta pokładowa: {link}\n\nLo Squalo Bianco"],
  ms_lic: [" e la patente nautica", " and your boating licence", " sowie den Bootsführerschein", " et le permis bateau", " y la licencia náutica", " i patent"],
  ms_rem_s: ["Domani si parte alle {start}", "Tomorrow we leave at {start}", "Morgen geht es um {start} los", "Demain, départ à {start}", "Mañana salimos a las {start}", "Jutro ruszamy o {start}"],
  ms_rem: ["Ciao {name},\n\ndomani alle {start} vi aspettiamo a {place} con {boat}.\nPortate un documento, una carta di credito{lic}, crema solare e acqua.\n\nCarta d'imbarco e indicazioni: {link}\n\nLo Squalo Bianco", "Hi {name},\n\ntomorrow at {start} we'll be waiting at {place} with {boat}.\nBring an ID, a credit card{lic}, sunscreen and water.\n\nBoarding pass and directions: {link}\n\nLo Squalo Bianco", "Hallo {name},\n\nmorgen um {start} warten wir in {place} mit {boat} auf euch.\nBitte Ausweis und Kreditkarte{lic}, Sonnencreme und Wasser mitbringen.\n\nBordkarte und Anfahrt: {link}\n\nLo Squalo Bianco", "Bonjour {name},\n\ndemain à {start} nous vous attendons à {place} avec {boat}.\nApportez une pièce d'identité, une carte de crédit{lic}, de la crème solaire et de l'eau.\n\nCarte d'embarquement et itinéraire : {link}\n\nLo Squalo Bianco", "Hola {name}:\n\nmañana a las {start} os esperamos en {place} con {boat}.\nTraed un documento, una tarjeta de crédito{lic}, crema solar y agua.\n\nTarjeta de embarque e indicaciones: {link}\n\nLo Squalo Bianco", "Cześć {name},\n\njutro o {start} czekamy w {place}, wasz sprzęt: {boat}.\nZabierzcie dokument, kartę kredytową{lic}, krem z filtrem i wodę.\n\nKarta pokładowa i dojazd: {link}\n\nLo Squalo Bianco"],
  ms_wea_s: ["Mare mosso {day}: scegli tu", "Rough sea on {day}: your choice", "Raue See am {day}: du entscheidest", "Mer agitée le {day} : à vous de choisir", "Mala mar el {day}: tú eliges", "Wzburzone morze {day}: wybierasz ty"],
  ms_wea: ["Ciao {name},\n\nper {day} è previsto mare mosso e non ce la sentiamo di farvi uscire. Queste date sono libere: {alt}.\n\nScegli la nuova data o il rimborso completo qui: {link}\n\nLo Squalo Bianco", "Hi {name},\n\nrough sea is forecast for {day} and we don't want to send you out. These dates are free: {alt}.\n\nPick a new date or a full refund here: {link}\n\nLo Squalo Bianco", "Hallo {name},\n\nfür {day} ist raue See angesagt, da möchten wir euch nicht hinausschicken. Diese Termine sind frei: {alt}.\n\nNeuen Termin oder volle Erstattung hier wählen: {link}\n\nLo Squalo Bianco", "Bonjour {name},\n\nune mer agitée est prévue le {day} et nous préférons ne pas vous faire sortir. Ces dates sont libres : {alt}.\n\nChoisissez une nouvelle date ou le remboursement total ici : {link}\n\nLo Squalo Bianco", "Hola {name}:\n\npara el {day} se prevé mala mar y preferimos que no salgáis. Estas fechas están libres: {alt}.\n\nElige nueva fecha o reembolso completo aquí: {link}\n\nLo Squalo Bianco", "Cześć {name},\n\nna {day} zapowiada się wzburzone morze i nie chcemy was wypuszczać. Te terminy są wolne: {alt}.\n\nNowy termin albo pełny zwrot wybierzesz tutaj: {link}\n\nLo Squalo Bianco"],
} satisfies Record<string, Row>;

export type Key = keyof typeof T;
export type Dict = Record<Key, string>;
export function dict(lang: Lang): Dict {
  const i = LANGS.indexOf(lang);
  return Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[i]])) as Dict;
}
/** "4 osoby" ma "5 osób": il polacco ha due plurali. */
export const ppl = (d: Dict, lang: Lang, n: number) => (n === 1 ? d.people1 : lang === "pl" && n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14) ? "osoby" : d.people);
export const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
export const fmtDay = (d: string, lang: Lang, o: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
