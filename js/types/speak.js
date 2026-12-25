/* Zeg het hardop. De enige oefening waarin je zelf Spaans spreekt.
 *
 * speakWord     je ziet het Nederlandse woord en zegt het in het Spaans
 * speakSentence je hoort en ziet een zin uit een dialoog of oefening, en
 *               zegt hem na (schaduwen)
 *
 * Alleen als de browser kan luisteren én "Spreken" aangevinkt staat bij de
 * soorten oefeningen (env.onlyTypes, zie js/recognition.js). Kan je even niet
 * praten, dan krijg je dezelfde vraag in een andere vorm, en een kwartier geen
 * spreekoefeningen (js/listenPause.js). */

import { el, playIcon } from '../dom.js';
import { checkAnswer, normalize, stripAccents, levenshtein, collapseRepeats } from '../check.js';
import { numberWords } from '../numerals.js';
import * as recognition from '../recognition.js';
import { forgivable } from '../speakScore.js';

const usable = env => recognition.supported() && !env.noSpeaking;

/** Woorden om te vergelijken: zonder accenten en leestekens, cijfers voluit
 *  ("tengo 2 hermanos" → "tengo dos hermanos"). */
export function spokenWords(s) {
  return stripAccents(normalize(s)).replace(/[.!?"«»—–-]/g, ' ').split(/\s+/).filter(Boolean)
    .flatMap(w => (/^\d+$/.test(w) && Number(w) < 1000000 ? stripAccents(numberWords(Number(w))).split(' ') : [w]));
}

/** Hoeveel van de zin juist gezegd is, 0–1: woordafstand t.o.v. de lengte. */
export function sentenceScore(expected, heard) {
  const a = spokenWords(expected);
  const b = spokenWords(heard);
  if (!a.length) return 0;
  // Levenshtein op woordniveau: elk woord wordt één "letter".
  const ids = new Map();
  const code = w => String.fromCharCode(0x4e00 + (ids.has(w) ? ids.get(w) : ids.set(w, ids.size).get(w)));
  const d = levenshtein(a.map(code).join(''), b.map(code).join(''));
  return Math.max(0, 1 - d / a.length);
}

/** Wat de herkenner hoorde, plus elke zin die twee keer gezegd werd maar één
 *  keer: "hacer mi cama hacer mi cama" telt dan ook als "hacer mi cama". */
export function withoutRepeats(heard) {
  const out = [];
  for (const h of heard) {
    const once = collapseRepeats(h);
    if (once) out.push(once);
    out.push(h);
  }
  return [...new Set(out)];
}

/**
 * De microfoonknop met wat er gehoord werd eronder.
 * @param onHeard  krijgt de herkende zinnen, beste eerst; geeft het een tekst
 *                 terug, dan komt die onder de knop ("probeer nog eens")
 * @param listen   begint te luisteren: {done: Promise<string[]>, stop()}
 */
export function micPanel(ctx, onHeard, { listen = recognition.listen, errorText = recognition.errorText } = {}) {
  const status = el('p', { class: 'mic-status', 'aria-live': 'polite' }, 'Tik op de microfoon en spreek.');
  let session = null;
  const btn = el('button', {
    class: 'mic-btn', type: 'button', 'aria-label': 'Spreek',
    onclick: () => {
      if (session) { session.stop(); return; }
      ctx.speech.stop?.();
      btn.classList.add('is-listening');
      status.textContent = 'Ik luister…';
      session = listen();
      session.done
        .then(raw => {
          // Ondertussen al een vraag verder: dit antwoord hoort daar niet bij.
          if (!btn.isConnected) return;
          const heard = withoutRepeats(raw);
          status.textContent = `Ik hoorde: „${heard[0]}”`;
          const message = onHeard(heard);
          if (message) status.textContent = message;
        })
        .catch(code => {
          if (!btn.isConnected) return;
          status.textContent = errorText(code);
          if (['not-allowed', 'service-not-allowed', 'no-mic'].includes(code)) ctx.skip?.({ noSpeaking: true, quiet: true });
        })
        .finally(() => { session = null; btn.classList.remove('is-listening'); });
    },
  }, '🎤');
  const skip = el('button', {
    class: 'link-btn', type: 'button',
    onclick: () => ctx.skip?.({ noSpeaking: true }),
  }, 'Ik kan nu niet spreken');
  return {
    node: el('div', { class: 'mic-panel' }, btn, status, skip),
    focus: () => btn.focus(),
    stop: () => session?.stop(),
    /** Na het antwoord: niets meer te zeggen. */
    close: () => { session?.stop(); btn.disabled = true; skip.hidden = true; },
  };
}

export const speakWord = {
  id: 'speakWord',
  label: 'Zeg het in het Spaans',

  supports(item, env) {
    return usable(env) && item.atom.kind === 'vocab' && item.direction === 'nl2es';
  },

  render(item, root, ctx) {
    const { atom } = item;
    let heard = [];
    root.append(
      el('p', { class: 'q-instruction' }, 'Zeg dit in het Spaans'),
      el('div', { class: 'q-prompt' },
        atom.emoji ? el('span', { class: 'q-emoji' }, atom.emoji) : null,
        el('span', { class: 'q-word', lang: 'nl' }, atom.nl[0])),
    );
    const mic = micPanel(ctx, h => { heard = h; ctx.ready(true); });
    root.append(mic.node);

    return {
      focus() {},
      check() {
        mic.stop();
        // Eén van de alternatieven van de herkenner volstaat; accenten hoor je niet.
        const hit = heard.map(h => ({ h, r: checkAnswer(h, [atom.es], { ignoreAccents: true }) })).find(x => x.r.correct);
        if (hit) return { ...hit.r, given: hit.h };
        return { correct: false, expected: atom.es, given: heard[0] ?? '', note: null };
      },
      reveal() { ctx.speech.speak(atom.es); },
    };
  },
};

/** Vanaf deze score telt een zin als juist; daaronder als "bijna" tot ALMOST. */
const FULL = 1;
const ALMOST = 0.8;

export const speakSentence = {
  id: 'speakSentence',
  label: 'Zeg het na',

  // Wat deze vorm meteen uitspreekt: de les laat het een vraag vooraf al maken.
  speaks: item => item.atom.es,

  supports(item, env) {
    const a = item.atom;
    return usable(env) && (a.kind === 'dialogue' || a.kind === 'sentence')
      && typeof a.es === 'string' && !a.es.includes('___') && a.es.split(/\s+/).length <= 14;
  },

  render(item, root, ctx) {
    const { atom } = item;
    let heard = [];
    root.append(
      el('p', { class: 'q-instruction' }, 'Luister en zeg de zin na'),
      el('div', { class: 'q-prompt q-prompt--sentence' },
        el('span', { lang: 'es' }, atom.es),
        el('button', { class: 'speaker', type: 'button', 'aria-label': 'Speel af', onclick: () => ctx.speech.tap(atom.es) }, playIcon())),
    );
    if (atom.nl) root.append(el('p', { class: 'q-hint' }, atom.nl));
    ctx.speech.autoplay(atom.es);
    const mic = micPanel(ctx, h => { heard = h; ctx.ready(true); });
    root.append(mic.node);

    return {
      focus() {},
      check() {
        mic.stop();
        const best = heard.map(h => ({ h, score: sentenceScore(atom.es, h) })).sort((x, y) => y.score - x.score)[0];
        if (!best) return { correct: false, expected: atom.es, given: '', note: null };
        if (best.score >= FULL) return { correct: true, expected: atom.es, given: best.h, note: null };
        // Een lange zin mag een paar foute woorden hebben (zie speakScore.forgivable).
        const total = spokenWords(atom.es).length;
        if (best.score >= ALMOST || forgivable(Math.round((1 - best.score) * total), total)) {
          return { correct: true, almost: true, expected: atom.es, given: best.h,
            note: `¡Casi! Ik hoorde: „${best.h}”` };
        }
        return { correct: false, expected: atom.es, given: best.h, note: `Ik hoorde: „${best.h}”` };
      },
      reveal() {},
    };
  },
};
