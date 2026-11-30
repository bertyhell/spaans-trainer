/* Gedeelde stukjes voor de luisteroefeningen: de afspeelknoppen (gewoon en
 * traag) en de uitweg "ik kan nu niet luisteren". */

import { el } from './dom.js';
import { LISTEN_PAUSE_MINUTES } from './listenPause.js';

/**
 * 🔊 gewoon tempo, 🐢 traag: woord per woord met een pauze ertussen.
 * Speelt meteen af bij het tonen van de vraag (de les start vanuit een tik).
 */
export function players(text, speech, { autoplay = true, slowText = text } = {}) {
  const play = () => speech.speak(text);
  const slow = () => speech.speak(slowText, { slow: true });
  if (autoplay) setTimeout(play, 250);
  return el('div', { class: 'q-prompt q-prompt--audio' },
    el('button', { class: 'play-big', type: 'button', 'aria-label': 'Speel af', onclick: play }, '🔊'),
    el('button', { class: 'play-slow', type: 'button', 'aria-label': 'Speel traag af, woord per woord', title: 'Traag', onclick: slow }, '🐢'));
}

/** Onderaan elke luistervraag: een kwartier geen luisteroefeningen meer. */
export function cantListen(ctx) {
  return el('button', {
    class: 'link-btn link-btn--block', type: 'button',
    onclick: () => ctx.skip?.({ noListening: true }),
  }, `🔇 Ik kan nu niet luisteren (${LISTEN_PAUSE_MINUTES} min geen luisteroefeningen)`);
}
