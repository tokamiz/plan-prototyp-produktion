# Angebotsarten und Spenden

[← Zur Übersicht](../DOCUMENTATION.md)

## Die drei Angebotsarten

| Art | Anzeige auf der Seite | Preis | Button |
|---|---|---|---|
| **Verkauf** | „25 €“ | Fester Preis | „Kaufen anfragen“ |
| **Gegen Spende** | „Gegen Spende (Richtwert 10 €)“ | Frei wählbar, Richtwert optional | „Mit Spende anfragen“ |
| **Geschenk** | „Zu verschenken“ | Kostenlos | „Haben möchten“ |

- Alle drei Arten landen im selben Korb und werden mit **einer** Anfrage abgeschickt.
- Bei Spenden-Stücken ist der Wunschbetrag mit dem Richtwert vorbelegt und kann geändert werden (E41).
- Die Übersicht lässt sich nach Angebotsart filtern, z. B. „Nur Geschenke anzeigen“.
- Pro Person sind höchstens **3 offene Geschenk-Anfragen** gleichzeitig möglich (E14).

## Spenden-Empfänger

Die Admin pflegt eine Liste von **Spenden-Empfängern**:

- **Ausgewählte Organisationen**, jeweils mit Name, kurzer Beschreibung, Logo (optional) und Link zur Spendenseite der Organisation
- **„Direkt an uns“**: für alle, die die Organisationen nicht unterstützen möchten oder der Familie einen Gefallen tun wollen. Der Text ist frei wählbar.

**Aktuelle Spenden-Empfänger** (Start-Einstellung per Migration
`20261105150000_donation_recipients.sql`, danach im Admin-Bereich änderbar):

| Empfänger | Spendenseite |
|---|---|
| Direkt an uns | – (Bezahlung bei der Übergabe) |
| Igelhilfe Radebeul e. V. | <https://igelhilfe-radebeul.de/Spenden/> |
| Caritas im Bistum Osnabrück | <https://www.caritas-os.de/spenden/> |
| Ärzte ohne Grenzen | <https://www.aerzte-ohne-grenzen.de/online-spenden> |

Die Links wurden am 05.11.2026 geprüft. Bei der Caritas führen die direkten
„Jetzt spenden“-Formulare ins Leere (Fehler 410), deshalb verweisen wir auf die
allgemeine Spendenseite mit Spendenkonto. Spendenlinks sollten gelegentlich
geprüft werden.

Enthält der Korb Spenden-Stücke, wählt man beim Absenden **einen Empfänger für
die ganze Anfrage** und trägt pro Stück einen Wunschbetrag ein.

```mermaid
flowchart TD
    A["Korb enthält Spenden-Stücke"] --> B["Wunschbetrag pro Stück eintragen"]
    B --> C{"Empfänger wählen"}
    C -->|"Organisation"| D["Anfrage wird gesendet"]
    C -->|"Direkt an uns"| D
    D --> E{"Admin bestätigt Anfrage"}
    E -->|"Organisation"| F["Person spendet selbst über den<br/>Link auf der Spendenseite der Organisation<br/>→ Quittung kommt von der Organisation"]
    E -->|"Direkt an uns"| G["Bezahlung bei Übergabe<br/>bar, Überweisung oder PayPal"]
    F --> H["Übergabe des Stücks"]
    G --> H
```

**Warum direkt an die Organisation (E11)?** Die Familie muss kein fremdes Geld
annehmen und weiterleiten. Die Spende ist für die Organisation nachvollziehbar,
und wer eine Spendenquittung möchte, bekommt sie von dort. Weil der Flohmarkt
für Verwandte, Freunde, Bekannte und gute Menschen gedacht ist, beruht das auf Vertrauen: Die
Seite prüft nicht, ob die Spende tatsächlich eingegangen ist.

## Abholfrist

Reservierte Stücke müssen innerhalb von **10 Tagen ab dem Absenden der Anfrage**
abgeholt werden (E32). Beim Absenden, in der Bestätigung und unter `/konto`
steht der Hinweis:

> Bitte hole das Stück innerhalb von 10 Tagen ab. Wenn das nicht klappt, gib uns
> bitte rechtzeitig Bescheid. Sonst wird die Reservierung automatisch storniert.

- Unter `/konto` sieht man bei jeder Anfrage „Abholung bis …“.
- Besitzer und Admin sehen die Frist bei jeder Anfrage und können sie verlängern („+7 Tage“).
- Jede Nacht storniert die Datenbank abgelaufene Anfragen automatisch (`pg_cron`). Die anfragende Person bekommt eine E-Mail, und die Stücke sind wieder verfügbar.
- Die Frist ist als Einstellung `pickup_days()` hinterlegt und lässt sich an einer Stelle ändern.

## Warteliste

Ist ein Stück **reserviert**, aber noch nicht abgeholt, kann man sich auf die
Warteliste setzen (E28).

```mermaid
flowchart TD
    R["Stück ist reserviert"] --> D["Detailseite zeigt:<br/>„Benachrichtige mich, wenn es wieder frei wird“"]
    D --> E["Person trägt sich ein (Login nötig)"]
    E --> W{"Was passiert mit der Reservierung?"}
    W -->|"storniert oder Frist abgelaufen"| F["Stück wieder verfügbar"]
    W -->|"abgeholt"| G["Stück vergeben"]
    F --> M1["Alle Wartenden bekommen gleichzeitig eine E-Mail:<br/>„Das Stück ist wieder frei“"]
    G --> M2["Alle Wartenden bekommen eine E-Mail:<br/>„Leider vergeben, schau dich gern weiter um“"]
    M1 --> L["Warteliste wird geleert"]
    M2 --> L
    M1 --> A["Wer zuerst anfragt, bekommt das Stück"]
```

**Regeln**

- Eintragen geht nur bei **reservierten** Stücken. Verfügbare Stücke fragt man einfach an.
- Pro Person und Stück gibt es nur **einen** Eintrag.
- Wer das Stück selbst reserviert hat, kann sich nicht eintragen.
- Alle Wartenden werden **gleichzeitig** benachrichtigt; wer zuerst anfragt, bekommt das Stück (E29).
- Auch wenn das Stück endgültig vergeben ist, bekommen alle Bescheid (E30).
- Unter `/konto` sieht man seine Wartelisten-Einträge und kann sich austragen.

**Was Besucher auf der Detailseite sehen (E31)**

| Wartende | Anzeige |
|---|---|
| 0 | „Du wärst die erste Person auf der Warteliste.“ |
| 1–3 | „Es warten bereits Personen darauf.“ |
| mehr als 3 | „Mehr als 3 Personen warten darauf.“ |

Eine genaue Zahl gibt es öffentlich nicht. So weiß man, ob man nicht die erste
Person ist, und kann sich überlegen, ob man sich trotzdem einreiht. Die Admin
sieht die genaue Zahl im Admin-Bereich.
