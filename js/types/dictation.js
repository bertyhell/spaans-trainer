/* Dictee: je hoort een zin uit de cursus en schrijft hem op. Luisteren,
 * spellen en woordgrenzen horen in één beweging. Alleen met een Spaanse stem.
 *
 * Bij een fout zie je welke woorden niet klopten, niet enkel "fout": een
 * zin van acht woorden met één vergeten accent moet je niet helemaal opnieuw
 * hoeven te vergelijken. */

import { el, accentBar } from '../dom.js';
import { checkAnswer, normalize, stripAccents } from '../check.js';
import { players, cantListen } from '../listenUi.js';

const words = s => normalize(s).split(' ').filter(Boolean);
const MIN_WORDS = 3;
const MAX_WORDS = 10;

/** Langste gemeenschappelijke deelrij van woorden; wat buiten valt is fout of vergeten. */
export function wordDiff(given, expected) {
  const a = words(given);
  const b = words(expected);
  const same = (x, y) => stripAccents(x) === stripAccents(y);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      L[i][j] = same(a[i], b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const missed = [];
  const accents = [];
  let i = 0;
  let j = 0;
  while (j < b.length) {
    if (i < a.length && same(a[i], b[j])) {
      if (a[i] !== b[j]) accents.push(b[j]);
      i++; j++;
    } else if (i < a.length && L[i + 1][j] >= L[i][j + 1]) i++;
    else { missed.push(b[j]); j++; }
  }
  return { missed, accents };
}

/**
 * Per getypt woord of het klopt, zodat je fout in één oogopslag ziet.
 * Dezelfde uitlijning als wordDiff, maar op wat je echt typte (met hoofdletters
 * en leestekens), zodat de gekleurde zin er net zo uitziet als je hem schreef.
 * @returns {{text: string, state: 'ok'|'accent'|'wrong'|null}[]} null: enkel leestekens
 */
export function markWords(given, expected) {
  const typed = String(given ?? '').trim().split(/\s+/).filter(Boolean)
    .map(text => ({ text, key: normalize(text).replace(/[."'«»()—–-]/g, '').trim() }));
  const real = typed.filter(t => t.key);
  const b = words(expected).map(w => w.replace(/[."'«»()—–-]/g, ''));
  const same = (x, y) => stripAccents(x) === stripAccents(y);
  const L = Array.from({ length: real.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = real.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      L[i][j] = same(real[i].key, b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const state = new Map();
  let i = 0;
  let j = 0;
  while (i < real.length) {
    if (j < b.length && same(real[i].key, b[j])) {
      state.set(real[i], real[i].key === b[j] ? 'ok' : 'accent');
      i++; j++;
    } else if (j >= b.length || L[i + 1][j] >= L[i][j + 1]) { state.set(real[i], 'wrong'); i++; }
    else j++;
  }
  return typed.map(t => ({ text: t.text, state: state.get(t) ?? null }));
}

function noteFor(given, expected) {
  const { missed, accents } = wordDiff(given, expected);
  const parts = [];
  if (missed.length) parts.push(`Fout of vergeten: ${missed.join(', ')}`);
  if (accents.length) parts.push(`Let op het accent: ${accents.join(', ')}`);
  return parts.length ? `${parts.join('. ')}.` : null;
}

export default {
  id: 'dictation',
  label: 'Dictee',

  // Wat deze vorm meteen uitspreekt: de les laat het een vraag vooraf al maken.
  speaks: item => item.atom.es,

  supports(item, { speech }) {
    const a = item.atom;
    if (a.kind !== 'sentence' && a.kind !== 'dialogue') return false;
    if (!speech.available()) return false;
    const n = words(a.es).length;
    return n >= MIN_WORDS && n <= MAX_WORDS;
  },

  render(item, root, ctx) {
    const { atom } = item;
    root.append(
      el('p', { class: 'q-instruction' }, 'Dictee: schrijf de hele zin op die je hoort'),
      players(atom.es, ctx.speech),
    );

    const input = el('textarea', {
      class: 'answer-input answer-input--long', lang: 'es', rows: 2,
      autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
      placeholder: 'en español…', 'aria-label': 'Wat je hoort',
      oninput: () => ctx.ready(input.value.trim().length > 0),
      onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } },
    });
    root.append(input, accentBar(input, () => ctx.ready(input.value.trim().length > 0)), cantListen(ctx));

    return {
      focus() { input.focus(); },
      check() {
        const r = checkAnswer(input.value, [atom.es]);
        const note = r.correct && !r.almost ? null : noteFor(input.value, atom.es) ?? r.note;
        return { ...r, note, given: input.value, translation: atom.nl ?? null };
      },
      reveal({ correct, almost }) {
        input.disabled = true;
        // Wat je schreef, woord per woord gekleurd: groen juist, rood fout,
        // geel enkel het accent. Wat je vergat, staat in de uitslag eronder.
        const marked = el('p', {
          class: `answer-input answer-input--long dictation-marked ${almost ? 'is-almost' : correct ? 'is-correct' : 'is-wrong'}`,
          lang: 'es', 'aria-label': 'Wat je schreef, met de fouten aangeduid',
        });
        markWords(input.value, atom.es).forEach(({ text, state }, k) => {
          if (k) marked.append(' ');
          marked.append(state ? el('span', { class: `dict-word dict-word--${state}` }, text) : text);
        });
        input.hidden = true;
        input.after(marked);
      },
    };
  },
};
