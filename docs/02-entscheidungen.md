# Entscheidungsprotokoll

[← Zur Übersicht](../DOCUMENTATION.md)

Jede Entscheidung mit Begründung, damit man später nachvollziehen kann, *warum*
etwas so gebaut ist.

| # | Entscheidung | Begründung | Verworfene Alternativen |
|---|---|---|---|
| E1 | **Thema:** Flohmarkt für viele alte Sachen, die wir an Verwandte, Freunde, Bekannte und einfach gute Menschen weitergeben möchten | Echtes Bedürfnis, echte Inhalte | Fiktiver Shop |
| E2 | **Name:** „Ein freundlicher Flohmarkt“ | Passt zum persönlichen Kreis und zu Geschenken und Spenden. Domain-Vorschlag: `freundlicher-flohmarkt.de` | „Digitaler Flohmarkt“ (Arbeitstitel) |
| E3 | **Keine Kreditkarte** bei irgendeinem Dienst | Vorgabe der Auftraggeberin; schließt versteckte Kosten aus | – |
| E4 | **Backend: Supabase Free** | Als einzige Option ohne Kreditkarte deckt es Auth, Datenbank, Bild-Speicher und Server-Funktionen ab | Firebase Spark (kein Storage, keine Functions), Firebase Blaze (Kreditkarte) |
| E5 | **E-Mail: Brevo Free** | 300 Mails/Tag, API, keine Kreditkarte | Mailchimp Free (seit 2026 nur 250 Kontakte, 500 Mails/Monat) |
| E6 | **Abonnenten in eigener Datenbank** speichern, Brevo nur als Versanddienst | Mail-Dienst bleibt austauschbar, Statistik ohne fremde API | Abonnentenliste nur bei Brevo |
| E7 | **Hosting: Cloudflare Pages** | Unbegrenzte Bandbreite für statische Dateien, kommerzielle Nutzung erlaubt | Vercel Hobby (nicht-kommerziell), GitHub Pages (nicht für Shops gedacht), Netlify (geringere Limits) |
| E8 | **Frontend: React + Vite + TypeScript + Tailwind** | Verbreitet, gut dokumentiert, TypeScript fängt Fehler früh ab | Flutter Web (schlechter für SEO), Hugo (Login und Shop schwierig) |
| E9 | **Drei Angebotsarten:** Verkauf, gegen Spende, Geschenk | Wunsch der Auftraggeberin; passt zum freundlichen Charakter | Nur Verkauf |
| E10 | **Spende mit Empfänger-Auswahl:** ausgewählte Organisationen oder direkt an die Familie | Wunsch der Auftraggeberin; wer die Organisationen nicht unterstützen möchte, kann direkt geben | Feste Spende nur an die Familie |
| E11 | **Spenden an Organisationen gehen direkt dorthin**, über deren eigene Spendenseite | Die Familie muss kein Geld weiterleiten; die Organisation stellt bei Bedarf selbst eine Spendenquittung aus | Familie sammelt und leitet weiter |
| E12 | **Anfrage statt Bezahlung**; Stücke werden sofort reserviert | Aufgabe verlangt keine Zahlung; passt zur persönlichen Übergabe | Stripe Checkout (später möglich, siehe [Erweiterungen](11-erweiterungen-und-zeitplan.md)) |
| E13 | **Reservierung in einer Datenbank-Transaktion** (`request_order`) | Ein Unikat kann nicht zweimal vergeben werden | Prüfung nur im Frontend |
| E14 | **Höchstens 3 offene Geschenk-Anfragen pro Person** | Fairness: nicht eine Person räumt alles ab | Keine Grenze |
| E15 | **Warenkorb im Browser** (localStorage); Login erst beim Absenden | Gäste können stöbern und sammeln | Korb in der Datenbank |
| E16 | **Weitere Besitzer vorbereitet, nicht gebaut** (`owner_id` an Stücken und Anfragen) | Erweiterbar ohne Umbau; siehe [Erweiterungen](11-erweiterungen-und-zeitplan.md) | Sofort für mehrere Besitzer bauen |
| E17 | **Erst lokal entwickeln, dann deployen** (Supabase lokal mit Docker) | Keine Konten nötig zum Entwickeln; Migrationen werden 1:1 übertragen | Direkt gegen Online-Projekt entwickeln |
| E18 | **Lokale E-Mails gehen an Mailpit**, online an Brevo | Gleicher Code; lokal wird nichts echt verschickt | Getrennter Mail-Code |
| E19 | **Blog-Inhalt als Markdown** | Einfach zu schreiben, sicher (kein rohes HTML) | Rich-Text-Editor |
| E20 | **Bilder vor dem Upload im Browser verkleinern** (WebP) | 1 GB Speicher reicht so für mehrere tausend Bilder | Originale hochladen |
| E21 | **Keep-Alive per GitHub Actions** | Supabase Free pausiert Projekte nach 7 Tagen ohne Aktivität | Bezahltarif |
| E22 | **Kein eigener Node.js-Server**; Supabase ist das Backend. Server-Logik steckt in SQL (Tabellen, Row Level Security, `request_order`) und in Edge Functions (TypeScript auf Deno) | Ein eigener Server müsste rund um die Uhr laufen: kostenlos nur mit Einschlafen (30–60 s Wartezeit), dauerhaft ab ca. 5 €/Monat. Dazu kämen Updates, Sicherheits-Patches und selbstgebaute Login-Logik. Node.js wird nur lokal und in der CI als Werkzeug genutzt (npm, Vite, Tests) | Eigenes Backend mit Node.js/Express auf Render, Railway oder einem VPS |
| E23 | **Kontaktformular** für Fragen und Interesse, auch ohne Login. Nachrichten werden in der Datenbank gespeichert, die Admin bekommt zusätzlich eine E-Mail | Wunsch der Auftraggeberin. In der Datenbank geht nichts verloren, auch wenn eine Mail im Spam landet; die Übersicht im Admin-Bereich zeigt, was noch offen ist | Nur `mailto:`-Link (keine Übersicht, E-Mail-Adresse öffentlich), nur E-Mail ohne Speicherung |
| E24 | **Spam-Schutz ohne Captcha:** verstecktes Feld (Honeypot), Mindest-Ausfüllzeit und höchstens 5 Nachrichten pro E-Mail-Adresse und Stunde | Kein Rätsel für Besucher, keine zusätzlichen Dienste und Cookies. Reicht für eine kleine Seite | Google reCAPTCHA (Datenschutz), Cloudflare Turnstile (kostenlos, als Nachrüstung möglich, falls Spam zunimmt) |
| E25 | **Antworten über das eigene E-Mail-Programm** (Button „Antworten“ öffnet eine Mail an die anfragende Person) | Kein Mail-Postfach in der App nötig; die Unterhaltung läuft wie gewohnt per E-Mail weiter | Antworten direkt aus dem Admin-Bereich (mehr Aufwand, kaum Nutzen) |
| E26 | **Anfragen werden schon jetzt pro Besitzer getrennt** (`orders.owner_id`) | Wenn später Verwandte und Freunde eigene Stücke anbieten, landet jede Anfrage direkt beim richtigen Besitzer. Das jetzt einzubauen kostet kaum Zeit, später wäre es ein Umbau mit Datenmigration | Eine Anfrage für den ganzen Korb, Aufteilung erst später |
| E27 | **Weitere Besitzer nur auf Einladung** durch die Admin, keine offene Registrierung als Besitzer | Passt zum persönlichen Kreis; die Admin behält den Überblick; eine offene Plattform hätte deutlich mehr rechtliche Pflichten | Jede registrierte Person darf Stücke einstellen |
| E28 | **Warteliste für reservierte Stücke**; nur bei reservierten Stücken, nur mit Login, keine doppelte Eintragung, nicht für die Person, die reserviert hat | Unikate: Wer zu spät kommt, hat eine zweite Chance; Absagen bleiben nicht unbemerkt | Keine Warteliste |
| E29 | **Alle Wartenden werden gleichzeitig benachrichtigt; wer zuerst anfragt, bekommt das Stück** | Einfach und verständlich, keine Zeitsteuerung nötig | Reihenfolge mit exklusivem Vorrang (z. B. 48 Stunden) für die erste Person |
| E30 | **Wartende bekommen auch Bescheid, wenn das Stück endgültig vergeben ist** | Niemand wartet vergeblich; passt zum „freundlichen“ Flohmarkt | Keine Nachricht |
| E31 | **Öffentlich nur eine grobe Angabe zur Warteliste:** „Du wärst die erste Person“, „Es warten bereits Personen darauf“ (1–3), „Mehr als 3 Personen warten darauf“ | Man weiß, ob man nicht die erste Person ist, und kann sich überlegen, ob man sich einreiht. Keine genaue Zahl, um keinen Druck auf die reservierende Person auszuüben. Die Admin sieht die genaue Zahl | Genaue Zahl öffentlich, gar keine Angabe |
| E32 | **Abholfrist 10 Tage ab Anfrage**, danach automatische Stornierung (täglich per `pg_cron`). Wer es nicht schafft, meldet sich bei der Admin; Besitzer und Admin können die Frist verlängern | Stücke bleiben nicht wochenlang blockiert; Wartende kommen zum Zug. `pg_cron` ist in Supabase Free enthalten | Manuelle Kontrolle durch die Admin, keine Frist |
| E33 | **Postausgang (`email_outbox`) für E-Mails, die die Datenbank auslöst.** Trigger schreiben die Mail in derselben Transaktion in eine Tabelle; eine Edge Function verschickt sie | Keine Mail geht verloren, auch wenn Brevo kurz nicht erreichbar ist (erneuter Versuch). Die Logik bleibt in SQL testbar | Edge Function direkt aus dem Trigger aufrufen (Mail weg, wenn der Aufruf scheitert) |
| E34 | **Sortierung:** Neueste zuerst (Standard), Preis auf- und absteigend, Name A–Z | Neueste zuerst zeigt Stammbesuchern sofort, was neu ist | Sortierung nach Alter des Stücks (verworfen: Alter ist nur als Text erfasst, z. B. „ca. 1950er“) |
| E35 | **Preis-Sortierung über berechnete Spalte** `sort_price_cents` (Geschenk = 0, Spende = Richtwert oder 0) | Alle drei Angebotsarten lassen sich sinnvoll gemeinsam sortieren; Postgres berechnet den Wert, er kann nicht falsch gesetzt werden | Sortierung im Browser (langsamer, bei vielen Stücken unvollständig) |
| E36 | **Vergebene Stücke standardmäßig ausgeblendet**, per Schalter einblendbar | Die Übersicht zeigt, was man noch bekommen kann; eingeblendet zeigen vergebene Stücke, dass der Flohmarkt lebt | Immer anzeigen, nie anzeigen |
| E37 | **Suche, Filter und Sortierung in der Adresszeile** (URL-Parameter) | Auswahl lässt sich als Link verschicken (z. B. per WhatsApp), Zurück-Button funktioniert | Zustand nur im Speicher der Seite |
| E38 | **Suche mit `ilike` und Trigramm-Index** (`pg_trgm`), deutsche Sortierung über die Sortierregel `de-x-icu` | Einfach, schnell genug für einige tausend Stücke, keine zusätzlichen Dienste | Volltextsuche mit `tsvector` (lohnt sich erst bei viel mehr Text; bleibt als Erweiterung) |
