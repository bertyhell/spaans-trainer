/* Een flashcard tekenen. Gedeeld door de kaartenronde (js/main.js) en de
 * losse kaart in een les (js/types/flashStep.js). */

import { el, speakerButton, FLAGS } from './dom.js';
import { ipa } from './phonetic.js';
import { speakable } from './check.js';

const LANG_NAMES = { nl: 'Nederlands', es: 'Español' };

/** Welke taal op welke kant staat. */
export const faceLangs = card => (card.direction === 'nl2es' ? ['nl', 'es'] : ['es', 'nl']);

/** De tekst van één kant, voor de schermlezer. */
export function faceText(card, side) {
  const lang = faceLangs(card)[side === 'front' ? 0 : 1];
  return lang === 'es' ? card.atom.es : card.atom.nl.join(', ');
}

function face(side, lang, atom, speech) {
  const words = lang === 'es' ? [atom.es] : atom.nl;
  const flag = el('span', { class: 'flashcard-flag', html: FLAGS[lang] });
  const node = el('div', { class: `flashcard-face flashcard-face--${side}` },
    el('span', { class: 'flashcard-lang' }, flag, LANG_NAMES[lang]),
    lang === 'nl' && atom.emoji ? el('span', { class: 'flashcard-emoji', 'aria-hidden': 'true' }, atom.emoji) : null,
    el('span', { class: 'flashcard-word', lang }, words[0]),
    lang === 'es' ? el('span', { class: 'ipa', title: 'uitspraak' }, ipa(speakable(atom.es))) : null,
    words.length > 1 ? el('span', { class: 'flashcard-alt', lang }, `ook: ${words.slice(1).join(', ')}`) : null,
    lang === 'es' ? speakerButton(atom.es, speech) : null,
    side === 'back' && atom.memo ? el('p', { class: 'flashcard-memo' }, atom.memo) : null,
  );
  // De achterkant is onzichtbaar maar staat wel in de DOM: zonder inert kan
  // je er met Tab of een schermlezer het antwoord uit halen.
  node.inert = side === 'back';
  return node;
}

/** De kaart, voorkant boven. card = { atom, direction }. */
export function flashcardNode(card, speech) {
  const [front, back] = faceLangs(card);
  const node = el('div', { class: 'flashcard is-entering' },
    el('div', { class: 'flashcard-inner' },
      face('front', front, card.atom, speech),
      face('back', back, card.atom, speech)),
    el('span', { class: 'flashcard-stamp flashcard-stamp--known', 'aria-hidden': 'true' }, '✓ Gekend'),
    el('span', { class: 'flashcard-stamp flashcard-stamp--again', 'aria-hidden': 'true' }, '✗ Nog niet'),
  );
  node.addEventListener('animationend', () => node.classList.remove('is-entering'), { once: true });
  return node;
}

/** Draait de kaart om of terug; de kant die weg is, kan je niet bereiken. */
export function setFlipped(node, flipped) {
  node.classList.toggle('is-flipped', flipped);
  node.querySelector('.flashcard-face--front').inert = flipped;
  node.querySelector('.flashcard-face--back').inert = !flipped;
}
