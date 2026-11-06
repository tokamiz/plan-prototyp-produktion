# Ein freundlicher Flohmarkt – Dokumentation

> *Verkaufen, verschenken, weitergeben.*

Hier beginnt die Projektdokumentation. Die einzelnen Themen liegen im Ordner
[`docs/`](docs/), jeweils mit Grafiken. Die Grafiken sind als
[Mermaid](https://mermaid.js.org) geschrieben. GitHub stellt sie direkt dar, in
VS Code geht das mit der Erweiterung *Markdown Preview Mermaid Support*.

**Stand:** 6. November 2026 · **Status:** Funktional fertig und getestet; als Nächstes Deployment, danach Design und Texte

## Inhalt

| Dokument | Worum es geht |
|---|---|
| [Aufgabe](docs/00-aufgabe.md) | Die originale Aufgabenstellung der App Akademie |
| [Idee und Anforderungen](docs/01-idee-und-anforderungen.md) | Was wir bauen und welche Anforderungen die Aufgabe stellt |
| [Entscheidungsprotokoll](docs/02-entscheidungen.md) | Alle Entscheidungen mit Begründung und verworfenen Alternativen |
| [Recherche: Zero-Cost-Dienste](docs/03-recherche.md) | Vergleich der kostenlosen Dienste, Kosten, Grenzen, Quellen |
| [Architektur und Sicherheit](docs/04-architektur.md) | Wie die Bausteine zusammenspielen, Rechte und Sicherheit |
| [Angebotsarten und Spenden](docs/05-angebote-und-spenden.md) | Verkauf, Spende, Geschenk und die Auswahl der Spenden-Empfänger |
| [Datenmodell](docs/06-datenmodell.md) | Tabellen, Beziehungen, Lebenszyklen |
| [Abläufe](docs/07-ablaeufe.md) | Anfrage senden, Newsletter-Anmeldung und -Versand, Kontaktformular |
| [Seiten](docs/08-seiten.md) | Alle Seiten der öffentlichen Website und des Admin-Bereichs, inklusive Kontaktformular |
| [Lokale Entwicklung und Deployment](docs/09-entwicklung-und-deployment.md) | Lokal entwickeln mit Docker, online bringen |
| [Rechtliche Hinweise](docs/10-rechtliches.md) | Privatverkauf, Spenden, Newsletter, Pflichtseiten |
| [Erweiterungen und Zeitplan](docs/11-erweiterungen-und-zeitplan.md) | Spätere Ausbaustufen und der Zwei-Wochen-Plan |
| [Reflexion](docs/12-reflexion.md) | Abschluss-Reflexion: Gedanken zum Projekt und zur Frage, ob KI eine Agentur ersetzt |

## Kurz zusammengefasst

- **Was:** Flohmarkt für viele alte Sachen, die wir an Verwandte, Freunde, Bekannte und einfach gute Menschen weitergeben möchten
- **Angebote:** Verkauf, gegen Spende (an ausgewählte Organisationen oder direkt an uns), Geschenk
- **Technik:** React + Vite + TypeScript, Supabase, Brevo, Cloudflare Pages
- **Kosten:** nur die Domain, ca. 5–15 € pro Jahr
