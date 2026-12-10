/* De boekenplank: de catalogus (data/books.js), de tekst van een boek laden,
 * en onthouden waar je gebleven was.
 *
 * De leesplaats staat in een eigen sleutel, los van de voortgang in
 * storage.js: ze verandert bij elke voorgelezen zin, en dan telkens de hele
 * voortgang opnieuw wegschrijven is zonde. Ze gaat niet mee in een
 * reservekopie; "Alle voortgang wissen" wist ze wel. */

import { glossFor } from './gloss.js';

const KEY = 'spa12.books';

/** Alle boeken, in de volgorde van de plank. */
export const catalog = () => window.BOOKS ?? [];
export const bookById = id => catalog().find(b => b.id === id) ?? null;

let places = null;
function placesNow() {
  if (!places) {
    try { places = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { places = {}; }
  }
  return places;
}

/** Waar je in dit boek gebleven was: {chapter, part, at, finished?}, of null. */
export const placeIn = id => placesNow()[id] ?? null;

export function savePlace(id, chapter, part, { finished = false } = {}) {
  placesNow()[id] = { chapter, part, at: Date.now(), ...(finished ? { finished: true } : {}) };
  try { localStorage.setItem(KEY, JSON.stringify(places)); } catch { /* vol: niet erg */ }
}

export function forgetPlaces() {
  places = {};
  try { localStorage.removeItem(KEY); } catch { /* niets aan te doen */ }
}

/** Hoeveel van het boek gelezen is (0–1), op woorden: alles vóór het hoofdstuk waar je bent. */
export function progressOf(book) {
  const place = placeIn(book.id);
  if (!place) return 0;
  if (place.finished) return 1;
  const before = book.chapterWords.slice(0, place.chapter).reduce((s, n) => s + n, 0);
  return Math.min(1, before / book.words);
}

/* De tekst komt pas bij het openen (honderden kilobytes per boek). De service
 * worker bewaart wat ooit geopend werd, zodat het daarna ook offline gaat. */
const texts = new Map();
export function loadText(book) {
  if (!texts.has(book.id)) {
    const p = fetch(book.file).then(r => {
      if (!r.ok) throw new Error(`${book.file}: ${r.status}`);
      return r.json();
    });
    p.catch(() => texts.delete(book.id));
    texts.set(book.id, p);
  }
  return texts.get(book.id);
}

/** Wat een woord in dit boek betekent: eerst de woordenlijst van het boek
 *  (ook voor wat de cursus enkel gokt), dan de cursus zelf. */
export function glossLookup(text) {
  const own = text.glossary ?? {};
  return word => {
    const line = own[word.toLowerCase()];
    return line ? { word, lines: [line] } : glossFor(word);
  };
}

/* ------------------------------------------------------------------ */
/* Zinnen                                                              */
/* ------------------------------------------------------------------ */

/* Afkortingen met een punt die geen zin afsluiten: S. M., D. Lucas, Sr. */
const ABBREV = /(?:^|[\s(«"—])(?:[A-ZÁÉÍÓÚÑ]|Sr|Sra|Srta|Dr|Dra|Ud|Uds|Vd|Vds|Dña|Excmo|Sto|Sta|pág|núm)\.$/;
/* Na een vraag of uitroep gaat het verder met een kleine letter: "¿A dónde
 * vas?—pregunta la gallina." is één zin. */
const GOES_ON = /^[—–\-«"“(]*[a-záéíóúüñ]/;
const END = /[.!?…]+["»”’')\]]*\s+/g;
/* Een zin van zestig woorden duurt lang om te maken en markeert een halve
 * bladzijde: lange zinnen worden geknipt op een puntkomma of dubbelepunt. */
const LONG = 40;

/**
 * Een alinea in zinnen, met de spaties erachter, zodat de tekst in beeld
 * precies blijft wat ze was.
 * @returns {string[]}
 */
export function splitSentences(par) {
  const out = [];
  let start = 0;
  for (const m of par.matchAll(END)) {
    const end = m.index + m[0].length;
    if (end >= par.length) break;
    const sentence = par.slice(start, m.index + m[0].trimEnd().length);
    if (GOES_ON.test(par.slice(end)) || ABBREV.test(sentence)) continue;
    out.push(par.slice(start, end));
    start = end;
  }
  if (start < par.length) out.push(par.slice(start));
  return out.flatMap(splitLong);
}

const words = s => s.trim().split(/\s+/).length;

/** Een te lange zin in stukken: eerst op ; en :, wat dan nog te lang is op komma's. */
function splitLong(sentence) {
  if (words(sentence) <= LONG) return [sentence];
  return cut(sentence, /(?<=[;:])\s+/).flatMap(p => (words(p) > LONG * 1.5 ? cut(p, /(?<=,)\s+/) : [p]));
}

/** Knipt na elke match van `at`, en voegt korte stukken weer samen tot hoogstens LONG woorden.
 *  De spatie blijft achteraan het vorige stuk: aan elkaar geplakt is de tekst ongewijzigd. */
function cut(text, at) {
  const pieces = [];
  let start = 0;
  for (const m of text.matchAll(new RegExp(at.source, 'g'))) {
    pieces.push(text.slice(start, m.index + m[0].length));
    start = m.index + m[0].length;
  }
  pieces.push(text.slice(start));
  const out = [];
  for (const p of pieces.filter(Boolean)) {
    if (out.length && words(out.at(-1)) + words(p) <= LONG) out[out.length - 1] += p;
    else out.push(p);
  }
  return out;
}
