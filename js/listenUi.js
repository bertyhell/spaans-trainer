/* Gedeelde stukjes voor de luisteroefeningen: de afspeelknoppen (gewoon en
 * traag) en de uitweg "ik kan nu niet luisteren". */

import { el, playIcon } from './dom.js';

/**
 * ▶ gewoon tempo, 🐢 traag: woord per woord met een pauze ertussen.
 * Speelt meteen af bij het tonen van de vraag; opnieuw afspelen wacht even
 * (speech.tap), zodat je de telefoon tegen je oor kan houden.
 */
export function players(text, speech, { autoplay = true, slowText = text } = {}) {
  const play = () => speech.speak(text);
  const slow = () => speech.speak(slowText, { slow: true });
  if (autoplay) speech.autoplay(play);
  return el('div', { class: 'q-prompt q-prompt--audio' },
    el('button', { class: 'play-big', type: 'button', 'aria-label': 'Speel af', onclick: () => speech.tap(play) }, playIcon()),
    el('button', { class: 'play-slow', type: 'button', 'aria-label': 'Speel traag af, woord per woord', title: 'Traag', onclick: () => speech.tap(slow) }, '🐢'));
}

/** Onderaan elke luistervraag: dezelfde vraag zonder luisteren, en een
 *  kwartier geen luisteroefeningen meer. */
export function cantListen(ctx) {
  return el('button', {
    class: 'link-btn link-btn--block cant-listen', type: 'button',
    onclick: () => ctx.skip?.({ noListening: true }),
  }, 'Ik kan nu niet luisteren');
}
