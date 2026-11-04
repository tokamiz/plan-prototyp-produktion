# Angebotsarten und Spenden

[← Zur Übersicht](../DOCUMENTATION.md)

## Die drei Angebotsarten

| Art | Anzeige auf der Seite | Preis | Button |
|---|---|---|---|
| **Verkauf** | „25 €“ | Fester Preis | „Kaufen anfragen“ |
| **Gegen Spende** | „Gegen Spende (Richtwert 10 €)“ | Frei wählbar, Richtwert optional | „Mit Spende anfragen“ |
| **Geschenk** | „Zu verschenken“ | Kostenlos | „Haben möchten“ |

- Alle drei Arten landen im selben Korb und werden mit **einer** Anfrage abgeschickt.
- Die Übersicht lässt sich nach Angebotsart filtern, z. B. „Nur Geschenke anzeigen“.
- Pro Person sind höchstens **3 offene Geschenk-Anfragen** gleichzeitig möglich (E14).

## Spenden-Empfänger

Die Admin pflegt eine Liste von **Spenden-Empfängern**:

- **Ausgewählte Organisationen**, jeweils mit Name, kurzer Beschreibung, Logo (optional) und Link zur Spendenseite der Organisation
- **„Direkt an uns“**: für alle, die die Organisationen nicht unterstützen möchten oder der Familie einen Gefallen tun wollen. Der Text ist frei wählbar.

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
