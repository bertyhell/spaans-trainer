/* Spaanse uitspraak.
 *
 * Staat de stem van de spreekmodus op het toestel (js/voice, Piper), dan
 * spreekt die alles uit: overal dezelfde, juiste Castiliaanse uitspraak, ook
 * zonder verbinding. Anders de ingebouwde spraaksynthese van de browser, met
 * twee eigenaardigheden:
 *  - de stemmenlijst is bij het laden van de pagina vaak nog leeg en komt pas
 *    later binnen via het voiceschanged-event;
 *  - iOS spreekt enkel wanneer de eerste uiting uit een gebruikersgebaar komt.
 * Zonder enige Spaanse stem melden we dat, en de luisteroefeningen blijven weg. */

import * as storage from './storage.js';
import { speakable } from './check.js';
import * as neural from './voice/index.js';
import { listeningPaused } from './listenPause.js';

export { pauseListening, listeningPaused, LISTEN_PAUSE_MINUTES } from './listenPause.js';

const synth = window.speechSynthesis ?? null;
let voice = null;
let ready = false;
let neuralInstalled = false;

function pickVoice() {
  if (!synth) return null;
  const voices = synth.getVoices();
  if (!voices.length) return null;
  return voices.find(v => v.lang === 'es-ES')
      ?? voices.find(v => v.lang?.startsWith('es'))
      ?? null;
}

/** De stem van het toestel gebruiken? Als ze er is en niet uitgezet werd. */
export const usesNeural = () => neuralInstalled && storage.get().settings.voice !== false;

/** Na het downloaden of verwijderen van de stem (instellingen, spreekmodus). */
export function setNeuralInstalled(on) {
  neuralInstalled = on;
}

function browserVoices() {
  return new Promise(resolve => {
    if (!synth) return resolve(false);
    voice = pickVoice();
    if (voice) return resolve(true);
    const done = () => { voice = pickVoice(); resolve(Boolean(voice)); };
    synth.addEventListener('voiceschanged', done, { once: true });
    // Sommige browsers vuren voiceschanged nooit: niet eindeloos blijven wachten.
    setTimeout(done, 1200);
  });
}

/** Wacht tot de stemmen bekend zijn. Lost altijd op, ook zonder stem. */
export async function init() {
  const [, have] = await Promise.all([browserVoices(), neural.installed()]);
  neuralInstalled = have.tts;
  ready = true;
  // De stem alvast laden, zodat de eerste zin niet op zich laat wachten.
  if (usesNeural()) setTimeout(() => neural.prepare(['tts']).catch(() => {}), 1500);
  return Boolean(voice) || neuralInstalled;
}

/** Of er echt Spaans gesproken kan worden. Stuurt de luisteroefeningen aan. */
export const available = () => ready && (Boolean(voice) || usesNeural()) && storage.get().settings.speech !== false;

/** Armeert het geluid vanuit een gebruikersgebaar (vereist op iOS). */
export function arm() {
  neural.arm();
  if (!synth || !voice) return;
  const u = new SpeechSynthesisUtterance('');
  u.volume = 0;
  try { synth.speak(u); } catch { /* onbelangrijk */ }
}

function browserSpeak(text, rate) {
  if (!synth || !voice) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = rate;
  return new Promise(resolve => {
    u.onend = u.onerror = () => resolve();
    synth.speak(u);
  });
}

/** Trage versie: elk woord los, met een korte pauze ertussen (een komma
 * geeft in beide stemmen een adempauze), en iets trager uitgesproken. */
export const slowText = text => text.split(/\s+/)
  .map(w => w.replace(/^[¿¡"«(]+|[.,;:!?"»)…]+$/g, ''))
  .filter(Boolean).join(', ');

export const SLOW_RATE = 0.65;

/* Afspelen in een vraag. De eerste keer meteen (een nieuwe vraag spreekt
 * zichzelf uit). Tik je daarna zelf nog eens op afspelen, dan wacht het even:
 * zo heb je de tijd om de telefoon tegen je oor te houden. Elke andere
 * uitspraak (of een nieuwe vraag) annuleert wat nog wacht. */
export const AUTOPLAY_DELAY = 250;
export const REPLAY_DELAY = 1200;
let autoplayTimer = null;
let played = false;

export function cancelAutoplay() {
  clearTimeout(autoplayTimer);
  autoplayTimer = null;
}

/** Een nieuwe vraag of kaart: de volgende tik speelt weer meteen af. */
export function newQuestion() {
  cancelAutoplay();
  played = false;
}

const asFn = what => (typeof what === 'function' ? what : () => speak(what));
function later(fn, delay) {
  cancelAutoplay();
  autoplayTimer = setTimeout(() => { autoplayTimer = null; fn(); }, delay);
}

/** Speelt `what` (Spaanse tekst of een functie) af bij het tonen van de vraag. */
export function autoplay(what, delay = AUTOPLAY_DELAY) {
  played = true;
  later(asFn(what), delay);
}

/** Een tik op een afspeelknop: de eerste keer meteen, daarna na REPLAY_DELAY. */
export function tap(what) {
  const fn = asFn(what);
  if (!played) { played = true; cancelAutoplay(); fn(); return; }
  stop();
  later(fn, REPLAY_DELAY);
}

/* Wat nu klinkt: lost op als het gedaan (of gestopt) is. */
let playing = null;

/** Wacht tot de stem zwijgt (hoogstens `max` ms). */
export function whenQuiet(max = 8000) {
  if (!playing) return Promise.resolve();
  return Promise.race([playing, new Promise(r => setTimeout(r, max))]);
}

function track(p) {
  const mine = Promise.resolve(p).catch(() => {}).finally(() => { if (playing === mine) playing = null; });
  playing = mine;
  return mine;
}

export function speak(text, { rate = 0.9, slow = false } = {}) {
  cancelAutoplay();
  played = true;
  if (storage.get().settings.speech === false) return Promise.resolve();
  // "el frigo(rífico)" of "sencillo/-a" hardop voorlezen klinkt nergens naar.
  let say = speakable(text);
  if (slow) { say = slowText(say); rate = Math.min(rate, SLOW_RATE); }
  if (usesNeural()) {
    synth?.cancel();
    return track(neural.say(say, { rate }).catch(() => browserSpeak(say, rate)));
  }
  return track(browserSpeak(say, rate));
}

export function stop() {
  cancelAutoplay();
  synth?.cancel();
  neural.stop();
}

/** Kunnen er nu luisteroefeningen komen? */
export const listenable = () => available() && !listeningPaused();
