/* Segundo test con estrés (Spaans 1.2, evaluatie 2, unidad 2 + 3): de
 * herhalingsoefeningen van de lesgever met hun oplossingen, de spreekvragen,
 * de schrijfopdracht "mi tiempo libre", en wat de toets vraagt uit het boek
 * (resumen p. 28 en p. 38), de cursusbundel (indefinido p. 15, apócope p. 50)
 * en het vocabulario extra (telefoneren p. 7, afspreken).
 *
 * Elke oefening heeft een `note` (waarom dit het juiste antwoord is) en een
 * `memo` (een ezelsbrug om het te onthouden): onder een fout antwoord staan
 * ze allebei, met de grammatica-uitleg erbij.
 *
 * Het thema is `balanced` (themes.mjs), net als de eerste toets: een les trekt
 * evenveel uit woorden, werkwoorden, grammatica en vaardigheden. De bestaande
 * atomen die erbij horen staan onderaan in `exams`. */

import { U2_WORDS } from './exams.mjs';

const THEME = 'examen-u2-estres';
const SRC = {
  repaso: 'Herhalingsoefeningen evaluatie 2 · unidad 2+3',
  oral: 'Evaluatie 2 · spreekvragen unidad 2+3',
  p28: 'Sí, claro nuevo 1.2 · resumen unidad 2 (p. 28)',
  p38: 'Sí, claro nuevo 1.2 · resumen unidad 3 (p. 38)',
  curso: 'Cursusbundel Spaans 1.2',
  voc: 'Vocabulario extra',
  extra: 'Test 2 con estrés · extra oefening',
  schrijven: 'Evaluatie 2 · schrijven: mi tiempo libre',
};

/** Een zin met één gat: [es, nl, antwoord, hint?, { note, memo, alt, options, ... }]. */
const sentence = (id, part, srcLabel, instruction, grammarRef, [es, nl, answer, hint, extra = {}]) => {
  const { alt, options, ...rest } = extra;
  return {
    id: `s.estres2.${id}`, kind: 'sentence', theme: THEME, part, srcLabel, instruction,
    ...(grammarRef ? { grammarRef } : {}),
    es, nl,
    blanks: [{ answer, ...(hint ? { hint } : {}), ...(alt ? { alt } : {}), ...(options ? { options } : {}) }],
    ...rest,
  };
};

const sentences = (prefix, part, srcLabel, instruction, grammarRef, rows) =>
  rows.map((row, i) => sentence(`${prefix}-${i + 1}`, part, srcLabel, instruction, grammarRef, row));

const choice = (id, part, srcLabel, prompt, options, answer, extra = {}) => ({
  id: `q.estres2.${id}`, kind: 'choice', theme: THEME, part, srcLabel, prompt, options, answer, ...extra,
});

/** Een rijtje losse vormen: [vraag met ___, antwoord, nl?, alt?]. */
const forms = (id, part, srcLabel, grammarRef, rule, list, extra = {}) => ({
  id: `g.estres2.${id}`, kind: 'grammar', theme: THEME, part, srcLabel, grammarRef, rule,
  examples: list.map(([es, answer, nl, alt]) => ({ es, answer, ...(nl ? { nl } : {}), ...(alt ? { alt } : {}) })),
  ...extra,
});

const vocab = (id, theme, es, nl, pos, extra = {}) => ({
  id: `v.${id}`, kind: 'vocab', theme, es, nl, pos, srcLabel: extra.srcLabel ?? SRC.p38, ...extra,
});

const W = 'woorden';
const V = 'werkwoorden';
const G = 'grammatica';
const S = 'vaardigheden';

/* ------------------------------------------------------------------ */
/* Grammatica-uitleg die nog ontbrak                                   */

const grammar = {
  'gr.saber-poder': {
    title: 'Saber of poder?',
    ref: '6.1.5',
    body: 'Allebei "kunnen", maar niet hetzelfde kunnen.\n'
      + '• saber = iets kunnen omdat je het geleerd hebt (een vaardigheid), of iets weten.\n'
      + '• poder = iets kunnen omdat het mogelijk is, of omdat het mag (toestemming).\n'
      + '¿Sabes tocar el piano? — Kan je piano spelen? (geleerd)\n'
      + '¿Sabe usted dónde está Correos? — Weet u waar het postkantoor is?\n'
      + '¿Puedes venir a la fiesta? — Kan je naar het feest komen? (mogelijk)\n'
      + '¿Puedo pagar con tarjeta? — Mag ik met de kaart betalen? (toestemming)\n'
      + 'Sé nadar, pero hoy no puedo: hace frío. — Ik kan zwemmen, maar vandaag gaat het niet.\n'
      + 'saber: sé, sabes, sabe, sabemos, sabéis, saben · poder: puedo, puedes, puede, podemos, podéis, pueden',
  },
  'gr.voorzetsel-voornaamwoord': {
    title: 'Voorzetsel + voornaamwoord: para mí, contigo',
    ref: '5.1.2',
    body: 'Na een voorzetsel (a, con, de, en, para, por, sin …) gebruik je gewoon él, ella, usted, nosotros, vosotros, ellos, ustedes. '
      + 'Alleen yo en tú veranderen: mí en ti.\n'
      + '• para mí, de ti, sin él, con nosotros, para ustedes\n'
      + '• met con: conmigo en contigo, in één woord (niet: con mí, con ti)\n'
      + '• mí met accent (mi zonder accent = mijn), ti zonder accent\n'
      + '¿Vienes conmigo? — Sí, voy contigo. — Ga je met me mee? Ja, ik ga met je mee.\n'
      + 'Este regalo es para ti. — Dit cadeau is voor jou.\n'
      + 'A mí me gusta el cine, ¿y a ti? — Ik hou van film, en jij?',
  },
  'gr.hoeveelheid': {
    title: 'Hoeveelheden: todos, la mayoría, la mitad …',
    ref: '5.3',
    body: 'Van alles naar niets:\n'
      + '(casi) todos/-as — (bijna) allemaal · muchos/-as — veel · la mayoría (de) — de meesten · '
      + 'la mitad (de) — de helft · algunos/-as — sommigen · pocos/-as — weinig · (casi) nadie — (bijna) niemand\n'
      + 'La mayoría de los españoles vive en un piso. — De meeste Spanjaarden wonen in een appartement.\n'
      + 'Casi nadie tiene jardín en el centro. — Bijna niemand heeft een tuin in het centrum.\n'
      + 'Nog een: telbaar → otro/otra (nooit un otro): ¿Me trae otra cerveza? '
      + 'Ontelbaar → un poco más de: ¿Me trae un poco más de pan?',
  },
  'gr.telefoneren': {
    title: 'Telefoneren',
    ref: '',
    body: '¿Dígame? / ¿Diga? — Hallo? (je neemt op)\n'
      + '¿Está el señor López? — Is meneer López er?\n'
      + '¿Puedo hablar con …? — Mag ik … spreken?\n'
      + '¿De parte de quién? — Wie heb ik aan de lijn?\n'
      + 'Soy Ana González. — Met Ana González.\n'
      + 'Un momento, por favor. — Een ogenblikje.\n'
      + 'En este momento no está. — Hij/zij is er op dit moment niet.\n'
      + 'Está comunicando. — Hij/zij is in gesprek.\n'
      + '¿Quiere dejar un mensaje / un recado? — Wilt u een bericht achterlaten?\n'
      + 'Se ha equivocado de número. — U hebt zich vergist van nummer.',
  },
  'gr.afspreken': {
    title: 'Afspreken: voorstellen, aanvaarden, weigeren',
    ref: '',
    body: 'Voorstellen: ¿Por qué no …? · ¿Tienes ganas de …? · ¿Te apetece …? · ¿Vienes conmigo a …? · ¿Y si vamos a …?\n'
      + 'Aanvaarden: Vale. · Perfecto. · De acuerdo. · Sí, buena idea. · Con mucho gusto. · ¡Qué bien!\n'
      + 'Weigeren (altijd met een reden, na "es que"): Qué pena, pero no puedo, es que … · Lo siento, es que tengo un examen. · Mejor la semana próxima.\n'
      + 'Tijd en plaats: ¿A qué hora quedamos? — ¿Qué tal a las siete? · ¿Dónde quedamos? — ¿Qué tal delante del cine?',
  },
};

/* ------------------------------------------------------------------ */
/* Woorden die nog ontbraken (resumen p. 38, spreekvragen, afspreken)  */

const words = [
  // describir un piso (p. 38)
  vocab('tranquilo-a', 'huis', 'tranquilo/-a', ['rustig', 'kalm'], 'adj', { memo: 'Vgl. Engels tranquil en tranquillizer (een kalmeermiddel). Het tegendeel is ruidoso.' }),
  vocab('ruidoso-a', 'huis', 'ruidoso/-a', ['lawaaierig', 'luidruchtig'], 'adj', { memo: 'Van el ruido = het lawaai (vgl. Frans le bruit). -oso = vol van: ruidoso = vol lawaai.' }),
  vocab('antiguo-a', 'huis', 'antiguo/-a', ['oud', 'antiek', 'van vroeger'], 'adj', { note: 'antiguo = oud, uit vroeger tijd (vaak met karakter); viejo = oud, versleten. Het tegendeel van antiguo is moderno.', memo: 'Vgl. antiek: un piso antiguo is oud maar mooi.' }),
  vocab('moderno-a', 'huis', 'moderno/-a', ['modern'], 'adj', { memo: 'Het tegendeel van antiguo (p. 38: antiguo ↔ moderno).' }),
  vocab('viejo-a', 'huis', 'viejo/-a', ['oud', 'versleten'], 'adj', { note: 'Vóór het woord klinkt het positiever: una vieja casa renovada = een oud huis dat gerenoveerd is.', memo: 'Vgl. Frans vieux, vieille. Het tegendeel bij een woning is renovado (p. 38: viejo ↔ renovado).' }),
  vocab('renovado-a', 'huis', 'renovado/-a', ['gerenoveerd', 'vernieuwd'], 'adj', { memo: 'renovar = vernieuwen → renoveren.' }),
  vocab('en-el-centro', 'huis', 'en el centro', ['in het centrum', 'in de stad'], 'other', { memo: 'Het tegendeel: en las afueras (buiten het centrum).' }),
  vocab('en-las-afueras', 'huis', 'en las afueras', ['in de rand van de stad', 'in de buitenwijken', 'aan de rand van de stad'], 'other', { memo: 'Van afuera = buiten: las afueras liggen buiten het centrum. Altijd meervoud en vrouwelijk: las afueras.' }),
  vocab('interior', 'huis', 'interior', ['aan de binnenkant', 'zonder uitzicht op straat', 'binnen-'], 'adj', { note: 'Un piso interior kijkt uit op een binnenplaats, un piso exterior op straat.', memo: 'Vgl. interieur: binnen in het gebouw.' }),
  vocab('exterior', 'huis', 'exterior', ['aan de straatkant', 'met uitzicht op straat', 'buiten-'], 'adj', { note: 'Un piso exterior heeft ramen aan de straatkant, vaak con vistas a …', memo: 'Vgl. exterieur: de buitenkant.' }),
  vocab('con-vistas-a', 'huis', 'con vistas a', ['met uitzicht op'], 'other', { memo: 'Van ver (zien) → visto → la vista: wat je ziet. Un piso con vistas al mar = met zicht op zee.' }),
  vocab('los-metros-cuadrados', 'huis', 'los metros cuadrados', ['de vierkante meters'], 'noun', { gender: 'm', number: 'pl', memo: 'cuadrado = vierkant (vgl. kwadraat). Mi piso tiene 60 metros cuadrados.' }),
  vocab('la-casa-propia', 'huis', 'la casa propia', ['het eigen huis'], 'noun', { gender: 'f', number: 'sg', memo: 'propio = eigen (vgl. Engels property, eigendom). ¿Tienes casa propia?' }),
  vocab('la-ventaja', 'huis', 'la ventaja', ['het voordeel'], 'noun', { gender: 'f', number: 'sg', srcLabel: SRC.oral, memo: 'Vgl. Engels advantage en Frans avantage. Het tegendeel: el inconveniente.' }),
  vocab('el-inconveniente', 'huis', 'el inconveniente', ['het nadeel'], 'noun', { gender: 'm', number: 'sg', srcLabel: SRC.oral, memo: 'Vgl. Engels inconvenient: wat niet goed uitkomt. ¿Qué ventajas e inconvenientes tiene tu casa?' }),
  vocab('mudarse', 'huis', 'mudarse', ['verhuizen'], 'verb', { srcLabel: SRC.oral, note: '¿Te gustaría mudarte? — No, no me gustaría mudarme. Het voornaamwoord verandert mee.', memo: 'Vgl. muteren: je verandert van woonplaats. Wederkerend: me mudo, me mudé.' }),
  // hacer cumplidos (p. 38)
  vocab('el-cumplido', 'huis', 'el cumplido', ['het compliment', 'het complimentje'], 'noun', { gender: 'm', number: 'sg', memo: 'Vgl. compliment. ¡Qué salón más bonito! is een cumplido.' }),
  vocab('te-parece', 'huis', '¿Te parece?', ['Vind je?', 'Denk je?'], 'other', { note: 'Een bescheiden reactie op een compliment: ¿Te parece? Pues son viejos, la verdad.', memo: 'parecer = lijken: "lijkt het je zo?"' }),
  vocab('tu-crees', 'huis', '¿Tú crees?', ['Denk je?', 'Vind je echt?'], 'other', { memo: 'creer = geloven, denken (vgl. credo). ¿Tú crees? No tiene tantos metros.' }),
  vocab('no-esta-mal', 'huis', 'No está mal.', ['Niet slecht.', 'Het valt mee.'], 'other', { memo: 'mal zonder -o: het is een bijwoord, net als bien (está bien, no está mal).' }),
  // datos biográficos (p. 38)
  vocab('nacer', 'ww-overig', 'nacer', ['geboren worden'], 'verb', { regular: false, change: 'yo nazco', note: 'Je geboorte is één afgelopen moment: nací (indefinido). ¿Dónde naciste? — Nací en Gante.', memo: 'Vgl. natal en Frans naître; el nacimiento = de geboorte. Waar Nederlands "ik ben geboren" zegt, zegt het Spaans in één woord: nací.' }),
  vocab('el-colegio', 'ww-leren', 'el colegio', ['de school', 'de lagere school'], 'noun', { gender: 'm', number: 'sg', srcLabel: SRC.oral, memo: 'Vals vriend: el colegio is een gewone school (vgl. Frans le collège), geen college aan de universiteit. Ook: la escuela.' }),
  // afspreken (p. 28, vocabulario extra)
  vocab('la-cita', 'afspreken-en-plannen', 'la cita', ['de afspraak', 'het afspraakje', 'de date'], 'noun', { gender: 'f', number: 'sg', srcLabel: SRC.oral, memo: 'Vgl. citeren: iemand oproepen om te komen. ¿Tuviste una cita ayer? = Had je gisteren een afspraakje?' }),
  vocab('te-apetece', 'afspreken-en-plannen', '¿Te apetece …?', ['Heb je zin om …?', 'Heb je zin in …?'], 'other', { srcLabel: SRC.voc, note: 'Werkt zoals gustar: me apetece, te apetece. Weigeren: No me apetece mucho.', memo: 'Vgl. appetijt: waar je trek in hebt. ¿Te apetece ir a un museo?' }),
  vocab('no-me-apetece-mucho', 'afspreken-en-plannen', 'No me apetece mucho.', ['Ik heb er niet zoveel zin in.'], 'other', { srcLabel: SRC.voc, memo: 'Een zachte weigering: "het smaakt me niet zo". Vgl. appetijt.' }),
  vocab('y-si-vamos-a', 'afspreken-en-plannen', '¿Y si vamos a …?', ['En als we eens naar … gaan?', 'Zullen we naar … gaan?'], 'other', { srcLabel: SRC.p28, memo: 'si zonder accent = als. Met accent (sí) = ja.' }),
  vocab('buena-idea', 'afspreken-en-plannen', 'Buena idea.', ['Goed idee.'], 'other', { srcLabel: SRC.p28, memo: 'la idea is vrouwelijk, dus buena (geen buen: dat is enkel vóór een mannelijk woord).' }),
  vocab('lo-siento-es-que', 'afspreken-en-plannen', 'Lo siento, es que …', ['Sorry, maar …', 'Het spijt me, maar …'], 'other', { srcLabel: SRC.p28, note: 'es que = "het is zo dat": zo geef je de reden van je weigering.', memo: 'sentir = voelen: lo siento = "ik voel het" (mee met jou), het spijt me.' }),
  vocab('no-puedo', 'afspreken-en-plannen', 'No puedo.', ['Ik kan niet.'], 'other', { srcLabel: SRC.p28, memo: 'poder voor wat (niet) mogelijk is: no puedo = het lukt me niet. Saber is voor wat je geleerd hebt.' }),
  vocab('mejor-la-semana-proxima', 'afspreken-en-plannen', 'Mejor la semana próxima.', ['Liever volgende week.', 'Beter volgende week.'], 'other', { srcLabel: SRC.voc, memo: 'mejor = beter, liever. Een weigering die de deur openlaat.' }),
  vocab('a-que-hora-quedamos', 'afspreken-en-plannen', '¿A qué hora quedamos?', ['Hoe laat spreken we af?'], 'other', { srcLabel: SRC.p28, memo: 'quedar = afspreken. Het antwoord: ¿Qué tal a las siete?' }),
  vocab('que-tal-a-las-siete', 'afspreken-en-plannen', '¿Qué tal a las siete?', ['Wat dacht je van zeven uur?', 'Past zeven uur?'], 'other', { srcLabel: SRC.p28, memo: '¿Qué tal …? = hoe is …? Zo stel je een uur of plaats voor: ¿Qué tal delante del cine?' }),
  // telefoneren
  vocab('la-llamada', 'telefoneren', 'la llamada', ['het telefoontje', 'de oproep'], 'noun', { gender: 'f', number: 'sg', srcLabel: SRC.repaso, memo: 'Van llamar = bellen, roepen: terminaron la llamada = ze beëindigden het gesprek.' }),
  vocab('llamar-por-telefono', 'telefoneren', 'llamar (por teléfono)', ['bellen', 'telefoneren', 'opbellen'], 'verb', { srcLabel: SRC.voc, memo: 'llamar = roepen (uit Latijn clamare, vgl. reclame en acclamatie). Llamarse = heten: hoe je "geroepen" wordt.' }),
  vocab('un-momento', 'telefoneren', 'Un momento, por favor.', ['Een ogenblikje, alstublieft.'], 'other', { srcLabel: SRC.voc }),
  vocab('el-movil', 'telefoneren', 'el móvil', ['de gsm', 'de smartphone', 'de mobiele telefoon'], 'noun', { gender: 'm', number: 'sg', srcLabel: SRC.p28, memo: 'móvil = beweeglijk, mobiel. ¿Puedo usar tu móvil?' }),
  // de spreekvragen
  vocab('odiar', 'ww-denken', 'odiar', ['haten'], 'verb', { srcLabel: SRC.oral, regular: true, memo: 'Vgl. odieus (hatelijk). ¿Hay un deporte que odias? — Sí, odio el golf.' }),
  // hoeveelheden (p. 38)
  vocab('la-mayoria', 'onbepaalde-voornaamwoorden', 'la mayoría', ['de meerderheid', 'de meesten', 'het grootste deel'], 'noun', { gender: 'f', number: 'sg', note: 'la mayoría de los españoles = de meeste Spanjaarden.', memo: 'Van mayor = groter: het grootste deel (vgl. Engels majority).' }),
  vocab('la-mitad', 'onbepaalde-voornaamwoorden', 'la mitad', ['de helft'], 'noun', { gender: 'f', number: 'sg', memo: 'Vgl. Frans la moitié. medio = half (medio año), la mitad = de helft (la mitad de la clase).' }),
  vocab('casi', 'onbepaalde-voornaamwoorden', 'casi', ['bijna'], 'adv', { memo: 'casi todos = bijna allemaal, casi nadie = bijna niemand.' }),
  // wanneer in het verleden (p. 38 en de herhalingsoefeningen)
  vocab('anteayer', 'tijd-en-uur', 'anteayer', ['eergisteren'], 'adv', { srcLabel: SRC.repaso, memo: 'ante = vóór (vgl. antes): de dag vóór ayer.' }),
  vocab('anoche', 'tijd-en-uur', 'anoche', ['gisteravond', 'vannacht', 'afgelopen nacht'], 'adv', { srcLabel: SRC.repaso, memo: 'a + noche: de voorbije avond of nacht. Altijd met de indefinido: anoche escribí …' }),
  vocab('la-semana-pasada', 'tijd-en-uur', 'la semana pasada', ['vorige week', 'verleden week'], 'other', { gender: 'f', number: 'sg', memo: 'pasado = voorbij (pasar = voorbijgaan). Het signaal voor de indefinido.' }),
  vocab('el-ano-pasado', 'tijd-en-uur', 'el año pasado', ['vorig jaar', 'verleden jaar'], 'other', { gender: 'm', number: 'sg', memo: 'Een afgesloten periode → indefinido: el año pasado fui a Madrid. Dit jaar (este año) → perfecto.' }),
  vocab('hace-dos-semanas', 'tijd-en-uur', 'hace dos semanas', ['twee weken geleden'], 'other', { note: 'hace + tijdsduur = … geleden: hace cinco años = vijf jaar geleden.', memo: 'hace zoals in "het maakt nu twee weken". Staat vooraan, niet achteraan zoals "geleden".' }),
  vocab('la-ultima-vez', 'tijd-en-uur', 'la última vez', ['de laatste keer'], 'other', { gender: 'f', number: 'sg', memo: 'último = laatste (vgl. ultimatum, de laatste waarschuwing). ¿Cuándo comiste chocolate por última vez?' }),
  vocab('alguna-vez', 'tijd-en-uur', 'alguna vez', ['ooit', 'al eens'], 'other', { note: 'Met de perfecto: ¿Has estado alguna vez en Chile?', memo: 'alguna vez = "een of andere keer": het moment doet er niet toe, dus perfecto.' }),
  vocab('todavia-no', 'tijd-en-uur', 'todavía no', ['nog niet'], 'other', { note: 'Met de perfecto: todavía no he comido.', memo: 'todavía = nog. Het moment ligt nog open, dus perfecto.' }),
];

/* ------------------------------------------------------------------ */
/* Repaso 1: forme el indefinido (verbos regulares + ir / ser / tener)  */

const INDEF = 'Zet in de pretérito indefinido';
const repaso1 = sentences('repaso1', V, `${SRC.repaso} · oefening 1`, INDEF, 'gr.indefinido', [
  ['Pedro habla mucho. Ayer habló mucho.', 'Pedro praat veel. Gisteren praatte hij veel.', 'habló', 'hablar, él',
    { note: 'Ayer → indefinido. él, -ar: -ó, met accent.', memo: 'Zonder accent is hablo "ik spreek" (nu). Het accent op habló legt de klemtoon op het einde: zo hoor je dat het voorbij is.' }],
  ['Bebemos champán. Anteayer bebimos champán.', 'We drinken champagne. Eergisteren dronken we champagne.', 'bebimos', 'beber, nosotros',
    { note: 'nosotros, -er: -imos (bebemos → bebimos).', memo: '-er leent in de indefinido de uitgangen van -ir: com-imos, beb-imos, viv-imos. Bij -er verandert nosotros dus wél, bij -ar en -ir niet.' }],
  ['Escribo muchas cartas. Anoche escribí muchas cartas.', 'Ik schrijf veel brieven. Gisteravond schreef ik veel brieven.', 'escribí', 'escribir, yo',
    { note: 'yo, -ir: -í, met accent.', memo: 'yo eindigt op een beklemtoonde klinker: -é (-ar) of -í (-er/-ir). Altijd een accent: hablé, comí, escribí.' }],
  ['¿Alquilas esta casa? ¿La semana pasada alquilaste esta casa?', 'Huur jij dit huis? Huurde jij vorige week dit huis?', 'alquilaste', 'alquilar, tú',
    { note: 'tú, -ar: -aste.', memo: 'tú krijgt in elke tijd een -s achteraan, behalve in de indefinido: alquilaste (niet "alquilastes").' }],
  ['¿Vais a Madrid? ¿El año pasado fuisteis a Madrid?', 'Gaan jullie naar Madrid? Gingen jullie vorig jaar naar Madrid?', 'fuisteis', 'ir, vosotros',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'ir is onregelmatig: fui, fuiste, fue, fuimos, fuisteis, fueron.', memo: 'ir en ser delen één rijtje: fuisteis a Madrid (ir) of fuisteis profesores (ser). De zin zegt welk.' }],
  ['No parten temprano. Ayer no partieron temprano.', 'Ze vertrekken niet vroeg. Gisteren vertrokken ze niet vroeg.', 'partieron', 'partir, ellos',
    { note: 'ellos, -ir: -ieron.', memo: 'ellos eindigt altijd op -on, zoals in de presente: parten → partieron, hablan → hablaron.' }],
  ['Ana y Juan corren. El jueves pasado corrieron.', 'Ana en Juan lopen. Vorige donderdag liepen ze.', 'corrieron', 'correr, ellos',
    { note: 'Ana y Juan = ellos. -er: -ieron.', memo: 'Twee mensen = ellos: -aron (-ar) of -ieron (-er/-ir).' }],
  ['Pepe va a la playa. Hace dos semanas fue a la playa.', 'Pepe gaat naar het strand. Twee weken geleden ging hij naar het strand.', 'fue', 'ir, él',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'ir → fue. Zonder accent: fue heeft maar één lettergreep.', memo: 'fui, fue, vi, vio, di, dio: woorden van één lettergreep krijgen geen accent.' }],
  ['¿Trabajas? ¿Anteayer trabajaste?', 'Werk jij? Werkte jij eergisteren?', 'trabajaste', 'trabajar, tú',
    { note: 'tú, -ar: -aste.', memo: '-aste zonder -s: trabajaste. "trabajastes" hoor je soms, maar het is fout.' }],
  ['Vendemos nuestro coche. El fin de semana pasado vendimos nuestro coche.', 'We verkopen onze auto. Vorig weekend verkochten we onze auto.', 'vendimos', 'vender, nosotros',
    { note: 'nosotros, -er: -imos.', memo: 'vendemos (nu) → vendimos (toen): de e van -er wordt in de indefinido een i.' }],
  ['Tienen suerte. El domingo pasado tuvieron suerte.', 'Ze hebben geluk. Vorige zondag hadden ze geluk.', 'tuvieron', 'tener, ellos',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'tener → tuv-: tuve, tuviste, tuvo, tuvimos, tuvisteis, tuvieron.', memo: 'tener → tuve: de e wordt u, net als estar → estuve en andar → anduve. Zonder accenten.' }],
  ['Juan desayuna a las ocho. Ayer desayunó a las ocho.', 'Juan ontbijt om acht uur. Gisteren ontbeet hij om acht uur.', 'desayunó', 'desayunar, él',
    { note: 'él, -ar: -ó.', memo: 'desayuna (nu) ↔ desayunó (toen): alleen de klemtoon en de laatste letter verschillen.' }],
  ['El año pasado estudiamos en Madrid.', 'Vorig jaar studeerden we in Madrid. (Uit: Estudiamos en Madrid. El año pasado …)', 'estudiamos', 'estudiar, nosotros',
    { note: 'nosotros, -ar: in de presente en de indefinido dezelfde vorm (estudiamos).', memo: 'estudiamos = we studeren én we studeerden. De tijdsaanduiding (el año pasado) beslist.' }],
  ['¿Cuánto cuesta el hotel? El verano pasado, ¿cuánto costó?', 'Hoeveel kost het hotel? Hoeveel kostte het vorige zomer?', 'costó', 'costar, él',
    { note: 'costar is o → ue in de presente (cuesta), maar regelmatig in de indefinido: costó.', memo: 'De laars (o → ue) bestaat alleen in de presente. In de indefinido valt hij weg bij -ar en -er: cuesta → costó.' }],
  ['¿Eres profesor? Hace cinco años, ¿fuiste profesor?', 'Ben jij leraar? Was jij vijf jaar geleden leraar?', 'fuiste', 'ser, tú',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'ser → fui, fuiste, fue …: dezelfde vormen als ir.', memo: 'Hetzelfde rijtje voor twee werkwoorden: fuiste profesor (ser) — fuiste a Madrid (ir).' }],
]);

/* ------------------------------------------------------------------ */
/* Repaso 2: het verhaal van Elisa (verbos regulares)                  */

const ELISA = 'Het verhaal van Elisa: vul de pretérito indefinido in';
const repaso2 = sentences('elisa', V, `${SRC.repaso} · oefening 2`, ELISA, 'gr.indefinido', [
  ['Elisa llegó de la oficina a las cinco.', 'Elisa kwam om vijf uur thuis van kantoor.', 'llegó', 'llegar, ella',
    { note: 'él/ella, -ar: -ó.', memo: 'Alleen yo krijgt een extra u (llegué, om de g hard te houden). De rest is gewoon: llegaste, llegó …' }],
  ['En casa encendió la radio.', 'Thuis zette ze de radio aan.', 'encendió', 'encender, ella',
    { note: 'encender is e → ie in de presente (enciende), maar regelmatig in de indefinido: encendió.', memo: 'Laars weg in de verleden tijd bij -ar en -er: enciende → encendió, cuenta → contó, se sienta → se sentó.' }],
  ['Encendió la radio y escuchó su programa favorito.', 'Ze zette de radio aan en luisterde naar haar favoriete programma.', 'escuchó', 'escuchar, ella',
    { note: 'él/ella, -ar: -ó.', memo: 'escucho (ik luister) ↔ escuchó (zij luisterde): het accent maakt het verschil.' }],
  ['Más tarde, su madre y ella prepararon la cena.', 'Later maakten zij en haar moeder het avondeten klaar.', 'prepararon', 'preparar, ellas',
    { note: 'su madre y ella = ellas → -aron.', memo: 'Twee personen = de zij-vorm (ellas): -aron. Vgl. prepareren.' }],
  ['Juntas celebraron el nuevo proyecto de Elisa.', 'Samen vierden ze het nieuwe project van Elisa.', 'celebraron', 'celebrar, ellas',
    { note: 'juntas = samen (twee vrouwen) → ellas → -aron.', memo: 'celebrar = vieren, vgl. celebreren. juntas met -as: het zijn twee vrouwen.' }],
  ['Su madre entró en el salón con una botella de champán.', 'Haar moeder kwam de woonkamer binnen met een fles champagne.', 'entró', 'entrar, ella',
    { note: 'él/ella, -ar: -ó. entrar en = binnengaan in.', memo: 'In het Spaans ga je "in" een kamer binnen: entrar en el salón.' }],
  ['La abrió y brindaron.', 'Ze opende hem en ze klonken.', 'abrió', 'abrir, ella',
    { note: 'La = la botella. abrir is regelmatig in de indefinido: abrió.', memo: 'Alleen het deelwoord van abrir is onregelmatig (he abierto). De indefinido is gewoon: abrí, abrió.' }],
  ['La abrió y brindaron.', 'Ze opende hem en ze klonken.', 'brindaron', 'brindar, ellas',
    { note: 'Zij tweeën (ellas) → -aron. brindar = klinken, toosten.', memo: 'el brindis komt van het Duitse "(ich) bring dir\'s": ik breng (een dronk) op jou.' }],
  ['Después de cenar, Elisa subió a su habitación.', 'Na het eten ging Elisa naar haar kamer.', 'subió', 'subir, ella',
    { note: 'él/ella, -ir: -ió.', memo: 'subir = naar boven gaan (vgl. subir al tren = instappen). Het tegendeel: bajar.' }],
  ['Subió a su habitación y se sentó un rato.', 'Ze ging naar haar kamer en ging even zitten.', 'se sentó', 'sentarse, ella',
    { grammarRef: 'gr.wederkerend', note: 'sentarse: se vóór het werkwoord. e → ie alleen in de presente (se sienta); de indefinido is gewoon se sentó.', memo: 'me siento = ik ga zitten én ik voel me. In de verleden tijd zie je het verschil: me senté (zitten) — me sentí (voelen).' }],
  ['Se sentó un rato y escribió algunos mensajes a sus amigas.', 'Ze ging even zitten en schreef enkele berichten aan haar vriendinnen.', 'escribió', 'escribir, ella',
    { note: 'él/ella, -ir: -ió.', memo: 'escribir is regelmatig in de indefinido; enkel het deelwoord is raar (escrito).' }],
  ['Les contó sobre su proyecto.', 'Ze vertelde hun over haar project.', 'contó', 'contar, ella',
    { note: 'contar (o → ue: cuenta) is regelmatig in de indefinido: contó. Les = aan hen, aan haar vriendinnen.', memo: 'contar = vertellen én tellen, vgl. Engels count en Frans conter (vertellen).' }],
  ['Al cabo de un rato, habló con Miguel por Skype.', 'Na een tijdje praatte ze met Miguel via Skype.', 'habló', 'hablar, ella',
    { note: 'él/ella, -ar: -ó.', memo: 'hablo = ik praat, habló = zij praatte: kijk naar het accent.' }],
  ['Después de charlar, terminaron la llamada.', 'Na het babbelen beëindigden ze het gesprek.', 'terminaron', 'terminar, ellos',
    { note: 'ellos = Elisa en Miguel → -aron.', memo: 'terminar = beëindigen, vgl. terminus (eindhalte) en terminal.' }],
  ['Terminaron la llamada y Elisa se acostó.', 'Ze beëindigden het gesprek en Elisa ging slapen.', 'se acostó', 'acostarse, ella',
    { grammarRef: 'gr.wederkerend', note: 'acostarse: o → ue in de presente (se acuesta), regelmatig in de indefinido: se acostó.', memo: 'acostarse komt van la costa = de rib, de zij: je gaat op je zij liggen. Geen ue in de verleden tijd.' }],
]);

/* ------------------------------------------------------------------ */
/* Spreekvragen ¿Qué hiciste ayer? en datos biográficos: antwoord in   */
/* de ik-vorm                                                          */

const YO = 'Antwoord op de vraag: vul de indefinido in (ik-vorm)';
const antwoorden = sentences('ayer', V, SRC.oral, YO, 'gr.indefinido', [
  ['¿Qué hiciste ayer? — Hice deporte y después fui al cine.', 'Wat deed je gisteren? — Ik sportte en daarna ging ik naar de film.', 'Hice', 'hacer, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'hacer → hice, hiciste, hizo, hicimos, hicisteis, hicieron.', memo: 'De vraag (hiciste) geeft de stam hic- al weg: ik-vorm = hice, zonder accent.' }],
  ['¿A qué hora te levantaste ayer? — Me levanté a las siete.', 'Hoe laat stond je gisteren op? — Ik stond om zeven uur op.', 'Me levanté', 'levantarse, yo',
    { grammarRef: 'gr.wederkerend', note: 'te levantaste → me levanté: van tú naar yo, en het voornaamwoord wisselt mee.', memo: 'Vraag met te, antwoord met me: ¿te levantaste? — me levanté.' }],
  ['¿Qué comiste ayer? — Comí una paella.', 'Wat at je gisteren? — Ik at een paella.', 'Comí', 'comer, yo',
    { note: 'yo, -er: -í.', memo: 'comiste → comí: haal -ste weg en zet een accent op de i.' }],
  ['¿Trabajaste ayer? — Sí, trabajé hasta las seis.', 'Werkte je gisteren? — Ja, ik werkte tot zes uur.', 'trabajé', 'trabajar, yo',
    { note: 'yo, -ar: -é.', memo: 'trabajaste → trabajé: -aste wordt -é.' }],
  ['¿Estudiaste ayer? — No, no estudié.', 'Studeerde je gisteren? — Nee, ik studeerde niet.', 'estudié', 'estudiar, yo',
    { note: 'yo, -ar: -é, met accent.', memo: 'Zonder accent is estudie geen woord: het accent maakt er "ik studeerde" van.' }],
  ['¿Bebiste cava ayer? — Sí, bebí una copa de cava.', 'Dronk je gisteren cava? — Ja, ik dronk een glas cava.', 'bebí', 'beber, yo',
    { note: 'yo, -er: -í.', memo: 'bebiste → bebí. -er en -ir hebben dezelfde uitgangen in de indefinido.' }],
  ['¿Fuiste al supermercado ayer? — Sí, fui al supermercado por la tarde.', 'Ging je gisteren naar de supermarkt? — Ja, ik ging \'s middags naar de supermarkt.', 'fui', 'ir, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'ir → fui (zonder accent).', memo: 'fuiste → fui: korter kan niet. Eén lettergreep, dus geen accent.' }],
  ['¿Corriste en el parque ayer? — Sí, corrí una hora.', 'Liep je gisteren in het park? — Ja, ik liep een uur.', 'corrí', 'correr, yo',
    { note: 'yo, -er: -í.', memo: 'corriste → corrí: zelfde stam, accent op de laatste i.' }],
  ['¿Tuviste una cita ayer? — Sí, tuve una cita con mi novia.', 'Had je gisteren een afspraakje? — Ja, ik had een afspraakje met mijn vriendin.', 'tuve', 'tener, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'tener → tuve: geen accent.', memo: 'De sterke verleden tijden (tuve, hice, fui) dragen nooit een accent. Niet "tení".' }],
  ['¿A qué hora te acostaste ayer? — Me acosté a las once.', 'Hoe laat ging je gisteren slapen? — Ik ging om elf uur slapen.', 'Me acosté', 'acostarse, yo',
    { grammarRef: 'gr.wederkerend', note: 'acostarse is o → ue in de presente (me acuesto), maar niet in de indefinido: me acosté.', memo: 'Geen laars in de verleden tijd: me acuesto (nu) → me acosté (gisteren).' }],
  ['¿Dónde naciste? — Nací en Gante.', 'Waar ben je geboren? — Ik ben in Gent geboren.', 'Nací', 'nacer, yo',
    { note: 'Je geboorte is één afgesloten moment: indefinido.', memo: 'Nederlands "ik bén geboren", Spaans in één woord: nací. Vgl. Frans je suis né.' }],
  ['¿Dónde fuiste a la escuela? — Fui a la escuela en Brujas.', 'Waar ging je naar school? — Ik ging in Brugge naar school.', 'Fui', 'ir, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'ir → fui.', memo: 'De vraag geeft het al: ¿fuiste? — fui.' }],
  ['¿En qué año empezaste a aprender español? — Empecé a aprender español en 2025.', 'In welk jaar begon je Spaans te leren? — Ik begon in 2025 Spaans te leren.', 'Empecé', 'empezar, yo',
    { note: 'empezar → empecé: de z wordt c vóór e. empezar a + infinitief.', memo: 'z vóór e of i schrijf je als c: empezar → empecé, almorzar → almorcé. Het blad onderstreept die c.' }],
  ['¿Adónde fuiste de vacaciones el año pasado? — Fui a Andalucía con mi familia.', 'Waar ging je vorig jaar op vakantie? — Ik ging met mijn familie naar Andalusië.', 'Fui', 'ir, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'El año pasado → indefinido: fui.', memo: 'ir de vacaciones = op vakantie gaan. ¿Adónde? = waarheen? (a + dónde).' }],
  ['¿Qué hiciste el fin de semana pasado? — Visité a mis abuelos.', 'Wat deed je vorig weekend? — Ik bezocht mijn grootouders.', 'Visité', 'visitar, yo',
    { grammarRef: 'gr.persoonlijke-a', note: 'yo, -ar: -é. visitar a + persoon.', memo: 'Een persoon bezoeken: visitar a. Een museum: visitar el museo (zonder a).' }],
  ['¿Qué hiciste anoche? — Vi una película en casa.', 'Wat deed je gisteravond? — Ik keek thuis naar een film.', 'Vi', 'ver, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'ver → vi, viste, vio, vimos, visteis, vieron: zonder accent.', memo: 'vi en vio hebben één lettergreep: geen accent nodig.' }],
]);

/* p. 38: dar datos biográficos, hablar sobre sucesos, preguntar por el pasado */
const biografia = sentences('bio', V, SRC.p38, 'Datos biográficos: vul de indefinido in', 'gr.indefinido', [
  ['Nací en 1975 en Granada.', 'Ik ben in 1975 in Granada geboren.', 'Nací', 'nacer, yo',
    { note: 'yo, -er: -í.', memo: 'nacer → nací: "ik ben geboren" in één woord.' }],
  ['Fui a la escuela de 1982 a 1993.', 'Ik ging van 1982 tot 1993 naar school.', 'Fui', 'ir, yo',
    { note: 'ir → fui.', memo: 'de … a … = van … tot …: de 1982 a 1993.' }],
  ['Terminé la escuela en junio de 1993.', 'Ik maakte de school af in juni 1993.', 'Terminé', 'terminar, yo',
    { note: 'yo, -ar: -é.', memo: 'terminar = beëindigen, afmaken (vgl. terminus).' }],
  ['Empecé mis estudios en otoño de 1993.', 'Ik begon mijn studies in de herfst van 1993.', 'Empecé', 'empezar, yo',
    { note: 'empezar → empecé: z wordt c vóór e.', memo: 'Klank blijft, spelling past zich aan: empezar → empecé.' }],
  ['En 1995 pasé medio año en Venezuela.', 'In 1995 bracht ik een half jaar in Venezuela door.', 'pasé', 'pasar, yo',
    { note: 'yo, -ar: -é. pasar = (tijd) doorbrengen.', memo: 'medio año = een half jaar, zonder un: medio is al genoeg.' }],
  ['Terminé los estudios en 1998.', 'Ik studeerde af in 1998.', 'Terminé', 'terminar, yo',
    { note: 'In een jaartal (en 1998) → indefinido.', memo: 'en + jaartal = een afgesloten moment → indefinido.' }],
  ['En 1999 me mudé a León y empecé a trabajar.', 'In 1999 verhuisde ik naar León en begon ik te werken.', 'me mudé', 'mudarse, yo',
    { grammarRef: 'gr.wederkerend', note: 'mudarse: me vóór het werkwoord, -é voor yo.', memo: 'mudarse a = verhuizen naar (vgl. muteren).' }],
  ['Me casé en 2002.', 'Ik trouwde in 2002.', 'Me casé', 'casarse, yo',
    { grammarRef: 'gr.wederkerend', note: 'casarse: me casé.', memo: 'casarse komt van la casa: samen een huis beginnen.' }],
  ['Guillermo Xiu se fue a España.', 'Guillermo Xiu vertrok naar Spanje.', 'se fue', 'irse, él',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'irse = weggaan: se fue.', memo: 'se fue = hij ging weg. Zonder se: fue a España = hij ging naar Spanje.' }],
  ['Trabajó varios años en un museo de chocolate.', 'Hij werkte enkele jaren in een chocolademuseum.', 'Trabajó', 'trabajar, él',
    { note: 'él, -ar: -ó.', memo: 'trabajo = ik werk; trabajó = hij werkte. Het accent is de verleden tijd.' }],
  ['Cristóbal Colón llevó el cacao a Europa en el siglo XVI.', 'Christoffel Columbus bracht de cacao in de 16e eeuw naar Europa.', 'llevó', 'llevar, él',
    { note: 'él, -ar: -ó.', memo: 'llevar = (mee)brengen, dragen.' }],
  ['Los alemanes lo tomaron como una medicina.', 'De Duitsers namen het als een geneesmiddel.', 'tomaron', 'tomar, ellos',
    { note: 'ellos, -ar: -aron.', memo: 'los alemanes = ellos → -aron.' }],
  ['¿Cuándo comiste chocolate por última vez?', 'Wanneer at je voor het laatst chocolade?', 'comiste', 'comer, tú',
    { note: 'tú, -er: -iste. Por última vez → indefinido.', memo: 'tú in de indefinido: -iste, zonder -s achteraan.' }],
  ['¿Cuándo se mudó usted a nuestra ciudad?', 'Wanneer bent u naar onze stad verhuisd?', 'se mudó', 'mudarse, usted',
    { grammarRef: 'gr.wederkerend', note: 'usted krijgt de vorm van él: se mudó.', memo: 'usted = derde persoon: se mudó, zoals bij él.' }],
  ['¿Cuándo aprobaste el examen?', 'Wanneer slaagde je voor het examen?', 'aprobaste', 'aprobar, tú',
    { note: 'aprobar (o → ue: apruebo) is regelmatig in de indefinido: aprobaste.', memo: 'aprobar = slagen, goedkeuren (vgl. approberen). Geen ue in de verleden tijd.' }],
]);

/* ------------------------------------------------------------------ */
/* Extra: ser, ir en tener door elkaar, en de spellingswissels          */

const IST = 'Vul de pretérito indefinido in';
const extraIndefinido = sentences('indef', V, SRC.extra, IST, 'gr.indefinido', [
  ['El concierto fue fantástico.', 'Het concert was fantastisch.', 'fue', 'ser, él',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'Een oordeel over iets dat voorbij is: fue (ser).', memo: 'fue = was of ging. Hier is er geen "naar": dus ser.' }],
  ['Ayer fuimos a la playa.', 'Gisteren gingen we naar het strand.', 'fuimos', 'ir, nosotros',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'ir → fuimos.', memo: '"a la playa" verraadt ir: je gaat ergens naartoe.' }],
  ['Mis padres fueron profesores.', 'Mijn ouders waren leraren.', 'fueron', 'ser, ellos',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'Een beroep in het verleden: fueron (ser).', memo: 'fueron = ze waren of ze gingen. Zonder "a" erna: ser.' }],
  ['¿Fuisteis al concierto el sábado?', 'Gingen jullie zaterdag naar het concert?', 'Fuisteis', 'ir, vosotros',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'vosotros: fuisteis.', memo: 'vosotros in de indefinido: -steis. fui + steis = fuisteis.' }],
  ['Tuvimos mucha suerte con el tiempo.', 'We hadden veel geluk met het weer.', 'Tuvimos', 'tener, nosotros',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'tener → tuvimos.', memo: 'tuv- + gewone -er-uitgangen zonder accent: tuvimos.' }],
  ['¿Tuviste frío anoche?', 'Had je het koud gisteravond?', 'Tuviste', 'tener, tú',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'tener frío = het koud hebben. tú: tuviste.', memo: 'Spaans "heeft" het koud: tener frío, tener calor, tener hambre.' }],
  ['El domingo tuve que trabajar.', 'Zondag moest ik werken.', 'tuve', 'tener, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'tener que = moeten → tuve que = ik moest.', memo: 'tuve que = ik moest. Geen accent op tuve.' }],
  ['La fiesta fue en casa de Marta.', 'Het feest was bij Marta thuis.', 'fue', 'ser, ella',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'Waar een gebeurtenis plaatsvindt: ser (la fiesta es/fue en …).', memo: 'Een gebeurtenis "is" ergens met ser, een ding of persoon met estar.' }],
  ['Mi abuelo fue médico.', 'Mijn grootvader was dokter.', 'fue', 'ser, él',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'Een beroep: ser → fue.', memo: 'Beroep = ser, ook in de verleden tijd: fue médico.' }],
  ['Los niños tuvieron un examen el lunes.', 'De kinderen hadden maandag een examen.', 'tuvieron', 'tener, ellos',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'tener → tuvieron.', memo: 'tuv- + -ieron: tuvieron.' }],
  ['Le di un regalo a mi madre.', 'Ik gaf mijn moeder een cadeau.', 'di', 'dar, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'dar krijgt de uitgangen van -er/-ir, zonder accent: di, diste, dio …', memo: 'dar → di, ver → vi: twee kleine woordjes van één letter-lettergreep, allebei zonder accent.' }],
  ['Mis amigos me dieron una sorpresa.', 'Mijn vrienden gaven me een verrassing.', 'dieron', 'dar, ellos',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'dar → dieron, met -ieron zoals bij -er.', memo: 'dar doet in de indefinido alsof het een -er-werkwoord is: dieron, zoals comieron.' }],
  ['El año pasado vivimos en Sevilla.', 'Vorig jaar woonden we in Sevilla.', 'vivimos', 'vivir, nosotros',
    { note: 'nosotros, -ir: gelijk aan de presente.', memo: 'vivimos = we wonen of we woonden: el año pasado beslist.' }],
  ['Anoche llegué tarde a casa.', 'Gisteravond kwam ik laat thuis.', 'llegué', 'llegar, yo',
    { note: 'yo: llegué, met u.', memo: 'Zonder u zou je "lleché" lezen: de u houdt de g hard (llegué, pagué, jugué).' }],
  ['El sábado jugué al tenis.', 'Zaterdag speelde ik tennis.', 'jugué', 'jugar, yo',
    { note: 'yo: jugué, met u. Geen ue: dat is enkel de presente (juego).', memo: 'jugar a + sport: al tenis. De u na de g houdt de klank hard.' }],
  ['Ayer practiqué yoga.', 'Gisteren deed ik yoga.', 'practiqué', 'practicar, yo',
    { note: 'yo: -car → -qué.', memo: 'c vóór e klinkt als s of θ; om de k-klank te houden wordt het qu: practiqué, busqué, toqué.' }],
  ['El viernes toqué la guitarra en un bar.', 'Vrijdag speelde ik gitaar in een bar.', 'toqué', 'tocar, yo',
    { note: 'yo: -car → -qué. tocar = een instrument bespelen.', memo: 'Instrument = tocar (aanraken), spel of sport = jugar.' }],
  ['Ayer almorcé con mi jefe.', 'Gisteren lunchte ik met mijn baas.', 'almorcé', 'almorzar, yo',
    { note: 'yo: -zar → -cé. Geen ue in de indefinido.', memo: 'z + e schrijf je ce: almorcé, empecé. En de laars (almuerzo) is weg.' }],
  ['Ayer pagué la cena.', 'Gisteren betaalde ik het avondeten.', 'pagué', 'pagar, yo',
    { note: 'yo: -gar → -gué.', memo: 'pagé zou je als "pache" lezen: de u houdt de g hard.' }],
  ['Anoche dormí muy mal.', 'Vannacht sliep ik heel slecht.', 'dormí', 'dormir, yo',
    { note: 'dormir verandert in de indefinido alleen bij él en ellos (durmió, durmieron). yo: dormí.', memo: 'De o → u van dormir komt pas bij de derde persoon: dormí, dormiste, durmió.' }],
  ['Mi hijo durmió diez horas.', 'Mijn zoon sliep tien uur.', 'durmió', 'dormir, él',
    { note: '-ir-laarswerkwoord: o → u bij él en ellos.', memo: 'durmió, durmieron: enkel de "zij"-vormen krijgen de u.' }],
  ['Ayer mi hermano jugó al fútbol.', 'Gisteren voetbalde mijn broer.', 'jugó', 'jugar, él',
    { note: 'él: jugó. Geen ue in de indefinido.', memo: 'juega (nu) → jugó (gisteren): de ue is weg.' }],
  ['El domingo visitamos a nuestros abuelos.', 'Zondag bezochten we onze grootouders.', 'visitamos', 'visitar, nosotros',
    { grammarRef: 'gr.persoonlijke-a', note: 'nosotros, -ar: zelfde vorm als de presente.', memo: 'visitar a + persoon: de persoonlijke a.' }],
  ['La semana pasada mis vecinos celebraron una fiesta.', 'Vorige week gaven mijn buren een feest.', 'celebraron', 'celebrar, ellos',
    { note: 'ellos, -ar: -aron.', memo: 'mis vecinos = ellos → -aron.' }],
  ['Ayer llamé a mi madre por teléfono.', 'Gisteren belde ik mijn moeder.', 'llamé', 'llamar, yo',
    { note: 'yo, -ar: -é. llamar a + persoon.', memo: 'llamar = bellen, roepen; llamarse = heten.' }],
  ['¿Comprasteis pan ayer?', 'Kochten jullie gisteren brood?', 'Comprasteis', 'comprar, vosotros',
    { note: 'vosotros, -ar: -asteis.', memo: 'vosotros: -asteis (-ar) of -isteis (-er/-ir). Geen accent.' }],
  ['Mis padres se mudaron a Valencia en 2010.', 'Mijn ouders verhuisden in 2010 naar Valencia.', 'se mudaron', 'mudarse, ellos',
    { grammarRef: 'gr.wederkerend', note: 'ellos: se mudaron.', memo: 'se vóór de vervoegde vorm: se mudaron.' }],
  ['El verano pasado leyó tres libros.', 'Vorige zomer las ze drie boeken.', 'leyó', 'leer, ella',
    { note: 'leer → leyó: tussen twee klinkers wordt de i een y.', memo: 'le-ió zou drie klinkers na elkaar zijn: de i wordt y. Zo ook creyó, oyó.' }],
  ['¿Abriste la ventana?', 'Heb jij het raam opengedaan?', 'Abriste', 'abrir, tú',
    { note: 'tú, -ir: -iste.', memo: 'abriste is regelmatig; enkel he abierto is raar.' }],
  ['Ayer los niños aprendieron una canción.', 'Gisteren leerden de kinderen een liedje.', 'aprendieron', 'aprender, ellos',
    { note: 'ellos, -er: -ieron.', memo: '-er en -ir delen hun uitgangen: aprendieron, vivieron.' }],
]);

/* ------------------------------------------------------------------ */
/* Perfecto of indefinido? (marcadores, p. 38)                          */

const MARKERS = 'Perfecto of indefinido? Kijk naar de tijdsaanduiding';
const marcadores = [
  ['Ayer ___ al cine.', ['fui', 'he ido'], 'fui', 'Gisteren ging ik naar de film.', 'ayer = voorbij → indefinido.'],
  ['Hoy ___ al cine.', ['he ido', 'fui'], 'he ido', 'Vandaag ben ik naar de film geweest.', 'hoy loopt nog → perfecto.'],
  ['La semana pasada ___ mucho.', ['trabajé', 'he trabajado'], 'trabajé', 'Vorige week werkte ik veel.', 'la semana pasada = afgesloten → indefinido.'],
  ['Esta semana ___ mucho.', ['he trabajado', 'trabajé'], 'he trabajado', 'Deze week heb ik veel gewerkt.', 'esta semana loopt nog → perfecto.'],
  ['¿___ alguna vez en México?', ['Has estado', 'Estuviste'], 'Has estado', 'Ben je ooit in Mexico geweest?', 'alguna vez: het moment doet er niet toe → perfecto.'],
  ['En 2020 ___ a Madrid.', ['me mudé', 'me he mudado'], 'me mudé', 'In 2020 verhuisde ik naar Madrid.', 'en + jaartal → indefinido.'],
  ['Hace tres años ___ por Perú.', ['viajé', 'he viajado'], 'viajé', 'Drie jaar geleden reisde ik door Peru.', 'hace … = … geleden → indefinido.'],
  ['Este verano ___ a Italia.', ['hemos ido', 'fuimos'], 'hemos ido', 'Deze zomer zijn we naar Italië geweest.', 'este verano: de periode is nog niet om → perfecto (in Spanje).'],
  ['Todavía no ___ el libro.', ['he leído', 'leí'], 'he leído', 'Ik heb het boek nog niet gelezen.', 'todavía no → perfecto.'],
  ['Anoche ___ muy tarde.', ['me acosté', 'me he acostado'], 'me acosté', 'Gisteravond ging ik heel laat slapen.', 'anoche = voorbij → indefinido.'],
  ['El domingo pasado ___ con mis amigos.', ['salí', 'he salido'], 'salí', 'Vorige zondag ging ik uit met mijn vrienden.', 'el domingo pasado → indefinido.'],
  ['Esta mañana ___ un café.', ['he tomado', 'tomé'], 'he tomado', 'Vanochtend heb ik een koffie gedronken.', 'esta mañana hoort bij vandaag → perfecto.'],
  ['El año pasado ___ en un hotel.', ['trabajó', 'ha trabajado'], 'trabajó', 'Vorig jaar werkte hij in een hotel.', 'el año pasado → indefinido.'],
  ['La última vez que ___ chocolate fue en Navidad.', ['comí', 'he comido'], 'comí', 'De laatste keer dat ik chocolade at, was met Kerstmis.', 'la última vez: een bepaald moment in het verleden → indefinido.'],
].map(([prompt, options, answer, nl, why], i) => choice(`marcador-${i + 1}`, V, SRC.p38, prompt, options, answer, {
  instruction: MARKERS, grammarRef: 'gr.perfecto-indefinido', nl: `${nl} ${why[0].toUpperCase()}${why.slice(1)}`,
  memo: 'Indefinido = de periode is om (ayer, anoche, pasado, hace …, en 2020). Perfecto = de periode loopt nog (hoy, este, esta) of het moment telt niet (alguna vez, todavía no).',
}));

/* ------------------------------------------------------------------ */
/* Rijtjes uit de cursus (p. 15) en de regelmatige uitgangen            */

const lijstjes = [
  forms('indef-ser-ir', V, `${SRC.curso} · blz. 15`, 'gr.indefinido-onregelmatig',
    'ser en ir hebben in de indefinido dezelfde vormen. De zin zegt welk werkwoord bedoeld is.', [
      ['(yo, ir) Ayer ___ al mercado.', 'fui'], ['(tú, ser) ¿___ tú el ganador?', 'Fuiste'],
      ['(él, ir) Pepe ___ a la playa.', 'fue'], ['(nosotros, ser) ___ muy felices allí.', 'Fuimos'],
      ['(vosotros, ir) ¿___ a Madrid?', 'Fuisteis'], ['(ellos, ser) Las vacaciones ___ fantásticas.', 'fueron'],
      ['(yo, ser) ___ profesora durante diez años.', 'Fui'], ['(ellos, ir) Mis padres ___ a Italia.', 'fueron'],
    ], { memo: 'fui, fuiste, fue, fuimos, fuisteis, fueron: één rijtje voor twee werkwoorden. Met "a + plaats" is het ir, anders meestal ser.' }),
  forms('indef-tener', V, `${SRC.curso} · blz. 16`, 'gr.indefinido-onregelmatig',
    'tener → tuv- met de uitgangen -e, -iste, -o, -imos, -isteis, -ieron, zonder accenten.', [
      ['(yo) Ayer ___ un examen.', 'tuve'], ['(tú) ¿___ suerte?', 'Tuviste'], ['(ella) ___ un niño en 2020.', 'Tuvo'],
      ['(nosotros) ___ que esperar.', 'Tuvimos'], ['(vosotros) ¿___ frío?', 'Tuvisteis'], ['(ellos) ___ mucho trabajo.', 'Tuvieron'],
    ], { memo: 'tuve, estuve, anduve: de "uve-familie". Geen accent op tuve en tuvo.' }),
  forms('indef-ver-dar', V, `${SRC.curso} · blz. 15`, 'gr.indefinido-onregelmatig',
    'ver en dar krijgen in de indefinido de uitgangen van -er/-ir, zonder accent: vi, vio, di, dio.', [
      ['(yo, ver) Anoche ___ una película.', 'vi'], ['(tú, ver) ¿___ el partido?', 'Viste'], ['(él, ver) ___ a su madre.', 'Vio'],
      ['(nosotros, ver) ___ el mar.', 'Vimos'], ['(ellos, ver) ___ la exposición.', 'Vieron'],
      ['(yo, dar) Le ___ un regalo.', 'di'], ['(tú, dar) ¿Le ___ las gracias?', 'diste'], ['(ella, dar) Me ___ su número.', 'dio'],
      ['(nosotros, dar) ___ un paseo.', 'Dimos'], ['(ellos, dar) Me ___ un libro.', 'dieron'],
    ], { memo: 'vi, vio, di, dio hebben één lettergreep en dus geen accent. dar doet alsof het op -er eindigt.' }),
  forms('indef-regelmatig', V, `${SRC.curso} · blz. 15`, 'gr.indefinido',
    'Regelmatige indefinido: -ar → -é, -aste, -ó, -amos, -asteis, -aron; -er en -ir → -í, -iste, -ió, -imos, -isteis, -ieron.', [
      ['hablar, yo → ___', 'hablé'], ['hablar, tú → ___', 'hablaste'], ['hablar, él → ___', 'habló'],
      ['hablar, nosotros → ___', 'hablamos'], ['hablar, vosotros → ___', 'hablasteis'], ['hablar, ellos → ___', 'hablaron'],
      ['comer, yo → ___', 'comí'], ['comer, tú → ___', 'comiste'], ['comer, él → ___', 'comió'],
      ['comer, nosotros → ___', 'comimos'], ['comer, vosotros → ___', 'comisteis'], ['comer, ellos → ___', 'comieron'],
      ['partir, yo → ___', 'partí'], ['partir, tú → ___', 'partiste'], ['partir, él → ___', 'partió'],
      ['partir, nosotros → ___', 'partimos'], ['partir, vosotros → ___', 'partisteis'], ['partir, ellos → ___', 'partieron'],
    ], { memo: 'Alleen yo en él dragen een accent (hablé, habló). -er en -ir hebben precies dezelfde uitgangen.' }),
];

/* ------------------------------------------------------------------ */
/* Repaso 3: ¿poder o saber? (en p. 28)                                 */

const SP = 'Saber of poder? Vul de juiste vorm in';
const saberPoder = [
  ...sentences('saber-poder', G, `${SRC.repaso} · oefening 3`, SP, 'gr.saber-poder', [
    ['¿Puedes venir a la fiesta?', 'Kan je naar het feest komen?', 'Puedes', 'saber of poder, tú',
      { note: 'Of het mogelijk is om te komen: poder.', memo: 'Komen kan je niet leren: het is een kwestie van tijd hebben → poder.' }],
    ['¿Sabes tocar la guitarra?', 'Kan je gitaar spelen?', 'Sabes', 'saber of poder, tú',
      { note: 'Een vaardigheid die je geleerd hebt: saber + infinitief.', memo: 'Kan je het op les leren? Dan saber. Gitaar spelen leer je.' }],
    ['¿Sabe usted dónde está Correos?', 'Weet u waar het postkantoor is?', 'Sabe', 'saber of poder, usted',
      { note: 'Iets weten: saber. usted → derde persoon: sabe.', memo: 'weten = altijd saber. "¿Sabe dónde …?" = Weet u waar …?' }],
    ['El alcohol puede ser malo para la salud.', 'Alcohol kan slecht zijn voor de gezondheid.', 'puede', 'saber of poder, él',
      { note: 'Een mogelijkheid: puede ser = het kan zijn.', memo: 'puede ser = misschien, het kan: altijd poder.' }],
    ['Mucha gente no sabe que es una enfermedad.', 'Veel mensen weten niet dat het een ziekte is.', 'sabe', 'saber of poder, ella',
      { note: 'Iets (niet) weten: saber que … mucha gente is enkelvoud: sabe.', memo: 'saber que = weten dat. la gente is enkelvoud in het Spaans: la gente sabe.' }],
  ]),
  ...sentences('saber-poder-libro', G, SRC.p28, SP, 'gr.saber-poder', [
    ['Sé italiano.', 'Ik spreek Italiaans.', 'Sé', 'saber of poder, yo',
      { note: 'Een taal kennen is een vaardigheid: saber. yo: sé, met accent.', memo: 'sé met accent = ik weet/kan. se zonder accent = zich, men.' }],
    ['¿Sabes tocar el piano?', 'Kan je piano spelen?', 'Sabes', 'saber of poder, tú',
      { note: 'Vaardigheid: saber.', memo: 'Piano spelen leer je → saber.' }],
    ['No sabemos jugar al póker.', 'We kunnen niet pokeren.', 'sabemos', 'saber of poder, nosotros',
      { note: 'We hebben het nooit geleerd: saber.', memo: 'Niet geleerd = no saber. No podemos jugar zou betekenen: het mag of lukt nu niet.' }],
    ['Puedo ir a pie al trabajo.', 'Ik kan te voet naar mijn werk gaan.', 'Puedo', 'saber of poder, yo',
      { note: 'Het is mogelijk (het werk is dichtbij): poder.', memo: 'Stappen kan iedereen; het gaat erom of het mogelijk is → poder.' }],
    ['¿Puedes dormir con luz?', 'Kan jij slapen met licht aan?', 'Puedes', 'saber of poder, tú',
      { note: 'Of het lukt, niet of je het geleerd hebt: poder.', memo: 'Slapen leer je niet: lukt het of niet? → poder.' }],
    ['Podemos escuchar música y leer a la vez.', 'We kunnen tegelijk muziek luisteren en lezen.', 'Podemos', 'saber of poder, nosotros',
      { note: 'Een mogelijkheid: poder.', memo: 'a la vez = tegelijkertijd. Lukt het? → poder.' }],
    ['¿Puedo pagar con tarjeta?', 'Mag ik met de kaart betalen?', 'Puedo', 'saber of poder, yo',
      { note: 'Toestemming vragen: poder.', memo: 'Mag ik …? = ¿Puedo …? Toestemming is altijd poder.' }],
    ['¿Se puede entrar?', 'Mag je binnenkomen?', 'puede', 'saber of poder, se',
      { note: 'Toestemming: ¿se puede …? = mag men …?', memo: '¿Se puede? = mag het? (bijvoorbeeld als je aanklopt).' }],
    ['¿Puedo usar tu móvil?', 'Mag ik jouw gsm gebruiken?', 'Puedo', 'saber of poder, yo',
      { note: 'Toestemming: poder.', memo: '¿Puedo …? = mag ik …?' }],
  ]),
  ...sentences('saber-poder-extra', G, SRC.extra, SP, 'gr.saber-poder', [
    ['Mi hijo ya sabe nadar.', 'Mijn zoon kan al zwemmen.', 'sabe', 'saber of poder, él',
      { note: 'Zwemmen is geleerd: saber.', memo: 'Zwemles → saber nadar.' }],
    ['Hoy no puedo nadar: hace mucho frío.', 'Vandaag kan ik niet zwemmen: het is heel koud.', 'puedo', 'saber of poder, yo',
      { note: 'Je kan het wel, maar vandaag gaat het niet: poder.', memo: 'Sé nadar (geleerd), pero hoy no puedo (het gaat niet).' }],
    ['¿Puedo abrir la ventana?', 'Mag ik het raam opendoen?', 'Puedo', 'saber of poder, yo',
      { note: 'Toestemming: poder.', memo: '¿Puedo …? = Mag ik …?' }],
    ['¿Sabéis bailar salsa?', 'Kunnen jullie salsa dansen?', 'Sabéis', 'saber of poder, vosotros',
      { note: 'Dansen leer je: saber.', memo: 'Dansles → saber bailar. vosotros: sabéis, met accent.' }],
    ['Lo siento, el sábado no puedo, es que tengo que trabajar.', 'Sorry, zaterdag kan ik niet, ik moet werken.', 'puedo', 'saber of poder, yo',
      { note: 'Een afspraak weigeren: no puedo (het lukt niet).', memo: 'Bij een weigering altijd no puedo, met een reden na es que.' }],
    ['¿Sabes dónde vive Ana?', 'Weet jij waar Ana woont?', 'Sabes', 'saber of poder, tú',
      { note: 'Iets weten: saber.', memo: 'weten = saber.' }],
    ['Aquí no se puede fumar.', 'Hier mag je niet roken.', 'puede', 'saber of poder, se',
      { note: 'Een verbod: no se puede.', memo: 'no se puede = het mag niet (vgl. de bordjes "se prohíbe").' }],
    ['Mis padres no saben hablar inglés.', 'Mijn ouders spreken geen Engels.', 'saben', 'saber of poder, ellos',
      { note: 'Een taal (niet) kennen: saber.', memo: 'Talen leer je → saber hablar inglés.' }],
    ['¿Puede repetir, por favor?', 'Kunt u dat herhalen, alstublieft?', 'Puede', 'saber of poder, usted',
      { note: 'Een beleefd verzoek: ¿puede …?', memo: 'Iets vragen aan iemand: ¿puede …? / ¿puedes …?' }],
    ['No sabemos a qué hora empieza la película.', 'We weten niet hoe laat de film begint.', 'sabemos', 'saber of poder, nosotros',
      { note: 'Iets (niet) weten: saber.', memo: 'weten = saber, ook in een indirecte vraag.' }],
    ['Con este frío no podemos ir a la playa.', 'Met deze kou kunnen we niet naar het strand.', 'podemos', 'saber of poder, nosotros',
      { note: 'Het is niet mogelijk: poder.', memo: 'Het weer houdt je tegen → poder.' }],
    ['Mi abuela sabe tocar el piano, pero ya no puede porque le duelen las manos.', 'Mijn oma kan piano spelen, maar het lukt niet meer omdat haar handen pijn doen.', 'puede', 'saber of poder, ella',
      { note: 'Ze heeft het geleerd (sabe), maar het lukt niet meer (no puede).', memo: 'saber blijft, poder kan wegvallen: wat je geleerd hebt, ben je niet kwijt.' }],
    ['¿Sabes conducir?', 'Kan jij autorijden?', 'Sabes', 'saber of poder, tú',
      { note: 'Rijles = geleerd: saber.', memo: 'Je rijbewijs gehaald? → sé conducir.' }],
    ['Hoy no puedo conducir: he bebido vino.', 'Vandaag kan ik niet rijden: ik heb wijn gedronken.', 'puedo', 'saber of poder, yo',
      { note: 'Je kan het wel, maar het mag of gaat nu niet: poder.', memo: 'Sé conducir, pero hoy no puedo.' }],
    ['Yo no sé esquiar, pero quiero aprender.', 'Ik kan niet skiën, maar ik wil het leren.', 'sé', 'saber of poder, yo',
      { note: 'Nog niet geleerd: no sé. Met accent!', memo: 'sé = ik weet/kan, met accent. Zonder accent is se "zich".' }],
    ['¿Podemos pagar con tarjeta?', 'Mogen we met de kaart betalen?', 'Podemos', 'saber of poder, nosotros',
      { note: 'Toestemming: poder.', memo: '¿Podemos …? = Mogen we …?' }],
  ]),
];

const SPQ = 'Saber of poder?';
const saberPoderChoice = [
  ['___ tocar la guitarra. (Ik heb het geleerd.)', ['Sé', 'Puedo'], 'Sé'],
  ['Hoy no ___ ir a clase. (Ik ben ziek.)', ['puedo', 'sé'], 'puedo'],
  ['¿___ pagar con tarjeta? (Mag ik?)', ['Puedo', 'Sé'], 'Puedo'],
  ['¿___ dónde está la estación? (Weet u?)', ['Sabe', 'Puede'], 'Sabe'],
  ['Mi hermana ___ hablar cuatro idiomas.', ['sabe', 'puede'], 'sabe'],
  ['Aquí no se ___ aparcar.', ['puede', 'sabe'], 'puede'],
  ['¿___ venir mañana a mi casa? (Lukt het?)', ['Puedes', 'Sabes'], 'Puedes'],
  ['No ___ cocinar: nunca he aprendido.', ['sé', 'puedo'], 'sé'],
].map(([prompt, options, answer], i) => choice(`saber-poder-${i + 1}`, G, SRC.extra, prompt, options, answer, {
  instruction: SPQ, grammarRef: 'gr.saber-poder',
  nl: answer.toLowerCase().startsWith('s') ? 'Saber: geleerd of geweten.' : 'Poder: mogelijk of toegelaten.',
  memo: 'Kan je het op les leren of in een boek opzoeken? Dan saber. Gaat het over "lukt het" of "mag het"? Dan poder.',
}));

/* ------------------------------------------------------------------ */
/* Los pronombres con preposición (p. 28)                               */

const PP = 'Vul het voornaamwoord in (na een voorzetsel)';
const MI_TI = 'Na een voorzetsel: mí en ti, de rest blijft gewoon (él, ella, nosotros …). Met con: conmigo en contigo.';
const pronombres = sentences('voorzetsel', G, SRC.p28, PP, 'gr.voorzetsel-voornaamwoord', [
  ['¿Vienes conmigo al cine?', 'Ga je met me mee naar de film?', 'conmigo', 'con + yo',
    { note: 'con + mí = conmigo, in één woord.', memo: 'Het -go is het oude Latijnse "met" (mecum): conmigo zegt eigenlijk twee keer "met".' }],
  ['Sí, voy contigo.', 'Ja, ik ga met je mee.', 'contigo', 'con + tú',
    { note: 'con + ti = contigo.', memo: 'conmigo, contigo: alleen yo en tú hebben zo\'n vorm.' }],
  ['Este regalo es para ti.', 'Dit cadeau is voor jou.', 'ti', 'para + tú',
    { note: 'Na een voorzetsel wordt tú → ti, zonder accent.', memo: 'mí krijgt een accent (mi zonder accent = mijn), ti niet: er bestaat geen ander "ti".' }],
  ['Para mí, un café con leche.', 'Voor mij een koffie met melk.', 'mí', 'para + yo',
    { note: 'Na een voorzetsel wordt yo → mí, met accent.', memo: 'mí met accent = mij. mi zonder accent = mijn (mi casa).' }],
  ['Hablamos mucho de ti.', 'We praten veel over jou.', 'ti', 'de + tú',
    { note: 'de + ti.', memo: MI_TI }],
  ['¿Quieres venir con nosotros?', 'Wil je met ons meekomen?', 'nosotros', 'con + nosotros',
    { note: 'Na een voorzetsel blijft nosotros gewoon nosotros.', memo: MI_TI }],
  ['No puedo vivir sin ti.', 'Ik kan niet zonder jou leven.', 'ti', 'sin + tú',
    { note: 'sin + ti.', memo: 'sin ti, para ti, de ti: allemaal ti, alleen met con wordt het contigo.' }],
  ['Ana está enfadada con él.', 'Ana is kwaad op hem.', 'él', 'con + él',
    { note: 'con él: gewoon él, met accent (el zonder accent = de).', memo: 'Alleen yo en tú hebben een aparte vorm met con. Met de rest: con él, con ella, con usted.' }],
  ['Esta carta es para usted.', 'Deze brief is voor u.', 'usted', 'para + usted',
    { note: 'para usted: usted verandert niet.', memo: MI_TI }],
  ['Pienso mucho en vosotros.', 'Ik denk veel aan jullie.', 'vosotros', 'en + vosotros',
    { note: 'pensar en = denken aan. vosotros blijft vosotros.', memo: 'Spaans denkt "in" iemand: pensar en ti.' }],
  ['A mí me gusta el cine, ¿y a ti?', 'Ik hou van film, en jij?', 'ti', 'a + tú',
    { grammarRef: 'gr.gustar', note: '¿Y a ti? = en jij? (bij gustar).', memo: 'Bij gustar antwoord je met a mí, a ti: ¿y a ti? — a mí también.' }],
  ['A mí no me gusta el fútbol.', 'Ik hou niet van voetbal.', 'mí', 'a + yo',
    { grammarRef: 'gr.gustar', note: 'a mí versterkt me: a mí me gusta.', memo: 'a mí … me: twee keer "mij", dat is normaal in het Spaans.' }],
  ['Delante de mí hay una silla libre.', 'Voor mij is een stoel vrij.', 'mí', 'de + yo',
    { note: 'delante de + mí.', memo: 'delante de mí, detrás de ti, cerca de él: na "de" altijd mí en ti.' }],
  ['Los niños juegan con ellas.', 'De kinderen spelen met hen.', 'ellas', 'con + ellas',
    { note: 'con ellas: geen aparte vorm.', memo: MI_TI }],
  ['¿Puedo ir contigo?', 'Mag ik met je meegaan?', 'contigo', 'con + tú',
    { note: 'con + ti = contigo.', memo: 'contigo in één woord, nooit "con ti".' }],
  ['Mi hermana vive conmigo.', 'Mijn zus woont bij mij.', 'conmigo', 'con + yo',
    { note: 'con + mí = conmigo.', memo: 'conmigo in één woord, nooit "con mí" of "con yo".' }],
  ['Este piso es demasiado pequeño para nosotros.', 'Dit appartement is te klein voor ons.', 'nosotros', 'para + nosotros',
    { note: 'para nosotros: nosotros verandert niet.', memo: MI_TI }],
  ['Sin ellos no podemos empezar.', 'Zonder hen kunnen we niet beginnen.', 'ellos', 'sin + ellos',
    { note: 'sin ellos.', memo: MI_TI }],
  ['¿Hay algún mensaje para mí?', 'Is er een bericht voor mij?', 'mí', 'para + yo',
    { note: 'para mí, met accent.', memo: 'mí = mij (met accent), mi = mijn.' }],
  ['Lo hago por ti.', 'Ik doe het voor jou.', 'ti', 'por + tú',
    { grammarRef: 'gr.por-para', note: 'por ti = voor jou, omwille van jou.', memo: 'por ti, para ti: ti zonder accent.' }],
  ['Mis padres viven cerca de mí.', 'Mijn ouders wonen dicht bij mij.', 'mí', 'de + yo',
    { note: 'cerca de mí.', memo: 'cerca de mí, lejos de ti.' }],
  ['¿Este café es para ella?', 'Is deze koffie voor haar?', 'ella', 'para + ella',
    { note: 'para ella: ella verandert niet.', memo: MI_TI }],
]);

const PPQ = 'Kies het juiste voornaamwoord';
const pronombresChoice = [
  ['¿Vienes ___ al teatro? (met mij)', ['conmigo', 'con mí', 'con yo'], 'conmigo', 'Ga je met me mee naar het theater?'],
  ['Sí, voy ___. (met jou)', ['contigo', 'con ti', 'con tú'], 'contigo', 'Ja, ik ga met je mee.'],
  ['Este café es para ___. (mij)', ['mí', 'mi', 'yo', 'me'], 'mí', 'Deze koffie is voor mij.'],
  ['Esta flor es para ___. (jou)', ['ti', 'tí', 'tú', 'te'], 'ti', 'Deze bloem is voor jou.'],
  ['Voy al cine con ___. (hem)', ['él', 'el', 'lo'], 'él', 'Ik ga met hem naar de film.'],
  ['Quiero hablar con ___. (u)', ['usted', 'le', 'su'], 'usted', 'Ik wil met u spreken.'],
  ['No puedo vivir sin ___. (jou)', ['ti', 'tú', 'te'], 'ti', 'Ik kan niet zonder jou leven.'],
  ['A ___ me encanta bailar. (mij)', ['mí', 'mi', 'yo'], 'mí', 'Ik dans heel graag.'],
  ['Para ___, un zumo de naranja. (ons)', ['nosotros', 'nos', 'nuestro'], 'nosotros', 'Voor ons een sinaasappelsap.'],
].map(([prompt, options, answer, nl], i) => choice(`voorzetsel-${i + 1}`, G, SRC.p28, prompt, options, answer, {
  instruction: PPQ, grammarRef: 'gr.voorzetsel-voornaamwoord', nl: `${nl} ${MI_TI}`,
  memo: 'mí met accent (mij) ↔ mi (mijn); ti nooit met accent; con + mí/ti = conmigo/contigo.',
}));

/* ------------------------------------------------------------------ */
/* Repaso 4: la apócope de los adjetivos (curso p. 50)                  */

const APO = 'Vul de juiste vorm in: volledig of verkort?';
const APO_RULE = 'Verkorten enkel vóór een mannelijk enkelvoud: buen, mal, primer, tercer, algún, ningún. gran en cualquier ook vóór een vrouwelijk enkelvoud.';
const apocope = [
  ...sentences('apocope', G, `${SRC.repaso} · oefening 4`, APO, 'gr.verkort', [
    ['No leo ningún libro.', 'Ik lees geen enkel boek.', 'ningún', 'ninguno',
      { note: 'el libro: mannelijk enkelvoud → ningún, met accent.', memo: 'ningún en algún krijgen een accent zodra de -o wegvalt: de klemtoon blijft op -gún.' }],
    ['¡Qué mala idea!', 'Wat een slecht idee!', 'mala', 'malo',
      { note: 'la idea is vrouwelijk → mala. Geen verkorting.', memo: 'Valkuil: idea eindigt op -a en is gewoon vrouwelijk. Mal enkel vóór een mannelijk woord: un mal día.' }],
    ['Vivo en el primer piso.', 'Ik woon op de eerste verdieping.', 'primer', 'primero',
      { note: 'el piso: mannelijk enkelvoud, het staat erna → primer.', memo: 'primer/tercer vóór het woord; erna blijft de -o: el piso primero.' }],
    ['Cualquier comida me gusta.', 'Ik lust om het even welk eten.', 'Cualquier', 'cualquiera',
      { note: 'cualquiera → cualquier vóór elk enkelvoudig zelfstandig naamwoord, ook vrouwelijk (la comida).', memo: 'cualquier en gran verkorten vóór mannelijk én vrouwelijk: cualquier día, cualquier comida.' }],
    ['¡Canta alguna canción!', 'Zing eens een liedje!', 'alguna', 'alguno',
      { note: 'la canción is vrouwelijk → alguna.', memo: 'Woorden op -ción zijn altijd vrouwelijk → alguna canción.' }],
    ['¡Toma la tercera calle!', 'Neem de derde straat!', 'tercera', 'tercero',
      { note: 'la calle is vrouwelijk → tercera.', memo: 'la calle eindigt op -e maar is vrouwelijk: kijk naar het lidwoord (la).' }],
    ['Tienen una gran casa.', 'Ze hebben een groot huis.', 'gran', 'grande',
      { note: 'grande → gran vóór elk enkelvoudig zelfstandig naamwoord.', memo: 'gran vóór het woord = groots, geweldig (una gran casa); grande erna = groot van maat (una casa grande).' }],
    ['Me gustaría una buena paella.', 'Ik zou graag een goede paella eten.', 'buena', 'bueno',
      { note: 'la paella is vrouwelijk → buena.', memo: 'bueno → buen alleen vóór mannelijk enkelvoud: un buen vino, una buena paella.' }],
  ]),
  ...[
    ['Hoy hace buen tiempo.', 'Vandaag is het mooi weer.', 'buen', ['buen', 'bueno'], 'el tiempo: mannelijk enkelvoud, ervoor → buen.'],
    ['Hace muy mal tiempo.', 'Het is heel slecht weer.', 'mal', ['mal', 'malo'], 'el tiempo: mannelijk enkelvoud, ervoor → mal.'],
    ['Es un hombre bueno.', 'Het is een goede man.', 'bueno', ['bueno', 'buen'], 'bueno staat ná hombre: geen verkorting.'],
    ['El primer día de clase fue difícil.', 'De eerste lesdag was moeilijk.', 'primer', ['primer', 'primero'], 'el día is mannelijk (ondanks de -a) → primer.'],
    ['Vivimos en el tercer piso.', 'We wonen op de derde verdieping.', 'tercer', ['tercer', 'tercero'], 'el piso: mannelijk enkelvoud → tercer.'],
    ['Es la primera vez que estoy en Madrid.', 'Het is de eerste keer dat ik in Madrid ben.', 'primera', ['primera', 'primer'], 'la vez is vrouwelijk → primera.'],
    ['¿Tienes algún problema?', 'Heb je een probleem?', 'algún', ['algún', 'alguna', 'alguno'], 'el problema is mannelijk (woorden op -ma) → algún.'],
    ['No tengo ningún problema.', 'Ik heb geen enkel probleem.', 'ningún', ['ningún', 'ninguna', 'ninguno'], 'el problema is mannelijk → ningún.'],
    ['No hay ninguna farmacia aquí.', 'Er is hier geen enkele apotheek.', 'ninguna', ['ninguna', 'ningún'], 'la farmacia is vrouwelijk → ninguna.'],
    ['Madrid es una gran ciudad.', 'Madrid is een grote stad.', 'gran', ['gran', 'grande'], 'gran ook vóór een vrouwelijk woord.'],
    ['Es un piso muy grande.', 'Het is een heel groot appartement.', 'grande', ['grande', 'gran'], 'grande staat ná piso (na muy): geen verkorting.'],
    ['Goya fue un gran pintor.', 'Goya was een groot schilder.', 'gran', ['gran', 'grande'], 'vóór pintor → gran (= groots, belangrijk).'],
    ['Puedes venir cualquier día.', 'Je mag om het even welke dag komen.', 'cualquier', ['cualquier', 'cualquiera'], 'vóór día → cualquier.'],
    ['Eso lo sabe cualquiera.', 'Dat weet iedereen.', 'cualquiera', ['cualquiera', 'cualquier'], 'Zonder woord erna: cualquiera (= iedereen).'],
    ['Es un mal momento para llamar.', 'Het is een slecht moment om te bellen.', 'mal', ['mal', 'malo'], 'el momento: mannelijk enkelvoud → mal.'],
    ['¡Qué buen día!', 'Wat een mooie dag!', 'buen', ['buen', 'bueno', 'buena'], 'el día is mannelijk → buen.'],
    ['Es un día malo.', 'Het is een slechte dag.', 'malo', ['malo', 'mal'], 'malo staat ná día: geen verkorting.'],
    ['Algún día voy a vivir en España.', 'Ooit ga ik in Spanje wonen.', 'Algún', ['Algún', 'Alguno', 'Alguna'], 'vóór día → algún, met accent.'],
    ['¿Hay alguna tienda por aquí?', 'Is er hier ergens een winkel?', 'alguna', ['alguna', 'algún'], 'la tienda is vrouwelijk → alguna.'],
    ['Los primeros días fueron difíciles.', 'De eerste dagen waren moeilijk.', 'primeros', ['primeros', 'primer', 'primero'], 'Meervoud: nooit verkorten.'],
    ['Son buenos amigos.', 'Het zijn goede vrienden.', 'buenos', ['buenos', 'buen', 'buenas'], 'Meervoud: geen verkorting.'],
    ['Mi casa está en el piso tercero.', 'Mijn huis is op de derde verdieping.', 'tercero', ['tercero', 'tercer'], 'tercero staat ná piso: geen verkorting.'],
    ['Juan es un buen amigo.', 'Juan is een goede vriend.', 'buen', ['buen', 'bueno'], 'vóór amigo → buen.'],
    ['Fue una gran fiesta.', 'Het was een geweldig feest.', 'gran', ['gran', 'grande', 'granda'], 'gran vóór elk enkelvoud; "granda" bestaat niet.'],
  ].map(([es, nl, answer, options, note], i) => sentence(`apocope-extra-${i + 1}`, G, `${SRC.curso} · blz. 50`, APO, 'gr.verkort',
    [es, nl, answer, null, { options, note, memo: APO_RULE }])),
  forms('apocope-rijtje', G, `${SRC.curso} · blz. 50`, 'gr.verkort',
    'La apócope: welke vorm hoort vóór een enkelvoudig zelfstandig naamwoord?', [
      ['bueno → un ___ libro', 'buen'], ['bueno → una ___ playa', 'buena'],
      ['malo → hace ___ tiempo', 'mal'], ['malo → una ___ noticia', 'mala'],
      ['primero → el ___ piso', 'primer'], ['primero → la ___ calle', 'primera'],
      ['tercero → el ___ piso', 'tercer'], ['tercero → la ___ vez', 'tercera'],
      ['alguno → ___ libro', 'algún'], ['alguno → ___ revista', 'alguna'],
      ['ninguno → ___ problema', 'ningún'], ['ninguno → ___ idea', 'ninguna'],
      ['grande → un ___ pintor', 'gran'], ['grande → una ___ ciudad', 'gran'],
      ['cualquiera → ___ día', 'cualquier'], ['cualquiera → ___ mujer', 'cualquier'],
    ], { memo: 'Mannelijk enkelvoud ervoor: -o weg (buen, mal, primer, tercer, algún, ningún). gran en cualquier: ook vrouwelijk.' }),
];

/* ------------------------------------------------------------------ */
/* Expresiones de cantidad (p. 38) en otro / un poco más de (p. 28)    */

const QTY = 'Vul de hoeveelheid in';
const cantidad = [
  ...sentences('cantidad', G, SRC.p38, QTY, 'gr.hoeveelheid', [
    ['Casi todos mis amigos viven en el centro.', 'Bijna al mijn vrienden wonen in het centrum.', 'todos', '± 100 %',
      { note: 'todos/-as = allemaal. Met het lidwoord of bezittelijk erna: todos mis amigos.', memo: 'todo = alles (vgl. totaal). casi todos = bijna allemaal.' }],
    ['La mayoría de los españoles vive en un piso.', 'De meeste Spanjaarden wonen in een appartement.', 'mayoría', 'meer dan de helft',
      { note: 'la mayoría de + meervoud. Het werkwoord mag enkelvoud (vive) of meervoud (viven).', memo: 'Van mayor = groter: het grootste deel (vgl. majority).' }],
    ['La mitad de la clase habla francés.', 'De helft van de klas spreekt Frans.', 'mitad', '50 %',
      { note: 'la mitad de = de helft van.', memo: 'la mitad, vgl. Frans la moitié.' }],
    ['Algunos alumnos viven en las afueras.', 'Sommige leerlingen wonen in de rand van de stad.', 'Algunos', 'een paar',
      { note: 'algunos/-as = sommige(n), enkele(n).', memo: 'alguno → algunos: past zich aan het woord aan (algunas casas).' }],
    ['Pocas personas tienen casa propia.', 'Weinig mensen hebben een eigen huis.', 'Pocas', 'weinig',
      { note: 'la persona is vrouwelijk → pocas.', memo: 'poco/-a/-os/-as past zich aan: pocas personas, pocos pisos.' }],
    ['Nadie quiere vivir en un piso ruidoso.', 'Niemand wil in een lawaaierig appartement wonen.', 'Nadie', '0 %',
      { grammarRef: 'gr.ontkenning', note: 'Nadie vóór het werkwoord: zonder no. Erna: no quiere nadie.', memo: 'De n-woorden: nada, nadie, nunca, ninguno. Vooraan geen no nodig.' }],
    ['Muchos jóvenes viven con sus padres.', 'Veel jongeren wonen bij hun ouders.', 'Muchos', 'veel',
      { note: 'muchos/-as past zich aan: muchos jóvenes.', memo: 'mucho = veel (vgl. Engels much).' }],
    ['Casi nadie tiene jardín en el centro.', 'Bijna niemand heeft een tuin in het centrum.', 'nadie', 'bijna 0 %',
      { note: 'casi nadie = bijna niemand.', memo: 'casi todos ↔ casi nadie: de twee uitersten.' }],
    ['Todo el mundo viaja.', 'Iedereen reist.', 'Todo', 'iedereen',
      { note: 'todo el mundo = iedereen (letterlijk: de hele wereld), met het werkwoord in het enkelvoud.', memo: 'Frans zegt tout le monde, Spaans todo el mundo: iedereen.' }],
  ]),
  ...[
    ['100 %', ['todos', 'la mayoría', 'la mitad', 'nadie'], 'todos'],
    ['± 75 %', ['la mayoría', 'la mitad', 'pocos', 'todos'], 'la mayoría'],
    ['50 %', ['la mitad', 'la mayoría', 'algunos', 'nadie'], 'la mitad'],
    ['± 10 %', ['pocos', 'muchos', 'la mitad', 'todos'], 'pocos'],
    ['0 %', ['nadie', 'pocos', 'algunos', 'la mitad'], 'nadie'],
    ['± 60 %, ± 70 % …', ['muchos', 'pocos', 'nadie', 'la mitad'], 'muchos'],
  ].map(([prompt, options, answer], i) => choice(`cantidad-${i + 1}`, G, SRC.p38, prompt, options, answer, {
    instruction: 'Welke uitdrukking past bij dit deel?', grammarRef: 'gr.hoeveelheid',
    nl: 'todos (alles) → la mayoría (meer dan de helft) → la mitad (de helft) → algunos (sommigen) → pocos (weinig) → nadie (niemand).',
    memo: 'Van alles naar niets: todos, muchos, la mayoría, la mitad, algunos, pocos, nadie.',
  })),
  ...sentences('otro', G, SRC.p28, 'Otro/-a of un poco más de?', 'gr.hoeveelheid', [
    ['¿Me trae otra cerveza, por favor?', 'Brengt u me nog een bier, alstublieft?', 'otra', 'nog een',
      { note: 'otra zonder una: nooit "una otra".', memo: 'Nederlands "nóg een", Spaans gewoon otro/otra, zonder un.' }],
    ['¿Nos trae otros dos cafés?', 'Brengt u ons nog twee koffies?', 'otros', 'nog twee',
      { note: 'otros dos = nog twee: otros vóór het getal.', memo: 'Volgorde: otros dos cafés (niet "dos otros").' }],
    ['¿Me trae un poco más de pan?', 'Brengt u me nog wat brood?', 'un poco más de', 'nog wat',
      { note: 'Ontelbaar (pan, agua, sal) → un poco más de.', memo: 'Telbaar (een café, een lepel) → otro. Ontelbaar (brood, water) → un poco más de.' }],
    ['¿Me trae un poco más de agua?', 'Brengt u me nog wat water?', 'un poco más de', 'nog wat',
      { note: 'agua is ontelbaar → un poco más de.', memo: 'Water tel je niet: un poco más de agua. Een fles water wel: otra botella de agua.' }],
    ['¿Me puede traer otra cuchara?', 'Kunt u me nog een lepel brengen?', 'otra', 'nog een',
      { note: 'la cuchara is telbaar en vrouwelijk → otra.', memo: 'Een lepel kan je tellen → otra cuchara.' }],
    ['¿Me trae otro cuchillo? Falta uno.', 'Brengt u me nog een mes? Er ontbreekt er een.', 'otro', 'nog een',
      { note: 'el cuchillo: telbaar, mannelijk → otro.', memo: 'otro, nooit un otro.' }],
  ]),
];

/* ------------------------------------------------------------------ */
/* Telefonear (repaso A en vocabulario extra p. 7)                      */

const TEL = 'Hoe zeg je dat aan de telefoon?';
const telefonearChoice = [
  ['Hallo? (je neemt de telefoon op)', ['¿Dígame?', '¿Qué dice?', '¿Escucho?'], '¿Dígame?',
    'Ook goed: ¿Diga? of ¿Sí? (in Latijns-Amerika ¿Aló? of ¿Bueno?).', 'Dígame = decir + me: "zeg het me". Je nodigt de beller uit om te spreken.'],
  ['Mercedes is niet aanwezig.', ['En este momento Mercedes no está.', 'En este momento Mercedes no es.', 'En este momento Mercedes no hay.'], 'En este momento Mercedes no está.',
    'Waar iemand is (of niet is) → estar.', 'Aanwezig of niet: estar. ¿Está Mercedes? — No, no está.'],
  ['Wie heb ik aan de lijn?', ['¿De parte de quién?', '¿Quién está en la línea?', '¿De quién es la parte?'], '¿De parte de quién?',
    'Letterlijk: "namens wie (belt u)?"', 'Net als in het Frans: c\'est de la part de qui ?'],
  ['U hebt zich van nummer vergist.', ['Se ha equivocado de número.', 'Ha equivocado el número.', 'Se ha equivocado del número.'], 'Se ha equivocado de número.',
    'equivocarse de + zelfstandig naamwoord zonder lidwoord.', 'equivocarse = zich vergissen (vgl. equivoque): se ha equivocado de número, de calle, de persona.'],
  ['Wilt u een bericht achterlaten?', ['¿Quiere dejar un mensaje?', '¿Quiere salir un mensaje?', '¿Quiere hacer un mensaje?'], '¿Quiere dejar un mensaje?',
    'dejar = (achter)laten. Ook: ¿Quiere dejar un recado?', 'dejar = laten liggen, achterlaten (Engels leave a message).'],
  ['Hij is in gesprek. (de lijn is bezet)', ['Está comunicando.', 'Está hablando el teléfono.', 'Es ocupado.'], 'Está comunicando.',
    'comunicar = in verbinding staan.', 'De lijn is al "aan het communiceren" met iemand anders: está comunicando.'],
  ['Met Ana González. (je zegt wie je bent)', ['Soy Ana González.', 'Estoy Ana González.', 'Me llamo es Ana González.'], 'Soy Ana González.',
    'Wie je bent → ser: Soy Ana.', 'Aan de telefoon: Soy … = Met … Wie je bent is altijd ser.'],
  ['Is meneer López er?', ['¿Está el señor López?', '¿Es el señor López?', '¿Hay el señor López?'], '¿Está el señor López?',
    'Aanwezig zijn → estar. Over iemand: el señor López (met lidwoord).', '¿Está …? = Is … er? Met lidwoord als je óver iemand praat: el señor López.'],
  ['Mag ik meneer López spreken?', ['¿Puedo hablar con el señor López?', '¿Sé hablar con el señor López?', '¿Puedo hablar a el señor López?'], '¿Puedo hablar con el señor López?',
    'Toestemming → poder. hablar con = spreken met.', '¿Puedo …? = mag ik …? (poder = toestemming).'],
  ['Een ogenblikje, alstublieft.', ['Un momento, por favor.', 'Una momenta, por favor.', 'Un minuto momento, por favor.'], 'Un momento, por favor.',
    'el momento is mannelijk.', 'momento eindigt op -o: un momento.'],
].map(([prompt, options, answer, nl, memo], i) => choice(`telefoon-${i + 1}`, S, `${SRC.repaso} · vocabulario A`, prompt, options, answer, {
  instruction: TEL, grammarRef: 'gr.telefoneren', nl, memo,
}));

const telefonearZinnen = sentences('telefoon', S, `${SRC.voc} · p. 7`, 'Aan de telefoon: vul het ontbrekende woord in', 'gr.telefoneren', [
  ['¿Dígame?', 'Hallo? (je neemt op)', 'Dígame', null,
    { note: 'decir + me = dígame (met accent: drie lettergrepen, klemtoon op di-).', memo: 'Dígame = "zeg (het) me". Korter: ¿Diga?' }],
  ['¿Está Pepa, por favor?', 'Is Pepa er, alstublieft?', 'Está', 'estar',
    { note: 'Aanwezig zijn = estar.', memo: '¿Está …? = Is … er?' }],
  ['¿De parte de quién?', 'Wie heb ik aan de lijn?', 'parte', null,
    { note: 'de parte de = namens.', memo: 'Frans: de la part de qui ? Spaans: ¿de parte de quién?' }],
  ['Soy Ramón.', 'Met Ramón.', 'Soy', 'ser',
    { note: 'Wie je bent → ser.', memo: 'Aan de telefoon: Soy … = Met …' }],
  ['En este momento no está.', 'Hij/zij is er op dit moment niet.', 'está', 'estar',
    { note: 'Waar iemand is → estar.', memo: 'no está = is er niet (niet: no es, no hay).' }],
  ['Está comunicando.', 'Hij/zij is in gesprek.', 'comunicando', 'comunicar',
    { note: 'estar + gerundio: de lijn is bezet.', memo: 'De lijn "is aan het communiceren" met iemand anders.' }],
  ['¿Quiere dejar un mensaje?', 'Wilt u een bericht achterlaten?', 'dejar', null,
    { note: 'dejar = (achter)laten.', memo: 'dejar un mensaje = leave a message.' }],
  ['¿Quiere dejar algún recado?', 'Wilt u een boodschap achterlaten?', 'recado', null,
    { grammarRef: 'gr.verkort', note: 'el recado = de boodschap. algún vóór een mannelijk enkelvoud.', memo: 'un recado = een korte boodschap om door te geven.' }],
  ['Se ha equivocado de número.', 'U hebt zich vergist van nummer.', 'equivocado', 'equivocarse',
    { note: 'equivocarse de número: se ha equivocado.', memo: 'equivocarse = zich vergissen (vgl. equivoque). Met de, zonder lidwoord.' }],
  ['¿Puedo hablar con el señor López?', 'Mag ik meneer López spreken?', 'hablar', null,
    { note: 'hablar con = spreken met.', memo: '¿Puedo …? = Mag ik …?' }],
  ['Un momento, por favor.', 'Een ogenblikje, alstublieft.', 'momento', null,
    { note: 'un momento = een ogenblik.', memo: 'momento = moment.' }],
  ['Muy bien, le dejo una nota.', 'Goed, ik leg een briefje voor hem.', 'dejo', 'dejar, yo',
    { note: 'dejar = (achter)laten, neerleggen.', memo: 'le dejo una nota = ik laat hem een briefje achter.' }],
]);

/* ------------------------------------------------------------------ */
/* Hacer una cita: proponer, aceptar, rechazar (repaso B, p. 28)       */

const KIND = ['proponer', 'aceptar', 'rechazar'];
const KIND_NL = { proponer: 'een voorstel', aceptar: 'je aanvaardt', rechazar: 'je weigert' };
const citaSoort = [
  ['¿Tienes ganas de ir al cine?', 'proponer'], ['¿Por qué no vamos a la playa?', 'proponer'],
  ['¿Vienes conmigo al teatro?', 'proponer'], ['¿Y si vamos a tomar una copa?', 'proponer'],
  ['¿Te apetece ir a un museo?', 'proponer'], ['¿Paso por tu casa a las ocho?', 'proponer'],
  ['Buena idea.', 'aceptar'], ['Con mucho gusto.', 'aceptar'], ['Vale, perfecto.', 'aceptar'],
  ['¡Qué bien!', 'aceptar'], ['De acuerdo.', 'aceptar'], ['Mañana sí.', 'aceptar'],
  ['Qué pena, pero no puedo, es que tengo que trabajar.', 'rechazar'],
  ['Lo siento, es que estoy cansada.', 'rechazar'], ['No me apetece mucho ver una película.', 'rechazar'],
  ['Mejor la semana próxima.', 'rechazar'], ['No puedo, es que estoy enfermo.', 'rechazar'],
].map(([prompt, answer], i) => choice(`cita-soort-${i + 1}`, S, `${SRC.voc} · quedar con amigos`, prompt, KIND, answer, {
  instruction: 'Voorstel, aanvaarding of weigering?', grammarRef: 'gr.afspreken',
  nl: `Dit is ${KIND_NL[answer]}.`,
  memo: 'Een voorstel is een vraag (¿Por qué no …? ¿Tienes ganas de …?). Een weigering heeft bijna altijd een reden met es que, of een "maar" (qué pena, pero …).',
}));

const citaReactie = [
  ['¿Vamos al cine mañana? — Aanvaard het voorstel.', ['Vale, ¿a qué hora quedamos?', 'Qué pena, pero no puedo.', 'Lo siento, es que tengo un examen.'], 'Vale, ¿a qué hora quedamos?',
    'Vale = oké; daarna spreek je een uur af.'],
  ['¿Vamos al cine mañana? — Weiger beleefd.', ['Lo siento, mañana no puedo, es que tengo que estudiar.', 'Sí, buena idea.', 'Vale, perfecto.'], 'Lo siento, mañana no puedo, es que tengo que estudiar.',
    'Weigeren = sorry + no puedo + de reden (es que …).'],
  ['¿Por qué no tomamos una cerveza? — Aanvaard het voorstel.', ['¡Qué bien! Con mucho gusto.', 'Mejor la semana próxima.', 'No me apetece mucho.'], '¡Qué bien! Con mucho gusto.',
    'Con mucho gusto = heel graag.'],
  ['¿Por qué no tomamos una cerveza? — Weiger beleefd.', ['Qué pena, pero no puedo, es que estoy cansado.', 'De acuerdo.', 'Sí, buena idea.'], 'Qué pena, pero no puedo, es que estoy cansado.',
    'Qué pena = jammer; daarna de reden met es que.'],
  ['¿A qué hora quedamos?', ['¿Qué tal a las siete?', '¿Qué tal delante del cine?', 'Quedamos en el bar.'], '¿Qué tal a las siete?',
    'De vraag gaat over het uur (a qué hora).'],
  ['¿Dónde quedamos?', ['¿Qué tal delante del cine?', '¿Qué tal a las siete?', 'Mañana sí.'], '¿Qué tal delante del cine?',
    'De vraag gaat over de plaats (dónde).'],
  ['¿Te apetece ir a un concierto el sábado?', ['¡Sí, me apetece mucho!', '¡Sí, te apetece mucho!', '¡Sí, me apetezco mucho!'], '¡Sí, me apetece mucho!',
    'apetecer werkt zoals gustar: te apetece → me apetece.'],
  ['¿Tienes ganas de ir a la playa?', ['Sí, tengo muchas ganas.', 'Sí, tienes muchas ganas.', 'Sí, tengo mucho ganas.'], 'Sí, tengo muchas ganas.',
    'las ganas is vrouwelijk meervoud → muchas ganas.'],
].map(([prompt, options, answer, nl], i) => choice(`cita-reactie-${i + 1}`, S, `${SRC.repaso} · vocabulario B`, prompt, options, answer, {
  instruction: 'Kies de juiste reactie', grammarRef: 'gr.afspreken', nl,
  memo: 'Aanvaarden: vale, perfecto, de acuerdo, buena idea, con mucho gusto, qué bien. Weigeren: qué pena / lo siento + no puedo + es que …',
}));

const citaZinnen = sentences('cita', S, SRC.p28, 'Afspreken: vul het ontbrekende woord in', 'gr.afspreken', [
  ['¿Tienes ganas de ir al cine?', 'Heb je zin om naar de film te gaan?', 'ganas', null,
    { note: 'tener ganas de + infinitief = zin hebben om.', memo: 'las ganas = de zin, altijd meervoud: tengo muchas ganas.' }],
  ['¿Por qué no vamos a la playa?', 'Zullen we naar het strand gaan?', 'Por qué', null,
    { note: '¿Por qué no …? = Waarom niet …? Zo doe je een voorstel.', memo: '"Waarom gaan we niet …?" = een voorstel. Por qué in twee woorden, met accent.' }],
  ['¿Y si vamos a tomar algo?', 'En als we eens iets gaan drinken?', 'si', null,
    { note: 'si zonder accent = als.', memo: 'si = als, sí = ja.' }],
  ['¿Te apetece ir a un museo?', 'Heb je zin om naar een museum te gaan?', 'apetece', 'apetecer',
    { note: 'apetecer werkt zoals gustar: (a ti) te apetece.', memo: 'Vgl. appetijt: waar je trek in hebt.' }],
  ['¿Paso por tu casa a las ocho?', 'Kom ik om acht uur bij je langs?', 'Paso', 'pasar, yo',
    { note: 'pasar por = langskomen bij.', memo: 'pasar = voorbijgaan: pasar por tu casa = bij jou langskomen.' }],
  ['Vale, perfecto.', 'Oké, perfect.', 'Vale', null,
    { note: 'vale = oké.', memo: 'valer = waard zijn, gelden: vale = "dat geldt", oké.' }],
  ['Con mucho gusto.', 'Heel graag.', 'gusto', null,
    { note: 'con mucho gusto = met veel plezier.', memo: 'el gusto = de smaak, het genoegen (vgl. gustar).' }],
  ['Qué pena, pero no puedo.', 'Wat jammer, maar ik kan niet.', 'pena', null,
    { note: 'qué pena = wat jammer.', memo: 'la pena = het verdriet (vgl. pijn, penitentie).' }],
  ['Lo siento, es que tengo un examen.', 'Sorry, ik heb een examen.', 'siento', 'sentir, yo',
    { note: 'lo siento = het spijt me. es que = de reden.', memo: 'sentir = voelen: lo siento = "ik voel het" (mee).' }],
  ['No me apetece mucho ver una película.', 'Ik heb niet zoveel zin om een film te zien.', 'apetece', 'apetecer',
    { note: 'no me apetece = ik heb geen zin.', memo: 'Werkt zoals no me gusta.' }],
  ['Mejor la semana próxima.', 'Liever volgende week.', 'Mejor', null,
    { note: 'mejor = beter, liever.', memo: 'Je stelt uit in plaats van te weigeren.' }],
  ['¿A qué hora quedamos?', 'Hoe laat spreken we af?', 'quedamos', 'quedar, nosotros',
    { note: 'quedar = afspreken.', memo: 'quedar = blijven, en: afspreken. ¿Quedamos? = Spreken we af?' }],
  ['¿Qué tal a las siete?', 'Wat dacht je van zeven uur?', 'tal', null,
    { note: '¿Qué tal …? = hoe zit het met …? Zo stel je iets voor.', memo: '¿Qué tal? = hoe gaat het; ¿Qué tal a las siete? = past zeven uur?' }],
  ['¿Qué tal delante del cine?', 'Wat dacht je van voor de bioscoop?', 'delante', null,
    { note: 'delante de + el = delante del.', memo: 'delante = vooraan, voor (vgl. Frans devant). de + el = del.' }],
  ['¿Vienes conmigo al teatro?', 'Ga je met me mee naar het theater?', 'conmigo', 'con + yo',
    { grammarRef: 'gr.voorzetsel-voornaamwoord', note: 'con + mí = conmigo.', memo: 'conmigo in één woord.' }],
  ['De acuerdo, mañana nos vemos.', 'Afgesproken, tot morgen.', 'acuerdo', null,
    { note: 'de acuerdo = akkoord.', memo: 'Vgl. Frans d\'accord.' }],
]);

/* ------------------------------------------------------------------ */
/* Spreekvragen (evaluatie 2): kies het beste antwoord                 */

const ORAL = 'Spreekvraag: kies het juiste antwoord';
const spreekvragen = [
  // Tema: el tiempo libre
  ['¿Qué te gusta hacer en tu tiempo libre?', ['Me gusta leer y hacer deporte.', 'Me gustan leer y hacer deporte.', 'Te gusta leer y hacer deporte.'], 'Me gusta leer y hacer deporte.',
    'gusta + infinitief: altijd enkelvoud, ook bij twee activiteiten. Antwoord met me.', 'Vraag met te, antwoord met me. Werkwoorden tellen niet als meervoud: me gusta leer y nadar.'],
  ['¿Hay un deporte que odias / que no te gusta?', ['Sí, odio el golf. No me gusta nada.', 'Sí, odias el golf. No te gusta nada.', 'Sí, odio el golf. No me gusto nada.'], 'Sí, odio el golf. No me gusta nada.',
    'odiar is regelmatig: odio. no me gusta nada = ik vind het helemaal niet leuk.', 'Het ding dat (niet) bevalt is het onderwerp: (el golf) no me gusta.'],
  ['¿Hay algo que no sabes hacer, pero que quieres aprender?', ['No sé tocar la guitarra, pero quiero aprender.', 'No sabo tocar la guitarra, pero quiero aprender.', 'No sé tocar la guitarra, pero quero aprender.'], 'No sé tocar la guitarra, pero quiero aprender.',
    'saber → yo sé (onregelmatig). querer → quiero (e → ie).', 'Iets wat je moet leren → saber: no sé + infinitief.'],
  ['¿Hay algo que no quieres hacer nunca?', ['No quiero saltar nunca en paracaídas.', 'Quiero saltar nunca en paracaídas.', 'No quiero saltar alguna vez en paracaídas.'], 'No quiero saltar nunca en paracaídas.',
    'nunca ná het werkwoord vraagt een no ervoor: no … nunca.', 'Dubbele ontkenning is goed Spaans: no … nunca, no … nada, no … nadie.'],
  ['¿Cómo es un domingo perfecto para ti?', ['Para mí, un domingo perfecto es dormir mucho y comer con mi familia.', 'Para mi, un domingo perfecto es dormir mucho y comer con mi familia.', 'Para yo, un domingo perfecto es dormir mucho y comer con mi familia.'], 'Para mí, un domingo perfecto es dormir mucho y comer con mi familia.',
    'Na een voorzetsel: para mí, met accent.', 'para ti in de vraag → para mí in het antwoord, met accent (mi = mijn).'],
  // Tema: la vivienda
  ['¿Dónde vives? ¿Vives en una casa o en un piso?', ['Vivo en un piso en el centro de Gante.', 'Vivo en un piso al centro de Gante.', 'Vivo a un piso en el centro de Gante.'], 'Vivo en un piso en el centro de Gante.',
    'Wonen in → vivir en.', 'Plaats waar je bent: en (en un piso, en el centro). a is voor een richting.'],
  ['¿Vives en el centro o en las afueras?', ['Vivo en las afueras, en un barrio tranquilo.', 'Vivo en los afueras, en un barrio tranquilo.', 'Vivo en las afueras, en un barrio tranquila.'], 'Vivo en las afueras, en un barrio tranquilo.',
    'las afueras is vrouwelijk meervoud; el barrio is mannelijk → tranquilo.', 'las afueras: altijd las. Het bijvoeglijk naamwoord volgt het woord ervoor: barrio tranquilo.'],
  ['¿Qué ventajas e inconvenientes tiene tu casa?', ['Tiene un jardín grande, pero está lejos del centro.', 'Tiene un grande jardín, pero está lejos del centro.', 'Tiene un jardín grande, pero es lejos del centro.'], 'Tiene un jardín grande, pero está lejos del centro.',
    'Waar iets ligt → estar (está lejos). Vóór het woord: gran jardín, niet "grande jardín".', 'Ligging = estar. grande vóór het woord wordt gran.'],
  ['¿Hay algo que quieres cambiar en tu casa? ¿Un mueble?', ['Sí, quiero cambiar el sofá: es muy viejo.', 'Sí, quiero cambiar el sofá: es muy vieja.', 'Sí, quiero cambiar la sofá: es muy vieja.'], 'Sí, quiero cambiar el sofá: es muy viejo.',
    'el sofá is mannelijk, ondanks de -a → viejo.', 'el sofá, el día, el mapa: mannelijk ondanks de -a.'],
  ['¿Te gustaría mudarte?', ['No, no me gustaría mudarme.', 'No, no me gustaría mudarte.', 'No, no te gustaría mudarme.'], 'No, no me gustaría mudarme.',
    'te gustaría mudarte → me gustaría mudarme: beide voornaamwoorden wisselen mee.', 'Het blad onderstreept het: mudarTE → mudarME. Twee keer "me" in het antwoord.'],
  ['¿Te gustaría vivir en el campo?', ['Sí, me gustaría vivir en una casa con jardín.', 'Sí, te gustaría vivir en una casa con jardín.', 'Sí, me gustarías vivir en una casa con jardín.'], 'Sí, me gustaría vivir en una casa con jardín.',
    'me gustaría = ik zou graag (willen).', 'gustaría blijft enkelvoud bij een infinitief: me gustaría vivir.'],
  // Tema: datos biográficos
  ['¿Dónde naciste?', ['Nací en Amberes.', 'Naciste en Amberes.', 'Nací a Amberes.'], 'Nací en Amberes.',
    'yo: nací. In een stad = en.', 'Vraag met tú (naciste), antwoord met yo (nací). En voor een plaats.'],
  ['¿Dónde fuiste a la escuela?', ['Fui a la escuela en Brujas.', 'Fue a la escuela en Brujas.', 'Fuí a la escuela en Brujas.'], 'Fui a la escuela en Brujas.',
    'yo: fui, zonder accent (één lettergreep). fue = hij/zij ging.', 'fui = ik, fue = hij. Geen accent op fui of fue.'],
  ['¿Cuándo empezaste a aprender español?', ['Empecé a aprender español en 2025.', 'Empezé a aprender español en 2025.', 'Empezó a aprender español en 2025.'], 'Empecé a aprender español en 2025.',
    'empezar → empecé: z wordt c vóór e. Empezó = hij/zij begon.', 'z + e bestaat (bijna) niet: empecé. Het blad onderstreept die c.'],
  ['¿Adónde fuiste de vacaciones el año pasado?', ['Fui a Mallorca con mi familia.', 'He ido a Mallorca con mi familia.', 'Fue a Mallorca con mi familia.'], 'Fui a Mallorca con mi familia.',
    'el año pasado → indefinido, niet de perfecto.', 'pasado = voorbij → indefinido (fui), niet he ido.'],
  // Tema: ¿Qué hiciste ayer?
  ['¿Qué hiciste ayer?', ['Ayer trabajé por la mañana y por la tarde fui al gimnasio.', 'Ayer trabajó por la mañana y por la tarde fue al gimnasio.', 'Ayer he trabajado por la mañana y por la tarde he ido al gimnasio.'], 'Ayer trabajé por la mañana y por la tarde fui al gimnasio.',
    'Ayer → indefinido, in de ik-vorm: trabajé, fui.', 'Vraag met hiciste (tú) → antwoord in de ik-vorm (-é, -í, fui).'],
  ['¿A qué hora te levantaste ayer?', ['Me levanté a las siete.', 'Te levantaste a las siete.', 'Me levante a las siete.'], 'Me levanté a las siete.',
    'me levanté, met accent. Zonder accent is levante een andere vorm (subjuntivo).', 'te → me, -aste → -é (met accent!).'],
  ['¿Qué comiste ayer?', ['Comí pasta con tomate.', 'Comió pasta con tomate.', 'Comé pasta con tomate.'], 'Comí pasta con tomate.',
    'comer, yo: comí. Comió = hij/zij at.', '-er krijgt -í in de ik-vorm, nooit -é.'],
  ['¿Trabajaste ayer?', ['Sí, trabajé ocho horas.', 'Sí, trabajó ocho horas.', 'Sí, trabaje ocho horas.'], 'Sí, trabajé ocho horas.',
    'trabajar, yo: trabajé, met accent.', '-é = ik, -ó = hij. Het accent kiest de persoon.'],
  ['¿Estudiaste ayer?', ['No, ayer no estudié.', 'No, ayer no estudiaste.', 'No, ayer no estudio.'], 'No, ayer no estudié.',
    'estudiar, yo: estudié. Estudio = ik studeer (nu).', 'Antwoord in de ik-vorm én in de verleden tijd: estudié.'],
  ['¿Bebiste cava ayer?', ['No, no bebí cava, bebí agua.', 'No, no bebé cava, bebé agua.', 'No, no bebió cava, bebió agua.'], 'No, no bebí cava, bebí agua.',
    'beber, yo: bebí (-er → -í).', '-er en -ir: -í voor yo. Het cava is een Spaanse schuimwijn.'],
  ['¿Fuiste al supermercado ayer?', ['Sí, fui al supermercado después del trabajo.', 'Sí, fue al supermercado después del trabajo.', 'Sí, fui a el supermercado después del trabajo.'], 'Sí, fui al supermercado después del trabajo.',
    'yo: fui. a + el = al.', 'a + el wordt altijd al, de + el wordt del.'],
  ['¿Corriste en el parque ayer?', ['Sí, corrí media hora en el parque.', 'Sí, corré media hora en el parque.', 'Sí, corrió media hora en el parque.'], 'Sí, corrí media hora en el parque.',
    'correr, yo: corrí.', 'corriste → corrí.'],
  ['¿Tuviste una cita ayer?', ['No, no tuve ninguna cita.', 'No, no tuve ningún cita.', 'No, no tení ninguna cita.'], 'No, no tuve ninguna cita.',
    'tener → tuve. la cita is vrouwelijk → ninguna (ningún enkel vóór een mannelijk woord).', 'tuviste → tuve. Apócope enkel bij mannelijk: ningún libro, ninguna cita.'],
  ['¿A qué hora te acostaste ayer?', ['Me acosté a las once y media.', 'Me acuesté a las once y media.', 'Te acostaste a las once y media.'], 'Me acosté a las once y media.',
    'acostarse: geen ue in de indefinido → me acosté.', 'De laars (ue) blijft in de presente: me acuesto (nu), me acosté (gisteren).'],
].map(([prompt, options, answer, nl, memo], i) => choice(`spreek-${i + 1}`, S, SRC.oral, prompt, options, answer, {
  instruction: ORAL, nl, memo,
}));

/* ------------------------------------------------------------------ */
/* Schrijven: mi tiempo libre (/20), een modeltekst om in te vullen     */

const schrijven = sentences('tiempo-libre', S, SRC.schrijven, 'Mi tiempo libre: vul het juiste woord in', null, [
  ['En mi tiempo libre me gusta mucho leer.', 'In mijn vrije tijd lees ik heel graag.', 'gusta', 'gustar',
    { grammarRef: 'gr.gustar', note: 'me gusta + infinitief (enkelvoud).', memo: 'Iets doen graag doen: me gusta + infinitief, altijd gusta.' }],
  ['Los sábados juego al tenis con mis amigos.', 'Op zaterdag speel ik tennis met mijn vrienden.', 'juego', 'jugar, yo',
    { grammarRef: 'gr.klankverandering', note: 'jugar is u → ue: juego. jugar a + sport (al tenis).', memo: 'jugar a = een spel of sport spelen; tocar = een instrument bespelen.' }],
  ['También toco la guitarra en un grupo.', 'Ik speel ook gitaar in een groep.', 'toco', 'tocar, yo',
    { note: 'Een instrument = tocar, niet jugar.', memo: 'tocar = aanraken: je raakt de snaren aan.' }],
  ['Los domingos hago senderismo en las Ardenas.', 'Op zondag maak ik wandeltochten in de Ardennen.', 'hago', 'hacer, yo',
    { grammarRef: 'gr.onregelmatig-yo', note: 'hacer → yo hago.', memo: 'hacer deporte, hacer senderismo, hacer yoga: veel sporten gaan met hacer.' }],
  ['Me encanta cocinar para mis amigos.', 'Ik kook heel graag voor mijn vrienden.', 'encanta', 'encantar',
    { grammarRef: 'gr.gustar', note: 'me encanta = ik vind het heerlijk (sterker dan me gusta).', memo: 'encantar werkt zoals gustar: me encanta + infinitief.' }],
  ['No me gustan los deportes de equipo.', 'Ik hou niet van ploegsporten.', 'gustan', 'gustar',
    { grammarRef: 'gr.gustar', note: 'los deportes is meervoud → gustan.', memo: 'Wat je (niet) leuk vindt is het onderwerp: los deportes → gustan.' }],
  ['Odio el fútbol en la tele.', 'Ik haat voetbal op tv.', 'Odio', 'odiar, yo',
    { note: 'odiar is regelmatig: odio.', memo: 'odiar, vgl. odieus.' }],
  ['No sé bailar, pero quiero aprender.', 'Ik kan niet dansen, maar ik wil het leren.', 'sé', 'saber, yo',
    { grammarRef: 'gr.saber-poder', note: 'Een vaardigheid → saber: no sé bailar.', memo: 'sé met accent = ik kan/weet.' }],
  ['El fin de semana pasado fui al cine con mi pareja.', 'Vorig weekend ging ik met mijn partner naar de film.', 'fui', 'ir, yo',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'el fin de semana pasado → indefinido: fui.', memo: 'pasado = voorbij → indefinido.' }],
  ['Vimos una película española muy buena.', 'We zagen een heel goede Spaanse film.', 'Vimos', 'ver, nosotros',
    { grammarRef: 'gr.indefinido-onregelmatig', note: 'ver → vimos.', memo: 'ver: vi, viste, vio, vimos …' }],
  ['Después cenamos en un restaurante italiano.', 'Daarna aten we in een Italiaans restaurant.', 'cenamos', 'cenar, nosotros',
    { grammarRef: 'gr.indefinido', note: 'nosotros, -ar: gelijk aan de presente.', memo: 'cenar = \'s avonds eten. La cena = het avondeten.' }],
  ['El domingo descansé en casa.', 'Zondag rustte ik uit thuis.', 'descansé', 'descansar, yo',
    { grammarRef: 'gr.indefinido', note: 'yo, -ar: -é.', memo: 'des + cansar: het moe-zijn ongedaan maken.' }],
  ['El próximo fin de semana voy a hacer una excursión.', 'Volgend weekend ga ik een uitstap maken.', 'voy a hacer', 'ir a + hacer, yo',
    { grammarRef: 'gr.ir-a', note: 'Plannen: ir a + infinitief.', memo: 'voy a + infinitief = ik ga … (toekomst).' }],
  ['Quedo con mis amigos los viernes por la noche.', 'Ik spreek op vrijdagavond af met mijn vrienden.', 'Quedo', 'quedar, yo',
    { note: 'quedar con = afspreken met.', memo: 'quedar con alguien = met iemand afspreken.' }],
  ['Prefiero salir con amigos que quedarme en casa.', 'Ik ga liever uit met vrienden dan thuis te blijven.', 'Prefiero', 'preferir, yo',
    { grammarRef: 'gr.klankverandering', note: 'preferir is e → ie: prefiero.', memo: 'preferir: prefiero, prefieres … maar preferimos (buiten de laars).' }],
]);

/* ------------------------------------------------------------------ */
/* La casa: woorden in zinnen (p. 38), cumplidos en tegenstellingen     */

const casaZinnen = sentences('casa', W, SRC.p38, 'Vul het ontbrekende woord in', null, [
  ['Vivimos en el segundo piso.', 'We wonen op de tweede verdieping.', 'piso', null,
    { note: 'el piso = de verdieping én het appartement.', memo: 'Van pisar = (be)treden: de vloer → de verdieping → het appartement.' }],
  ['Mi piso tiene 60 metros cuadrados.', 'Mijn appartement is 60 vierkante meter.', 'metros cuadrados', null,
    { note: 'Spaans "heeft" de oppervlakte: tiene 60 metros cuadrados.', memo: 'cuadrado = vierkant (vgl. kwadraat).' }],
  ['Vivimos en una vieja casa renovada.', 'We wonen in een oud, gerenoveerd huis.', 'renovada', null,
    { note: 'la casa → renovada (vrouwelijk).', memo: 'renovar = vernieuwen → renoveren.' }],
  ['¿Quieres pasar por mi casa para tomar un café?', 'Wil je bij me langskomen voor een koffie?', 'pasar', null,
    { note: 'pasar por = langskomen bij.', memo: 'pasar = voorbijgaan: pasar por mi casa.' }],
  ['¿Vives con tus padres o tienes casa propia?', 'Woon je bij je ouders of heb je een eigen huis?', 'propia', null,
    { note: 'propio/-a = eigen; la casa → propia.', memo: 'propio, vgl. Engels property.' }],
  ['¿Cómo es tu vivienda?', 'Hoe is jouw woning?', 'vivienda', null,
    { note: 'la vivienda = de woning (algemeen woord).', memo: 'Van vivir = wonen: la vivienda = waar je woont.' }],
  ['Es un piso exterior con vistas al parque.', 'Het is een appartement aan de straatkant met zicht op het park.', 'vistas', null,
    { note: 'con vistas a = met uitzicht op. a + el = al.', memo: 'la vista komt van ver (zien).' }],
  ['Mi piso es muy tranquilo, pero el de mi hermano es ruidoso.', 'Mijn appartement is heel rustig, maar dat van mijn broer is lawaaierig.', 'ruidoso', null,
    { note: 'tranquilo ↔ ruidoso.', memo: 'el ruido = het lawaai (Frans le bruit).' }],
  ['Vivo en la planta baja: no tengo que subir escaleras.', 'Ik woon op het gelijkvloers: ik moet geen trappen op.', 'planta baja', null,
    { note: 'la planta baja = de benedenverdieping.', memo: 'bajo = laag: de laagste verdieping. Het tegendeel: el primer piso.' }],
  ['¡Qué salón más bonito!', 'Wat een mooie woonkamer!', 'más', null,
    { note: 'Een compliment: ¡Qué + zelfstandig naamwoord + más + bijvoeglijk naamwoord!', memo: '¡Qué zapatos más elegantes! — altijd met más.' }],
]);

const kamers = [
  ['la nevera', 'la cocina'], ['el microondas', 'la cocina'], ['el lavaplatos', 'la cocina'],
  ['la bañera', 'el baño'], ['la ducha', 'el baño'], ['el espejo', 'el baño'], ['la lavadora', 'el baño'],
  ['la cama', 'el dormitorio'], ['el armario', 'el dormitorio'], ['el escritorio', 'el dormitorio'],
  ['el sofá', 'el salón'], ['el televisor', 'el salón'],
].map(([thing, room], i) => choice(`kamer-${i + 1}`, W, SRC.p38, `${thing}`, ['la cocina', 'el baño', 'el dormitorio', 'el salón'], room, {
  instruction: 'In welke kamer staat dit volgens de tabel op p. 38?',
  nl: `${thing} hoort in ${room}.`,
  memo: 'p. 38: cocina = nevera, microondas, lavaplatos · baño = ducha, bañera, espejo, lavadora · dormitorio = cama, armario, escritorio · salón = sofá, televisor, mesa, silla.',
}));

const tegendelen = [
  ['tranquilo', 'ruidoso', ['ruidoso', 'moderno', 'interior']],
  ['antiguo', 'moderno', ['moderno', 'renovado', 'tranquilo']],
  ['viejo', 'renovado', ['renovado', 'antiguo', 'exterior']],
  ['en el centro', 'en las afueras', ['en las afueras', 'en la planta baja', 'con vistas']],
  ['en la planta baja', 'en el primer piso', ['en el primer piso', 'en las afueras', 'en el centro']],
  ['interior', 'exterior', ['exterior', 'moderno', 'ruidoso']],
  ['la ventaja', 'el inconveniente', ['el inconveniente', 'la vivienda', 'el cumplido']],
].map(([from, to, options], i) => choice(`tegendeel-${i + 1}`, W, SRC.p38, `${from} ↔ ___`, options, to, {
  instruction: 'Wat is het tegenovergestelde? (describir un piso, p. 38)',
  nl: `${from} ↔ ${to}`,
  memo: 'p. 38 in paren: en el centro ↔ en las afueras · tranquilo ↔ ruidoso · antiguo ↔ moderno · viejo ↔ renovado · planta baja ↔ primer piso · interior ↔ exterior.',
}));

const cumplidos = [
  ['¡Qué zapatos más elegantes!', ['¿Te parece? Pues son viejos, la verdad.', '¡Sí, soy muy elegante!', 'De nada.'], '¿Te parece? Pues son viejos, la verdad.'],
  ['¡Qué mesa más original!', ['¿Te gusta? Es del rastro.', 'Gracias, de nada.', 'Sí, es mi original.'], '¿Te gusta? Es del rastro.'],
  ['¡Tienes un salón muy grande!', ['¿Tú crees? No tiene tantos metros.', 'Sí, es muy gran.', 'No, no tengo.'], '¿Tú crees? No tiene tantos metros.'],
  ['¡Qué práctico!', ['Sí, no está mal.', 'Sí, no es mal.', 'Sí, no está malo.'], 'Sí, no está mal.'],
].map(([prompt, options, answer], i) => choice(`cumplido-${i + 1}`, S, `${SRC.p38} · hacer cumplidos`, prompt, options, answer, {
  instruction: 'Iemand geeft je een compliment. Hoe reageer je (bescheiden)?',
  nl: 'In Spanje reageer je bescheiden op een compliment: je zwakt het af (¿Te parece? ¿Tú crees? Es del rastro.).',
  memo: 'Een compliment aanvaard je niet zomaar: ¿Te parece? / ¿Tú crees? / ¿Te gusta? + een reden waarom het niet zo bijzonder is.',
}));

/* ------------------------------------------------------------------ */
/* Bestaande atomen die bij de toets horen                              */

const range = (prefix, from, to, suffix = '') =>
  Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}${suffix}`);
const PERSONS = ['1s', '2s', '3s', '1p', '2p', '3p'];
const indefinido = verbs => verbs.flatMap(v => PERSONS.map(p => `c.${v}.indefinido.${p}`));

/* curso p. 15: regelmatig + ir, ser, tener (en ver, dar, hacer uit de
 * spreekvragen), met de werkwoorden uit de herhalingsoefeningen. */
const TEST_VERBS = [
  'hablar', 'comer', 'partir', 'beber', 'escribir', 'alquilar', 'correr', 'trabajar', 'vender',
  'desayunar', 'estudiar', 'costar', 'llegar', 'encender', 'escuchar', 'preparar', 'celebrar',
  'entrar', 'abrir', 'brindar', 'subir', 'contar', 'terminar', 'cenar', 'comprar', 'tomar',
  'bailar', 'nadar', 'viajar', 'visitar', 'llamar', 'cocinar', 'descansar', 'pasear', 'jugar',
  'empezar', 'aprender', 'vivir', 'salir', 'volver', 'leer',
  'levantarse', 'acostarse', 'sentarse', 'mudarse', 'casarse',
  'ir', 'ser', 'tener', 'hacer', 'ver', 'dar',
];

const NEW_WORDS = words.map(a => a.id);
const EXAM_WORDS = [
  ...U2_WORDS,
  // el tiempo libre (vocabulario extra p. 5–6)
  'v.la-aficion', 'v.jugar', 'v.los-juegos-de-mesa', 'v.jugar-al-ajedrez', 'v.jugar-a-las-cartas',
  'v.jugar-al-tenis', 'v.jugar-al-golf', 'v.jugar-al-baloncesto', 'v.jugar-al-balonmano',
  'v.jugar-al-voleibol', 'v.tocar', 'v.tocar-el-piano', 'v.la-guitarra', 'v.hacer-deporte',
  'v.practicar-deporte', 'v.hacer-ejercicio', 'v.hacer-gimnasia', 'v.hacer-footing',
  'v.hacer-senderismo', 'v.hacer-camping', 'v.hacer-surf', 'v.hacer-yoga',
  'v.hacer-sacar-tomar-fotos', 'v.hacer-crucigramas', 'v.el-sudoku', 'v.hacer-trabajos-manuales',
  'v.hacer-bricolaje', 'v.trabajar-en-el-jardin', 'v.coleccionar', 'v.el-sello', 'v.la-moneda',
  'v.dibujar', 'v.pintar', 'v.bailar', 'v.cantar', 'v.cocinar', 'v.nadar', 'v.bucear', 'v.pescar',
  'v.navegar-a-vela', 'v.navegar-en-internet', 'v.escalar', 'v.pasear', 'v.ir-en-bicicleta',
  'v.el-ciclismo', 'v.montar-a-caballo', 'v.ir-a-comer', 'v.ir-al-cine', 'v.ir-al-teatro', 'v.leer',
  'v.ver-peliculas-ver-la-tele', 'v.escuchar-musica', 'v.descansar', 'v.boxear', 'v.el-judo',
  'v.saltar-en-paracaidas', 'v.coser', 'v.hacer-punto', 'v.hacer-ganchillo', 'v.hacer-alfareria',
  'v.el-deporte',
  // telefoneren (vocabulario extra p. 7)
  'v.digame', 'v.de-parte-de-quien', 'v.esta-el-senor-x', 'v.soy-ana-gonzalez',
  'v.en-este-momento-no-esta', 'v.esta-comunicando', 'v.quiere-dejar-un-mensaje',
  'v.se-ha-equivocado-de-numero', 'v.puedo-hablar-con', 'v.el-recado',
  // la casa (vocabulario extra en p. 38)
  'v.la-vivienda', 'v.la-habitacion', 'v.el-vestibulo', 'v.el-pasillo', 'v.el-salon',
  'v.la-sala-de-estar', 'v.el-comedor', 'v.el-salon-comedor', 'v.la-cocina', 'v.el-cuarto-de-bano',
  'v.el-bano', 'v.el-aseo', 'v.los-servicios', 'v.el-dormitorio', 'v.el-cuarto-de-huespedes',
  'v.el-cuarto-trastero', 'v.el-despacho', 'v.el-lavadero', 'v.la-terraza', 'v.el-balcon',
  'v.el-garaje', 'v.el-jardin', 'v.el-atico', 'v.el-sotano', 'v.la-escalera', 'v.el-ascensor',
  'v.la-ventana', 'v.la-puerta', 'v.la-pared', 'v.el-piso', 'v.el-edificio', 'v.la-planta-baja',
  'v.el-apartamento', 'v.los-muebles', 'v.el-sofa', 'v.el-sillon', 'v.la-mesa', 'v.la-silla',
  'v.la-cama', 'v.el-armario', 'v.la-estanteria', 'v.el-escritorio', 'v.la-banera', 'v.la-ducha',
  'v.el-lavabo', 'v.el-fregadero', 'v.la-nevera', 'v.el-microondas', 'v.el-lavaplatos',
  'v.la-lavadora', 'v.el-televisor', 'v.el-espejo', 'v.la-lampara', 'v.el-rastro', 'v.alquilar',
  // hoeveelheden, wanneer, en de werkwoorden van de spreekvragen
  'v.todo-toda-todos-todas', 'v.mucho-mucha-muchos-muchas', 'v.alguno-a', 'v.poco-poca-pocos-pocas',
  'v.nadie', 'v.ayer', 'v.hoy', 'v.casarse', 'v.empezar', 'v.saber', 'v.poder', 'v.tener-ganas-de',
  ...NEW_WORDS,
];

const EXAM_VERBS = [
  ...indefinido(TEST_VERBS),
  ...range('s.drill.indefinido-ar-', 1, 30), ...range('s.drill.indefinido-er-', 1, 12),
  ...range('s.drill.indefinido-ir-', 1, 15),
  'g.drill.indefinido-regelmatig', 'g.wb-u3.8-presente-indefinido', 'g.wb-u3.12-marcadores',
  'g.wb-u3.20-vormen', 'g.indefinido-perfecto-markers',
  ...range('s.wb-u3.9-', 1, 12), ...range('s.wb-u3.10-', 1, 8), ...range('s.wb-u3.13-', 1, 10),
  ...range('q.wb-u3.14-', 1, 6), ...range('s.wb-u3.20b-', 1, 4), ...range('s.wb-u3.22-', 1, 16),
  ...range('s.wb-u3.27-', 1, 7),
];

const EXAM_GRAMMAR = [
  ...range('s.drill.apocope-', 1, 10), 'g.apocope-buen-primer', 'g.apocope-gran', 'g.algun-ningun',
  'g.voorzetsel-pronomen', 'g.otro-zonder-lidwoord',
  ...range('s.wb-u2.9-', 1, 6), ...range('s.wb-u2.12-', 1, 5), 'q.wb-u2.26-1', 'q.wb-u2.26-2',
  'q.wb-u2.26-7', 'q.wb-u2.26-8', 's.wb-u2.4-2', 's.wb-u2.4-3',
  's.wb-u3.16-1', 's.wb-u3.16-2', 's.wb-u3.16-5', 's.wb-u3.16-7', 's.wb-u3.16-10',
];

const EXAM_SKILLS = [
  // luisteren: dialogen unidad 2 en 3
  ...range('d.dlg-u2-telefono.', 1, 10), ...range('d.dlg-u2-invitacion.', 1, 9),
  ...range('d.dlg-u3-piso.', 1, 12), ...range('d.dlg-u3-mudanza.', 1, 10), ...range('d.dlg-u3-finde.', 1, 10),
  // lezen: teksten unidad 2 en 3
  ...range('r.mi-casa-es-tu-casa.', 1, 5), ...range('r.guillermo-xiu.', 1, 5),
  ...range('r.historia-chocolate.', 1, 6), ...range('r.argentina-hortensia.', 1, 6),
  ...range('r.chile-matilde.', 1, 6),
  // woordkeuze en afspreken uit het werkboek
  'g.wb-u2.1-tiempo-libre', 'g.wb-u3.24-tegenstellingen', ...range('q.wb-u2.25-', 1, 8),
  ...range('q.wb-u3.21-', 1, 5), ...range('q.wb-u3.25-', 1, 6),
];

export default {
  atoms: [
    ...words,
    ...repaso1, ...repaso2, ...antwoorden, ...biografia, ...extraIndefinido, ...marcadores, ...lijstjes,
    ...saberPoder, ...saberPoderChoice, ...pronombres, ...pronombresChoice, ...apocope, ...cantidad,
    ...telefonearChoice, ...telefonearZinnen, ...citaSoort, ...citaReactie, ...citaZinnen,
    ...spreekvragen, ...schrijven, ...cumplidos,
    ...casaZinnen, ...kamers, ...tegendelen,
  ],
  grammar,
  exams: {
    'examen-u2-estres': [...new Set([...EXAM_WORDS, ...EXAM_VERBS, ...EXAM_GRAMMAR, ...EXAM_SKILLS])],
  },
};
