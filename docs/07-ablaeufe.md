# Abläufe

[← Zur Übersicht](../DOCUMENTATION.md)

## Anfrage senden

```mermaid
sequenceDiagram
    actor K as Kunde
    participant A as React-App
    participant DB as Supabase Postgres

    K->>A: Stücke in den Korb legen (auch als Gast)
    K->>A: „Anfrage senden“
    alt nicht eingeloggt
        A-->>K: Weiter zum Login, Korb bleibt erhalten
    end
    A->>DB: rpc request_order(items, empfänger, nachricht)
    Note over DB: Eine Transaktion:<br/>1. Stücke noch available?<br/>2. Geschenk-Grenze eingehalten?<br/>3. Empfänger gesetzt bei Spenden?<br/>4. Stücke → reserved<br/>5. pro Besitzer eine Anfrage anlegen<br/>(orders + order_items)
    alt alles in Ordnung
        DB->>DB: Trigger: Postausgang<br/>„Neue Anfrage“ an Besitzer,<br/>„Anfrage erhalten“ an Kunde
        DB-->>A: Anfrage-IDs (eine pro Besitzer)
        A-->>K: /konto mit Bestätigung, Korb wird geleert
    else Stück schon vergeben
        DB-->>A: Fehler product_unavailable mit betroffenen Stücken
        A-->>K: Betroffene Stücke werden im Korb markiert
    end
```

**E-Mails rund um eine Anfrage** (alle über den Postausgang, E33/E39):

| Ereignis | Empfänger | E-Mail |
|---|---|---|
| Anfrage gesendet | Besitzer (im Abschlussprojekt: Admin) | „Neue Anfrage“ mit Stücken, Nachricht und Kontaktdaten |
| Anfrage gesendet | Kunde | „Anfrage erhalten“ mit Abholfrist und Spenden-Empfänger |
| Admin bestätigt | Kunde | „Anfrage bestätigt“, bei Organisationen mit Link zur Spendenseite |
| Admin storniert | Kunde | „Anfrage storniert“ |
| Kunde storniert selbst | – | keine Mail (er weiß es ja) |
| Abholfrist abgelaufen | Kunde | „Reservierung abgelaufen“ (siehe unten) |

## Newsletter-Anmeldung (Double-Opt-in)

```mermaid
sequenceDiagram
    actor B as Besucher
    participant A as React-App
    participant F as Edge Functions
    participant DB as Postgres
    participant M as Brevo (lokal: Mailpit)

    B->>A: E-Mail eintragen
    A->>A: Validierung (Zod)
    A->>F: newsletter-subscribe
    F->>DB: subscriber anlegen (pending)
    F->>M: Bestätigungsmail mit Link
    F-->>A: „Bitte E-Mail bestätigen“
    B->>F: Klick auf Link (newsletter-confirm)
    F->>DB: status → confirmed, confirmed_at
    F-->>B: Weiterleitung /newsletter/bestaetigt
```

## Newsletter versenden

```mermaid
sequenceDiagram
    actor Ad as Admin
    participant A as React-App (/admin)
    participant F as newsletter-send
    participant DB as Postgres
    participant M as Brevo

    Ad->>A: Betreff und Text (Markdown), Vorschau
    A->>F: Senden (mit Login-Token)
    F->>DB: Ist Aufrufer Admin?
    F->>DB: alle confirmed subscribers
    loop pro Abonnent, max. 300/Tag
        F->>M: Mail mit persönlichem Abmelde-Link
    end
    F->>DB: newsletters-Eintrag (recipient_count)
    F-->>A: „An N Abonnenten gesendet“
```

## Kontaktformular

```mermaid
sequenceDiagram
    actor B as Besucher
    participant A as React-App
    participant F as contact-submit
    participant DB as Postgres
    participant M as Brevo (lokal: Mailpit)
    actor Ad as Admin

    B->>A: /kontakt oder „Frage zu diesem Stück“
    A->>A: Validierung (Zod), Honeypot, Mindest-Ausfüllzeit
    A->>F: Name, E-Mail, Betreff, Nachricht, ggf. Stück
    F->>F: Erneute Prüfung, max. 5 Nachrichten pro Stunde
    F->>DB: contact_messages anlegen (status new)
    F->>M: Benachrichtigung an Admin, Reply-To = Besucher
    F-->>A: „Danke, wir melden uns“
    M-->>Ad: E-Mail „Neue Nachricht“
    Ad->>A: /admin/nachrichten
    Ad->>Ad: „Antworten“ öffnet eigenes E-Mail-Programm
    Ad->>A: Status → answered
```

- Die Prüfung im Browser ist nur Komfort. Die Edge Function prüft alles noch einmal, weil man sie auch direkt aufrufen könnte.
- Schlägt der Mailversand fehl, ist die Nachricht trotzdem gespeichert und im Admin-Bereich sichtbar.

## Warteliste und Abholfrist

```mermaid
sequenceDiagram
    actor W as Wartende Person
    actor K as Kunde (hat reserviert)
    participant A as React-App
    participant DB as Postgres
    participant C as pg_cron
    participant O as outbox-send
    participant M as Brevo (lokal: Mailpit)

    K->>A: Anfrage senden
    A->>DB: request_order → Stück reserved, Abholung bis +10 Tage
    W->>A: Detailseite: „Mehr als 3 Personen warten darauf“
    W->>A: „Benachrichtige mich“
    A->>DB: rpc join_waitlist(stück)
    Note over DB: Prüft: reserviert? nicht selbst reserviert?<br/>nicht schon eingetragen?

    alt Kunde meldet sich nicht innerhalb von 10 Tagen
        C->>DB: täglich 03:15 Uhr: expire_reservations()
        DB->>DB: Anfrage → cancelled (expired), Stück → available
        DB->>DB: Postausgang: „Reservierung abgelaufen“ an Kunde
    else Kunde oder Admin storniert
        A->>DB: Anfrage → cancelled, Stück → available
    end
    DB->>DB: Trigger: Postausgang „wieder frei“ an alle Wartenden,<br/>Warteliste leeren
    C->>O: alle 5 Minuten
    O->>DB: unversendete Mails holen
    O->>M: verschicken
    O->>DB: sent_at setzen (bei Fehler: attempts + 1, später erneut)
    M-->>W: „Das Stück ist wieder frei“
    W->>A: Schnell anfragen – wer zuerst kommt, bekommt es
```

- Kann jemand nicht rechtzeitig abholen, meldet er sich bei der Admin (Kontaktformular, E-Mail oder Telefon). Die Admin verlängert die Frist im Admin-Bereich.
- Alle E-Mails, die die Datenbank auslöst, laufen über den Postausgang `email_outbox` (E33).
