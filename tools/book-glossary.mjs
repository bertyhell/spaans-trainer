/* De woordenlijst van de boeken (tabblad Boeken).
 *
 * Elk woord in een boek moet aantikbaar zijn. js/gloss.js kent de woorden en
 * vervoegingen uit de cursus; wat een boek daarbuiten gebruikt, staat in de
 * `glossary` van books/<id>.json: vorm → korte Nederlandse betekenis.
 *
 *   node tools/book-glossary.mjs missing [boek]    vormen zonder betekenis → .cache/books/missing-<boek>.tsv
 *   node tools/book-glossary.mjs todo <n>          alle boeken samen, in stukken van n → .cache/books/todo/
 *   node tools/book-glossary.mjs merge <map>       voegt <map>/*.tsv toe aan elk boek waarin de vorm staat
 *   node tools/book-glossary.mjs known             cursuswoorden → .cache/books/known-words.txt (voor tools/books.py)
 *   node tools/book-glossary.mjs check             telt per boek de woorden die niet aantikbaar zijn
 *
 * Een .tsv-regel: vorm<TAB>betekenis. De vorm is in kleine letters, zoals in
 * de tekst (met accenten). De betekenis zegt bij een vervoegde vorm ook de
 * infinitief, persoon en tijd: "hablaban — hablar (praten): zij, imperfecto". */

import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const cache = new URL('.cache/books/', root);

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.window = globalThis;
new Function(await readFile(new URL('data/course.js', root), 'utf8'))();
new Function(await readFile(new URL('data/books.js', root), 'utf8'))();

const data = await import('../js/data.js');
data.init();
const { glossFor, wordsOf } = await import('../js/gloss.js');

const LETTERS = /[\p{L}]+/gu;
const bookPath = id => new URL(`books/${id}.json`, root);
const loadBook = async id => JSON.parse(await readFile(bookPath(id), 'utf8'));
const saveBook = (id, book) => writeFile(bookPath(id), JSON.stringify(book));

function* paragraphs(book) {
  for (const ch of book.chapters) {
    yield ch.title;
    for (const b of ch.blocks) yield typeof b === 'string' ? b : (b.v ?? b.h ?? '');
  }
}

/** Elke vorm in kleine letters, met hoe vaak ze voorkomt en een voorbeeldzin. */
function forms(book) {
  const out = new Map();
  for (const par of paragraphs(book)) {
    for (const sentence of par.split(/(?<=[.!?…;:])\s+/)) {
      for (const w of wordsOf(sentence)) {
        const k = w.toLowerCase();
        if (!out.has(k)) out.set(k, { n: 0, example: sentence.slice(0, 160) });
        out.get(k).n++;
      }
    }
  }
  return out;
}

const covered = (word, glossary) => Boolean(glossary[word] || glossFor(word));

const [cmd, arg] = process.argv.slice(2);
const ids = arg && cmd !== 'merge' ? [arg] : window.BOOKS.map(b => b.id);

if (cmd === 'missing') {
  await mkdir(cache, { recursive: true });
  for (const id of ids) {
    const book = await loadBook(id);
    const missing = [...forms(book)]
      .filter(([w]) => !covered(w, book.glossary ?? {}))
      .sort((a, b) => b[1].n - a[1].n);
    const tsv = missing.map(([w, { n, example }]) => `${w}\t${n}\t${example.replace(/\s+/g, ' ')}`).join('\n');
    await writeFile(new URL(`missing-${id}.tsv`, cache), `${tsv}\n`);
    console.log(`  ${id}: ${missing.length} vormen zonder betekenis`);
  }
} else if (cmd === 'merge') {
  // Alle .tsv-bestanden samen: één lijst voor alle boeken. Elk boek krijgt de
  // vormen die erin voorkomen.
  const dir = new URL(`${arg.replace(/\/?$/, '/')}`, `file://${process.cwd()}/`);
  const all = new Map();
  for (const f of (await readdir(dir)).filter(f => f.endsWith('.tsv')).sort()) {
    for (const line of (await readFile(new URL(f, dir), 'utf8')).split('\n')) {
      const [w, gloss] = line.split('\t').map(s => s?.trim());
      if (w && gloss && !w.startsWith('#')) all.set(w.toLowerCase(), gloss);
    }
  }
  for (const id of window.BOOKS.map(b => b.id)) {
    const book = await loadBook(id);
    book.glossary ??= {};
    let added = 0;
    for (const w of forms(book).keys()) {
      if (!all.has(w)) continue;
      if (book.glossary[w] !== all.get(w)) added++;
      book.glossary[w] = all.get(w);
    }
    book.glossary = Object.fromEntries(Object.entries(book.glossary).sort(([a], [b]) => a.localeCompare(b, 'es')));
    await saveBook(id, book);
    console.log(`  ${id}: ${added} betekenissen bij of gewijzigd (${Object.keys(book.glossary).length} in totaal)`);
  }
} else if (cmd === 'todo') {
  // Wat nog een betekenis nodig heeft, over alle boeken heen: de vormen die de
  // cursus niet kent, en die waar de cursus enkel gokt (casa → "se casa",
  // playas → playa · hier). Alfabetisch, zodat de vormen van één woord samen staan.
  const size = Number(arg) || 1100;
  const todo = new Map();
  for (const id of window.BOOKS.map(b => b.id)) {
    const book = await loadBook(id);
    for (const [w, f] of forms(book)) {
      if (book.glossary?.[w]) continue;
      const g = glossFor(w);
      const guess = g && (g.lines.some(l => l.includes('· hier:'))
        || (!data.vocabByEs(w).length && !data.conjugationsOfForm(w).length && g.lines.some(l => l.includes(' — '))));
      if (g && !guess) continue;
      const t = todo.get(w);
      if (!t) todo.set(w, { n: f.n, example: f.example });
      else t.n += f.n;
    }
  }
  const rows = [...todo].sort(([a], [b]) => a.localeCompare(b, 'es'));
  const dir = new URL('todo/', cache);
  await mkdir(dir, { recursive: true });
  for (let i = 0; i * size < rows.length; i++) {
    const part = rows.slice(i * size, (i + 1) * size)
      .map(([w, { n, example }]) => `${w}\t${n}\t${example.replace(/\s+/g, ' ').slice(0, 140)}`);
    await writeFile(new URL(`todo-${String(i + 1).padStart(2, '0')}.tsv`, dir), `${part.join('\n')}\n`);
  }
  console.log(`  ${rows.length} vormen in ${Math.ceil(rows.length / size)} stukken: ${dir.pathname}`);
} else if (cmd === 'known') {
  const words = new Set();
  for (const a of window.COURSE.atoms) {
    const text = [a.es, a.form, a.verb, a.sentence, a.answer].filter(x => typeof x === 'string').join(' ');
    for (const w of text.toLowerCase().match(LETTERS) ?? []) words.add(w);
  }
  await mkdir(cache, { recursive: true });
  await writeFile(new URL('known-words.txt', cache), [...words].sort().join('\n'));
  console.log(`  ${words.size} woorden`);
} else if (cmd === 'check') {
  let bad = 0;
  for (const id of ids) {
    const book = await loadBook(id);
    const all = forms(book);
    const missing = [...all].filter(([w]) => !covered(w, book.glossary ?? {}));
    const tokens = [...all.values()].reduce((s, f) => s + f.n, 0);
    const lost = missing.reduce((s, [, f]) => s + f.n, 0);
    console.log(`  ${id}: ${all.size} vormen, ${missing.length} zonder betekenis (${(100 * lost / tokens).toFixed(1)} % van de woorden)`);
    bad += missing.length;
  }
  process.exitCode = bad ? 1 : 0;
} else {
  console.log('gebruik: node tools/book-glossary.mjs missing|merge <map>|known|check [boek]');
}
