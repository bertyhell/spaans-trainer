/* Woorden koppelen als vraag in een les: één bord van vijf paren (tien
 * woorden), zonder aanvulling. Het getrokken woord staat er altijd tussen,
 * de andere vier komen uit hetzelfde thema. De volledige koppelronde
 * (js/matchRound.js) start wanneer "Woorden koppelen" de enige aangevinkte
 * soort is.
 *
 * Elk paar krijgt zijn eigen uitslag (perAtom), zoals in de volledige ronde:
 * in één keer juist gekoppeld klimt een doos, een paar waar eerst een fout op
 * viel gaat terug. */

import { el, matchGridKeys } from '../dom.js';
import { shuffle } from '../random.js';
import { MatchRound, clash } from '../matchRound.js';
import { siblings } from '../data.js';
import * as storage from '../storage.js';
import * as audio from '../audio.js';

export const PAIRS = 5;

const isWord = a => a.kind === 'vocab' && typeof a.es === 'string' && a.nl?.length > 0;

/* supports() loopt over elk item van de selectie: de broers één keer opzoeken. */
const cache = new Map();
function partners(atom) {
  if (!cache.has(atom.id)) cache.set(atom.id, siblings(atom).filter(isWord));
  return cache.get(atom.id);
}

/** Het getrokken woord plus tot vier andere die er niet mee te verwarren zijn. */
function board(atom) {
  const chosen = [atom];
  for (const a of shuffle(partners(atom))) {
    if (chosen.length >= PAIRS) break;
    if (!chosen.some(b => clash(a, b))) chosen.push(a);
  }
  return chosen;
}

export default {
  id: 'matchStep',
  label: 'Woorden koppelen',

  // Koppelen is herkennen: het telt, zoals de volledige ronde, voor es→nl.
  supports(item) {
    return isWord(item.atom) && item.direction === 'es2nl' && partners(item.atom).length >= PAIRS - 1;
  },

  render(item, root, ctx) {
    const atoms = board(item.atom);
    const round = new MatchRound({ atoms, target: atoms.length, visible: atoms.length, record: false });
    const cols = round.columns();
    const langOf = side => ((side === 'left') === round.dutchLeft ? 'nl' : 'es');
    let pick = { left: null, right: null };

    const cellButton = (side, cell) => el('button', {
      class: 'match-cell', type: 'button', lang: langOf(side), dataset: { id: cell.id },
      onclick: e => tap(side, cell.id, e.currentTarget),
    }, cell.text);
    const left = el('div', { class: 'match-col' }, cols.left.map(c => cellButton('left', c)));
    const right = el('div', { class: 'match-col' }, cols.right.map(c => cellButton('right', c)));

    const grid = el('div', { class: 'match-grid' }, left, right);
    matchGridKeys(grid);
    root.append(
      el('p', { class: 'q-instruction' }, 'Koppel het Spaanse woord aan de Nederlandse vertaling.'),
      grid,
    );

    function tap(side, id, node) {
      if (round.finished) return;
      audio.tap();
      // Nog eens op het gekozen woord tikken maakt de keuze ongedaan.
      if (pick[side]?.node === node) {
        node.classList.remove('is-selected');
        pick[side] = null;
        return;
      }
      (side === 'left' ? left : right).querySelectorAll('.match-cell').forEach(b => b.classList.remove('is-selected'));
      node.classList.add('is-selected');
      pick[side] = { id, node };
      if (!pick.left || !pick.right) return;

      const l = pick.left, r = pick.right;
      pick = { left: null, right: null };
      const res = round.tryMatch(l.id, r.id);
      if (res.ok) {
        audio.chime(round.matched - 1);
        [l.node, r.node].forEach(n => { n.classList.add('is-correct'); n.classList.remove('is-selected'); n.disabled = true; });
        // Het laatste paar: even groen laten staan, dan pas nakijken.
        if (round.finished) setTimeout(() => { ctx.ready(true); ctx.submit(); }, 700);
        return;
      }
      audio.incorrect();
      // Een fout paar is een verward paar: komt later terug als "welk is welk?".
      storage.recordConfusion(l.id, r.id);
      [l.node, r.node].forEach(n => n.classList.add('is-wrong'));
      setTimeout(() => [l.node, r.node].forEach(n => {
        n.classList.remove('is-wrong');
        if (pick.left?.node !== n && pick.right?.node !== n) n.classList.remove('is-selected');
      }), 480);
    }

    return {
      focus() { left.querySelector('.match-cell')?.focus({ preventScroll: true }); },
      check() {
        const missed = atoms.filter(a => round.missedOnce.has(a.id));
        const pair = a => `${a.es} = ${a.nl[0]}`;
        return {
          correct: missed.length === 0,
          // De uitleg gaat over een woord dat misliep, het getrokken woord eerst.
          about: missed.includes(item.atom) ? item.atom : missed[0] ?? item.atom,
          expected: (missed.length ? missed : atoms).map(pair).join(' · '),
          note: missed.length
            ? `${missed.length} van de ${atoms.length} paren niet in één keer juist.`
            : null,
          perAtom: atoms.map(a => ({
            atomId: a.id, correct: !round.missedOnce.has(a.id), expected: pair(a), given: null, note: null,
          })),
        };
      },
      reveal() {
        root.querySelectorAll('.match-cell').forEach(b => {
          b.disabled = true;
          b.classList.toggle('is-missed', round.missedOnce.has(b.dataset.id));
        });
      },
    };
  },
};
