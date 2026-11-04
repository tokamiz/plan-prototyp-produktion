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
        Post["/news/:slug"]
        Login["/login"]
        Reg["/registrieren"]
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
    Detail -->|Frage zu diesem Stück| Kontakt
    Korb -->|Anfrage| Login
    Login --> Konto
    Login -->|Rolle admin| Dash
    Dash --> AStuecke & ABlog & AAnfragen & ASpenden & ANews & ANachr
```

**Öffentlich**

| Seite | Inhalt |
|---|---|
| `/` | Hero, „So funktioniert's“ (Kaufen, Spenden, Verschenken), Über uns, neueste Stücke, News-Feed, Newsletter-Formular |
| `/stuecke` | Übersicht mit Filter nach Kategorie, Angebotsart und Status |
| `/stuecke/:slug` | Bildergalerie, Zustand, Alter, Geschichte, Angebotsart, „In den Korb“, „Frage zu diesem Stück“. Bei reservierten Stücken: grobe Angabe zur Warteliste und „Benachrichtige mich, wenn es wieder frei wird“ |
| `/korb` | Stücke, Wunschbeträge für Spenden, Empfänger-Auswahl, Nachricht, Hinweis zur Abholfrist von 10 Tagen, „Anfrage senden“ |
| `/news`, `/news/:slug` | Blog |
| `/login`, `/registrieren` | Anmeldung |
| `/konto` | Eigene Anfragen mit Status und „Abholung bis …“, offene Anfragen stornieren, bei Spenden der Link zum Empfänger; eigene Wartelisten-Einträge mit „Austragen“ |
| `/kontakt` | Kontaktformular: Name, E-Mail, Betreff, Nachricht. Kommt man von einem Stück, ist es vorausgewählt. Eingeloggte Nutzer finden Name und E-Mail schon ausgefüllt |
| `/newsletter/bestaetigt`, `/newsletter/abgemeldet` | Rückmeldungen |
| `/impressum`, `/datenschutz` | Pflichtseiten |

**Admin**

| Bereich | Funktionen |
|---|---|
| Übersicht | Zahl der Abonnenten, offene Anfragen, neue Nachrichten, Stücke je Angebotsart und Status |
| Stücke | Anlegen, bearbeiten, löschen, Bilder hochladen, Angebotsart und Status ändern; genaue Zahl der Wartenden bei reservierten Stücken |
| Blog | Artikel anlegen und löschen, Titelbild hochladen |
| Anfragen | Bestätigen, abschließen (→ `given`), stornieren (→ wieder `available`); Abholfrist sehen und verlängern („+7 Tage“); Anfragen mit bald ablaufender Frist hervorgehoben |
| Spenden-Empfänger | Organisationen anlegen, bearbeiten, deaktivieren; Text für „Direkt an uns“ |
| Newsletter | Verfassen, Vorschau, an alle bestätigten Abonnenten senden, Verlauf |
| Nachrichten | Liste mit Filter (neu, beantwortet, archiviert), Nachricht lesen, „Antworten“ öffnet das E-Mail-Programm, Status ändern, löschen |
