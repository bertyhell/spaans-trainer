/* Eén flashcard als vraag in een les: omdraaien en zelf zeggen of je het wist.
 *
 * Net als in de kaartenronde (js/flashcards.js) verschuift je eigen oordeel
 * geen Leitner-doos: de uitslag heet selfGraded en de les telt ze enkel als
 * gedaan. "Nog niet" brengt het woord later in de les terug in een vorm die
 * wél nakijkt. De volledige kaartenronde start wanneer "Flashcards" de enige
 * aangevinkte soort is. */

import { el } from '../dom.js';
import { flashcardNode, setFlipped } from '../flashcardView.js';

export default {
  id: 'flashStep',
  label: 'Flashcard',

  supports(item) {
    return item.atom.kind === 'vocab' && (item.direction === 'nl2es' || item.direction === 'es2nl');
  },

  render(item, root, ctx) {
    const { atom } = item;
    const node = flashcardNode({ atom, direction: item.direction }, ctx.speech);
    let flipped = false;
    let known = null;

    const hint = el('p', { class: 'q-hint' }, 'Tik op de kaart om ze om te draaien.');
    const flipBtn = el('button', { class: 'btn btn--ghost', type: 'button', onclick: () => flip() }, 'Omdraaien');
    const result = () => ({
      correct: known === true,
      selfGraded: true,
      expected: `${atom.es} = ${atom.nl.join(', ')}`,
      note: null,
    });
    const mark = () => {
      knew.classList.toggle('is-chosen', known === true);
      again.classList.toggle('is-chosen', known === false);
    };
    // Ook na het kiezen mag je nog van gedacht veranderen.
    const choose = k => {
      if (known === k) return;
      const first = known === null;
      known = k;
      if (first) { ctx.ready(true); ctx.submit(); return; }
      mark();
      ctx.regrade?.(result());
    };
    const again = el('button', { class: 'btn btn--ghost', type: 'button', onclick: () => choose(false) }, '✗ Nog niet');
    const knew = el('button', { class: 'btn btn--primary', type: 'button', onclick: () => choose(true) }, '✓ Gekend');
    const grade = el('div', { class: 'action-row', hidden: true }, again, knew);

    function flip() {
      if (known !== null) return;
      flipped = !flipped;
      setFlipped(node, flipped);
      if (!grade.hidden) return;
      hint.textContent = 'Wist je het?';
      flipBtn.hidden = true;
      grade.hidden = false;
      knew.focus({ preventScroll: true });
      // Het Spaanse antwoord hoor je meteen: zo oefen je ook de uitspraak.
      if (item.direction === 'nl2es') ctx.speech.speak(atom.es);
    }
    node.addEventListener('click', e => { if (!e.target.closest('.speaker')) flip(); });

    root.append(el('div', { class: 'flash-step' },
      el('p', { class: 'q-instruction' }, 'Ken je dit woord?'), hint, node, flipBtn, grade));

    return {
      focus() { flipBtn.focus({ preventScroll: true }); },
      check: result,
      reveal() {
        hint.textContent = 'Van gedacht veranderd? Kies opnieuw.';
        mark();
      },
    };
  },
};
