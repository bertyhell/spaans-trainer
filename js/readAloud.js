/* Een leestekst voorlezen, zin per zin (speech.speakParts).
 *
 * Elke zin is een eigen <span>, zodat je ziet waar de stem is: de zin die
 * speelt licht op, de zin die de stem van het toestel nog aan het maken is,
 * krijgt een golvende onderlijn. Moet je wachten op een zin, dan draait de
 * knop; tijdens het afspelen stopt dezelfde knop het voorlezen. */

import { el } from './dom.js';
import { glossInto } from './gloss.js';

/* Afkortingen met een punt die geen zin afsluiten. */
const ABBREV = /(?:^|\s)(?:Sr|Sra|Srta|Dr|Dra|Ud|Uds|Vd|Vds|D|Dña|n\.?º)\.$/i;

/** Een alinea in zinnen: na . ! ? … (met eventueel een aanhalingsteken of haakje erachter). */
export function sentences(paragraph) {
  const raw = paragraph.match(/[^.!?…]*[.!?…]+["»”')]*|[^.!?…]+$/g) ?? [];
  const out = [];
  for (const piece of raw.map(s => s.trim()).filter(Boolean)) {
    if (out.length && (ABBREV.test(out.at(-1)) || !/[\p{L}\p{N}]/u.test(piece))) out[out.length - 1] += ` ${piece}`;
    else out.push(piece);
  }
  return out;
}

/**
 * @param text    de Spaanse tekst; alinea's gescheiden door een lege regel
 * @returns {{body: HTMLElement[], button: HTMLElement|null}}
 *   body: de alinea's (met aantikbare woorden), button: de voorleesknop
 */
export function readAloud(text, speech) {
  const parts = [];
  const body = text.split(/\n{2,}/).map(par => {
    const p = el('p', {});
    sentences(par).forEach((s, i) => {
      if (i) p.append(' ');
      const span = glossInto(el('span', { class: 'say-part' }), s);
      parts.push({ text: s, node: span });
      p.append(span);
    });
    return p;
  });

  if (!speech.available()) return { body, button: null };

  let stopper = null;
  const button = el('button', {
    class: 'speaker read-aloud', type: 'button', 'aria-label': 'Lees de tekst voor',
    // In een <summary> zou een tik de tekst ook open- of dichtklappen.
    onclick: e => { e.preventDefault(); stopper ? stopper() : start(); },
  }, el('span', { class: 'read-aloud-icon', 'aria-hidden': 'true' }, '🔊'));

  let shown = -1;
  function show({ playing, generating, waiting, done }) {
    parts.forEach(({ node }, i) => {
      node.classList.toggle('is-playing', i === playing);
      node.classList.toggle('is-generating', i === generating && i !== playing);
    });
    if (done) stopper = null;
    const state = done ? 'idle' : waiting ? 'waiting' : 'playing';
    button.dataset.state = state;
    button.setAttribute('aria-busy', String(state === 'waiting'));
    button.setAttribute('aria-label', state === 'idle' ? 'Lees de tekst voor' : 'Stop met voorlezen');
    button.firstChild.textContent = state === 'playing' ? '⏹' : '🔊';
    if (playing >= 0 && playing !== shown) follow(parts[playing].node);
    shown = playing;
  }

  function start() {
    stopper = speech.speakParts(parts.map(p => p.text), { onChange: show });
  }

  return { body, button };
}

/** Houdt de zin die speelt in beeld, binnen het scrollende tekstvak. */
function follow(node) {
  const box = node.closest('.reading-text');
  if (!box || !box.isConnected) return;
  const b = box.getBoundingClientRect();
  const n = node.getBoundingClientRect();
  if (n.top >= b.top && n.bottom <= b.bottom) return;
  const target = box.scrollTop + (n.top - b.top) - 12;
  box.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
}
