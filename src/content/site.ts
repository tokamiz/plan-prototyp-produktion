/**
 * Alle festen Texte der Website an einer Stelle.
 * Zum Ändern einfach die Texte zwischen den Anführungszeichen bearbeiten.
 */
export const site = {
  name: 'Ein freundlicher Flohmarkt',
  slogan: 'Verkaufen, verschenken, weitergeben.',

  hero: {
    title: 'Alte Schätze suchen ein neues Zuhause',
    text:
      'Wir haben viele alte Sachen, die wir gerne an Verwandte, Freunde, Bekannte und einfach gute Menschen weitergeben möchten: Dazu gehören Geschirr, Bücher und teils historische Stücke.',
    cta: 'Stücke ansehen',
  },

  howItWorks: [
    {
      offer: 'sale',
      title: 'Kaufen',
      text: 'Zum angegebenen Preis. Bezahlt wird bei der Übergabe.',
      link: '/stuecke?art=verkauf',
    },
    {
      offer: 'donation',
      title: 'Gegen Spende',
      text: 'Du bestimmst den Betrag und ob er an eine Organisation oder an uns geht.',
      link: '/stuecke?art=spende',
    },
    {
      offer: 'gift',
      title: 'Geschenkt',
      text: 'Einfach anfragen und abholen. Bis zu drei Geschenke gleichzeitig.',
      link: '/stuecke?art=geschenk',
    },
  ],

  steps: [
    'Stücke in den Korb legen',
    'Anfrage senden – die Stücke werden für dich reserviert',
    'Wir melden uns und vereinbaren die Übergabe innerhalb von 10 Tagen',
  ],

  about: {
    title: 'Über uns',
    // TODO(Auftraggeberin): eigenen Text einsetzen
    paragraphs: [
      'Hinter dem freundlichen Flohmarkt steht eine Familie, die beim Aufräumen viele Dinge gefunden hat, die zu schade zum Wegwerfen sind.',
      'Uns ist wichtig, dass die Stücke bei Menschen landen, die sich darüber freuen. Deshalb kann man bei uns nicht nur kaufen, sondern auch gegen eine Spende mitnehmen oder sich etwas schenken lassen.',
    ],
  },

  privateSaleNote: 'Privatverkauf: keine Garantie, keine Rücknahme.',

  // TODO(Auftraggeberin): vor der Veröffentlichung ausfüllen
  legal: {
    impressum: [
      'Angaben gemäß § 5 DDG',
      '[Vorname Nachname]',
      '[Straße Hausnummer]',
      '[PLZ Ort]',
      'E-Mail: [adresse@example.de]',
    ],
    datenschutz: [
      'Diese Seite ist ein Platzhalter. Vor der Veröffentlichung muss hier die vollständige Datenschutzerklärung stehen.',
      'Zu nennen sind u. a.: Supabase (Datenbank, Login, Speicher; Region EU), Brevo (E-Mail-Versand), Cloudflare (Hosting), die Verarbeitung bei Anfragen, Warteliste, Newsletter (Double-Opt-in) und Kontaktformular sowie die Löschfristen.',
    ],
  },
} as const
