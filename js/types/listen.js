/* Luisteroefeningen via de spraaksynthese van de browser.
 * Zonder Spaanse stem meldt supports() false en verdwijnen deze vormen
 * stilletjes uit de lessen. */

import { el, shuffle, sample, accentBar, optionList } from '../dom.js';
import { siblings } from '../data.js';
import { checkAnswer } from '../check.js';
import { hintLadder } from '../hintLadder.js';
import { players, cantListen } from '../listenUi.js';

const ACCENT_KEYS = ['á', 'é', 'í', 'ó', 'ú', 'ñ'];


export const listenType = {
  id: 'listenType',
  label: 'Luister en typ',

  // Wat deze vorm meteen uitspreekt: de les laat het een vraag vooraf al maken.
  speaks: item => item.atom.es,

  supports(item, { speech }) {
    // Een woord herkennen dat je hoort is de es→nl-kant, niet zelf produceren.
    return item.atom.kind === 'vocab' && item.direction === 'es2nl' && speech.available();
  },

  render(item, root, ctx) {
    const { atom } = item;

    root.append(
      el('p', { class: 'q-instruction' }, 'Wat hoor je? Typ het in het Spaans.'),
      players(atom.es, ctx.speech),
    );

    const input = el('input', {
      class: 'answer-input', type: 'text', lang: 'es',
      autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
      placeholder: 'en español…', 'aria-label': 'Wat je hoort',
      oninput: () => ctx.ready(input.value.trim().length > 0),
      onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } },
    });
    root.append(input);

    root.append(accentBar(input, () => ctx.ready(true), ACCENT_KEYS));
    const hint = hintLadder(atom.es);
    root.append(hint.node, cantListen(ctx));

    return {
      focus() { input.focus(); },
      check() {
        const r = checkAnswer(input.value, [atom.es]);
        return hint.apply({ ...r, given: input.value });
      },
      reveal({ correct, almost, close }) {
        input.disabled = true;
        hint.disable();
        input.classList.add(almost || close ? 'is-almost' : correct ? 'is-correct' : 'is-wrong');
      },
    };
  },
};

export const listenChoose = {
  id: 'listenChoose',
  label: 'Luister en kies',

  // Wat deze vorm meteen uitspreekt: de les laat het een vraag vooraf al maken.
  speaks: item => item.atom.es,

  supports(item, { speech }) {
    return item.atom.kind === 'vocab' && item.direction === 'es2nl'
      && speech.available()
      && siblings(item.atom).length >= 3;
  },

  render(item, root, ctx) {
    const { atom } = item;
    const correct = atom.nl[0];
    const options = shuffle([...new Set([correct, ...sample(siblings(atom), 3).map(a => a.nl[0])])]);

    root.append(
      el('p', { class: 'q-instruction' }, 'Wat betekent wat je hoort?'),
      players(atom.es, ctx.speech),
    );

    const opts = optionList(options, { onChoose: () => ctx.ready(true) });
    root.append(opts.list, cantListen(ctx));

    return {
      focus: opts.focus,
      check: () => ({
        correct: atom.nl.includes(opts.chosen()),
        expected: `${atom.es} — ${correct}`, note: null, given: opts.chosen(),
      }),
      reveal() { opts.reveal(correct); },
    };
  },
};
