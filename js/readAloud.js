/* Een leestekst voorlezen, zin per zin (speech.speakParts).
 *
 * Elke zin is een eigen <span>, zodat je ziet waar de stem is: de zin die
 * speelt licht op, de zin die de stem van het toestel nog aan het maken is,
 * krijgt een golvende onderlijn. Naast de grote knop (🔊, dan pauze/verder,
 * die draait als je op een zin moet wachten) staan "van het begin" en
 * "vorige zin". */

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

  const player = speech.reader(parts.map(p => p.text), { onChange: show });

  // In een <summary> zou een tik de tekst ook open- of dichtklappen.
  const control = (cls, label, icon, act) => el('button', {
    class: `speaker read-ctl ${cls}`, type: 'button', 'aria-label': label, title: label,
    onclick: e => { e.preventDefault(); act(); },
  }, el('span', { class: 'read-ctl-icon', 'aria-hidden': 'true', html: icon }));

  const restart = control('read-restart', 'Van het begin', ICONS.restart, () => player.play(0));
  const back = control('read-back', 'Vorige zin', ICONS.back, () => player.play(Math.max(0, player.state.current - 1)));
  const main = control('read-aloud', 'Lees de tekst voor', ICONS.speaker, () => {
    const st = player.state;
    if (st.done) player.play(0);
    else if (st.paused) player.resume();
    else player.pause();
  });
  const button = el('span', { class: 'read-controls' }, restart, back, main);

  let shown = -1;
  function show({ current, generating, waiting, paused, done }) {
    parts.forEach(({ node }, i) => {
      node.classList.toggle('is-playing', i === current && !waiting);
      node.classList.toggle('is-generating', i === generating && (i !== current || waiting));
    });
    const state = done ? 'idle' : paused ? 'paused' : waiting ? 'waiting' : 'playing';
    main.dataset.state = state;
    main.setAttribute('aria-busy', String(state === 'waiting'));
    const [label, icon] = state === 'idle' ? ['Lees de tekst voor', ICONS.speaker]
      : state === 'paused' ? ['Verder voorlezen', ICONS.play]
      : ['Pauzeer', ICONS.pause];
    main.setAttribute('aria-label', label);
    main.title = label;
    main.firstChild.innerHTML = icon;
    back.disabled = done;
    if (current >= 0 && current !== shown) follow(parts[current].node);
    shown = current;
  }
  show(player.state);

  return { body, button };
}

const svg = path => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">${path}</svg>`;
const ICONS = {
  speaker: '🔊',
  play: svg('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>'),
  pause: svg('<rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/>'),
  back: svg('<rect x="5" y="5" width="2.6" height="14" rx="1"/><path d="M19 6.2v11.6a1 1 0 0 1-1.55.83L9.8 13.2a1.4 1.4 0 0 1 0-2.4l7.65-5.43A1 1 0 0 1 19 6.2z"/>'),
  restart: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 4.5v4.2h4.2"/></svg>',
};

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
