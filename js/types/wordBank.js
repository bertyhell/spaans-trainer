/* Bouw de zin met woordtegels — de klassieke Duolingo-beweging.
 * Tikken voegt een woord toe, nogmaals tikken haalt het weer weg. Slepen kan
 * ook: een tegel naar een plek in de zin, binnen de zin verschuiven, of terug
 * naar de woordbank.
 *
 * De tegels verraden de volgorde niet: geen hoofdletter op het eerste woord,
 * geen punt of vraagteken aan het laatste. En wie de zin al wat kent (doos 3
 * en hoger), krijgt er een of twee lokwoorden bij: een andere persoon van het
 * werkwoord, of het verkeerde lidwoord. */

import { el, shuffle, sample, speakerButton } from '../dom.js';
import { checkAnswer, isKnownWord } from '../check.js';
import { allAtoms, conjugationFamily, conjugationsOfForm } from '../data.js';
import * as storage from '../storage.js';
import * as audio from '../audio.js';
import { players, cantListen } from '../listenUi.js';

/** Losse woorden. */
export const tokenize = s => s.trim().split(/\s+/).filter(Boolean);

/** Een tegel zonder leestekens aan de randen: "¿Dónde" → "Dónde", "tal?" → "tal". */
export const bare = w => w.replace(/^[¿¡"«(]+|[.,;:!?"»)…]+$/g, '');

/* Woorden die ergens midden in een zin met een kleine letter staan. Wat daar
 * niet bij zit en met een hoofdletter begint, is een naam ("María", "Madrid"). */
let lowerWords = null;
function lowercaseWords() {
  if (!lowerWords) {
    lowerWords = new Set();
    for (const a of allAtoms()) {
      if (a.kind !== 'sentence' && a.kind !== 'dialogue') continue;
      for (const w of tokenize(a.es).slice(1).map(bare)) if (/^\p{Ll}/u.test(w)) lowerWords.add(w);
    }
  }
  return lowerWords;
}

/** Het eerste woord in kleine letters, tenzij het een naam is. */
const uncap = w => {
  const low = w.charAt(0).toLowerCase() + w.slice(1);
  return low !== w && (lowercaseWords().has(low) || isKnownWord(low)) ? low : w;
};

const ARTICLE_SWAP = { el: 'la', la: 'el', los: 'las', las: 'los', un: 'una', una: 'un' };

/** Lokwoorden die er net naast zitten. Nooit een woord dat al in de zin staat. */
function decoys(words, n) {
  const inSentence = new Set(words.map(w => w.toLowerCase()));
  const out = new Set();
  for (const w of shuffle(words)) {
    const low = w.toLowerCase();
    // Een vervoegde vorm: een andere persoon in dezelfde tijd.
    const conj = conjugationsOfForm(low)[0];
    if (conj) {
      const other = sample(conjugationFamily(conj).map(a => a.form)
        .filter(f => !f.includes(' ') && !inSentence.has(f.toLowerCase())), 1)[0];
      if (other) out.add(other);
    }
    if (ARTICLE_SWAP[low] && !inSentence.has(ARTICLE_SWAP[low])) out.add(ARTICLE_SWAP[low]);
    if (out.size >= n) break;
  }
  return [...out].slice(0, n);
}

const fitsBank = a => { const n = tokenize(a.es).length; return n >= 3 && n <= 9; };   // korter is triviaal, langer past niet op een gsm

export default {
  id: 'wordBank',
  label: 'Zin bouwen',

  supports(item) {
    const a = item.atom;
    return (a.kind === 'sentence' || a.kind === 'lyric') && fitsBank(a);
  },

  render: (item, root, ctx) => renderBank(item, root, ctx, { listen: false }),
};

/* Luister en bouw: de makkelijke luisteroefening. Je hoort de zin en kiest
 * de woorden; de moeilijke variant (alles zelf typen) is het dictee. */
export const listenBuild = {
  id: 'listenBuild',
  label: 'Luister en bouw',

  // Wat deze vorm meteen uitspreekt: de les laat het een vraag vooraf al maken.
  speaks: item => item.atom.es,

  supports(item, { speech }) {
    const a = item.atom;
    return (a.kind === 'sentence' || a.kind === 'dialogue') && fitsBank(a) && speech.available();
  },

  render: (item, root, ctx) => renderBank(item, root, ctx, { listen: true }),
};

function renderBank(item, root, ctx, { listen }) {
    const { atom } = item;
    const words = tokenize(atom.es).map(bare).filter(Boolean);
    words[0] = uncap(words[0]);
    const extra = storage.getProgress(item.key).box >= 3 ? decoys(words, words.length > 5 ? 2 : 1) : [];
    const chosen = [];

    root.append(...(listen ? [
      el('p', { class: 'q-instruction' }, 'Luister en tik de woorden die je hoort'),
      players(atom.es, ctx.speech),
    ] : [
      el('p', { class: 'q-instruction' }, 'Bouw de Spaanse zin'),
      el('div', { class: 'q-prompt q-prompt--sentence' },
        el('span', { class: 'q-word' }, atom.nl)),
    ]));
    if (extra.length) {
      root.append(el('p', { class: 'q-hint' },
        extra.length === 1 ? 'Eén tegel is te veel.' : `${extra.length} tegels zijn te veel.`));
    }

    const answerRow = el('div', { class: 'wordbank-answer', role: 'group', 'aria-label': 'Jouw zin' });
    const bankRow = el('div', { class: 'wordbank-bank', role: 'group', 'aria-label': 'Woorden' });
    root.append(answerRow, bankRow);
    if (listen) root.append(cantListen(ctx));

    // Tegels krijgen een vaste index, zodat dezelfde woordvorm twee keer kan
    // voorkomen zonder dat de verkeerde tegel terugspringt.
    const tiles = shuffle([...words, ...extra].map((w, i) => ({ w, i })));

    /** Tekent opnieuw en zet de focus terug waar je was: anders begint een
     *  toetsenbordgebruiker na elke tik weer vooraan. */
    function redraw(focusRow = null, focusAt = 0) {
      answerRow.replaceChildren(...chosen.map((t, i) =>
        el('button', {
          class: 'tile tile--placed', type: 'button', lang: 'es', 'data-i': t.i,
          onclick: () => {
            chosen.splice(chosen.indexOf(t), 1);
            audio.tap();
            redraw(answerRow, i);
          },
        }, t.w)));

      bankRow.replaceChildren(...tiles.map((t, i) => {
        const used = chosen.includes(t);
        return el('button', {
          class: `tile${used ? ' is-used' : ''}`, type: 'button', lang: 'es', 'data-i': t.i,
          disabled: used,
          onclick: () => { chosen.push(t); audio.tap(); redraw(bankRow, i); },
        }, t.w);
      }));

      if (focusRow) {
        const live = [...focusRow.children].filter(b => !b.disabled);
        const target = live.find(b => [...focusRow.children].indexOf(b) >= focusAt) ?? live.at(-1)
          ?? (focusRow === answerRow ? bankRow : answerRow).querySelector('.tile:not(:disabled)');
        target?.focus();
      }

      ctx.ready(chosen.length > 0);
    }
    redraw();

    // Reserveer vooraf genoeg hoogte voor de volledige zin, zodat de woordbank
    // niet verspringt wanneer het antwoord naar een nieuwe regel overloopt.
    // Meet zowel de juiste als de geschudde volgorde en neem de hoogste.
    function reserveHeight() {
      if (!answerRow.isConnected) { window.removeEventListener('resize', reserveHeight); return; }
      const saved = [...answerRow.children];
      answerRow.style.minHeight = '';
      let max = 0;
      for (const order of [words.map((w, i) => ({ w, i })), tiles]) {
        answerRow.replaceChildren(...order.map(t =>
          el('button', { class: 'tile tile--placed', type: 'button', tabindex: -1, style: 'visibility:hidden' }, t.w)));
        max = Math.max(max, answerRow.getBoundingClientRect().height);
      }
      answerRow.replaceChildren(...saved);
      answerRow.style.minHeight = `${Math.ceil(max)}px`;
    }
    requestAnimationFrame(reserveHeight);
    window.addEventListener('resize', reserveHeight);

    // Pijltjes: links/rechts binnen een rij, boven/onder tussen jouw zin en de
    // woordbank. Enter op een tegel legt hem (of haalt hem weg).
    let locked = false;
    function onKey(e) {
      if (!answerRow.isConnected) { document.removeEventListener('keydown', onKey); return; }
      if (locked || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const live = row => [...row.querySelectorAll('.tile:not(:disabled)')];
      const active = document.activeElement;
      const row = [answerRow, bankRow].find(r => r.contains(active) && active.matches('.tile'));
      if (e.key === 'Enter' && row) { e.preventDefault(); active.click(); return; }
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      if (!row) { (live(bankRow)[0] ?? live(answerRow)[0])?.focus(); return; }
      const here = live(row);
      const at = here.indexOf(active);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const step = e.key === 'ArrowRight' ? 1 : -1;
        here[(at + step + here.length) % here.length]?.focus();
        return;
      }
      const other = live(e.key === 'ArrowUp' ? answerRow : bankRow);
      if (other === here || !other.length || (e.key === 'ArrowUp') === (row === answerRow)) return;
      other[Math.min(at, other.length - 1)].focus();
    }
    document.addEventListener('keydown', onKey);

    /* Slepen. Pas na een paar pixels beweging: een gewone tik blijft een tik.
     * Tijdens het slepen hangt er een kopie onder je vinger en toont een
     * gestreepte plek in jouw zin waar de tegel terechtkomt. Loslaten boven de
     * woordbank haalt een gelegde tegel weer weg. */
    const DRAG_START = 6;
    let drag = null;
    let swallowClick = false;
    const tileOf = node => tiles.find(t => String(t.i) === node.dataset.i);

    function onDown(e) {
      if (locked || drag || e.button > 0) return;
      const node = e.target.closest('.tile');
      if (!node || node.disabled || !node.dataset.i) return;
      drag = { node, t: tileOf(node), id: e.pointerId, x: e.clientX, y: e.clientY, live: false };
    }

    function begin() {
      const r = drag.node.getBoundingClientRect();
      drag.live = true;
      drag.dx = drag.x - r.left;
      drag.dy = drag.y - r.top;
      drag.ghost = drag.node.cloneNode(true);
      drag.ghost.classList.add('tile--ghost');
      drag.ghost.removeAttribute('data-i');
      drag.ghost.style.width = `${r.width}px`;
      document.body.append(drag.ghost);
      drag.gap = el('span', { class: 'tile-gap', 'aria-hidden': 'true', style: `width:${r.width}px;height:${r.height}px` });
      // Verbergen in plaats van weghalen: de aanraking blijft bij haar element.
      if (answerRow.contains(drag.node)) {
        answerRow.insertBefore(drag.gap, drag.node);
        drag.node.hidden = true;
      } else {
        drag.node.classList.add('is-used');
      }
      root.classList.add('is-dragging');
    }

    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!answerRow.isConnected) { abort(); return; }
      if (!drag.live) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_START) return;
        begin();
      }
      e.preventDefault();
      drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px)`;
      // Alles boven de woordbank is jouw zin.
      if (e.clientY >= bankRow.getBoundingClientRect().top - 4) { drag.gap.remove(); return; }
      const placed = [...answerRow.querySelectorAll('.tile')].filter(n => !n.hidden);
      let before = null;
      for (const n of placed) {
        const r = n.getBoundingClientRect();
        // Een regel hoger, of op dezelfde regel links van het midden: ervoor.
        if (e.clientY < r.top || (e.clientY <= r.bottom && e.clientX < r.left + r.width / 2)) { before = n; break; }
      }
      if (before) { if (drag.gap.nextElementSibling !== before) answerRow.insertBefore(drag.gap, before); }
      else if (answerRow.lastElementChild !== drag.gap) answerRow.append(drag.gap);
    }

    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.live) return;   // een tik: de klik doet de rest
      swallowClick = true;
      setTimeout(() => { swallowClick = false; }, 0);
      d.ghost.remove();
      root.classList.remove('is-dragging');
      const from = chosen.indexOf(d.t);
      if (from >= 0) chosen.splice(from, 1);
      if (d.gap.isConnected) {
        const kids = [...answerRow.children];
        const at = kids.slice(0, kids.indexOf(d.gap)).filter(n => n !== d.node && n.matches('.tile')).length;
        chosen.splice(at, 0, d.t);
      }
      audio.tap();
      redraw();
    }

    function abort() {
      const d = drag;
      drag = null;
      if (!d?.live) return;
      d.ghost.remove();
      root.classList.remove('is-dragging');
      if (answerRow.isConnected) redraw();
    }

    answerRow.addEventListener('pointerdown', onDown);
    bankRow.addEventListener('pointerdown', onDown);
    const onCancel = e => { if (drag && e.pointerId === drag.id) abort(); };
    function cleanup() {
      if (answerRow.isConnected) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('pointerdown', cleanup, true);
    }
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    // Opruimen zodra deze vraag weg is (zoals onKey hierboven).
    window.addEventListener('pointerdown', cleanup, true);
    // Na het slepen komt er soms nog een klik: die mag geen tegel verleggen.
    root.addEventListener('click', e => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, true);

    const built = () => chosen.map(t => t.w).join(' ');

    return {
      focus() { bankRow.querySelector('.tile:not(.is-used)')?.focus(); },
      check() {
        // Dezelfde controle als bij intypen: ¿ ¡ en komma's tellen niet mee.
        // Een typefout kan hier niet, de tegels liggen vast. esAlt: andere
        // woordvolgordes die ook goed zijn ("Desayuno con mi familia a las siete.").
        const r = checkAnswer(built(), [atom.es, ...(atom.esAlt ?? [])], { rejectNear: [built()] });
        const used = chosen.filter(t => extra.includes(t.w) && !words.includes(t.w)).map(t => t.w);
        const note = !r.correct && used.length ? `${used.join(', ')} hoorde${used.length > 1 ? 'n' : ''} er niet bij.` : r.note;
        return { ...r, note, given: built(), translation: listen ? atom.nl ?? null : null };
      },
      reveal({ correct }) {
        locked = true;
        answerRow.classList.add(correct ? 'is-correct' : 'is-wrong');
        [...answerRow.children, ...bankRow.children].forEach(b => { b.disabled = true; });
        const sb = speakerButton(atom.es, ctx.speech);
        if (sb) answerRow.after(el('div', { class: 'wordbank-play' }, sb));
      },
    };
}
