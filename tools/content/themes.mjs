/* Thema's en groepen voor de handmatig samengestelde inhoud (tools/content/).
 *
 * Elke inhoudsmodule hangt haar atomen aan een thema uit deze lijst, of aan
 * een bestaand thema uit de cursus (zie EXISTING_THEMES). Een thema zonder
 * atomen verschijnt niet op het scherm, dus een lijst per unidad is veilig. */

const UNITS = {
  1: 'Caminando', 2: 'Tengo planes', 3: 'Casa nueva, vida nueva', 4: 'Mirador',
  5: 'El gusto de aprender', 6: 'Te lo compro', 7: '¡Qué descanso!', 8: 'Mirador',
};

export const CONTENT_GROUPS = [
  { id: 'g-toetsen', title: 'Toetsen', emoji: '📝' },
  { id: 'g-luisteren', title: 'Luisteren en lezen', emoji: '🎧' },
];

const grammar = (id, label, emoji, section) =>
  ({ id, label, emoji, group: 'g-grammatica', ...(section ? { section } : {}) });

const IN_SENTENCES = 'Werkwoorden in zinnen';

export const CONTENT_THEMES = [
  grammar('gr-wederkerend', 'Wederkerende werkwoorden', '🪞'),
  grammar('gr-persoonlijke-a', 'De persoonlijke a', '👤'),
  grammar('gr-aanwijzend', 'Este, ese en aquel', '👉'),
  grammar('gr-bezittelijk', 'Bezittelijke voornaamwoorden', '🔑'),
  grammar('gr-voorwerp', 'Lijdend en meewerkend voorwerp', '🎁'),
  grammar('gr-perfecto-indefinido', 'Perfecto of indefinido?', '⏪'),
  grammar('gr-indefinido-imperfecto', 'Indefinido of imperfecto?', '🕰️'),
  grammar('gr-imperativo', 'De gebiedende wijs', '📢'),
  grammar('gr-desde-hace', 'Desde, hace en desde hace', '⏳'),
  grammar('gr-woordkeuze', 'Het juiste woord', '🎯'),
  grammar('gr-geslacht-getal', 'Geslacht en getal: maak het passend', '👫'),
  grammar('gr-zin-presente', 'Presente', '•', IN_SENTENCES),
  grammar('gr-zin-indefinido', 'Indefinido', '•', IN_SENTENCES),
  grammar('gr-zin-imperfecto', 'Imperfecto', '•', IN_SENTENCES),
  grammar('gr-zin-perfecto', 'Perfecto', '•', IN_SENTENCES),
  grammar('gr-zin-futuro', 'Futuro en condicional', '•', IN_SENTENCES),
  grammar('gr-zin-gerundio', 'Estar + gerundio', '•', IN_SENTENCES),

  grammar('gr-gustar', 'Gustar, encantar en doler', '❤️'),
  grammar('gr-por-para', 'Por of para?', '↔️'),

  // Basiswoorden die de cursus als gekend veronderstelt (tools/content/a1-basics.mjs).
  { id: 'getallen', label: 'Getalwoorden: uno, dos, primero', emoji: '🔤', group: 'g-dagelijks' },
  // Berekende getallen (tools/content/numerals.mjs): enkel atomen van de soort
  // numeral, want dan start ▶ of ¡Vamos! de getallenles (isNumbers in js/data.js).
  { id: 'getallen-los', label: 'Tot 100 mln', emoji: '🔢', group: 'g-getallen' },
  { id: 'getallen-zin', label: 'In een zin', emoji: '💬', group: 'g-getallen' },
  { id: 'getallen-jaar', label: 'Datum, jaar', emoji: '📅', group: 'g-getallen' },
  { id: 'getallen-uur', label: 'Het uur', emoji: '🕒', group: 'g-getallen' },
  { id: 'getallen-prijs', label: 'Prijzen', emoji: '💶', group: 'g-getallen' },
  { id: 'waar-is-het', label: 'Waar is het? (voor, achter, op …)', emoji: '📍', group: 'g-huis' },
  // Thema's naar betekenis, niet naar het hoofdstuk waar een woord in staat.
  { id: 'cultuur', label: 'Cultuur en geschiedenis', emoji: '🏛️', group: 'g-vrijetijd' },

  // balanced: een les trekt evenveel uit woorden, werkwoorden, grammatica en
  // vaardigheden (js/scheduler.js, drawBalanced).
  { id: 'examen-u1-estres', label: 'Primer test con estrés', emoji: '🎯', group: 'g-toetsen', balanced: true },
  { id: 'examen-u2-estres', label: 'Segundo test con estrés', emoji: '🎯', group: 'g-toetsen', balanced: true },
  { id: 'examen-u1', label: 'Unidad 1 sin estrés', emoji: '🎓', group: 'g-toetsen' },
  { id: 'examen-u2', label: 'Unidad 2 sin estrés', emoji: '🎓', group: 'g-toetsen' },
  { id: 'toets-u1', label: 'Toets unidad 1', emoji: '📝', group: 'g-toetsen' },
  { id: 'instaptoets', label: 'Instaptoets 1.2', emoji: '🚪', group: 'g-toetsen' },
  { id: 'mirador-u4', label: 'Mirador unidad 4', emoji: '🔭', group: 'g-toetsen' },
  { id: 'mirador-u8', label: 'Mirador unidad 8', emoji: '🔭', group: 'g-toetsen' },

  ...Object.entries(UNITS).map(([n, title]) => ({
    id: `luister-u${n}`, label: `Dialogen · ${n}. ${title}`, emoji: '🎧', group: 'g-luisteren', section: 'Luisteren',
  })),
  ...Object.entries(UNITS).map(([n, title]) => ({
    id: `lezen-u${n}`, label: `Teksten · ${n}. ${title}`, emoji: '📖', group: 'g-luisteren', section: 'Lezen',
  })),
  { id: 'klemtoon', label: 'Welke lettergreep krijgt de klemtoon?', emoji: '🗣️', group: 'g-luisteren', section: 'Uitspraak' },
];

/* Bestaande thema's uit de cursus waar nieuwe grammatica-atomen ook in mogen. */
export const EXISTING_THEMES = [
  'eigenschappen', 'bijwoord', 'vergelijken', 'voornaamwoorden', 'onbepaalde-voornaamwoorden',
  'interrogativos', 'bijvoeglijk-naamwoord', 'ser-estar', 'verleden-tijden',
  // Woordenschat uit tools/content/a1-basics.mjs.
  'kleuren', 'dagen-en-maanden', 'ww-denken',
  // Berekende getallen, uren en prijzen uit tools/content/numerals.mjs.
  'tijd-en-uur', 'winkelen',
  // Woordenschat uit tools/content/test-con-estres.mjs.
  'weer', 'kleding', 'ww-eten', 'meubels', 'apparaten',
  // Woordenschat uit tools/content/woorden-u2.mjs.
  'afspreken-en-plannen', 'huis', 'spel', 'vrije-tijd', 'hobbys', 'sport', 'muziekinstrumenten',
  'mensen', 'aardrijkskunde', 'plaatsen-en-natuur', 'dieren-en-planten', 'restaurant',
  'zoetigheden', 'dranken', 'vlees', 'fruit', 'bereiding', 'nationaliteiten-europa',
  'opdrachtentaal', 'ww-praten', 'ww-leren', 'ww-dingen', 'ww-overig',
  // Woordenschat uit tools/content/test2-con-estres.mjs.
  'telefoneren',
];

/** Thema-id's per groep, in schermvolgorde. */
export const contentThemesOf = groupId =>
  CONTENT_THEMES.filter(t => t.group === groupId).map(t => t.id);
