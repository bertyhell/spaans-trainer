/* Tests voor de getallenles: grote getallen, zinnen, en het nakijken van wat je
 * typt en zegt. Draait zonder browser.
 *   node tools/test-numerals.mjs  */

import { readFile } from 'node:fs/promises';

const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
  clear: () => store.clear(),
};
globalThis.window = globalThis;
// Vóór het laden van de modules: een browser die kan luisteren.
globalThis.SpeechRecognition = class {};
new Function(await readFile(new URL('../data/course.js', import.meta.url), 'utf8'))();

const n = await import('../js/numerals.js');
const { checkWritten, matchSpoken, spokenNumberWords, heardWords } = await import('../js/numeralCheck.js');
const { checkAnswer } = await import('../js/check.js');
const data = await import('../js/data.js');
data.init();
const { pickType, NUMBERS_ENV, MAIN_RUN } = await import('../js/types/index.js');

let pass = 0;
let fail = 0;
function t(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(ok ? `  ok   ${name}` : `  FOUT ${name}\n         kreeg:    ${JSON.stringify(got)}\n         verwacht: ${JSON.stringify(want)}`);
}

const num = (value, opts = {}) => {
  const words = n.numberWords(value, opts);
  return { kind: 'number', value, display: n.groupDigits(value), words, accepted: [words] };
};
const price = (e, c) => ({ kind: 'price', value: [e, c], ...n.priceWords(e, c) });
const time = (h, m) => ({ kind: 'time', value: [h, m], ...n.timeWords(h, m) });
const date = (...v) => ({ kind: 'date', value: v, ...n.dateWords(...v) });

/* --- voluit --- */
t('345 200', n.numberWords(345200), 'trescientos cuarenta y cinco mil doscientos');
t('1 000 000', n.numberWords(1e6), 'un millón');
t('21 500 000', n.numberWords(21.5e6), 'veintiún millones quinientos mil');
t('100 000 000', n.numberWords(n.MAX_NUMBER), 'cien millones');
t('vrouwelijk', [200, 21, 200000, 2500000].map(v => n.numberWords(v, { feminine: true })),
  ['doscientas', 'veintiuna', 'doscientas mil', 'dos millones quinientas mil']);
t('in groepjes van drie', [4500, 45000, 12345678].map(n.groupDigits), ['4500', '45.000', '12.345.678']);
t('prijs: un millón de euros', n.priceWords(1e6, 0).words, 'un millón de euros');
t('prijs: 1.200.000 zonder de', n.priceWords(1200000, 0).words, 'un millón doscientos mil euros');
t('prijs onder een euro', n.priceWords(0, 85).words, 'ochenta y cinco céntimos');
t('datum met jaartal', n.dateWords(15, 3, 1984).words, 'el quince de marzo de mil novecientos ochenta y cuatro');

/* --- Nederlands: altijd in cijfers, en voluit mag ook --- */
t('17', ['17', 'zeventien', '71', 'zeventig'].map(x => n.isDigits(num(17), x)), [true, true, false, false]);
t('grote getallen', ['12345678', '12.345.678', '12 345 678', '1.234.567'].map(x => n.isDigits(num(12345678), x)), [true, true, true, false]);
t('miljoen', ['3,5 miljoen', '3500000', '35 miljoen'].map(x => n.isDigits(num(3500000), x)), [true, true, false]);
t('voluit in het Nederlands', ['tweeëntwintig', 'tweeentwintig', 'twee en twintig'].map(x => n.isDigits(num(22), x)), [true, true, true]);
t('jaartal voluit', ['negentienhonderdvierentachtig', 'negentien vierentachtig', 'duizend negenhonderdvierentachtig', 'negentienhonderdvierennegentig']
  .map(x => n.isDigits({ ...num(1984), kind: 'year' }, x)), [true, true, true, false]);
t('datum met jaartal', ['15/3/1984', '15-03-84', '15 maart 1984', '15/3', '15/3/1985'].map(x => n.isDigits(date(15, 3, 1984), x)),
  [true, true, true, false, false]);
t('dure prijs', ['350000', '350.000 €', '350.000,00', '35.000'].map(x => n.isDigits(price(350000, 0), x)), [true, true, true, false]);
t('centen', ['0,85', '85 cent', '85'].map(x => n.isDigits(price(0, 85), x)), [true, true, false]);

/* Woordenschat: "diecisiete" → 17, maar "zeventien" → voluit. */
const nl = { ignoreAccents: true, lenient: true };
t('woord: Nederlands in cijfers', [['30', 'dertig'], ['31', 'eenendertig'], ['1000', 'duizend'], ['1', 'één']]
  .map(([x, w]) => checkAnswer(x, [w], nl).correct), [true, true, true, true]);
t('woord: Spaans niet in cijfers', checkAnswer('17', ['diecisiete']).correct, false);
t('woord: de herkenner mag cijfers geven', checkAnswer('17', ['diecisiete'], { ignoreAccents: true }).correct, true);
t('sesenta is geen typfout van setenta', checkAnswer('hace sesenta grados', ['hace setenta grados']).correct, false);
t('een echte typfout wel', checkAnswer('hace setemta grados', ['hace setenta grados']).almost, true);

/* --- voluit typen --- */
const written = (s, x) => { const r = checkWritten(s, x); return r.correct ? (r.almost ? 'bijna' : 'juist') : 'fout'; };
t('juist', written(num(3465), 'tres mil cuatrocientos sesenta y cinco'), 'juist');
t('dicesiete is een typfout', written(num(17), 'dicesiete'), 'bijna');
t('zonder accent', written(num(16), 'dieciseis'), 'bijna');
t('aan elkaar of los', ['treintaicinco', 'treintaycinco'].map(x => written(num(35), x)), ['bijna', 'bijna']);
t('diez y seis', written(num(16), 'diez y seis'), 'bijna');
t('een ander getal is altijd fout', [[64, 'setenta y cuatro'], [600, 'setecientos'], [3, 'trece'], [2000, 'doce mil'], [500, 'cincuenta']]
  .map(([v, x]) => written(num(v), x)), ['fout', 'fout', 'fout', 'fout', 'fout']);
t('junio is geen julio', written(date(3, 6), 'el tres de julio'), 'fout');
t('cijfers zijn niet voluit', written(num(17), '17'), 'fout');
t('vorm: doscientos personas', written(num(200, { noun: true, feminine: true }), 'doscientos'), 'bijna');
t('y te veel', checkWritten(num(205), 'doscientos y cinco').close, true);
t('welk woord fout was', checkWritten(num(3465), 'tres mil cuatrocientos setenta y cinco').note, 'Fout of vergeten: sesenta.');

/* --- spreken: wat een herkenner teruggeeft --- */
const said = (s, x) => matchSpoken(s, [x]).correct;
t('cijfers', ['3465', '3.465', '3 465', 'tres mil cuatrocientos sesenta y cinco'].map(x => said(num(3465), x)), [true, true, true, true]);
t('miljoenen', ['2.500.000', '2 millones 500.000', '2,5 millones', 'dos millones quinientos mil', '25 millones'].map(x => said(num(2500000), x)),
  [true, true, true, true, false]);
t('1 millón', said(num(1e6), '1 millón'), true);
t('in een zin', said(num(345), 'Estoy en la página 345 de la novela'), true);
t('een stuk van een groter getal telt niet', [[5, '45'], [40, '45'], [1000, '1001'], [2, '2000'], [300, '1300']].map(([v, x]) => said(num(v), x)),
  [false, false, false, false, false]);
t('vrouwelijk of niet hoor je niet', said(num(200, { noun: true, feminine: true }), 'hay 200 personas'), true);
t('prijs', ['12,50 €', '12.50', '12 euros con 50', '12 con 50', '€12,50', 'cuesta 12,50 euros el kilo'].map(x => said(price(12, 50), x)),
  [true, true, true, true, true, true]);
t('prijs: verkeerde centen', ['12 €', '12,15 €', '12,55 €'].map(x => said(price(12, 50), x)), [false, false, false]);
t('prijs zonder centen', ['12 €', '12 euros', '12,50 €'].map(x => said(price(12, 0), x)), [true, true, false]);
t('prijs onder een euro', ['85 céntimos', '0,85 €'].map(x => said(price(0, 85), x)), [true, true]);
t('dure prijs', ['350.000 €', '350000 euros', '1.350.000 €'].map(x => said(price(350000, 0), x)), [true, true, false]);
t('uur', ['7:15', 'son las 7:15', 'son las siete y cuarto', '19:15', 'las 7 y cuarto'].map(x => said(time(7, 15), x)), [true, true, true, true, true]);
t('uur: siete is niet siete y cuarto', said(time(7, 0), 'son las 7:15'), false);
t('uur: menos cuarto', ['6:45', 'las siete menos cuarto', '7:45'].map(x => said(time(6, 45), x)), [true, true, false]);
t('datum', ['15 de marzo de 1984', 'el 15 de marzo de 1984', '15/03/1984', '15 de marzo de 1985'].map(x => said(date(15, 3, 1984), x)), [true, true, true, false]);
t('1 de mayo', ['1 de mayo', '1º de mayo', 'primero de mayo'].map(x => said(date(1, 5), x)), [true, true, true]);
t('een later alternatief van de herkenner telt ook', matchSpoken(num(60), ['70', '60']), { correct: true, heard: '60' });
t('niets gehoord', matchSpoken(num(60), []), { correct: false, heard: '' });
t('welk woord misliep', heardWords(spokenNumberWords('365'), 'trescientos cuarenta y cinco'), [true, false, true, true]);

/* --- elk atoom, veel voorbeelden --- */
const atoms = data.allAtoms().filter(a => a.kind === 'numeral');
const problems = new Set();
let biggest = 0;
for (const a of atoms) {
  for (let i = 0; i < 400; i++) {
    const s = n.generate(a);
    const say = n.spokenText(s);
    const bad = what => problems.add(`${a.id}: ${what}: ${s.display} — ${say}`);
    if (s.kind === 'number') biggest = Math.max(biggest, s.value);
    if (/undefined|null|NaN|\{n\}/.test(`${say} ${s.display} ${s.sentence?.nl ?? ''}`)) bad('onvolledig');
    if (written(s, s.words) !== 'juist') bad('eigen woorden niet juist');
    if (!said(s, say)) bad('eigen zin niet herkend');
    // Zoals Chrome het opschrijft: de zin met cijfers erin.
    const asDigits = s.sentence ? s.sentence.es.join(s.display) : s.display;
    if (!said(s, asDigits)) bad(`cijfers niet herkend (${asDigits})`);
    if (!n.isDigits(s, s.display)) bad('eigen cijfers niet juist');
    const near = n.confusables(s);
    if (new Set(near).size !== 3 || near.includes(s.display)) bad('geen drie buren');
    for (const x of near) {
      if (n.isDigits(s, x)) bad(`buur ${x} telt als juist`);
      if (said(s, s.sentence ? s.sentence.es.join(x) : x)) bad(`buur ${x} gezegd telt als juist`);
    }
  }
}
t(`${atoms.length} soorten getallen, 400 voorbeelden elk`, [...problems].slice(0, 8), []);
t('getallen tot in de tientallen miljoenen', biggest > 50e6 && biggest <= n.MAX_NUMBER, true);
{
  const many = n.generate({ gen: 'number', sentences: [{ es: 'Hay {n} personas.', nl: '{n} mensen', noun: 'f', min: 2e6, max: 2e6 }] });
  t('rond miljoen in een zin: de', n.spokenText(many), 'Hay dos millones de personas.');
}

/* --- de les: vooral spreken --- */
{
  const env = { ...NUMBERS_ENV, speech: { available: () => true } };
  const count = {};
  const recent = [];
  for (let i = 0; i < 4000; i++) {
    const type = pickType({ atom: atoms[i % atoms.length], key: 'x' }, env, recent);
    recent.push(type.id);
    count[type.id] = (count[type.id] ?? 0) + 1;
  }
  t('elke vorm komt aan bod', Object.keys(count).sort(), [...NUMBERS_ENV.onlyTypes].sort());
  t('spreken is ongeveer de helft', count.numeralSpeak / 4000 > 0.45, true);
  console.log(`       ${JSON.stringify(count)}`);
  t('nooit te lang na elkaar', recent.some((_, i) => i >= MAIN_RUN && recent.slice(i - MAIN_RUN, i + 1).every(id => id === 'numeralSpeak')), false);
  t('zonder microfoon blijven de andere over', pickType({ atom: atoms[0], key: 'x' }, { ...env, noSpeaking: true }).id !== 'numeralSpeak', true);
}

/* --- de groep Getallen op het tabblad Lessen --- */
{
  const tree = data.tree();
  const at = tree.findIndex(g => g.id === 'g-getallen');
  t('Getallen staat net boven de werkwoorden', tree[at + 1]?.id, 'g-ww-soort');
  const themes = tree[at].themes.map(x => x.id);
  t('elk getallenthema start de getallenles', themes.every(id => data.isNumbers([id])), true);
  t('samen alle soorten, geen dubbel', themes.flatMap(id => data.atomsForTheme(id)).map(a => a.id).sort(), atoms.map(a => a.id).sort());
  t('woorden erbij: een gewone les', [data.isNumbers([...themes, 'getallen']), data.isNumbers([])], [false, false]);

  const { Session, itemsForThemes } = await import('../js/session.js');
  const { getProgress } = await import('../js/storage.js');
  const env = { ...NUMBERS_ENV, speech: { available: () => true } };
  const session = new Session({ items: itemsForThemes(['getallen-prijs']), size: 12, env, refill: true });
  t('een klein onderdeel vult toch een hele les', session.total, 12);
  while (!session.done) { session.submit(session.chooseType(), { correct: true }); session.next(); }
  t('herhaalde soorten klimmen maar één doos per les', data.atomsForTheme('getallen-prijs').every(a => getProgress(a.id).box <= 2), true);
}

console.log(`\n${pass}/${pass + fail} geslaagd\n`);
process.exit(fail ? 1 : 0);
