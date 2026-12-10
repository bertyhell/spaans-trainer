/* Tests voor de boeken (tabblad Boeken): zinnen knippen om voor te lezen,
 * de catalogus tegenover de bestanden, en dat elk woord aantikbaar is.
 * Uitvoeren:  node tools/test-books.mjs */

import { readFile, access } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.window = globalThis;
new Function(await readFile(new URL('data/course.js', root), 'utf8'))();
new Function(await readFile(new URL('data/books.js', root), 'utf8'))();

const data = await import('../js/data.js');
data.init();
const { wordsOf } = await import('../js/gloss.js');
const books = await import('../js/books.js');
const { splitSentences } = books;

let failed = 0;
const results = [];
function t(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  results.push([ok, label, actual, expected]);
}
const exists = path => access(new URL(path, root)).then(() => true, () => false);

/* --- zinnen --- */
t('vraag met een kleine letter erna is één zin', splitSentences('—¿A dónde vas?—pregunta la gallina.'), ['—¿A dónde vas?—pregunta la gallina.']);
t('na een dubbelepunt gaat de zin door', splitSentences('—¿A dónde vas? —pregunta la gallina. Y el gallo dice: no sé.'),
  ['—¿A dónde vas? —pregunta la gallina. ', 'Y el gallo dice: no sé.']);
t('afkortingen sluiten geen zin af', splitSentences('Dios se las dé a V. M. muy buenas. Luego se fue.'), ['Dios se las dé a V. M. muy buenas. ', 'Luego se fue.']);
t('D. voor een naam', splitSentences('Vino D. Lucas de Tuy. Era tarde... Nadie habló.'), ['Vino D. Lucas de Tuy. ', 'Era tarde... ', 'Nadie habló.']);
t('uitroep en vraag', splitSentences('¡Hola! ¿Qué tal? Bien.'), ['¡Hola! ', '¿Qué tal? ', 'Bien.']);
const long = `${'uno dos tres cuatro cinco, '.repeat(6)}seis; ${'siete ocho nueve diez, '.repeat(6)}fin.`;
t('lange zin geknipt op de puntkomma', splitSentences(long).map(s => s.trimEnd().at(-1)), [';', '.']);
const longer = `${'uno dos tres cuatro cinco seis siete ocho nueve diez, '.repeat(8)}fin.`;
t('wat dan nog te lang is, op komma\'s', splitSentences(longer).every(s => s.trim().split(/\s+/).length <= 60), true);
t('aan elkaar geplakt blijft de tekst gelijk', splitSentences(longer).join(''), longer);

/* --- de boeken zelf --- */
const sw = await readFile(new URL('sw.js', root), 'utf8');
const missing = [];
const changed = [];
let longest = 0;
for (const book of books.catalog()) {
  t(`${book.id}: bestand en omslag bestaan`, [await exists(book.file), await exists(book.cover)], [true, true]);
  t(`${book.id}: omslag in de cache, tekst op vraag`, [sw.includes(`'./${book.cover}'`), sw.includes(`'./${book.file}'`)], [true, true]);
  const text = JSON.parse(await readFile(new URL(book.file, root), 'utf8'));
  t(`${book.id}: hoofdstukken zoals in de catalogus`, text.chapters.map(c => c.title), book.chapters);
  const lookup = books.glossLookup(text);
  const gaps = new Set();
  for (const ch of text.chapters) {
    for (const block of [ch.title, ...ch.blocks]) {
      const par = typeof block === 'string' ? block : (block.v ?? block.h);
      for (const w of wordsOf(par)) if (!lookup(w)) gaps.add(w.toLowerCase());
      if (typeof block !== 'string') continue;
      const parts = splitSentences(block);
      if (parts.join('') !== block) changed.push(`${book.id}: ${block.slice(0, 40)}`);
      longest = Math.max(longest, ...parts.map(p => p.trim().split(/\s+/).length));
    }
  }
  missing.push(...[...gaps].slice(0, 5).map(w => `${book.id}: ${w}`));
}
t('elk woord in elk boek is aantikbaar', missing, []);
t('zinnen knippen verandert geen tekst', changed.slice(0, 5), []);
t('geen voorleesstuk langer dan 60 woorden', longest <= 60, true);

/* --- leesplaats --- */
books.savePlace('first-reader', 3, 12);
t('leesplaats onthouden', [books.placeIn('first-reader').chapter, books.placeIn('first-reader').part], [3, 12]);
t('voortgang telt de hoofdstukken ervoor', books.progressOf(books.bookById('first-reader')) > 0, true);
books.forgetPlaces();
t('alles wissen wist de leesplaats', books.placeIn('first-reader'), null);

/* --- rapport --- */
const width = Math.max(...results.map(r => r[1].length));
for (const [ok, label, actual, expected] of results) {
  const line = `${ok ? '  ok  ' : ' FAIL '} ${label.padEnd(width)}`;
  console.log(ok ? line : `${line}  kreeg ${JSON.stringify(actual)}, verwacht ${JSON.stringify(expected)}`);
}
console.log(`\n${results.length - failed}/${results.length} geslaagd`);
process.exit(failed ? 1 : 0);
