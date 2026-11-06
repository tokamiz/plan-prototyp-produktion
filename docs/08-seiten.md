# Seiten

[← Zur Übersicht](../DOCUMENTATION.md)

```mermaid
flowchart LR
    subgraph Public["Öffentlich"]
        Home["/"]
        Stuecke["/stuecke"]
        Detail["/stuecke/:slug"]
        Korb["/korb"]
        News["/news"]
        About["/ueber-uns"]
        Post["/news/:slug"]
        Login["/login"]
        Reg["/registrieren"]
        Pw["/passwort-vergessen<br/>/passwort-neu"]
        Konto["/konto<br/>(eingeloggt)"]
        Kontakt["/kontakt"]
        Legal["/impressum<br/>/datenschutz"]
    end
    subgraph Admin["/admin (nur Admin)"]
        Dash["Übersicht"]
        AStuecke["Stücke"]
        ABlog["Blog"]
        AAnfragen["Anfragen"]
        ASpenden["Spenden-Empfänger"]
        ANews["Newsletter"]
        ANachr["Nachrichten"]
    end
    Home --> Stuecke --> Detail --> Korb
    Home --> News --> Post
    Home --> Kontakt
    Home --> About
    Detail -->|Frage zu diesem Stück| Kontakt
    Korb -->|Anfrage| Login
    Login --> Konto
    Login --> Reg
    Login --> Pw
    Login -->|Rolle admin| Dash
    Dash --> AStuecke & ABlog & AAnfragen & ASpenden & ANews & ANachr
```

**Navigation:** (für Admins: Verwaltung), Stücke, News, Über uns, Kontakt, Korb (Symbol mit Anzahl; am Handy ohne das Wort „Korb“), Anmelden bzw. ein Kreis mit den Initialen. Ein Klick darauf öffnet ein Menü mit Name und E-Mail, „Mein Konto“, „Verwaltung“ (nur Admin) und „Abmelden“. Auf schmalen Bildschirmen (unter 768 px) klappt das Menü auf; der Korb bleibt immer sichtbar.

**Öffentlich**

| Seite | Inhalt |
|---|---|
| `/` | Hero, „So funktioniert's“ (Kaufen, Spenden, Verschenken), neueste Stücke, Über uns (Kurzfassung), News-Feed, Newsletter-Anmeldung |
| `/stuecke` | Übersicht mit Suche, Filter und Sortierung (siehe unten) |
| `/stuecke/:slug` | Bildergalerie, Zustand, Alter, Geschichte, Angebotsart, „In den Korb“, „Frage zu diesem Stück“. Bei reservierten Stücken: grobe Angabe zur Warteliste und „Benachrichtige mich, wenn es wieder frei wird“ |
| `/korb` | Stücke, Wunschbeträge für Spenden, Empfänger-Auswahl, Nachricht, Hinweis zur Abholfrist von 10 Tagen, „Anfrage senden“ |
| `/news`, `/news/:slug` | Blog |
| `/ueber-uns` | Wer hinter dem Flohmarkt steht, „So funktioniert's“, alle Spenden-Empfänger aus der Datenbank („Direkt an uns“ und die Organisationen). Eigener Menüpunkt; die Startseite zeigt eine Kurzfassung mit Link |
| `/login` | Anmelden mit E-Mail und Passwort; danach zurück zur vorherigen Seite (`?weiter=/korb`) |
| `/registrieren` | Name, E-Mail, Passwort (mind. 8 Zeichen, Groß- und Kleinbuchstabe, Zahl, Sonderzeichen – mit Liste zum Abhaken), freiwilliges Kästchen „Newsletter“; Bestätigung per E-Mail-Link, „Bestätigungsmail erneut senden“ |
| `/passwort-vergessen`, `/passwort-neu` | Link zum Zurücksetzen per E-Mail, dann neues Passwort festlegen |
| `/konto` | Eigene Anfragen mit Status und „Abholung bis …“, offene Anfragen stornieren, bei Spenden der Link zum Empfänger; eigene Wartelisten-Einträge mit „Austragen“; Newsletter an- und abbestellen |
| `/kontakt` | Kontaktformular: Name, E-Mail, Betreff, Nachricht. Kommt man von einem Stück, ist es vorausgewählt. Eingeloggte Nutzer finden Name und E-Mail schon ausgefüllt |
| `/newsletter/bestaetigen?token=…`, `/newsletter/abmelden?token=…` | Ziel der Links aus den E-Mails; bestätigen bzw. abmelden und Ergebnis anzeigen |
| `/impressum`, `/datenschutz` | Pflichtseiten |

### Übersicht `/stuecke`: Suche, Filter, Sortierung

| Bedienelement | Möglichkeiten | Standard |
|---|---|---|
| **Suche** | Freitext in Titel und Beschreibung, Groß-/Kleinschreibung egal. Jedes Wort wird einzeln gesucht: „märchen buch“ findet „Märchenbuch“ | leer |
| **Kategorie** | alle Kategorien aus der Datenbank | alle |
| **Angebotsart** | Verkauf, Gegen Spende, Geschenk | alle |
| **Status** | verfügbar, reserviert; „Bereits vergeben anzeigen“ blendet vergebene Stücke ein | verfügbar und reserviert |
| **Sortierung** | Neueste zuerst, Preis aufsteigend, Preis absteigend, Name A–Z | Neueste zuerst |

- **Preis-Sortierung:** Geschenke zählen als 0 €, Spenden-Stücke mit ihrem Richtwert, ohne Richtwert ebenfalls 0 €. Die Datenbank berechnet dafür automatisch die Spalte `sort_price_cents`.
- **Name A–Z** sortiert nach deutschen Regeln: „Äpfelschale“ steht bei A, nicht hinter Z.
- **Teilbare Links:** Alle Einstellungen stehen in der Adresszeile. Man kann eine Auswahl als Link verschicken, und beim Zurück-Navigieren bleibt sie erhalten:

```
/stuecke?suche=tasse&kategorie=geschirr&art=geschenk&vergeben=ja&sortierung=preis-auf
```

| Parameter | Werte |
|---|---|
| `suche` | Freitext |
| `kategorie` | Slug der Kategorie, z. B. `buecher` |
| `art` | `verkauf`, `spende`, `geschenk` |
| `vergeben` | `ja` = vergebene Stücke einblenden |
| `sortierung` | `neueste` (Standard), `preis-auf`, `preis-ab`, `name` |

**Admin** (`/admin`, nur Rolle `admin`; in der Kopfzeile erscheint dann „Verwaltung“)

| Bereich | Funktionen |
|---|---|
| Übersicht `/admin` | Neue Anfragen, bald ablaufende Fristen, neue Nachrichten, Abonnenten; Stücke je Angebotsart und Status; Wartelisten; Warnung bei Mails, die nicht rausgingen |
| Anfragen `/admin/anfragen` | Filter Offen/Abgeholt/Storniert/Alle; Name, E-Mail, Telefon, Stücke, Beträge, Spenden-Empfänger, Nachricht; bestätigen, „Abgeholt“, stornieren, Frist +7 Tage; Fristen unter 2 Tagen hervorgehoben, dringendste zuerst |
| Stücke `/admin/stuecke` | Liste mit Suche, Fotos und Zahl der Wartenden; anlegen (Fotos gleich mit auswählen, danach zurück zur Liste mit dem neuen Stück hervorgehoben), bearbeiten, löschen (inkl. Fotos); Preis/Richtwert je Angebotsart; Kategorie auswählen oder direkt neu anlegen; Status „vergeben“ von Hand (z. B. außerhalb der Website weitergegeben) |
| Fotos (im Stück) | Mehrere auf einmal hochladen, im Browser auf max. 1600 px verkleinert und als WebP gespeichert; Reihenfolge ändern, Beschreibung für Screenreader, löschen |
| Kategorien `/admin/kategorien` | Auswahlmenü mit allen Kategorien (mit Anzahl der Stücke) und „+ Neue Kategorie anlegen“; darunter Formular zum Umbenennen, Sortieren, Löschen bzw. Anlegen; doppelte Namen werden abgefangen. Neue Kategorien gehen auch direkt im Formular eines Stücks |
| Blog `/admin/blog` | Beiträge anlegen (danach zurück zur Liste, neuer Beitrag hervorgehoben), bearbeiten, löschen; Titelbild hochladen, ersetzen, entfernen; Markdown mit Vorschau; Entwurf oder veröffentlicht |
| Newsletter `/admin/newsletter` | Übersicht aller Newsletter mit Datum und Versandstand („12 von 15 zugestellt“, aktualisiert sich während des Versands); Klick zeigt den Inhalt (`/admin/newsletter/:id`). „+ Neuer Newsletter“ (`/admin/newsletter/neu`): schreiben mit Vorschau, senden mit Rückfrage, danach zurück zur Übersicht |
| Nachrichten `/admin/nachrichten` | Filter Neu/Beantwortet/Archiv; „Antworten“ öffnet das E-Mail-Programm und markiert als beantwortet; archivieren, löschen |
| Spenden `/admin/spenden` | Empfänger bearbeiten, hinzufügen, (de)aktivieren, Reihenfolge; Link zur Spendenseite wird geprüft |
