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
  if (!synth || !voice || neural.listening()) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = rate;
  return new Promise(resolve => {
    // Chrome ruimt een uiting soms op voor ze gedaan is: dan komt er geen onend.
    // Daarom de verwijzing bewaren tot het einde.
    browserSpeak.current = u;
    u.onend = u.onerror = () => { if (browserSpeak.current === u) browserSpeak.current = null; resolve(); };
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
  // Een voorgelezen tekst hoort bij zijn vraag: niet doorpraten in de volgende.
  if (reel) stop();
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
  stopReel();
  played = true;
  // De microfoon staat open: de app zou zichzelf opnemen.
  if (storage.get().settings.speech === false || neural.listening()) return Promise.resolve();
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
  stopReel();
  synth?.cancel();
  neural.stop();
}

// Gaat de microfoon open, dan stopt alles wat klinkt of nog moet klinken.
neural.whenMicOn(stop);

/**
 * Laat de stem van het toestel een tekst alvast maken, zonder af te spelen,
 * zodat hij er meteen is wanneer de vraag komt (voice.synth onthoudt hem).
 * De stem van de browser maakt niets vooraf: daar is er niets te winnen.
 * @param raw  de tekst zoals hij is, niet eerst door speakable (voice.say direct)
 */
export function prefetch(text, { rate = 0.9, raw = false } = {}) {
  if (!text || !usesNeural() || storage.get().settings.speech === false) return;
  neural.synth(raw ? text : speakable(text), { rate }).catch(() => {});
}

/* ------------------------------------------------------------------ */
/* Lange teksten: stuk voor stuk                                       */
/* ------------------------------------------------------------------ */

/* Een leestekst in één keer laten maken door de stem van het toestel duurt
 * lang voor je iets hoort. Daarom zin per zin: de eerste zin speelt zodra hij
 * klaar is, en terwijl hij speelt, worden de volgende al gemaakt (tot AHEAD
 * zinnen vooruit). De ingebouwde stem van de browser maakt niets vooraf; daar
 * helpt het opdelen tegen Chrome, dat lange uitingen halverwege afbreekt.
 *
 * Pauzeren: de stem van het toestel houdt midden in de zin stil (de
 * AudioContext staat even stil). De stem van de browser kan dat niet overal
 * betrouwbaar; daar begint "verder" de zin opnieuw. */
const AHEAD = 2;
const PART_GAP = 150;   // ms stilte tussen twee zinnen
let reel = null;        // de voorlezer die nu bezig is

function stopReel() {
  if (!reel) return;
  const r = reel;
  reel = null;
  r.halt();
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Een voorlezer voor een lange tekst, zin per zin.
 * @param parts     string[]: de zinnen, in volgorde
 * @param onChange  bij elke verandering, met {current, generating, waiting, paused, done}:
 *                  de zin waar hij is en de zin die gemaakt wordt (-1: geen),
 *                  of hij op die zin wacht, of hij gepauzeerd is, en of hij stilstaat
 * @param onEnd     als de laatste zin uitgesproken is (niet na stop of een fout):
 *                  een boek gaat dan verder met het volgende hoofdstuk
 * @returns {{play(from?), pause(), resume(), stop(), state}}
 *   play(i) begint (opnieuw) bij zin i, ook midden in het voorlezen
 */
export function reader(parts, { rate = 0.9, onChange = () => {}, onEnd = () => {} } = {}) {
  const say = parts.map(p => speakable(p));
  const state = { current: -1, generating: -1, waiting: false, paused: false, done: true };
  const set = patch => { Object.assign(state, patch); onChange({ ...state }); };

  const clips = new Map();   // zin → {promise, ready}
  let busy = null;           // de zin die nu gemaakt wordt (een belofte)
  let run = 0;               // elke (her)start krijgt een nummer; oude lussen stoppen dan
  let browser = false;       // speelt de stem van de browser (geen echte pauze)?
  let waiters = [];
  const me = { halt };
  const live = id => reel === me && run === id;
  const wake = () => { waiters.forEach(w => w()); waiters = []; };
  const unpaused = () => (state.paused ? new Promise(r => waiters.push(r)) : Promise.resolve());

  function generate(i) {
    set({ generating: i });
    const c = { ready: false };
    c.promise = neural.synth(say[i], { rate }).then(clip => { c.ready = true; return clip; });
    c.promise.catch(() => {});
    clips.set(i, c);
    busy = c.promise.catch(() => {}).finally(() => {
      busy = null;
      if (state.generating === i) set({ generating: -1 });
      make();
    });
  }

  /** De eerstvolgende zin die nog niet gemaakt is, tot AHEAD voorbij de huidige. */
  function make() {
    if (busy || reel !== me || browser) return;
    const from = Math.max(state.current, 0);
    for (let i = from; i < Math.min(say.length, from + 1 + AHEAD); i++) {
      if (!clips.has(i)) { generate(i); return; }
    }
  }

  async function clipFor(i) {
    while (!clips.has(i)) {
      if (busy) await busy;
      else generate(i);
    }
    return clips.get(i).promise;
  }

  async function loop(id, from) {
    let complete = true;
    for (let i = from; i < say.length; i++) {
      set({ current: i, waiting: false });
      await unpaused();
      if (!live(id)) return;
      if (!browser) {
        make();
        if (!clips.get(i)?.ready) set({ waiting: true });
        let clip = null;
        try { clip = await clipFor(i); } catch { browser = Boolean(voice); }
        if (!live(id)) return;
        set({ waiting: false });
        if (!clip && !browser) { complete = false; break; }   // geen enkele stem meer
        if (clip) {
          await unpaused();
          if (!live(id)) return;
          make();
          await neural.playClip(clip);
        }
      }
      if (browser) {
        await browserSpeak(say[i], rate);
        if (!live(id)) return;
        // Pauzeren brak de uiting af: na "verder" dezelfde zin opnieuw.
        if (state.paused) { i--; continue; }
      }
      if (!live(id)) return;
      if (i + 1 < say.length) await sleep(PART_GAP);
      if (!live(id)) return;
    }
    if (live(id)) {
      reel = null;
      set({ current: -1, waiting: false, paused: false, done: true });
      if (complete) onEnd();
    }
  }

  function play(from = 0) {
    if (storage.get().settings.speech === false || !say.length) return;
    cancelAutoplay();
    played = true;
    if (reel !== me) {
      stop();             // andere spraak, of een andere voorlezer
      reel = me;
      browser = !usesNeural();
    } else {
      // Al bezig: wat nu klinkt afbreken en elders verder.
      synth?.cancel();
      neural.stop();
    }
    neural.resume();
    run++;
    set({ paused: false, done: false, waiting: false });
    wake();
    loop(run, Math.max(0, Math.min(from, say.length - 1)));
  }

  function pause() {
    if (reel !== me || state.paused) return;
    set({ paused: true });
    if (browser) synth?.cancel();
    else neural.pause();
  }

  function resume() {
    if (reel !== me || !state.paused) return;
    neural.resume();
    set({ paused: false });
    wake();
  }

  function halt() {
    run++;
    neural.stop();
    neural.resume();
    set({ current: -1, generating: -1, waiting: false, paused: false, done: true });
    wake();
  }

  return { play, pause, resume, stop: () => { if (reel === me) stop(); }, state };
}

/** Kunnen er nu luisteroefeningen komen? */
export const listenable = () => available() && !listeningPaused();
