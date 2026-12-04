/* Eenheidstests voor de antwoordcontrole. Geen afhankelijkheden.
 * Uitvoeren:  node tools/test-check.mjs  */

import { checkAnswer, stripAccents, levenshtein, stripArticle, normalize, expandVariants, speakable, setLexicon, diacriticClash, checkConjugation, synonymVariants, collapseRepeats } from '../js/check.js';

let failed = 0;
const results = [];

function t(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  results.push([ok, label, actual, expected]);
}

function answer(input, accepted, opts) {
  return checkAnswer(input, accepted, opts).correct;
}
function note(input, accepted) {
  return checkAnswer(input, accepted).note;
}

/* --- spraakherkenning: twee keer hetzelfde gehoord --- */
t('herhaalde zin: één keer', collapseRepeats('hacer mi cama hacer mi cama'), 'hacer mi cama');
t('herhaalde zin met punten', collapseRepeats('Hacer mi cama. Hacer mi cama.'), 'Hacer mi cama');
t('geen herhaling: null', collapseRepeats('hacer mi cama'), null);
t('half herhaald: null', collapseRepeats('hacer mi cama hacer'), null);

/* --- exacte en alternatieve antwoorden --- */
t('exacte match', answer('canción', ['canción']), true);
t('alternatief antwoord', answer('stropdas', ['de das', 'de stropdas']), true);
t('lidwoord mag weg', answer('das', ['de das']), true);
t('lidwoord mag erbij', answer('de das', ['das']), true);
t('hoofdletters maken niet uit', answer('De Das', ['de das']), true);
t('extra spaties maken niet uit', answer('  de   das ', ['de das']), true);
t('punt op het einde mag', answer('de das.', ['de das']), true);
t('uitroeptekens tellen niet', answer('wat is het bewolkt', ['Wat is het bewolkt!']), true);
t('! in plaats van ¡ mag', answer('!Qué nublado está!', ['¡Qué nublado está!'], { strictAccents: true }), true);
t('vraagteken midden in de zin telt niet', answer('¿Qué tal? bien', ['Qué tal bien']), true);

/* --- accenten: aanvaard, maar met correctie --- */
t('ontbrekend accent aanvaard', answer('cancion', ['canción']), true);
t('ontbrekend accent geeft opmerking', /Let op de accenten/.test(note('cancion', ['canción'])), true);
t('juist accent geeft geen opmerking', note('canción', ['canción']), null);
t('strictAccents weigert', answer('cancion', ['canción'], { strictAccents: true }), false);

/* --- de notatie uit de woordenlijst, letterlijk overgenomen --- */
t('notatie met schuine streep aanvaard', answer('francés/-esa', ['francés/-esa']), true);
t('notatie streng op accenten', answer('riquísimo/-a', ['riquísimo/-a'], { strictAccents: true }), true);
t('vrouwelijke vorm uit notatie', answer('francesa', ['francés/-esa']), true);

t('opmerking toont de benaderde vorm', note('zonnecreme', ['de zonnebrandcrème', 'de zonnecrème']), '¡Casi! Let op de accenten: de zonnecrème');

t('Nederlands: accent telt niet mee', checkAnswer('zonnecreme', ['de zonnecrème'], { ignoreAccents: true }), { correct: true, expected: 'de zonnecrème', note: null });
t('Nederlands: typfout blijft bijna', checkAnswer('zonnecrene', ['de zonnecrème'], { ignoreAccents: true }).almost, true);

/* --- een accent dat het woord verandert is geen "bijna" --- */
t('tu voor tú geweigerd', answer('tu', ['tú']), false);
t('tú voor tu geweigerd', answer('tú', ['tu']), false);
t('esta voor está geweigerd', answer('esta', ['está']), false);
t('el voor él in een zin geweigerd', answer('el es mi hermano', ['Él es mi hermano.']), false);
t('accentpaar geeft uitleg', /ander woord/.test(note('si', ['sí'])), true);
t('vraagwoord zonder accent blijft bijna', checkAnswer('que tal', ['¿Qué tal?']).almost, true);
t('gewoon woord zonder accent blijft bijna', checkAnswer('cancion', ['canción']).almost, true);
t('hablo voor habló geweigerd (rejectNear)', answer('hablo', ['habló'], { rejectNear: ['hablo', 'hablas', 'habla'] }), false);
t('habló zonder accent zonder rejectNear blijft bijna', checkAnswer('hablo', ['habló']).almost, true);
t('diacriticClash vindt het woord', diacriticClash('mi casa es tu casa', 'Mi casa es tú casa'), 'tu');
t('diacriticClash zonder botsing', diacriticClash('mi casa', 'mi casa'), null);

/* --- typfout is bijna, niet juist --- */
t('typfout in vervoeging is bijna', checkAnswer('salíz', ['salís'], { rejectNear: ['salgo', 'sales', 'sale', 'salimos', 'salen'] }).almost, true);

/* --- de ñ is een eigen letter, geen accent --- */
t('ano is niet año', answer('ano', ['año']), false);
t('año exact', answer('año', ['año']), true);
t('stripAccents behoudt ñ', stripAccents('año'), 'año');
t('stripAccents verwijdert accent', stripAccents('canción'), 'cancion');
t('stripAccents gemengd', stripAccents('mañana está'), 'mañana esta');

/* --- typefouten --- */
t('één typefout aanvaard', answer('corbatta', ['la corbata']), true);
t('typefout geeft opmerking', /Typfoutje/.test(note('corbatta', ['la corbata'])), true);
t('twee typefouten geweigerd', answer('corbbatta', ['la corbata']), false);
t('kort woord: geen typefoutmarge', answer('tuvo', ['tuve']), false);
t('ander woord geweigerd', answer('la mesa', ['la corbata']), false);

/* --- rejectNear: andere vervoegingen zijn geen typefouten --- */
const PERSONS = ['tuve', 'tuviste', 'tuvo', 'tuvimos', 'tuvisteis', 'tuvieron'];
t('andere persoon geweigerd (kort)',
  answer('tuvo', ['tuve'], { rejectNear: PERSONS }), false);
t('andere persoon geweigerd (lang)',
  answer('tuvimos', ['tuvisteis'], { rejectNear: PERSONS }), false);
t('juiste persoon blijft juist',
  answer('tuvisteis', ['tuvisteis'], { rejectNear: PERSONS }), true);
t('echte typefout blijft aanvaard',
  answer('tuvisteiss', ['tuvisteis'], { rejectNear: PERSONS }), true);

/* --- het Spaanse lidwoord telt --- */
t('fout lidwoord geweigerd', answer('el mano', ['la mano']), false);
t('fout lidwoord geeft opmerking', /lidwoord/.test(note('el mano', ['la mano'])), true);
t('zonder lidwoord mag', answer('mano', ['la mano']), true);
t('onbepaald lidwoord, zelfde geslacht', answer('una mano', ['la mano']), true);
t('verkeerd getal geweigerd', answer('los zapatos', ['el zapato']), false);
t('Nederlands lidwoord blijft vrij', answer('het das', ['de das']), true);

/* --- leestekens --- */
t('¿ en ? mogen weg', answer('qué tal', ['¿Qué tal?']), true);
t('half vraagteken', answer('¿qué tal', ['¿Qué tal?']), true);
t('komma mag weg', answer('sí claro', ['Sí, claro.']), true);
t('normalize ruimt ¡ op', normalize('¡Hola!'), 'hola');

/* --- notatie uit de woordenlijst --- */
t('haakjes: lange vorm', answer('el frigorífico', ['el frigo(rífico)']), true);
t('haakjes: korte vorm', answer('frigo', ['el frigo(rífico)']), true);
t('uitgang: mannelijk', answer('sencillo', ['sencillo/-a']), true);
t('uitgang: vrouwelijk', answer('sencilla', ['sencillo/-a']), true);
t('uitgang: -esa', answer('francesa', ['francés/-esa']), true);
t('uitgang: medeklinker', answer('española', ['español/a']), true);
t('lidwoord bij de juiste vorm', answer('la experta', ['el / la experto/-a']), true);
t('wederkerend optioneel', answer('aburrirse', ['aburrir(se)']), true);
t('zich optioneel', answer('wassen', ['(zich) wassen']), true);
t('hij/zij', answer('zij is in gesprek', ['Hij/zij is in gesprek.']), true);
t('woorden met schuine streep', expandVariants('hacer / sacar / tomar fotos'), ['hacer fotos', 'sacar fotos', 'tomar fotos']);
t('volledig alternatief', expandVariants('ver películas / ver la tele'), ['ver películas', 'ver la tele']);
t('uitspraak zonder tekens', speakable('el frigo(rífico)'), 'el frigorífico');
t('gewoon woord blijft', expandVariants('la mesa'), ['la mesa']);

/* --- een bestaand woord is geen typefout --- */
setLexicon(['el gorro', 'la gorra', 'el plato', 'el pato', 'het konijn', 'de tonijn', 'la corbata']);
t('gorra is geen typefout voor gorro', answer('gorra', ['el gorro']), false);
t('pato is geen typefout voor plato', answer('el pato', ['el plato']), false);
t('tonijn is geen typefout voor konijn', answer('tonijn', ['het konijn']), false);
t('echte typefout blijft aanvaard (lexicon)', answer('corbatta', ['la corbata']), true);
setLexicon([]);

/* --- Nederlands: aan elkaar of los --- */
const NL = { ignoreAccents: true, lenient: true };
t('hoe lang voor hoelang', checkAnswer('hoe lang', ['Hoelang?'], NL), { correct: true, expected: 'Hoelang?', note: null });
t('e mail voor e-mail', answer('de e mail', ['de e-mail'], NL), true);
t('los en typfout samen', answer('hoe lnag', ['Hoelang?'], NL), true);
t('nl: tikfout is gewoon juist', checkAnswer('fotos makn', ["foto's maken"], NL).almost, undefined);
t('nl: drie letters ernaast', answer('foots makn', ["foto's maken"], NL), true);
t('nl: kort woord blijft streng', answer('kot', ['kat'], NL), false);
t('Spaans: spaties blijven tellen', checkAnswer('para guas', ['el paraguas']).note === null, false);

/* --- vervoeging: onderwerp mag erbij --- */
const conj = (input, person) => checkConjugation(input, ['apunta'], person, { rejectNear: ['apunto', 'apuntas'] });
t('él apunta', conj('él apunta', '3s').correct, true);
t('Ella apunta', conj('Ella apunta', '3s').correct, true);
t('usted apunta', conj('usted apunta', '3s').correct, true);
t('zonder onderwerp', conj('apunta', '3s'), { correct: true, expected: 'apunta', note: null });
t('el zonder accent: bijna', conj('el apunta', '3s').almost, true);
t('verkeerd onderwerp telt niet', conj('yo apunta', '3s').correct, false);
t('juist onderwerp, verkeerde vorm', conj('él apunto', '3s').correct, false);
t('wederkerend met onderwerp', checkConjugation('yo me lavo', ['me lavo'], '1s').correct, true);

/* --- Spaanse synoniemen --- */
t('cotidiana voor diaria', synonymVariants(['la rutina diaria']), ['la rutina cotidiana']);
t('diario/-a voor cotidiano/-a', synonymVariants(['cotidiano/-a']), ['diario', 'diaria']);
t('geen synoniem, geen variant', synonymVariants(['la casa']), []);

/* --- getallen in cijfers of voluit --- */
t('cinco voor 5', answer('hace cinco grados', ['hace 5 grados']), true);
t('5 voor cinco', answer('hace 5 grados', ['hace cinco grados']), true);
t('vijf voor 5 (nl)', answer('het is vijf graden', ['het is 5 graden'], { lenient: true }), true);
t('5 voor vijf (nl)', answer('het is 5 graden', ['het is vijf graden'], { lenient: true }), true);
t('veintidos zonder accent', answer('veintidos años', ['22 años']), true);
t('ander cijfer is geen typfout', answer('hace 6 grados', ['hace 5 grados']), false);
t('verkeerd getal blijft fout', answer('hace seis grados', ['hace 5 grados']), false);

/* --- randgevallen --- */
t('leeg antwoord', answer('', ['algo']), false);
t('enkel spaties', answer('   ', ['algo']), false);
t('null antwoord', answer(null, ['algo']), false);
t('string i.p.v. array', answer('hola', 'hola'), true);

/* --- hulpfuncties --- */
t('stripArticle haalt er één weg', stripArticle('de las botas'), 'las botas');
t('stripArticle laat de rest staan', stripArticle('gafas de sol'), 'gafas de sol');
t('levenshtein basis', levenshtein('kat', 'kar'), 1);
t('levenshtein afbreking', levenshtein('abcdef', 'xyzuvw', 1), 2);

/* --- rapport --- */
const width = Math.max(...results.map(r => r[1].length));
for (const [ok, label, actual, expected] of results) {
  const line = `${ok ? '  ok  ' : ' FAIL '} ${label.padEnd(width)}`;
  console.log(ok ? line : `${line}  kreeg ${JSON.stringify(actual)}, verwacht ${JSON.stringify(expected)}`);
}
console.log(`\n${results.length - failed}/${results.length} geslaagd`);
process.exit(failed ? 1 : 0);
