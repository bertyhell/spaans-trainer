/* Register van oefenvormen.
 *
 * Elke vorm voldoet aan hetzelfde contract, en dat is de enige plek waar je
 * moet zijn om er een toe te voegen:
 *
 *   id       unieke naam
 *   label    Nederlandse naam voor in de interface
 *   supports(item, env) -> boolean
 *            Kan dit atoom als deze vorm getoond worden? env bevat {speech},
 *            en bij het testen soms {forceType} (zie pickType).
 *   render(item, root, ctx) -> instance
 *            ctx = {ready(bool), submit(), skip({noSpeaking?}), speech}
 *            instance = {focus(), check() -> result, reveal(result)}
 *
 * check() geeft {correct, expected, note, given, perAtom?} terug, en
 * eventueel hinted (juist met een hint: de doos blijft staan) of
 * confusionWith (een "welk is welk?"-vraag over dat paar).
 */

import multipleChoice from './multipleChoice.js';
import typeAnswer from './typeAnswer.js';
import articlePicker from './articlePicker.js';
import fillGap from './fillGap.js';
import wordBank, { listenBuild } from './wordBank.js';
import { listeningPaused, speakingPaused } from '../listenPause.js';
import accents from './accents.js';
import oddOneOut from './oddOneOut.js';
import irregularVerb from './irregularVerb.js';
import verbType from './verbType.js';
import verbSort from './verbSort.js';
import { conjugationGrid, conjugationSingle, conjugationType } from './conjugation.js';
import { tenseSpot, personSpot } from './conjugationSpot.js';
import conjugationMeaning from './conjugationMeaning.js';
import dictation from './dictation.js';
import dialogueOrder from './dialogueOrder.js';
import agreement from './agreement.js';
import { listenType, listenChoose } from './listen.js';
import choice from './choice.js';
import reading from './reading.js';
import { dialogueMeaning } from './dialogue.js';
import stressTap from './stressTap.js';
import spotError from './spotError.js';
import letterPuzzle from './letterPuzzle.js';
import emojiPick from './emojiPick.js';
import trueFalse from './trueFalse.js';
import plural from './plural.js';
import tenseShift from './tenseShift.js';
import sentenceMeaning from './sentenceMeaning.js';
import pickSentence from './pickSentence.js';
import { contextGap, contextMeaning } from './context.js';
import confusionPair from './confusion.js';
import { answerQuestion, tenseContext } from './conversation.js';
import minimalPair from './minimalPair.js';
import { numeralSpeak, numeralWrite, numeralListen, numeralDictation, numeralRead } from './numeral.js';
import { speakWord, speakSentence } from './speak.js';
import repeat from './repeat.js';
import matchStep from './matchStep.js';
import flashStep from './flashStep.js';
import { getProgress } from '../storage.js';

export const TYPES = [
  multipleChoice,
  typeAnswer,
  articlePicker,
  accents,
  oddOneOut,
  irregularVerb,
  verbType,
  verbSort,
  fillGap,
  wordBank,
  listenBuild,
  conjugationGrid,
  conjugationSingle,
  conjugationType,
  tenseSpot,
  personSpot,
  conjugationMeaning,
  agreement,
  listenType,
  dictation,
  listenChoose,
  choice,
  reading,
  dialogueMeaning,
  dialogueOrder,
  stressTap,
  spotError,
  letterPuzzle,
  emojiPick,
  trueFalse,
  plural,
  tenseShift,
  sentenceMeaning,
  pickSentence,
  contextGap,
  contextMeaning,
  confusionPair,
  answerQuestion,
  tenseContext,
  minimalPair,
  numeralSpeak,
  numeralWrite,
  numeralListen,
  numeralDictation,
  numeralRead,
  speakWord,
  speakSentence,
  repeat,
  matchStep,
  flashStep,
];

export const byId = Object.fromEntries(TYPES.map(t => [t.id, t]));

/* Hoe vaak een vorm gekozen mag worden wanneer er meerdere passen.
 * Zelf intypen levert het meeste op, dus dat weegt zwaarder; de
 * vervoegingstabel is zwaar en komt daarom niet te vaak. */
const WEIGHTS = {
  typeAnswer: 3,
  multipleChoice: 2,
  fillGap: 3,
  wordBank: 2,
  listenBuild: 2,
  listenType: 2,
  listenChoose: 2,
  conjugationSingle: 2,
  conjugationGrid: 1,
  conjugationType: 2,
  tenseSpot: 1,
  personSpot: 1,
  conjugationMeaning: 2,
  agreement: 2,
  dictation: 1,
  dialogueOrder: 1,
  articlePicker: 1,
  accents: 1,
  oddOneOut: 1,
  irregularVerb: 2,
  verbType: 1,
  verbSort: 1,
  spotError: 2,
  letterPuzzle: 2,
  emojiPick: 2,
  // Raden lukt hier de helft van de keren: een tussendoortje, niet meer.
  trueFalse: 1,
  plural: 1,
  tenseShift: 2,
  sentenceMeaning: 2,
  pickSentence: 1,
  // Een woord in een echte zin: veel nieuwe vragen uit bestaande zinnen.
  contextGap: 3,
  contextMeaning: 2,
  // Past enkel bij een woord dat je eerder verwarde, en dan moet ze ook komen.
  confusionPair: 6,
  answerQuestion: 2,
  tenseContext: 2,
  minimalPair: 1,
  // Getallen zeg en hoor je; voluit schrijven doet ook een Spanjaard zelden.
  numeralSpeak: 4,
  numeralListen: 3,
  numeralWrite: 1,
  numeralDictation: 1,
  numeralRead: 2,
  speakWord: 2,
  speakSentence: 2,
  // Enkel in de spreekmodus, en daar de enige vorm.
  repeat: 1,
  // Tien woorden koppelen of één kaart omdraaien: een afwisseling, geen hoofdgerecht.
  matchStep: 1,
  flashStep: 1,
  // Deze vormen zijn de enige voor hun soort atoom: het gewicht doet er dan niet toe.
  choice: 1,
  reading: 1,
  dialogueMeaning: 2,
  stressTap: 1,
};

/* Eerst herkennen, dan zelf maken. Een nieuw of pas fout beantwoord item
 * (doos 1–2) krijgt vaker een vorm waarin je het juiste antwoord ziet staan;
 * een item dat je al goed kent (doos 4–5) vaker een vorm waarin je het zelf
 * moet opschrijven. Vormen zonder `mode` zitten ertussenin. */
const RECOGNIZE = new Set([
  'multipleChoice', 'articlePicker', 'oddOneOut', 'irregularVerb', 'verbType', 'verbSort',
  'listenChoose', 'listenBuild', 'conjugationSingle', 'dialogueMeaning', 'stressTap',
  'tenseSpot', 'personSpot', 'conjugationMeaning', 'dialogueOrder', 'emojiPick', 'trueFalse', 'sentenceMeaning', 'pickSentence',
  'contextMeaning', 'confusionPair', 'minimalPair', 'numeralRead', 'numeralListen', 'matchStep',
]);
const PRODUCE = new Set([
  'typeAnswer', 'listenType', 'conjugationGrid', 'conjugationType', 'accents', 'agreement', 'dictation', 'plural', 'tenseShift',
  'numeralWrite', 'numeralDictation', 'numeralSpeak', 'speakWord',
]);

export const modeOf = typeId => (RECOGNIZE.has(typeId) ? 'recognize' : PRODUCE.has(typeId) ? 'produce' : null);

/** Het gewicht van een vorm voor een item in deze doos. */
export function weightFor(typeId, box) {
  const base = WEIGHTS[typeId] ?? 1;
  const mode = modeOf(typeId);
  if (box <= 2 && mode === 'recognize') return base * 2;
  if (box >= 4 && mode === 'produce') return base * 2;
  if (box >= 4 && mode === 'recognize') return base / 2;
  return base;
}

/** De vormen waarin je iets hoort en moet verstaan. Samen de luisterles,
 * en samen een kwartier weg na "ik kan nu niet luisteren". */
export const LISTEN_TYPES = ['listenBuild', 'dictation', 'listenType', 'listenChoose', 'numeralListen', 'numeralDictation', 'minimalPair'];

/** De vormen waarin je zelf hardop spreekt (buiten de spreekmodus): een
 * kwartier weg na "ik kan nu niet spreken". */
export const SPEAK_TYPES = ['speakWord', 'speakSentence', 'numeralSpeak'];

/**
 * De getallenles (groep Getallen op het tabblad Lessen): alle vormen voor een getal, met hardop
 * zeggen als hoofdgerecht. `mainType` mag vaker na elkaar komen, zie pickType.
 */
export const NUMBERS_ENV = {
  onlyTypes: ['numeralSpeak', 'numeralListen', 'numeralDictation', 'numeralWrite', 'numeralRead'],
  mainType: 'numeralSpeak',
  typeWeights: { numeralSpeak: 5, numeralListen: 2, numeralDictation: 1, numeralWrite: 1, numeralRead: 1 },
};

/**
 * De soorten oefeningen die je op het startscherm aan- en uitvinkt. Elke vorm
 * hoort bij precies één soort (tools/test-scheduler.mjs bewaakt dat). Een vorm
 * die luistert én schrijft of bouwt, valt onder luisteren: wie luisteren
 * uitvinkt, krijgt niets meer te horen.
 */
export const KINDS = [
  { id: 'listen', label: 'Luisteren', emoji: '🎧', meta: 'luister en kies, typ of bouw, dictee',
    types: LISTEN_TYPES },
  { id: 'write', label: 'Schrijven', emoji: '✍️', meta: 'zelf intypen, vul in, vervoeg, letterpuzzel',
    types: ['typeAnswer', 'fillGap', 'conjugationType', 'conjugationGrid', 'accents', 'agreement', 'plural',
      'tenseShift', 'numeralWrite', 'letterPuzzle'] },
  { id: 'build', label: 'Zinnen bouwen', emoji: '🧩', meta: 'zin bouwen, dialoog in volgorde',
    types: ['wordBank', 'dialogueOrder'] },
  { id: 'speak', label: 'Spreken', emoji: '🎙️', meta: 'hardop zeggen, met de microfoon',
    types: ['speakWord', 'speakSentence', 'numeralSpeak', 'repeat'] },
  { id: 'match', label: 'Woorden koppelen', emoji: '🔗', meta: 'tien woorden per vraag',
    types: ['matchStep'] },
  { id: 'flash', label: 'Flashcards', emoji: '🃏', meta: 'één kaart omdraaien per vraag',
    types: ['flashStep'] },
  { id: 'choice', label: 'Meerkeuze', emoji: '☑️', meta: 'kies het juiste antwoord, klopt het?, lezen',
    types: ['multipleChoice', 'articlePicker', 'oddOneOut', 'irregularVerb', 'verbType', 'verbSort',
      'conjugationSingle', 'tenseSpot', 'personSpot', 'conjugationMeaning', 'choice', 'reading',
      'dialogueMeaning', 'stressTap', 'spotError', 'emojiPick', 'trueFalse', 'sentenceMeaning', 'pickSentence',
      'contextGap', 'contextMeaning', 'confusionPair', 'answerQuestion', 'tenseContext', 'numeralRead'] },
];

/** De vorm-id's van deze soorten samen. */
export const typesForKinds = kindIds =>
  KINDS.filter(k => kindIds.includes(k.id)).flatMap(k => k.types);

/** Past deze vorm bij dit item, binnen wat de les toelaat (env.onlyTypes, luisterpauze)? */
export function fits(type, item, env) {
  if (env.onlyTypes && !env.onlyTypes.includes(type.id)) return false;
  if (env.notTypes?.includes(type.id)) return false;
  if (LISTEN_TYPES.includes(type.id) && listeningPaused()) return false;
  if (SPEAK_TYPES.includes(type.id) && speakingPaused()) return false;
  try { return type.supports(item, env); }
  catch { return false; }
}

/** Alle vormen waarin dit item getoond kan worden. env.onlyTypes beperkt de keuze. */
export function supportedFor(item, env) {
  return TYPES.filter(t => fits(t, item, env));
}

/** Past er minstens één vorm? Stopt bij de eerste: over duizenden items is
 *  elke vorm afgaan (supportedFor) seconden werk, waar dit er een fractie van is. */
export function supportsAny(item, env) {
  return TYPES.some(t => fits(t, item, env));
}

/** Zo vaak na elkaar komt de hoofdvorm van een les hoogstens. */
export const MAIN_RUN = 3;

/**
 * Kiest een vorm voor dit item.
 * @param recent  laatst gebruikte vorm-id's; vermijdt drie keer hetzelfde.
 */
export function pickType(item, env, recent = []) {
  const candidates = supportedFor(item, env);
  if (!candidates.length) return null;
  // ?type=<id> in de adresbalk: om één vorm na te kijken zonder te moeten wachten tot ze langskomt.
  const forced = env.forceType && candidates.find(t => t.id === env.forceType);
  if (forced) return forced;

  // De hoofdvorm van een les (env.mainType) mag wel terugkomen, tot MAIN_RUN keer na elkaar.
  const main = env.mainType;
  const avoid = new Set(recent.slice(-2).filter(id => id !== main));
  if (main && recent.length >= MAIN_RUN && recent.slice(-MAIN_RUN).every(id => id === main)) avoid.add(main);
  const fresh = candidates.filter(t => !avoid.has(t.id));
  const pool = fresh.length ? fresh : candidates;

  const { box } = getProgress(item.key);
  const weight = t => env.typeWeights?.[t.id] ?? weightFor(t.id, box);
  const total = pool.reduce((s, t) => s + weight(t), 0);
  let r = Math.random() * total;
  for (const t of pool) {
    r -= weight(t);
    if (r <= 0) return t;
  }
  return pool[pool.length - 1];
}
