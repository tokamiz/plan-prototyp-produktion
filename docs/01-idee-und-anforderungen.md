# Idee und Anforderungen

[← Zur Übersicht](../DOCUMENTATION.md)

## Die Idee

Wir haben viele alte Sachen, die wir gerne an Verwandte, Freunde, Bekannte und
einfach gute Menschen weitergeben möchten: Dazu gehören Geschirr, Bücher und
teils historische Stücke.

Drei Besonderheiten prägen das Konzept:

1. **Jedes Stück ist ein Unikat** mit einer Geschichte. Es gibt keinen Lagerbestand: Ein Stück ist entweder *verfügbar*, *reserviert* oder *vergeben*.
2. **Es gibt drei Angebotsarten:** Verkauf, gegen Spende und Geschenk.
3. **Es gibt kein Bezahlen auf der Seite.** Man sendet eine **Anfrage**. Übergabe, Abholung und gegebenenfalls Bezahlung werden persönlich vereinbart, so wie man es unter Menschen macht, die sich kennen oder vertrauen.

Im Blog stehen Geschichten zu einzelnen Stücken und Neuigkeiten. Der Newsletter
informiert über neue Stücke. Über ein **Kontaktformular** kann man Fragen
stellen oder Interesse an etwas melden, das (noch) nicht auf der Seite steht.

Ist ein Stück reserviert, kann man sich auf die **Warteliste** setzen und wird
automatisch informiert, wenn es wieder frei wird. Reservierte Stücke müssen
innerhalb von **10 Tagen** abgeholt werden, sonst wird die Reservierung
automatisch storniert.

## Anforderungen

| Bereich | Anforderung aus der Aufgabe | Umsetzung |
|---|---|---|
| Landing Page | Hero, Services, Über uns | „So funktioniert's“ erklärt Kaufen, Spenden und Verschenken; „Über uns“ erzählt, wer hinter dem Flohmarkt steht |
| News-Feed | Dynamisch aus der Datenbank | Tabelle `posts`, die neuesten Beiträge auf der Startseite |
| Shop | Übersicht, Detailansicht, Warenkorb, Kauf-Button ohne Zahlung | Stücke mit Suche, Filter, Sortierung und Kategorien; Korb im Browser; „Anfrage senden“ reserviert die Stücke |
| User-Login | Registrieren und anmelden | Supabase Auth (E-Mail und Passwort); Bestätigung per E-Mail (erneut anforderbar); Passwort mit Groß-/Kleinbuchstabe, Zahl und Sonderzeichen, geprüft im Browser und auf dem Server; Passwort vergessen |
| Newsletter-Formular | Valide Anmeldung | Prüfung im Browser und in der Edge Function, Double-Opt-in; zusätzlich freiwilliges Kästchen bei der Registrierung und An-/Abbestellen unter „Mein Konto“ |
| Warteliste und Abholfrist | *Zusätzlich, Wunsch der Auftraggeberin* | Bei reservierten Stücken eintragen, automatische E-Mail bei Freigabe; Stornierung nach 10 Tagen ohne Abholung |
| Kontaktformular | *Zusätzlich, Wunsch der Auftraggeberin* | Fragen und Interesse melden, auch ohne Login; Benachrichtigung per E-Mail, Verwaltung im Admin-Bereich |
| `/admin` | Geschützt, Statistiken | Protected Route und Row Level Security, Kennzahlen-Übersicht; außerdem Anfragen, Stücke mit Fotos, Kategorien, Spenden-Empfänger, Nachrichten |
| CMS | Artikel erstellen und löschen, mit Bild-Upload | Blog-Verwaltung, Bilder in Supabase Storage |
| CRM | Newsletter verfassen und versenden | Edge Function verschickt über Brevo |
| Rahmen | Max. 2 €/Monat, zwei Wochen, stabil, erweiterbar, dokumentiert | Kosten nur für die Domain; 170+ automatische Tests und CI bei jedem Push; Doku in `docs/` (siehe Entscheidungen, Recherche, Qualität in 09) |
