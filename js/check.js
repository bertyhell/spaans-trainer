/* Antwoordcontrole: vergevingsgezind, maar corrigeert wel.
 *
 * De volgorde is belangrijk. Een exacte match telt als "juist" zonder opmerking;
 * een match die alleen op accenten of op één typefout verschilt telt óók als
 * juist, maar toont de correcte schrijfwijze. Zo leer je canción schrijven
 * zonder afgestraft te worden door een telefoontoetsenbord. */

import { numberWords, dutchWords } from './numerals.js';

const ARTICLES = ['de', 'het', 'een', 'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', "'t"];

/* Het Spaanse lidwoord draagt geslacht en getal: dát moet je leren. "una mano"
 * voor "la mano" is dus goed (zelfde geslacht), "el mano" niet. De Nederlandse
 * lidwoorden blijven vergevingsgezind. */
const ES_GENDER = {
  el: 'm', un: 'm', los: 'mp', unos: 'mp',
  la: 'f', una: 'f', las: 'fp', unas: 'fp',
};

const COMBINING = /[̀-ͯ]/g;
const N_TILDE = /ñ/g;          // ñ na NFD-decompositie
const SENTINEL = '\u0000';     // als escape: een echte NUL maakt het bestand "binair" voor git

/** Kleinletters, spaties genormaliseerd, rechte aanhalingstekens. Leestekens
 *  die niemand op een gsm intypt (¿ ¡ , ; : …) tellen niet mee, en uitroep- en
 *  vraagtekens nergens: "!Qué frío!" zonder ¡ op het toetsenbord is goed. */
export function normalize(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…|\.\.\./g, ' ')
    .replace(/[¿¡!?,;:]/g, ' ')
    .replace(/\.+(?=\s)/g, ' ')   // punt tussen twee zinnen: "puedo. ¿Y" → "puedo y"
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '')
    .trim();
}

/** Spraakherkenning hoort soms dezelfde zin twee keer ("hacer mi cama hacer
 *  mi cama"), bv. wie het herhaalt. Dan volstaat één keer; anders null. */
export function collapseRepeats(s) {
  const words = String(s ?? '').trim().split(/\s+/).filter(Boolean);
  const key = w => stripAccents(normalize(w)).replace(/[."«»“”]/g, '');
  const keys = words.map(key);
  const n = words.length;
  for (let len = 1; len <= n / 2; len++) {
    if (n % len) continue;
    if (keys.every((k, i) => k === keys[i % len])) {
      return words.slice(0, len).join(' ').replace(/[.,;:]+$/, '');
    }
  }
  return null;
}

/** Verwijdert diakritische tekens, maar behoudt de ñ — die is een eigen letter.
 *  año en ano zijn verschillende woorden: dat mag geen "accentfoutje" heten. */
export function stripAccents(s) {
  return s
    .normalize('NFD')
    .replace(N_TILDE, SENTINEL)   // zet de ñ even opzij
    .replace(COMBINING, '')       // weg met de overige accenten
    .replace(new RegExp(SENTINEL, 'g'), 'ñ');
}

/** Haalt één voorafgaand lidwoord weg: "de das" en "das" zijn beide goed. */
export function stripArticle(s) {
  const parts = s.split(' ');
  if (parts.length > 1 && ARTICLES.includes(parts[0])) return parts.slice(1).join(' ');
  return s;
}

const leadingArticle = s => {
  const first = s.split(' ')[0];
  return s.includes(' ') && ARTICLES.includes(first) ? first : null;
};

/* ------------------------------------------------------------------ */
/* Getallen: in cijfers of voluit                                      */
/* ------------------------------------------------------------------ */

/* "hace cinco grados" voor "hace 5 grados", "vijf graden" voor "5 graden".
 * Eén laten we weg: un/una/een zijn ook lidwoorden. */
const NUMBER_WORDS = new Map();
for (const n of [...Array(101).keys(), 1000]) {
  if (n === 1) continue;
  for (const w of [numberWords(n), dutchWords(n)]) for (const x of [w, stripAccents(w)]) NUMBER_WORDS.set(x, String(n));
}
// Langste eerst: "treinta y cinco" vóór "treinta".
const NUMBER_RE = new RegExp(`(?<![\\p{L}])(${[...NUMBER_WORDS.keys()]
  .sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])`, 'gu');

/** Getallen voluit vervangen door cijfers (verwacht een genormaliseerde string). */
export const numbersAsDigits = s => s.replace(NUMBER_RE, w => NUMBER_WORDS.get(w));

/* ------------------------------------------------------------------ */
/* Notatie in de woordenlijst                                          */
/* ------------------------------------------------------------------ */

/* Een vrouwelijke uitgang na een schuine streep: sencillo/-a, alemán/-ana,
 * español/a, varios/as. Wat na de streep staat is geen apart woord. */
const SUFFIX = /^-?(a|as|ana|esa)$/;

function feminine(base, suffix) {
  if (suffix.length >= 3) return base.slice(0, -2) + suffix;         // alemán → alemana
  if (suffix === 'as' && base.endsWith('os')) return base.slice(0, -2) + 'as';
  if (suffix === 'a' && /[oe]$/.test(base)) return base.slice(0, -1) + 'a';  // este → esta
  return base + suffix;                                               // español → española
}

/** "el / la" + "experto/-a": een vrouwelijk lidwoord hoort bij de vrouwelijke vorm. */
const FEM_ARTICLE = /^(la|las|una|unas) /;
const MASC_ARTICLE = /^(el|los|un|unos) /;

/** Losse schuine strepen tussen woorden: "hacer / sacar / tomar fotos", "ir al
 *  cine / al teatro". Een kort stuk vervangt de eerste (of laatste) woorden van
 *  het langste stuk. */
function splitAlternatives(s) {
  const parts = s.split(/\s+\/\s+/).map(p => p.trim()).filter(Boolean);
  if (parts.length < 2) return [s];
  const words = parts.map(p => p.split(' '));
  const longest = words.reduce((m, w, i) => (w.length > words[m].length ? i : m), 0);
  const base = words[longest];
  return words.map((w, i) => {
    // Begint het korte stuk met hetzelfde woord, dan is het een volledig
    // alternatief: "ver películas / ver la tele".
    if (w.length >= base.length || w[0] === base[0]) return w.join(' ');
    return (i < longest ? [...w, ...base.slice(w.length)] : [...base.slice(0, base.length - w.length), ...w]).join(' ');
  });
}

/** Aan elkaar geschreven: "sencillo/-a" of "hij/zij". */
function expandSlashes(s) {
  const m = s.match(/([\p{L}]+)\/([-\p{L}]+)/u);
  if (!m) return [s];
  const [whole, left, right] = m;
  const at = m.index;
  const swap = w => s.slice(0, at) + w + s.slice(at + whole.length);
  const pair = SUFFIX.test(right)
    ? [swap(left), swap(feminine(left, right.replace(/^-/, '')))]
    : [swap(left), swap(right)];
  // Bij "la experto/-a" hoort enkel de vrouwelijke vorm.
  const options = SUFFIX.test(right)
    ? (FEM_ARTICLE.test(s) ? [pair[1]] : MASC_ARTICLE.test(s) ? [pair[0]] : pair)
    : pair;
  return options.flatMap(expandSlashes);
}

/** Tussen haakjes staat wat mag, niet moet: "el frigo(rífico)", "aburrir(se)". */
function expandParens(s) {
  const m = s.match(/\(([^()]*)\)/);
  if (!m) return [s];
  const tidy = x => x.replace(/\s+/g, ' ').trim();
  const withIt = s.slice(0, m.index) + m[1] + s.slice(m.index + m[0].length);
  const without = s.slice(0, m.index) + s.slice(m.index + m[0].length);
  return [...expandParens(tidy(withIt)), ...expandParens(tidy(without))];
}

/**
 * Alle schrijfwijzen die een woordenlijstnotatie toelaat. De eerste is de
 * volledigste (mét wat tussen haakjes staat, mannelijk eerst): die is geschikt
 * om uit te spreken.
 *   "el frigo(rífico)"     → el frigorífico, el frigo
 *   "el / la experto/-a"   → el experto, la experta
 *   "(zich) wassen"        → zich wassen, wassen
 */
export function expandVariants(s) {
  const text = String(s ?? '').trim();
  if (!/[/()]/.test(text)) return [text];
  const out = splitAlternatives(text)
    .flatMap(expandParens)
    .flatMap(expandSlashes)
    .map(x => x.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return [...new Set(out)];
}

/** Wat de spraaksynthese moet zeggen: geen schuine strepen of haakjes. */
export const speakable = s => expandVariants(s)[0] ?? '';

/* ------------------------------------------------------------------ */
/* Woorden die bestaan                                                 */
/* ------------------------------------------------------------------ */

/* Alle woorden uit de cursus, zonder lidwoord en zonder accenten. Een antwoord
 * dat zelf een bestaand woord is, is geen typefout maar een ander woord:
 * "gorra" voor "gorro", "tonijn" voor "konijn". data.init() vult dit. */
let lexicon = new Set();

export const lexiconKey = s => stripAccents(stripArticle(normalize(s)));

/** Staat dit woord (zonder lidwoord of accenten) ergens in de cursus? */
export const isKnownWord = s => lexicon.has(lexiconKey(s));

export function setLexicon(words) {
  lexicon = new Set();
  for (const w of words) for (const v of expandVariants(w)) lexicon.add(lexiconKey(v));
}

/** Levenshtein met vroege afbreking zodra de afstand groter wordt dan max. */
export function levenshtein(a, b, max = Infinity) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/* Woordparen die enkel door hun accent verschillen en toch iets anders
 * betekenen. "tu" voor "tú" is geen slordigheid maar een ander woord (jouw ≠
 * jij). Vraagwoorden (qué, cómo, dónde…) staan er bewust niet bij: daar is het
 * accent leerstof, maar verandert het niet wat je bedoelt. Vervoegingen
 * (hablo/habló) vangt rejectNear op. */
const DIACRITIC_PAIRS = [
  ['tu', 'tú'], ['el', 'él'], ['mi', 'mí'], ['si', 'sí'], ['te', 'té'], ['se', 'sé'],
  ['de', 'dé'], ['mas', 'más'], ['aun', 'aún'], ['esta', 'está'], ['estas', 'estás'],
  ['este', 'esté'],
];
const DIACRITIC_WORDS = new Set(DIACRITIC_PAIRS.flat());

/** Het woord uit `given` dat door zijn accent een ander woord is dan in `expected`, of null. */
export function diacriticClash(given, expected) {
  const want = new Set(normalize(expected).split(' '));
  return normalize(given).split(' ')
    .find(w => DIACRITIC_WORDS.has(w) && !want.has(w)
      && [...want].some(x => x !== w && stripAccents(x) === stripAccents(w))) ?? null;
}

/**
 * Vergelijkt een antwoord met alle aanvaarde vormen.
 *
 * @param input      wat de gebruiker typte
 * @param accepted   string of lijst; de eerste is de canonieke vorm
 * @param opts.strictAccents  accenten moeten exact kloppen
 * @param opts.ignoreAccents  accenten tellen helemaal niet mee, ook niet als
 *        "bijna". Voor Nederlandse antwoorden: daar zijn ze geen leerstof,
 *        en zonnecreme is evengoed als zonnecrème.
 * @param opts.lenient  ruimer met typfouten: tot drie letters ernaast (naar
 *        verhouding tot de woordlengte), en zo'n tikfout telt gewoon als juist.
 *        Voor Nederlandse antwoorden: we leren Spaans, dus Nederlands mag
 *        vergevingsgezind zijn.
 * @param opts.rejectNear     vormen die nooit als typfout mogen doorgaan.
 *        Cruciaal bij vervoegingen: "tuvo" ligt één letter van "tuve", maar is
 *        een andere persoon — dat aanvaarden zou de verkeerde vorm aanleren.
 * @returns {{correct: boolean, almost?: boolean, expected: string, note: string|null}}
 *   almost (en note) is gezet wanneer het antwoord aanvaard is maar niet perfect gespeld.
 */
export function checkAnswer(input, accepted, { strictAccents = false, ignoreAccents = false, rejectNear = [], lenient = false } = {}) {
  const list = (Array.isArray(accepted) ? accepted : [accepted]).filter(Boolean);
  const canonical = list[0] ?? '';
  const given = normalize(input);

  if (!given) return { correct: false, expected: canonical, note: null };

  // Elke aanvaarde vorm in twee smaken: mét en zonder lidwoord. `art` onthoudt
  // welk lidwoord er af ging, zodat "el mano" niet stiekem als "mano" doorgaat.
  const variants = [];
  // Op zichzelf is "één" wél het getal 1, en geen lidwoord.
  if (list.includes('één')) variants.push({ s: '1', art: null, full: 'één' });
  for (const a of list) {
    // De notatie zelf telt ook: wie "francés/-esa" overneemt zoals het in de
    // woordenlijst staat, heeft het niet fout.
    for (const x of new Set([a, ...expandVariants(a)])) {
      const n = normalize(x);
      variants.push({ s: n, art: null, full: x });
      // "5" in de woordenlijst, "cinco" in het antwoord (of omgekeerd).
      const d = numbersAsDigits(n);
      if (d !== n) variants.push({ s: d, art: null, full: x });
      const art = leadingArticle(n);
      if (art) variants.push({ s: stripArticle(n), art, full: x });
    }
  }

  const tries = [{ s: given, art: null }];
  const givenArt = leadingArticle(given);
  if (givenArt) tries.push({ s: stripArticle(given), art: givenArt });
  const givenDigits = numbersAsDigits(given);
  if (givenDigits !== given) tries.push({ s: givenDigits, art: null });

  // "17" is het antwoord niet op "schrijf zeventien in het Spaans": dat is diecisiete.
  // Nederlandse antwoorden (ignoreAccents) en wat een herkenner hoort mogen wel in cijfers.
  if (!ignoreAccents && !lenient && /^\d[\d .]*$/.test(given) && !list.some(a => /\d/.test(a))) {
    return { correct: false, close: true, expected: canonical, note: 'Schrijf het getal voluit, in woorden.' };
  }

  let wrongArticle = false;
  const clash = (t, v) => t.art && v.art && ES_GENDER[t.art] && ES_GENDER[v.art]
    && ES_GENDER[t.art] !== ES_GENDER[v.art];
  // De vorm die het antwoord benaderde: bij "zonnecreme" is dat zonnecrème,
  // niet de eerste vertaling in de lijst.
  let matched = canonical;
  const find = same => {
    for (const t of tries) {
      for (const v of variants) {
        if (!same(t.s, v.s)) continue;
        if (clash(t, v)) { wrongArticle = true; continue; }
        matched = v.full;
        return true;
      }
    }
    return false;
  };

  // 1 — exact
  if (find((a, b) => a === b)) return { correct: true, expected: canonical, note: null };

  // Nederlands aan elkaar of los ("hoe lang" voor "hoelang", "e mail" voor
  // "e-mail") is geen fout: dat is Nederlandse spelling, geen Spaans.
  const squash = s => s.replace(/[\s-]/g, '');
  if (lenient && find((a, b) => squash(stripAccents(a)) === squash(stripAccents(b)))) {
    return { correct: true, expected: canonical, note: null };
  }

  // Een antwoord dat zelf een geldige andere vorm is (rejectNear) of een ander
  // woord uit de cursus, is een vergissing en geen slordigheid.
  const blocked = rejectNear.map(normalize);
  const isOtherRealForm = tries.some(t => blocked.includes(t.s) || lexicon.has(lexiconKey(t.s)));

  // 2 — alleen accenten verschillen. Behalve als het accent het woord zelf
  //     verandert: "tu" voor "tú", "esta" voor "está", "hablo" voor "habló".
  //     Dat is geen spellingsfoutje maar een ander woord of een andere persoon.
  const sameLetters = (a, b) => stripAccents(a) === stripAccents(b);
  if (ignoreAccents && find(sameLetters)) return { correct: true, expected: canonical, note: null };
  if (!strictAccents && find(sameLetters)) {
    const other = tries.some(t => blocked.includes(t.s)) ? given : diacriticClash(given, matched);
    if (other) {
      return { correct: false, expected: canonical,
        note: `Let op het accent: „${other}” is een ander woord — juist is ${matched}` };
    }
    return { correct: true, almost: true, expected: canonical, note: `¡Casi! Let op de accenten: ${matched}` };
  }

  // 3 — één typefout. Overgeslagen zodra het antwoord een ander bestaand woord is.

  if (!isOtherRealForm) {
    // Een verschil dat enkel uit accenten bestaat is geen typefout. Stap 2
    // heeft het al beoordeeld; hier doorlaten zou strictAccents uithollen.
    // Onder de 5 letters is één afwijking te vaak een écht ander woord.
    const allowed = b => lenient
      ? (b.length >= 7 ? 3 : b.length >= 5 ? 2 : b.length >= 4 ? 1 : 0)
      : (b.length >= 5 ? 1 : 0);
    const bare = s => lenient ? squash(stripAccents(s)) : stripAccents(s);
    // Een ander cijfer is een ander getal, geen typfout.
    const sameDigits = (a, b) => a.replace(/\D/g, '') === b.replace(/\D/g, '');
    // Voluit ook: sesenta en setenta schelen maar één letter.
    const sameNumbers = (a, b) => {
      const [x, y] = [a.split(' '), b.split(' ')];
      return x.length !== y.length
        || x.every((w, i) => w === y[i] || !NUMBER_WORDS.has(w) || !NUMBER_WORDS.has(y[i]));
    };
    const typo = (a, b) => stripAccents(a) !== stripAccents(b) && sameDigits(a, b) && sameNumbers(a, b)
      && levenshtein(bare(a), bare(b), allowed(b)) <= allowed(b);
    if (find(typo)) {
      // Nederlands is geen leerstof: een tikfout is gewoon juist, met de
      // spelling erbij. In het Spaans is het "bijna".
      if (lenient) return { correct: true, expected: canonical, note: `Juiste spelling: ${matched}` };
      return { correct: true, almost: true, expected: canonical, note: `¡Casi! Typfoutje, juist is: ${matched}` };
    }
  }

  if (wrongArticle) {
    // Enkel el/la verkeerd: oranje, en de foutenlijst oefent het lidwoord (es→nl).
    return { correct: false, close: true, expected: canonical, note: `Let op het lidwoord: ${canonical}`,
      mistakeType: 'articlePicker', mistakeDirection: 'es2nl' };
  }

  // 4 — fout, maar op een haar na: hooguit twee bewerkingen ernaast. Telt niet
  //     als juist; alleen de feedback kleurt oranje ("So close!").
  if (!isOtherRealForm) {
    const near = (a, b) => b.length >= 4 && levenshtein(stripAccents(a), stripAccents(b), 2) <= 2;
    if (find(near)) return { correct: false, close: true, expected: canonical, note: null };
  }
  return { correct: false, expected: canonical, note: null };
}

/* ------------------------------------------------------------------ */
/* Vervoegingen: het onderwerp mag erbij                               */
/* ------------------------------------------------------------------ */

/* De vraag toont "él / ella ___": wie "él apunta" typt, heeft gelijk. */
const SUBJECTS = {
  '1s': ['yo'], '2s': ['tú'], '3s': ['él', 'ella', 'usted'],
  '1p': ['nosotros', 'nosotras'], '2p': ['vosotros', 'vosotras'], '3p': ['ellos', 'ellas', 'ustedes'],
};

/**
 * Haalt een voorafgaand onderwerp weg dat bij de persoon past: "él apunta" →
 * "apunta". `pronoun` is het voornaamwoord zoals het hoort ("él"), `slip` is
 * gezet als het zonder accent getypt werd ("el apunta").
 */
export function stripSubject(input, person) {
  const words = normalize(input).split(' ');
  const pronoun = words.length > 1
    ? SUBJECTS[person]?.find(p => stripAccents(p) === stripAccents(words[0])) : null;
  if (!pronoun) return { rest: String(input ?? ''), pronoun: null, slip: false };
  return { rest: words.slice(1).join(' '), pronoun, slip: words[0] !== pronoun };
}

/** checkAnswer voor een vervoegde vorm, met of zonder onderwerp ervoor. */
export function checkConjugation(input, accepted, person, opts = {}) {
  const { rest, pronoun, slip } = stripSubject(input, person);
  const r = checkAnswer(rest, accepted, opts);
  if (r.correct && slip && !r.note) {
    return { ...r, almost: true, note: `¡Casi! Let op het accent: ${pronoun}` };
  }
  return r;
}

/* ------------------------------------------------------------------ */
/* Spaanse synoniemen                                                  */
/* ------------------------------------------------------------------ */

/* Woorden die je in elkaars plaats mag gebruiken, telkens in de mannelijke
 * vorm: de vrouwelijke en meervoudige vormen volgen. "la rutina cotidiana" is
 * even goed als "la rutina diaria". */
const ES_SYNONYMS = [
  ['diario', 'cotidiano'],
];

const SYNONYM_OF = new Map();
for (const group of ES_SYNONYMS) {
  for (const ending of ['', 's']) {
    for (const g of ['o', 'a']) {
      const forms = group.map(w => w.replace(/o$/, g) + ending);
      for (const f of forms) SYNONYM_OF.set(f, forms.filter(x => x !== f));
    }
  }
}

/** De aanvaarde vormen, aangevuld met dezelfde zin waarin een woord door een
 *  synoniem vervangen is. Enkel de toevoegingen, zonder de originelen. */
export function synonymVariants(accepted) {
  const out = new Set();
  for (const a of accepted) {
    for (const v of expandVariants(a)) {
      const words = v.split(' ');
      words.forEach((w, i) => {
        for (const syn of SYNONYM_OF.get(w.toLowerCase()) ?? []) {
          out.add([...words.slice(0, i), syn, ...words.slice(i + 1)].join(' '));
        }
      });
    }
  }
  return [...out];
}
