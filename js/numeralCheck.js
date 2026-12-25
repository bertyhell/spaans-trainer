/* Een getal in het Spaans nakijken: getypt (checkWritten) of gezegd (matchSpoken).
 *
 * De gewone antwoordcontrole (js/check.js) vindt één letter verschil een
 * typfout. Bij getallen klopt dat niet: sesenta en setenta schelen één letter
 * en tien euro. Hier telt daarom het getal: een ander getalwoord is altijd
 * fout, een verschrijving die geen ander getal oplevert ("dicesiete") is bijna.
 *
 * Bij spreken telt enkel wélk getal er gezegd werd. De herkenner schrijft het
 * soms voluit en meestal in cijfers ("3.465", "12,50 €", "7:15"); dat zetten we
 * eerst om in de woorden die je gezegd moet hebben. */

import { normalize, stripAccents, levenshtein } from './check.js';
import { numberWords, timeWords, MONTHS } from './numerals.js';

/* Woorden die hetzelfde getal zijn in een andere vorm. */
const SAME = {
  un: 'uno', una: 'uno', veintiun: 'veintiuno', veintiuna: 'veintiuno', ciento: 'cien', millon: 'millones',
  euro: 'euros', centimo: 'centimos',
};
/** De vorm wegdenken: doscientas = doscientos, veintiún = veintiuno. */
const plain = w => SAME[w] ?? w.replace(/ientas$/, 'ientos');

const split = s => normalize(s).replace(/[."«»()–—-]/g, ' ').split(/\s+/).filter(Boolean);
const bare = s => split(s).map(stripAccents);

/* Elk woord waaruit een getal bestaat, zonder accenten. */
const NUMBER_WORDS = new Set(['mil', 'millon', 'millones', 'un', 'una', 'veintiun', 'veintiuna', 'cien']);
for (let n = 0; n < 1000; n++) {
  for (const w of [...numberWords(n).split(' '), ...numberWords(n, { feminine: true }).split(' ')]) {
    if (w !== 'y') NUMBER_WORDS.add(stripAccents(w));
  }
}
/* Woorden die een ander uur geven dan het uur ernaast. */
const TIME_WORDS = new Set(['cuarto', 'media']);
const isNumber = w => NUMBER_WORDS.has(w) || TIME_WORDS.has(w);
/* Wat zelf iets anders betekent, is nooit een verschrijving: junio is geen julio. */
const REAL_WORDS = [...NUMBER_WORDS, ...TIME_WORDS, ...MONTHS];

const TENS = 'treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa';
/** Los of aan elkaar: "treintaicinco", "diez y seis", "dos cientos". Geen ander getal. */
const respace = s => s
  .replace(/\bdiez y (seis|siete|ocho|nueve)\b/g, 'dieci$1')
  .replace(/\bveinte y (un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)\b/g, 'veinti$1')
  .replace(new RegExp(`\\b(${TENS})[iy](?=(?:un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)\\b)`, 'g'), '$1 y ')
  .replace(/\b(dos|tres|cuatro|seis|sete|ocho|nove) cient([oa]s)\b/g, '$1cient$2');

/**
 * Een verschrijving van `want`, en van geen enkel ander getal? "dicesiete" lijkt
 * het meest op diecisiete; "setenta" ís al een ander getal dan sesenta.
 */
function isSlip(given, want) {
  if (REAL_WORDS.includes(given) || want.length < 5) return false;
  const d = levenshtein(given, want);
  if (d > (want.length >= 9 ? 2 : 1)) return false;
  return REAL_WORDS.every(w => plain(w) === plain(want) || levenshtein(given, w) > d);
}

/** Per woord van `want` of het in dezelfde volgorde in `given` staat. */
export function heardWords(given, want) {
  const a = (Array.isArray(given) ? given : bare(given)).map(plain);
  const b = bare(want).map(plain);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const out = new Array(b.length).fill(false);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { out[j] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return out;
}

const variantsOf = sample => [...new Set([sample.words, ...sample.accepted])];

/**
 * Een voluit getypt getal, uur, datum of prijs.
 * @returns zoals checkAnswer: {correct, almost?, close?, expected, note}
 */
export function checkWritten(sample, input) {
  const expected = sample.words;
  const given = split(input);
  if (!given.length) return { correct: false, expected, note: null };
  if (/\d/.test(input)) {
    return { correct: false, close: true, expected, note: 'Schrijf het voluit, in woorden.' };
  }

  const variants = variantsOf(sample).map(text => ({ text, words: split(text) }));
  const same = (a, b, eq) => a.length === b.length && a.every((w, i) => eq(w, b[i]));
  const find = (words, eq) => variants.find(v => same(words, v.words, eq))?.text;
  const almost = note => ({ correct: true, almost: true, expected, note });

  if (find(given, (a, b) => a === b)) return { correct: true, expected, note: null };

  const letters = given.map(stripAccents);
  const unaccented = find(letters, (a, b) => a === stripAccents(b));
  if (unaccented) return almost(`¡Casi! Let op de accenten: ${unaccented}`);

  const joined = respace(letters.join(' ')).split(' ');
  const spaced = find(joined, (a, b) => a === stripAccents(b));
  if (spaced) return almost(`Zo schrijf je het: ${spaced}`);

  const form = find(joined, (a, b) => plain(a) === plain(stripAccents(b)));
  if (form) return almost(`Het getal klopt, de vorm net niet: ${form}`);

  // Hoogstens één verschreven woord, in een lang getal twee.
  const slips = (a, b) => a.reduce((n, w, i) => {
    const want = stripAccents(b[i] ?? '');
    return n + (plain(w) === plain(want) ? 0 : isSlip(w, want) ? 1 : 9);
  }, 0);
  const typo = variants.find(v => v.words.length === joined.length && slips(joined, v.words) <= (joined.length > 5 ? 2 : 1));
  if (typo) return almost(`¡Casi! Typfoutje, juist is: ${typo.text}`);

  const noY = words => words.filter(w => w !== 'y').map(plain).join(' ');
  if (variants.some(v => noY(v.words.map(stripAccents)) === noY(joined))) {
    return { correct: false, close: true, expected, note: 'Let op de „y”: die staat enkel tussen tiental en eenheid (treinta y cinco).' };
  }
  const ok = heardWords(joined, expected);
  const missed = split(expected).filter((_, i) => !ok[i]);
  return { correct: false, expected, note: missed.length && ok.some(Boolean) ? `Fout of vergeten: ${missed.join(', ')}.` : null };
}

/* ------------------------------------------------------------------ */
/* Spreken                                                             */
/* ------------------------------------------------------------------ */

const clockWords = (h, m) => timeWords(((h + 11) % 12) + 1, m).words.replace(/^(es la|son las) /, '');

/**
 * Wat de herkenner opschreef, als losse woorden zonder accenten: "3.465" wordt
 * tres mil cuatrocientos sesenta y cinco.
 * @param kind  soort getal: "7:15" is een uur, "15/3" een datum
 */
export function spokenNumberWords(text, kind = 'number') {
  let s = String(text ?? '').toLowerCase().replace(/[\u00a0\u202f\u2009]/g, ' ');
  // Een herkenner schrijft een uur soms als 7.15 of 7h15.
  if (kind === 'time') s = s.replace(/\b(\d{1,2})\s*[:.h]\s*(\d{2})\b/g, (_, h, m) => (m < 60 ? clockWords(Number(h), Number(m)) : _));
  if (kind === 'date') {
    s = s.replace(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/g,
      (_, d, m, y) => (MONTHS[m - 1] ? `${d} de ${MONTHS[m - 1]}${y ? ` de ${y}` : ''}` : _));
  }
  s = s
    // Groepjes van drie: 12.345.678, en met spaties 12 345 678.
    .replace(/\b\d{1,3}(?:[. ]\d{3})+\b(?![.,]?\d)/g, n => n.replace(/[. ]/g, ''))
    .replace(/\b\d{1,3}(?:\.\d{3})+(?=,\d)/g, n => n.replace(/\./g, ''))
    .replace(/(\d+)[.,](\d{1,3})\s*mill[oó]n(?:es)?/g, (_, a, b) => String(Math.round(Number(`${a}.${b}`) * 1e6)))
    .replace(/€\s*(\d+(?:[.,]\d{1,2})?)/g, '$1 €')
    .replace(/(\d+)[.,](\d{1,2})(?!\d)\s*(?:€|euros?)?/g, (_, e, c) => {
      const cents = Number(c.padEnd(2, '0'));
      return `${Number(e) ? `${e} euros${cents ? ` con ${cents}` : ''}` : `${cents} céntimos`} `;
    })
    .replace(/€/g, ' euros ')
    .replace(/\b1\.?[ºo°](?!\p{L})/gu, 'primero')
    .replace(/\d+/g, n => (Number(n) <= 999_999_999 ? ` ${numberWords(Number(n))} ` : n));
  // "3.000.000 €" lees je als tres millones de euros.
  s = bare(respace(stripAccents(normalize(s)))).map(plain).join(' ').replace(/millones euros/g, 'millones de euros');
  return s.split(' ').filter(Boolean);
}

/* Een verbindingswoord met een getal erna (of ervoor) hoort nog bij het getal. */
const LINKS = new Set(['y', 'con', 'menos', 'coma']);

/** Staat precies dit getal in de zin, en niet een stuk van een groter getal? */
function contains(heard, want) {
  for (let i = 0; i + want.length <= heard.length; i++) {
    if (!want.every((w, k) => heard[i + k] === w)) continue;
    const j = i + want.length;
    const before = isNumber(heard[i - 1]) || (LINKS.has(heard[i - 1]) && isNumber(heard[i - 2]));
    const after = isNumber(heard[j]) || (LINKS.has(heard[j]) && isNumber(heard[j + 1]));
    if (!before && !after) return true;
  }
  return false;
}

/**
 * Zei je het juiste getal? Een van de alternatieven van de herkenner volstaat;
 * de rest van de zin telt niet mee, en de vorm (doscientos/doscientas) hoor je
 * vaak niet terug in wat hij opschrijft.
 * @returns {{correct: boolean, heard: string}}
 */
export function matchSpoken(sample, heard) {
  const wanted = [...variantsOf(sample), ...(sample.digital ?? [])].map(v => bare(v).map(plain));
  const hit = heard.find(h => {
    const words = spokenNumberWords(h, sample.kind);
    return wanted.some(w => contains(words, w));
  });
  return { correct: hit != null, heard: hit ?? heard[0] ?? '' };
}
