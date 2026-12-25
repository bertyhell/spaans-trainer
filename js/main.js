/* Opstart en schermbeheer. Houdt de DOM-bedrading op één plek, zodat de
 * modules eronder puur over oefenlogica gaan. */

import * as data from './data.js';
import * as storage from './storage.js';
import * as scheduler from './scheduler.js';
import * as speech from './speech.js';
import * as audio from './audio.js';
import { el, clear, speakerButton, FLAGS, matchGridKeys, PLAY_SVG } from './dom.js';
import { Session, itemsForThemes, itemsForMistakes, itemsForReview, REVIEW_MIN } from './session.js';
import { supportedFor, supportsAny, LISTEN_TYPES, NUMBERS_ENV, KINDS, typesForKinds } from './types/index.js';
import { MatchRound } from './matchRound.js';
import * as flashcards from './flashcards.js';
import { flashcardNode, faceText, setFlipped } from './flashcardView.js';
import { VERSION } from './version.js';
import * as hints from './hints.js';
import * as recognition from './recognition.js';
import { renderIntro } from './intro.js';
import { pauseSpeaking, speakingPaused, SPEAK_PAUSE_MINUTES } from './listenPause.js';
import { hideGloss } from './gloss.js';
import * as voice from './voice/index.js';
import { sayText, stopListening } from './types/repeat.js';
import * as books from './books.js';
import * as bookReader from './bookReader.js';

const $ = sel => document.querySelector(sel);
const env = { speech };
// Om één oefenvorm na te kijken: ?type=spotError kiest die vorm waar ze past.
const forcedType = new URLSearchParams(location.search).get('type');
if (forcedType) env.forceType = forcedType;

const selected = new Set();
let session = null;
let instance = null;      // de actieve oefenvorm
let activeType = null;
let answered = false;
let match = null;
let matchPick = { left: null, right: null };
let lastMode = 'lesson';   // bepaalt wat 'Nog een les' opnieuw start
let lastLesson = null;     // { themes, mistakes, review, speak, listen, numbers, kinds } van de laatste les
let lastRound = [];        // de onderdelen van de laatste koppel- of kaartenronde
let lastRowId = null;      // vakje van het laatst aangeraakte onderdeel op het startscherm
let homeTab = 'screen-start';   // het tabblad waar een les, ronde of het boek naar terugkeert
const tabScroll = {};           // scrollpositie per tabblad

/* ------------------------------------------------------------------ */
/* Schermen                                                            */
/* ------------------------------------------------------------------ */

/* De drie tabbladen onderaan. Ze staan alle drie op het hoogste niveau:
 * wisselen voegt niets toe aan de geschiedenis. */
const TABS = ['screen-start', 'screen-practice', 'screen-books'];
const isTab = id => TABS.includes(id);

function show(id) {
  const from = document.querySelector('.screen.is-active')?.id;
  if (isTab(from)) tabScroll[from] = window.scrollY;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('is-active', s.id === id));
  const tab = isTab(id);
  document.body.classList.toggle('on-tab', tab);
  if (tab) {
    homeTab = id;
    for (const b of document.querySelectorAll('.tab')) {
      if (b.dataset.screen === id) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
  }
  // Terug van een les op Lessen: naar het onderdeel waar je gebleven was.
  // Anders waar je op dat tabblad was.
  const row = id === 'screen-start' && !isTab(from) && lastRowId && document.getElementById(lastRowId);
  if (row) row.closest('.row').scrollIntoView({ block: 'center' });
  else window.scrollTo(0, tab ? tabScroll[id] ?? 0 : 0);
  // Eén history-item buiten de tabbladen, zodat 'terug' eerst naar het
  // tabblad gaat in plaats van de app/browser te sluiten.
  const inApp = history.state?.inApp;
  if (!tab && !inApp) history.pushState({ inApp: true }, '');
  else if (tab && inApp) history.back();
}

/** Terug naar het tabblad waar je vandaan kwam. */
const showHome = () => show(homeTab);

/** Een ander tabblad: eerst bijwerken, dan tonen. */
function openTab(id) {
  if (id === 'screen-practice') renderPractice();
  if (id === 'screen-books') renderBooks();
  show(id);
}

// Terugknop: gedraag je als de sluitknop van het actieve scherm.
const BACK_BUTTONS = {
  'screen-lesson': '#btn-quit',
  'screen-match': '#btn-quit-match',
  'screen-flash': '#btn-quit-flash',
  'screen-result': '#btn-home',
  'screen-settings': '#btn-settings-close',
  'screen-reports': '#btn-reports-close',
  'screen-mistakes': '#btn-mistakes-close',
  'screen-reader': '#btn-reader-close',
};
// Zelf scrollen: de browser zou bij history.back() de oude positie terugzetten.
history.scrollRestoration = 'manual';
window.addEventListener('popstate', () => {
  const active = document.querySelector('.screen.is-active')?.id;
  if (!active || isTab(active)) return;
  $(BACK_BUTTONS[active])?.click();
  // Nog niet op een tabblad (bv. terug naar instellingen): item herstellen.
  const now = document.querySelector('.screen.is-active')?.id;
  if (!isTab(now)) history.pushState({ inApp: true }, '');
});

function toast(msg, ms = 2200, action = null) {
  const t = $('#toast');
  t.textContent = msg;
  if (action) {
    t.append(el('button', { class: 'toast-action', type: 'button', onclick: action.run }, action.label));
  }
  t.hidden = false;
  t.classList.add('is-visible');
  placeToast();
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    t.classList.remove('is-visible');
    setTimeout(() => { t.hidden = true; }, 250);
  }, ms);
}

/* Het schermtoetsenbord van een gsm verkleint enkel het zichtbare deel van
 * de pagina: een melding onderaan viel erachter. Is het toetsenbord open en
 * is er boven nog plaats, dan schuift de melding mee naar boven. */
const TOAST_GAP = 12;
function placeToast() {
  const t = $('#toast');
  const vv = window.visualViewport;
  if (t.hidden || !vv) return;
  const keyboard = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
  const room = vv.height - t.offsetHeight - 2 * TOAST_GAP;
  // Onder 100 px is het geen toetsenbord maar een adresbalk die inschuift.
  const lift = keyboard > 100 && room > 0;
  t.style.bottom = lift ? `${keyboard + TOAST_GAP}px` : '';
}
window.visualViewport?.addEventListener('resize', placeToast);
window.visualViewport?.addEventListener('scroll', placeToast);

/**
 * Een vraag in een eigen dialoogvenster, in plaats van confirm() of prompt().
 * @returns {Promise<boolean|string|null>} true (of de ingetypte tekst) bij OK,
 *          null bij annuleren.
 */
function ask({ title, text = '', input = null, ok = 'OK', cancel = 'Annuleer', danger = false }) {
  const dlg = $('#dialog');
  $('#dialog-title').textContent = title;
  $('#dialog-text').textContent = text;
  const field = $('#dialog-input');
  field.hidden = input == null;
  field.value = input ?? '';
  $('#dialog-ok').textContent = ok;
  $('#dialog-ok').classList.toggle('is-danger', danger);
  $('#dialog-cancel').textContent = cancel;
  dlg.returnValue = '';
  return new Promise(resolve => {
    dlg.addEventListener('close', () => {
      if (dlg.returnValue !== 'ok') return resolve(null);
      resolve(input == null ? true : field.value);
    }, { once: true });
    dlg.showModal();
    (input == null ? $('#dialog-ok') : field).focus();
  });
}

const lessonSize = () => Number(storage.get().settings.lessonSize) || 12;

/* Vanaf zoveel recente fouten krijg je een snelknop om ze te oefenen. */
const MISTAKE_CHIP_MIN = 3;

/** De thema's waaruit "fouten uit je selectie" put: de aangevinkte, of alles. */
const mistakeScope = () => selected.size ? [...selected] : null;

/** Hoeveel recente fouten er zijn, in deze thema's (null: alle). */
function mistakeCount(themeIds = null) {
  const only = themeIds && new Set(themeIds);
  return storage.getMistakes().filter(m => {
    const atom = data.getAtom(m.atomId);
    return atom && (!only || only.has(atom.theme));
  }).length;
}

/** De foutenknop op het resultaatscherm telt enkel fouten uit de aangevinkte onderdelen. */
function refreshMistakesChips() {
  const n = mistakeCount(mistakeScope());
  const btn = $('#btn-result-mistakes');
  btn.hidden = n < MISTAKE_CHIP_MIN;
  btn.textContent = `🔁 ${n} ${n === 1 ? 'fout' : 'fouten'} oefenen`;
}

function refreshStats() {
  $('#stat-streak').querySelector('b').textContent = storage.currentStreak();
  $('#stat-done').querySelector('b').textContent = storage.get().exercisesDone;
  refreshMistakesChips();
  if ($('#screen-practice').classList.contains('is-active')) renderPractice();
}

/* ------------------------------------------------------------------ */
/* Oefenen: welke soorten oefeningen ¡Vamos! gebruikt                */
/* ------------------------------------------------------------------ */

/** De aangevinkte soorten (KINDS). De eerste keer staat alles aan behalve
 *  spreken — tenzij de oude instelling "spreekoefeningen" aan stond. */
function enabledKinds() {
  const saved = storage.get().settings.kinds;
  if (Array.isArray(saved)) return KINDS.map(k => k.id).filter(id => saved.includes(id));
  return KINDS.map(k => k.id).filter(id => id !== 'speak' || storage.get().settings.speaking === true);
}

function setKinds(ids) {
  storage.get().settings.kinds = KINDS.map(k => k.id).filter(id => ids.includes(id));
  storage.save();
  renderPractice();
  refreshSelection();
}

/** Eén soort aangevinkt die een eigen scherm heeft: dan start dat scherm. */
function soleKind() {
  const kinds = enabledKinds();
  return kinds.length === 1 ? kinds[0] : null;
}

/* Spreken kan met de spraakherkenning van de browser (vragen in een les) of
 * met de stem op je toestel (de spreekmodus). Zonder beide: uitgegrijsd. */
const canSpeak = () => recognition.supported() || voice.supported();

/* ------------------------------------------------------------------ */
/* Tabblad Oefenen                                                     */
/* ------------------------------------------------------------------ */

/** Een grote knop: emoji, titel, uitleg, eventueel een teller, en ▶. */
function practiceRow({ emoji, title, meta, count = null, disabled = false, onclick }) {
  return el('button', { class: 'practice-row', type: 'button', disabled, onclick },
    el('span', { class: 'practice-emoji', 'aria-hidden': 'true' }, emoji),
    el('span', { class: 'row-text' },
      el('span', { class: 'row-title' }, title),
      meta ? el('span', { class: 'row-meta' }, meta) : null),
    count != null ? el('span', { class: 'practice-count' }, count) : null,
    el('span', { class: 'practice-go', 'aria-hidden': 'true', html: PLAY_SVG }));
}

/** Wat er op Lessen aangevinkt staat, in woorden. */
function selectionText() {
  const n = selected.size;
  return n ? `${n} ${n === 1 ? 'onderdeel' : 'onderdelen'} aangevinkt bij Lessen` : 'niets aangevinkt bij Lessen';
}

function renderPractice() {
  const root = $('#practice-root');
  const all = mistakeCount();
  const scoped = selected.size ? mistakeCount([...selected]) : 0;
  const seen = Object.keys(storage.get().progress).length;
  const on = enabledKinds();

  root.replaceChildren(...[
    el('h2', { class: 'section-head' }, 'Fouten'),
    el('div', { class: 'practice-list' },
      practiceRow({
        emoji: '🔁', title: 'Alle fouten oefenen',
        meta: all ? 'alles wat je onlangs fout had' : 'geen recente fouten — ¡muy bien!',
        count: all || null, disabled: !all,
        onclick: () => startMistakesLesson(),
      }),
      practiceRow({
        emoji: '🎯', title: 'Fouten uit je selectie',
        meta: !selected.size ? 'vink eerst onderdelen aan bij Lessen'
          : scoped ? `uit de ${selectionText()}` : `geen fouten in de ${selectionText()}`,
        count: scoped || null, disabled: !scoped,
        onclick: () => startMistakesLesson({ scoped: true }),
      })),
    all ? el('button', { class: 'link-btn practice-link', type: 'button', onclick: () => openRecentMistakes('screen-practice') },
      'Bekijk je fouten') : null,

    el('h2', { class: 'section-head' }, 'Herhalen'),
    el('div', { class: 'practice-list' },
      practiceRow({
        emoji: '🔀', title: 'Alles door elkaar',
        meta: seen >= REVIEW_MIN ? 'uit alles wat je al eens oefende, over de onderdelen heen'
          : 'oefen eerst nog wat lessen',
        disabled: seen < REVIEW_MIN,
        onclick: startReviewLesson,
      })),

    el('h2', { class: 'section-head' }, 'Eén soort oefening'),
    el('p', { class: 'section-info' }, selected.size
      ? `Met de ${selectionText()}.`
      : 'Uit alle onderdelen — of vink er eerst enkele aan bij Lessen.'),
    el('div', { class: 'practice-list' }, KINDS.map(kind => {
      const unable = kind.id === 'speak' && !canSpeak();
      return practiceRow({
        emoji: kind.emoji, title: kind.label,
        meta: unable ? 'kan niet in deze browser' : kind.meta,
        disabled: unable,
        onclick: () => startKind(kind.id),
      });
    })),

    el('h2', { class: 'section-head' }, 'In een ¡Vamos!-les'),
    el('p', { class: 'section-info' }, 'Welke soorten ¡Vamos! door elkaar gebruikt.'),
    el('div', { class: 'kind-chips', role: 'group', 'aria-label': 'Soorten in een ¡Vamos!-les' }, KINDS.map(kind => {
      const unable = kind.id === 'speak' && !canSpeak();
      return el('button', {
        class: 'chip', type: 'button', disabled: unable, 'aria-pressed': String(on.includes(kind.id)),
        onclick: () => setKinds(on.includes(kind.id) ? on.filter(id => id !== kind.id) : [...on, kind.id]),
      }, `${kind.emoji} ${kind.label}`);
    })),
  ].filter(Boolean));
}

/* ------------------------------------------------------------------ */
/* Tabblad Boeken                                                      */
/* ------------------------------------------------------------------ */

function renderBooks() {
  $('#book-list').replaceChildren(...books.catalog().map(book => {
    const place = books.placeIn(book.id);
    const pct = Math.round(books.progressOf(book) * 100);
    const status = !place ? `${book.chapters.length} hoofdstukken · nog niet begonnen`
      : place.finished ? 'Uitgelezen'
      : `Hoofdstuk ${place.chapter + 1} van ${book.chapters.length}`;
    return el('li', {},
      el('button', { class: 'book-card', type: 'button', onclick: () => openBook(book.id) },
        el('img', { class: 'book-cover', src: book.cover, alt: '', loading: 'lazy', width: '78', height: '116' }),
        el('span', { class: 'book-info' },
          el('span', { class: 'book-head' },
            el('span', { class: 'book-title', lang: 'es' }, book.title),
            el('span', { class: 'book-level', title: `Niveau ${book.level}` }, book.level)),
          el('span', { class: 'book-author' }, `${book.author} · ${book.year}`),
          el('span', { class: 'book-about' }, book.about),
          el('span', { class: 'book-progress' },
            place ? el('span', { class: 'book-bar', 'aria-hidden': 'true' }, el('span', { style: `width:${pct}%` })) : null,
            el('span', {}, status)))));
  }));
}

async function openBook(id) {
  show('screen-reader');
  const ok = await bookReader.open(id, { leave: closeBook });
  if (!ok && $('#screen-reader').classList.contains('is-active')) {
    toast('Het boek kon niet geladen worden — ben je offline?', 4000);
    closeBook();
  }
}

function closeBook() {
  bookReader.close();
  renderBooks();
  showHome();
}

/* ------------------------------------------------------------------ */
/* Startscherm: de boom met unidades en thema's                        */
/* ------------------------------------------------------------------ */

/* Welke groepen openstaan. 74 thema's op één scherm is onbruikbaar op een
 * telefoon, dus alles is dicht tot je een groep opent. */
const expanded = new Set();

function renderTree() {
  const root = $('#theme-tree');
  clear(root);

  for (const group of data.tree()) {
    const isOpen = expanded.has(group.id);
    const themeRows = el('div', { class: 'unit-themes', hidden: !isOpen });

    let section = null;
    for (const theme of group.themes) {
      // Thema's met een `section` krijgen een tussenkopje, bv. per tijd bij
      // de vervoegingen. Het vakje ervoor selecteert de hele sectie.
      if (theme.section && theme.section !== section) {
        section = theme.section;
        const members = group.themes.filter(t => t.section === section);
        const sectionId = `se-${group.id}-${members[0].id}`;
        themeRows.append(el('div', { class: 'row row--section' },
          el('input', {
            type: 'checkbox', class: 'row-check', id: sectionId,
            dataset: { themes: members.map(t => t.id).join(' ') },
            onchange: e => {
              for (const t of members) {
                e.target.checked ? selected.add(t.id) : selected.delete(t.id);
                const box = $(`#th-${t.id}`);
                if (box) box.checked = e.target.checked;
              }
              syncGroupCheckbox(group.id);
              refreshSelection();
            },
          }),
          el('label', { class: 'row-label', for: sectionId }, sectionText(section))));
      }

      const keys = data.keysForTheme(theme.id);
      const themeMastery = scheduler.mastery(keys);

      const checkbox = el('input', {
        type: 'checkbox', class: 'row-check', id: `th-${theme.id}`,
        onchange: e => {
          e.target.checked ? selected.add(theme.id) : selected.delete(theme.id);
          syncGroupCheckbox(group.id);
          refreshSelection();
        },
      });
      checkbox.checked = selected.has(theme.id);

      themeRows.append(el('div', { class: 'row row--theme', dataset: { group: group.id } },
        checkbox,
        el('label', { class: 'row-label', for: `th-${theme.id}` },
          el('span', { class: 'row-emoji' }, theme.emoji ?? '•'),
          el('span', { class: 'row-text' },
            el('span', { class: 'row-title' }, theme.label),
            el('span', { class: 'row-meta' }, `${theme.count} ${theme.noun}`)),
        ),
        masteryBar(themeMastery),
        el('button', {
          class: `row-go mastery--${scheduler.masteryLevel(themeMastery).level.id}`, type: 'button', 'aria-label': `Oefen ${theme.label} meteen`,
          onclick: () => startPractice([theme.id]),
        }, '▶'),
      ));
    }

    const groupCheck = el('input', {
      type: 'checkbox', class: 'row-check', id: `un-${group.id}`,
      onchange: e => {
        for (const t of group.themes) {
          e.target.checked ? selected.add(t.id) : selected.delete(t.id);
          const box = $(`#th-${t.id}`);
          if (box) box.checked = e.target.checked;
        }
        syncGroupCheckbox(group.id);
        refreshSelection();
      },
    });

    const total = data.countForThemes(group.themes.map(t => t.id));
    const groupMastery =
      scheduler.mastery(group.themes.flatMap(t => data.keysForTheme(t.id)));

    const toggle = el('button', {
      class: 'unit-toggle', type: 'button',
      'aria-expanded': String(isOpen),
      'aria-label': `${group.title}, ${group.themes.length} onderdelen`,
      onclick: () => {
        isOpen ? expanded.delete(group.id) : expanded.add(group.id);
        renderTree();
      },
    },
      el('span', { class: 'unit-n' }, group.emoji ?? '•'),
      el('span', { class: 'row-text' },
        el('span', { class: 'row-title' }, group.title),
        el('span', { class: 'row-meta' },
          `${group.themes.length} onderdelen · ${total.count} ${total.noun}`)),
      masteryBar(groupMastery),
      el('span', { class: `chevron${isOpen ? ' is-open' : ''}`, 'aria-hidden': 'true' }, '›'),
    );

    root.append(el('section', { class: 'unit' },
      el('div', { class: 'row row--unit' }, groupCheck, toggle),
      themeRows,
    ));

    // De aanvinkstatus moet een hertekening overleven: het vakje is een nieuw
    // DOM-element en staat standaard uit, ook al is de groep wel geselecteerd.
    syncGroupCheckbox(group.id);
  }
  refreshSelection();
}

/** "Presente (tegenwoordige tijd: yo hablo)" → titel met de vertaling eronder. */
function sectionText(section) {
  const [, title, sub] = section.match(/^(.*?)\s*(?:\((.*)\))?$/);
  return el('span', { class: 'row-text' },
    el('span', { class: 'row-title' }, title),
    sub ? el('span', { class: 'row-meta' }, sub) : null);
}

function syncGroupCheckbox(groupId) {
  const group = data.tree().find(g => g.id === groupId);
  if (!group) return;
  const box = $(`#un-${groupId}`);
  if (!box) return;
  setTristate(box, group.themes.map(t => t.id));

  for (const sectionBox of document.querySelectorAll(`.row-check[id^="se-${groupId}-"]`)) {
    setTristate(sectionBox, sectionBox.dataset.themes.split(' '));
  }
}

function setTristate(box, themeIds) {
  const on = themeIds.filter(id => selected.has(id)).length;
  box.checked = on === themeIds.length;
  box.indeterminate = on > 0 && on < themeIds.length;
}

/* De volledige koppelronde heeft minstens twee kolommen van vijf nodig om zinvol te zijn. */
const MATCH_MIN = 6;

/** De aangevinkte onderdelen, of alles als er niets aangevinkt is. */
const practiceThemes = () => selected.size
  ? [...selected]
  : data.tree().flatMap(g => g.themes.map(t => t.id));

function refreshSelection() {
  storage.setSelection(selected);
  refreshMistakesChips();
  const themes = practiceThemes();
  const atoms = themes.flatMap(id => data.atomsForTheme(id));
  const vocab = atoms.filter(a => a.kind === 'vocab').length;
  const parts = `${themes.length} ${themes.length === 1 ? 'onderdeel' : 'onderdelen'}`;
  // De getallenles kiest haar eigen vormen, los van de soorten op Oefenen.
  const numbers = data.isNumbers(themes);
  const sole = numbers ? null : soleKind();

  let ready = atoms.length > 0;
  let summary = !ready ? 'Geen oefeningen'
    : numbers ? `${parts} · ${atoms.length} soorten getallen`
    : selected.size ? `${parts} · ${atoms.length} oefeningen`
    : `Niets aangevinkt: alles · ${atoms.length} oefeningen`;
  const kinds = numbers ? KINDS.map(k => k.id) : enabledKinds();
  if (!kinds.length) {
    ready = false;
    summary = 'Kies bij Oefenen minstens één soort voor ¡Vamos!';
  } else if (!atoms.length && (sole === 'listen' || sole === 'speak')) {
    // Luisteren of spreken zonder selectie: alle zinnen en dialoogregels.
    ready = true;
    summary = 'Niets aangevinkt: alle zinnen';
  } else if (atoms.length && sole === 'match') {
    ready = vocab >= MATCH_MIN;
    summary = ready ? `${parts} · ${vocab} woorden` : `Minstens ${MATCH_MIN} woorden nodig om te koppelen`;
  } else if (atoms.length && sole === 'flash') {
    ready = vocab > 0;
    summary = ready ? `${parts} · ${vocab} woorden` : 'Geen woorden in deze selectie';
  }
  // Niet alle soorten aan (tabblad Oefenen): toon welke, als emoji — of welke
  // niet, als dat er minder zijn (spreken staat standaard uit).
  if (ready && kinds.length < KINDS.length) {
    const off = KINDS.filter(k => !kinds.includes(k.id));
    summary += off.length <= 2 ? ` · zonder ${off.map(k => k.emoji).join(' ')}`
      : ` · ${KINDS.filter(k => kinds.includes(k.id)).map(k => k.emoji).join(' ')}`;
  }
  $('#btn-start').disabled = !ready;
  $('#selection-summary').textContent = summary;
}

/* ------------------------------------------------------------------ */
/* Les                                                                 */
/* ------------------------------------------------------------------ */

/* De spreekmodus: enkel nazeggen, met een eigen doos per zin of woord, en
 * buiten de foutenlijst van de gewone lessen. */
const SPEAK_ENV = { speakMode: true, onlyTypes: ['repeat'], noMistakes: true };
/* De luisterles: enkel vormen waarin je hoort en verstaat. */
const LISTEN_ENV = { listenMode: true, onlyTypes: LISTEN_TYPES };

/**
 * ¡Vamos! (of ▶ bij een onderdeel). Wat er start, hangt af van de aangevinkte
 * soorten: één soort met een eigen scherm krijgt dat scherm, anders een les
 * met enkel vormen van die soorten. Enkel getallen: de getallenles, tenzij je
 * op Oefenen zelf een soort koos.
 * @param only  enkel deze soorten, in plaats van de aangevinkte
 */
function startPractice(themeIds, only = null) {
  if (!only && data.isNumbers(themeIds)) return startNumbers(themeIds);
  const kinds = only ?? enabledKinds();
  switch (kinds.length === 1 ? kinds[0] : null) {
    case 'match': return startMatch(themeIds);
    case 'flash': return startFlash(themeIds);
    case 'listen': return startListenMode(themeIds);
    case 'speak': return startSpeakMode(themeIds);
    default: return startLesson(themeIds, { kinds });
  }
}

/** Wacht tot de browser het scherm opnieuw getekend heeft. */
const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)));

/**
 * ¡Vamos! rechtsonder. Een les opstellen houdt het script even bezig; zonder
 * de draaier eerst te tekenen, lijkt de tik niets te doen.
 */
async function startFromFab() {
  const btn = $('#btn-start');
  if (btn.classList.contains('is-loading')) return;
  // Geluid en stem nog binnen de tik wekken: na het wachten telt die niet altijd meer.
  audio.arm();
  speech.arm();
  btn.classList.add('is-loading');
  btn.setAttribute('aria-busy', 'true');
  try {
    await nextPaint();
    await startPractice(practiceThemes());
  } finally {
    btn.classList.remove('is-loading');
    btn.removeAttribute('aria-busy');
  }
}

/** ▶ bij een soort: enkel die soort, met de aangevinkte onderdelen. De
 *  vakjes blijven zoals ze staan. */
function startKind(kindId) {
  // Luisteren en spreken kennen hun eigen 'alle zinnen' zonder selectie.
  const themes = selected.size || kindId === 'listen' || kindId === 'speak' ? [...selected] : practiceThemes();
  startPractice(themes, [kindId]);
}

/** De vormen die een gewone les mag kiezen. ?type= in de adresbalk gaat voor. */
function kindsEnv(kinds) {
  return env.forceType ? env : { ...env, onlyTypes: typesForKinds(kinds) };
}

function startLesson(themeIds, { items = itemsForThemes(themeIds), mistakes = false, review = false, speak = false, listen = false, numbers = false, kinds = enabledKinds() } = {}) {
  audio.arm();
  speech.arm();
  const lessonEnv = speak ? { ...env, ...SPEAK_ENV } : listen ? { ...env, ...LISTEN_ENV }
    : numbers ? { ...env, ...NUMBERS_ENV } : kindsEnv(kinds);
  if (env.forceType && !speak) items = items.filter(i => supportedFor(i, env).some(t => t.id === env.forceType));

  // Een gemengde toets: evenveel woorden als werkwoorden, grammatica en vaardigheden.
  const balanced = !mistakes && !review && !speak && !listen && themeIds.some(id => data.getTheme(id)?.balanced);
  session = new Session({ items, size: lessonSize(), env: lessonEnv, balanced, intros: !speak, refill: numbers });
  // Wie oefent, wil dat de voortgang blijft: vraag de browser ze niet op te ruimen.
  storage.persist();

  if (!session.total) {
    const filtered = !speak && !listen && !numbers && kinds.length < KINDS.length;
    toast(filtered ? 'Geen oefeningen van deze soort in deze selectie.' : 'Geen oefeningen gevonden voor deze selectie.', 3000);
    return;
  }
  lastLesson = { themes: themeIds, mistakes, review, speak, listen, numbers, kinds };
  // Een fouten- of herhalingsles hangt niet aan thema's. Het beheersingskaartje
  // toont dan de onderdelen waar de vragen uit komen (of de aangevinkte, bij fouten).
  const fromQueue = () => [...new Set(session.queue.map(i => i.atom.theme))];
  trackMastery(review || speak || listen ? fromQueue()
    : mistakes ? (selected.size ? [...selected] : fromQueue())
    : themeIds);
  $('#result-mastery-card').hidden = speak;
  show('screen-lesson');
  nextQuestion();
}

/** @param type  deze vorm, in plaats van er een te kiezen (dezelfde vraag anders) */
function nextQuestion(type = null) {
  speech.newQuestion();
  if (session.done) return finishLesson();
  hideGloss();
  window.scrollTo(0, 0);
  if (session.current.intro) return showIntro();

  answered = false;
  unlockNext();
  activeType = type ?? session.chooseType();
  if (!activeType) { session.next(); return nextQuestion(); }

  const root = $('#question-root');
  clear(root);
  root.className = `question question--${activeType.id}`;

  $('#feedback').hidden = true;
  $('#lesson-actionbar').className = 'actionbar';
  const btn = $('#btn-check');
  btn.textContent = 'Controleer';
  btn.disabled = true;

  const ctx = {
    speech,
    ready: on => { if (!answered) btn.disabled = !on; },
    submit: () => { if (!answered && !btn.disabled) doCheck(); },
    // Een flashcard na het antwoord anders beoordelen.
    regrade: result => {
      if (!answered) return;
      session.regrade(result);
      renderLessonProgress();
      showFeedback(result);
    },
    // Wie nu niet kan spreken of luisteren, krijgt dezelfde vraag in een
    // andere vorm; lukt dat niet, dan overslaan zonder te bewaren.
    skip: ({ noSpeaking = false, noListening = false, quiet = false } = {}) => {
      if (answered) return;
      // Een geweigerde microfoon: de rest van de les niets meer hardop.
      if (noSpeaking && quiet) session.env.noSpeaking = true;
      // "Ik kan nu niet …": een kwartier niet meer, ook in volgende lessen.
      else if (noSpeaking) pauseSpeaking();
      if (noListening) speech.pauseListening();
      speech.stop();
      const other = noSpeaking || noListening ? session.chooseType(activeType.id) : null;
      if (!quiet) {
        const what = noSpeaking ? `${SPEAK_PAUSE_MINUTES} minuten geen spreekoefeningen`
          : noListening ? `${speech.LISTEN_PAUSE_MINUTES} minuten geen luisteroefeningen` : null;
        toast(!what ? 'Overgeslagen.'
          : other ? `Dezelfde vraag, anders — ${what}.`
          : `Overgeslagen — ${what}.`);
      }
      // Een geweigerde microfoon: eerst de melding laten lezen.
      setTimeout(() => {
        if (other) { nextQuestion(other); return; }
        session.skip();
        nextQuestion();
      }, quiet ? 1600 : 0);
      answered = true;
    },
  };

  instance = activeType.render(session.current, root, ctx);
  // Vóór het antwoord bepalen: recordAnswer kan de fout straks wissen.
  const retry = Boolean(session.current.retryOf);
  const easy = Boolean(session.current.easy);
  $('#prev-mistake').textContent = retry ? '↻ Herkansing' : easy ? 'Eerst wat makkelijker' : 'Eerdere fout';
  $('#prev-mistake').hidden = !retry && !storage.get().mistakes[session.current.atomId];

  updateCounter();
  renderLessonProgress();

  setTimeout(() => instance.focus?.(), 60);
  prefetchNext();
}

/* De stem van het toestel heeft even nodig om een zin te maken. Dat gebeurt
 * nu al voor de volgende vraag, terwijl je met deze bezig bent: dan klinkt
 * die meteen. Pas na het eigen geluid van deze vraag (autoplay), want de stem
 * maakt één zin tegelijk. */
const PREFETCH_DELAY = 700;
let prefetchTimer = null;
function prefetchNext() {
  clearTimeout(prefetchTimer);
  const mine = session;
  prefetchTimer = setTimeout(() => {
    if (session !== mine || !speech.usesNeural()) return;
    const next = session.upcoming();
    if (!next) return;
    const what = next.type ? next.type.speaks?.(next.item) : next.item.atom.es;
    if (!what) return;
    if (typeof what === 'string') speech.prefetch(what);
    else speech.prefetch(what.text, { raw: what.raw });
  }, PREFETCH_DELAY);
}

const updateCounter = () => {
  $('#lesson-counter').textContent = `${session.questionNumber}/${session.questionEntries.length}`;
};

/** Een kennismakingskaart: geen vraag, enkel kijken en luisteren. */
function showIntro() {
  const root = $('#question-root');
  clear(root);
  root.className = 'question question--intro';
  $('#feedback').hidden = true;
  $('#prev-mistake').hidden = true;
  $('#lesson-actionbar').className = 'actionbar';
  const btn = $('#btn-check');
  btn.textContent = 'Verder';
  btn.disabled = false;
  // Zo gaat de knop (en Enter) gewoon naar het volgende.
  answered = true;
  renderIntro(session.current, root, { speech });
  updateCounter();
  renderLessonProgress();
  setTimeout(() => btn.focus(), 60);
  prefetchNext();
}

// Eén segment per vraag: groen = juist, geel = bijna, rood = fout, oranje = overgeslagen,
// grijs = nog te doen.
function renderLessonProgress() {
  const bar = $('#lesson-progress');
  clear(bar);
  const byIndex = new Map(session.results.map(r => [r.index, r]));
  // Kennismakingskaarten krijgen geen segment: ze zijn geen vraag.
  const entries = session.questionEntries;
  for (const { i } of entries) {
    const r = byIndex.get(i);
    const state = r ? (r.almost || r.close ? 'almost' : r.correct ? 'ok' : 'no') : i < session.index ? 'skip' : i === session.index ? 'current' : 'todo';
    bar.append(el('span', { class: `progress-seg progress-seg--${state}` }));
  }
  const pct = (session.results.length / Math.max(1, entries.length)) * 100;
  bar.parentElement.setAttribute('aria-valuenow', Math.round(pct));
}

function doCheck() {
  if (answered) return;
  answered = true;

  // Het toetsenbord van de telefoon staat precies over de actiebalk, dus over
  // de uitslag. Eerst wegklappen, anders lijkt het alsof er niets gebeurt.
  document.activeElement?.blur?.();

  const result = instance.check();
  // Het type vraagt om een nieuwe poging (bv. vertaald in plaats van
  // vervoegd): niets nakijken, gewoon opnieuw laten proberen.
  if (result.retry) { answered = false; return; }
  session.submit(activeType, result);
  instance.reveal?.(result);
  renderLessonProgress();

  result.correct ? audio.correct() : audio.incorrect();
  showFeedback(result);
}

/** Hoe lang "Volgende" na een fout vergrendeld blijft. */
const ERROR_DELAY_SECONDS = 3;
let nextLocked = false;
let lockTimer = null;
function unlockNext() {
  clearInterval(lockTimer);
  nextLocked = false;
}

function showFeedback(result) {
  // Uitleg en tips over het woord waar het misliep (bij koppelen niet altijd het getrokken woord).
  const atom = result.about ?? session.current.atom;
  const fb = $('#feedback');

  const state = result.almost || result.close ? 'almost' : result.correct ? 'ok' : 'no';
  $('#lesson-actionbar').className = `actionbar actionbar--${state}`;
  $('#feedback-icon').textContent = result.hinted ? '💡' : result.almost || result.close ? '≈' : result.correct ? '✓' : '✗';
  $('#feedback-title').textContent = result.hinted
    ? 'Juist, met hint'
    : result.close
    ? 'So close!'
    : result.almost
    ? '¡Casi! Bijna juist'
    : result.correct
    ? pick(['¡Muy bien!', '¡Perfecto!', '¡Olé!', '¡Genial!', '¡Eso es!', '¡Bravo!'])
    : 'Niet juist';

  // Een flashcard toonde het antwoord al: "nog niet" is geen fout om uit te leggen.
  if (result.selfGraded && !result.correct) $('#feedback-title').textContent = 'Nog niet gekend';
  $('#feedback-answer').textContent = result.correct || result.selfGraded ? '' : `Juist antwoord: ${result.expected}`;
  $('#feedback-answer').hidden = result.correct || result.selfGraded;

  const note = $('#feedback-note');
  note.textContent = result.note ?? '';
  note.hidden = !result.note;

  // De vertaling van een zin die je hoorde (luister en bouw, dictee): pas na het antwoord.
  const translation = $('#feedback-translation');
  translation.textContent = result.translation ?? '';
  translation.hidden = !result.translation;

  const speaking = Boolean(session.env.speakMode);
  const explain = $('#feedback-explain');
  const explanation = speaking ? null : explainFor(atom);
  explain.textContent = explanation ?? '';
  explain.hidden = !explanation;

  // Een ezelsbrug of vuistregel, net als de grammatica alleen bij een fout.
  const tips = (result.correct && !result.almost) || speaking ? [] : tipsFor(atom, [result.note, explanation], result.expected);
  const hintBox = $('#feedback-hints');
  hintBox.replaceChildren(...tips.map(t => el('p', { class: 'feedback-hint' }, t)));
  hintBox.hidden = !tips.length;

  // Grammatica-uitleg alleen bij een fout: wie het goed had, weet het al.
  // Dichtgeklapt, want de actiebalk is klein; één tik en je leest de regel.
  const grammar = !result.correct && !speaking && data.grammarFor(atom);
  const g = $('#feedback-grammar');
  g.hidden = !grammar;
  g.open = false;
  if (grammar) {
    $('#feedback-grammar-title').textContent =
      `Uitleg: ${grammar.title}${grammar.ref ? ` (grammatica ${grammar.ref})` : ''}`;
    $('#feedback-grammar-body').textContent = grammar.body;
  }

  const label = data.sourceLabel(atom);
  const src = $('#feedback-src');
  src.textContent = label ? `bron: ${label}` : '';
  src.hidden = !label;

  fb.hidden = false;

  const btn = $('#btn-check');
  const nextLabel = session.isLast ? 'Afronden' : 'Volgende';
  btn.textContent = nextLabel;
  // Na een fout even wachten: de uitleg moet gelezen worden, niet weggeklikt.
  // Bij "bijna juist" half zo lang: er is minder te lezen.
  const delay = result.selfGraded || (result.correct && !result.almost) ? 0
    : state === 'almost' ? ERROR_DELAY_SECONDS / 2 : ERROR_DELAY_SECONDS;
  if (!delay) {
    btn.disabled = false;
  } else {
    const TICK = 0.5;
    let left = delay;
    nextLocked = true;
    btn.disabled = true;
    btn.textContent = `${nextLabel} (${Math.ceil(left)})`;
    clearInterval(lockTimer);
    lockTimer = setInterval(() => {
      left -= TICK;
      if (left > 0) { btn.textContent = `${nextLabel} (${Math.ceil(left)})`; return; }
      unlockNext();
      btn.textContent = nextLabel;
      btn.disabled = false;
      btn.focus();
    }, TICK * 1000);
  }
  btn.focus();

  // Bij een lange zinsoefening staat de uitslag onder de vouw; zonder deze
  // sprong lijkt het alsof er niets gebeurd is.
  fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function finishLesson() {
  lastMode = 'lesson';
  const { done } = session.finish();
  audio.finish();

  $('#result-badge').textContent = session.perfect ? '🏆' : session.correctCount ? '🎉' : '💪';
  $('#result-title').textContent = session.perfect
    ? '¡Perfecto!'
    : session.correctCount / session.questions >= 0.7 ? '¡Muy bien!' : '¡Sigue así!';
  const fixed = session.scored.filter(r => !r.correct && r.retryCorrect).length;
  $('#result-score').textContent = `${session.correctCount} van ${session.questions} juist`
    + (fixed ? ` · ${fixed} later alsnog goed` : '');
  $('#result-correct').textContent = `${session.correctCount}/${session.questions}`;
  $('#result-done').textContent = `+${done}`;
  showMasteryGain();

  renderReview(session.scored);
  refreshStats();
  renderTree();
  show('screen-result');
}

/** Beheersingsbalkje: vijf blokjes in de kleur van het huidige niveau. */
function masteryBar(fraction) {
  const { level, fill } = scheduler.masteryLevel(fraction);
  const label = `${Math.round(fraction * 100)}% beheerst · niveau ${level.name}`;
  const filled = fill * scheduler.LEVEL_SEGMENTS;
  const segs = Array.from({ length: scheduler.LEVEL_SEGMENTS }, (_, i) =>
    el('span', { class: 'mastery-seg' },
      el('span', { class: 'mastery-seg-fill', style: `width:${Math.max(0, Math.min(1, filled - i)) * 100}%` })));
  return el('span', { class: `mastery mastery--${level.id}`, title: label, role: 'img', 'aria-label': label }, ...segs);
}

/** Beheersing van de huidige selectie, 0 tot 1. */
let masteryThemes = [];
let masteryBefore = 0;
const themesMastery = () =>
  scheduler.mastery(masteryThemes.flatMap(id => data.keysForTheme(id)));
function trackMastery(themeIds) {
  masteryThemes = themeIds;
  masteryBefore = themesMastery();
}

/** Hoeveel de beheersing van de geoefende onderdelen deze les steeg. */
function showMasteryGain() {
  const after = themesMastery();
  const delta = (after - masteryBefore) * 100;
  const sign = delta < 0 ? '−' : '+';
  const pct = (n, digits) => n.toLocaleString('nl-BE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  $('#result-mastery').textContent = `${sign}${pct(Math.abs(delta), 2)}%`;
  const levelBefore = scheduler.masteryLevel(masteryBefore).index;
  const { level, index } = scheduler.masteryLevel(after);
  const levelUp = index > levelBefore ? ' — nieuw niveau!' : '';
  $('#result-mastery-total').textContent = `naar ${pct(after * 100, 1)}% · ${level.name}${levelUp}`;
  const card = $('#result-mastery-card');
  const complete = after >= 1 && masteryBefore < 1;
  card.classList.remove('mastered');
  if (complete) {
    void card.offsetWidth; // herstart de animatie
    card.classList.add('mastered');
    setTimeout(() => { audio.mastered(); confetti(card); }, 700);
  }
}

/** Confetti die uit het beheersingskaartje spat. */
function confetti(origin) {
  if (prefersReducedMotion()) return;
  const r = origin.getBoundingClientRect();
  const colors = ['#2e9e5b', '#f2c94c', '#eb5757', '#2f80ed', '#bb6bd9', '#f2994a'];
  for (let i = 0; i < 80; i++) {
    const bit = el('span', { class: 'confetti' });
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 180;
    bit.style.left = `${r.left + r.width / 2}px`;
    bit.style.top = `${r.top + r.height / 2}px`;
    bit.style.background = pick(colors);
    bit.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    bit.style.setProperty('--dy', `${Math.sin(angle) * dist - 60}px`);
    bit.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
    document.body.append(bit);
    bit.addEventListener('animationend', () => bit.remove());
  }
}

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/** Hoogstens twee tips, zonder te herhalen wat er al staat. */
function tipsFor(atom, shown = [], expected = null) {
  const seen = shown.filter(Boolean).join(' ');
  return hints.hintsFor(atom, { expected }).filter(t => !seen.includes(t)).slice(0, 2);
}

/** Wat er onder de uitslag staat: een opmerking, of bij een toets- of
 *  leesvraag de vertaling of de reden waarom het antwoord klopt. */
function explainFor(atom) {
  // Bij een vervoeging let je op de vorm; de betekenis glipt er dan makkelijk door.
  if (atom.kind === 'conjugation') {
    const nl = data.verbTranslation(atom.verb);
    return [nl ? `${atom.verb} = ${nl}` : null, atom.note].filter(Boolean).join(' · ') || null;
  }
  if (atom.note) return atom.note;
  if (['choice', 'reading', 'stress'].includes(atom.kind) && atom.nl) return atom.nl;
  return null;
}

/**
 * Het overzicht na afloop. Alles komt erin, niet alleen de fouten: een woord
 * dat je nét goed had wil je ook nog eens zien, en een fout in de oefendata
 * valt even vaak op bij een juist antwoord. Vandaar per regel een vlagje.
 */
function renderReview(results) {
  const list = $('#mistakes-list');
  clear(list);
  $('#mistakes-block').hidden = results.length === 0;

  // Zelfde volgorde als in de les, zodat je elke oefening terugvindt.
  const items = [];
  for (const r of results) {
    const [q, a] = mistakeLines(r);
    const flagged = storage.isReported(r.atomId);

    const flag = el('button', {
      class: `flag${flagged ? ' is-on' : ''}`, type: 'button',
      title: 'Fout in deze oefening melden',
      'aria-label': `Fout melden bij ${q}`,
      'aria-pressed': String(flagged),
      onclick: () => {
        const on = storage.toggleReport(r.atomId);
        flag.classList.toggle('is-on', on);
        flag.setAttribute('aria-pressed', String(on));
        toast(on ? 'Genoteerd — na te kijken via Instellingen.' : 'Melding ingetrokken.');
      },
    }, '⚠️');

    const retried = !r.correct && r.retryCorrect != null
      ? el('span', {
          class: `retry-badge${r.retryCorrect ? ' is-ok' : ''}`,
          title: r.retryCorrect ? 'Bij de herkansing wel juist' : 'Ook bij de herkansing fout',
        }, r.retryCorrect ? '↻ ✓' : '↻ ✗')
      : null;
    const li = reviewRow({
      mark: r.almost || r.close ? '≈' : r.correct ? '✓' : '✗',
      markLabel: r.close ? 'bijna' : r.almost ? 'bijna juist' : r.correct ? 'juist' : r.retryCorrect ? 'eerst fout, later juist' : 'fout',
      q, a, className: `mistake${r.almost || r.close ? ' is-almost' : r.correct ? ' is-ok' : ''}`,
      detail: el('div', { class: 'mistake-detail', hidden: true }, ...detailRows(r)),
      extras: [retried, flag].filter(Boolean),
    });
    list.append(li);
    items.push({ li, correct: r.correct });
  }
  revealReview(items);
}

/** Eén uitklapbare regel in een overzicht: vraag en antwoord, details eronder. */
function reviewRow({ mark = null, markLabel = null, q, a, detail, extras = [], className = 'mistake' }) {
  const toggle = el('button', {
    class: 'mistake-toggle', type: 'button', 'aria-expanded': 'false',
    onclick: () => {
      const open = detail.hidden;
      detail.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    },
  },
    mark != null ? el('span', { class: 'mistake-mark', 'aria-hidden': 'true' }, mark) : null,
    markLabel ? el('span', { class: 'sr-only' }, `${markLabel}: `) : null,
    el('span', { class: 'mistake-text' },
      el('span', { class: 'mistake-q' }, q),
      el('span', { class: 'mistake-a' }, a)),
    el('span', { class: 'mistake-chevron', 'aria-hidden': 'true' }, '▾'));
  return el('li', { class: className }, toggle, ...extras, detail);
}

const prefersReducedMotion = () =>
  document.body.classList.contains('reduce-motion')
  || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Laat het overzicht regel per regel verschijnen: elke juiste regel springt
 * erin met een belletje, een fout komt er gewoon stil bij. Zo voelt elk goed
 * antwoord nog eens als een kleine overwinning. De regels staan al in de lijst
 * (onzichtbaar), zodat de pagina niet verspringt tijdens het onthullen.
 */
let revealRun = 0;
function revealReview(items) {
  const run = ++revealRun;
  if (prefersReducedMotion() || !items.some(i => i.correct)) return;

  for (const { li } of items) li.classList.add('is-pending');
  let i = 0;
  let streak = 0;
  const next = () => {
    // Nieuwe les gestart of scherm verlaten: de rest stil tonen.
    if (run !== revealRun || !$('#screen-result').classList.contains('is-active')) {
      for (const { li } of items) li.classList.remove('is-pending');
      return;
    }
    const { li, correct } = items[i++];
    li.classList.remove('is-pending');
    if (correct) {
      li.classList.add('is-arriving');
      audio.chime(streak++);
    }
    if (i < items.length) setTimeout(next, correct ? 260 : 90);
  };
  // Eerst het slotdeuntje laten uitklinken.
  setTimeout(next, 700);
}

/* Een foutregel moet op zichzelf iets bijbrengen. "la bufanda → la bufanda"
 * zegt niets, dus tonen we altijd beide talen. */
function mistakeLines(m) {
  const a = m.atom;
  switch (a.kind) {
    case 'vocab':
      return [a.es, a.nl[0]];
    case 'conjugation': {
      const nl = data.verbTranslation(a.verb);
      return [`${a.verb}${nl ? ` (${nl})` : ''} · ${data.PERSON_LABELS[a.person]}`, a.form];
    }
    case 'grammar':
      return [a.rule, m.expected];
    case 'choice':
      return [a.prompt.replace('___', '…'), a.answer];
    case 'reading':
      return [a.q, a.answer];
    case 'dialogue':
      return [a.es, a.nl];
    case 'stress':
      return [a.es, m.expected];
    case 'numeral':
      return [a.label, m.expected];
    default:
      return [a.nl ?? a.rule ?? a.es ?? '', m.expected];
  }
}

/* Uitgeklapt: de volledige Spaanse en Nederlandse versie, plus wat je zelf
 * antwoordde als het fout was. */
function detailRows(m) {
  const a = m.atom;
  const pairs = [];
  switch (a.kind) {
    case 'vocab':
      pairs.push([a.es, a.nl.join(', ')]);
      break;
    case 'sentence':
      pairs.push([a.es, a.nl]);
      break;
    case 'conjugation':
      pairs.push([`${data.PERSON_LABELS[a.person]} ${a.form}`, `${a.verb} · ${a.tense}`]);
      break;
    case 'grammar':
      for (const ex of a.examples ?? []) pairs.push([ex.es.replace('___', ex.answer), ex.nl]);
      break;
    case 'choice':
      pairs.push([a.prompt.includes('___') ? a.prompt.replace('___', a.answer) : `${a.prompt} ${a.answer}`, a.nl ?? '']);
      break;
    case 'reading':
      pairs.push([data.getText(a.text)?.title ?? '', `${a.q} → ${a.answer}`]);
      break;
    case 'stress':
      pairs.push([a.syllables.join('·'), a.nl ?? '']);
      break;
    case 'numeral':
      break;
    default:
      if (a.es || a.nl) pairs.push([a.es ?? '', [].concat(a.nl ?? '').join(', ')]);
  }
  const rows = pairs.map(([es, nl]) => el('div', { class: 'mistake-pair' },
    el('span', { class: 'mistake-lang' }, '🇪🇸'), el('span', { lang: 'es' }, es),
    el('span', { class: 'mistake-lang' }, '🇧🇪'), el('span', {}, nl)));
  if (a.kind === 'conjugation') rows.push(conjugationTable(a));
  if (!m.correct && m.given) {
    rows.push(el('p', { class: 'mistake-given' }, `Jouw antwoord: ${m.given}`));
  }
  if (m.note) rows.push(el('p', { class: 'mistake-note' }, m.note));
  if (!m.correct || m.almost) {
    for (const t of tipsFor(a, [m.note], m.expected)) rows.push(el('p', { class: 'mistake-hint' }, t));
  }
  return rows;
}

/** Het hele rijtje van dit werkwoord in deze tijd, met de geoefende persoon gemarkeerd. */
function conjugationTable(atom) {
  const byPerson = new Map(data.conjugationFamily(atom).map(f => [f.person, f.form]));
  return el('div', { class: 'mistake-conj' },
    ...data.PERSON_ORDER.filter(p => byPerson.has(p)).map(p =>
      el('div', { class: `mistake-conj-row${p === atom.person ? ' is-current' : ''}` },
        el('span', { class: 'mistake-conj-person' }, data.PERSON_LABELS[p]),
        el('span', {}, byPerson.get(p)))));
}

/* ------------------------------------------------------------------ */
/* Koppelronde                                                         */
/* ------------------------------------------------------------------ */

function startMatch(themeIds = lastRound) {
  audio.arm();
  const atoms = vocabFor(themeIds);
  if (atoms.length < MATCH_MIN) {
    toast(`Minstens ${MATCH_MIN} woorden nodig om te koppelen.`);
    return;
  }
  lastRound = themeIds;
  match = new MatchRound({ atoms });
  trackMastery(themeIds);
  matchPick = { left: null, right: null };
  show('screen-match');
  renderMatch();
}

const matchCol = side => $(side === 'left' ? '#match-left' : '#match-right');

const matchButton = (side, cell) => el('button', {
  class: 'match-cell', type: 'button', dataset: { id: cell.id, side },
  onclick: e => onMatchTap(side, cell.id, e.currentTarget),
}, cell.text);

function renderMatch() {
  const cols = match.columns();
  for (const side of ['left', 'right']) {
    matchCol(side).replaceChildren(...cols[side].map(c => matchButton(side, c)));
  }
  updateMatchProgress();
}

/* Vervangt één plaats. De rest van de kolom blijft staan waar ze stond. */
function replaceMatchCell(side, index, cell) {
  const col = matchCol(side);
  const old = col.children[index];
  if (!old || !cell) return;
  const btn = matchButton(side, cell);
  btn.classList.add('is-new');
  old.replaceWith(btn);
}

function updateMatchProgress() {
  $('#match-counter').textContent = `${match.matched}/${match.target}`;
  $('#match-progress').style.width = `${(match.matched / match.target) * 100}%`;
}

function onMatchTap(side, id, node) {
  audio.tap();
  const col = side === 'left' ? '#match-left' : '#match-right';
  // Nog eens op het gekozen woord tikken maakt de keuze ongedaan.
  if (matchPick[side]?.node === node) {
    node.classList.remove('is-selected');
    matchPick[side] = null;
    return;
  }
  document.querySelectorAll(`${col} .match-cell`).forEach(b => b.classList.remove('is-selected'));
  node.classList.add('is-selected');
  matchPick[side] = { id, node };

  if (!matchPick.left || !matchPick.right) return;

  const l = matchPick.left, r = matchPick.right;
  const res = match.tryMatch(l.id, r.id);

  if (res.ok) {
    audio.correct();
    [l.node, r.node].forEach(n => { n.classList.add('is-correct'); n.classList.remove('is-selected'); n.disabled = true; });
    matchPick = { left: null, right: null };
    updateMatchProgress();
    // Laatste paar: wacht tot het uitgegrijsd is (zie match-fade in de css),
    // zodat je het volledig grijze bord nog even ziet.
    if (res.done) return setTimeout(finishMatch, 1400);
    setTimeout(() => {
      for (const s of res.left) replaceMatchCell('left', s.index, s.cell);
      for (const s of res.right) replaceMatchCell('right', s.index, s.cell);
    }, 320);
  } else {
    audio.incorrect();
    // Een fout paar is een verward paar: komt later terug als "welk is welk?".
    storage.recordConfusion(l.id, r.id);
    [l.node, r.node].forEach(n => n.classList.add('is-wrong'));
    // Meteen vrijgeven: wie snel een nieuw woord tikt, mag die keuze niet
    // kwijtraken wanneer het rode flitsje straks verdwijnt.
    matchPick = { left: null, right: null };
    setTimeout(() => {
      [l.node, r.node].forEach(n => {
        n.classList.remove('is-wrong');
        if (matchPick.left?.node !== n && matchPick.right?.node !== n) n.classList.remove('is-selected');
      });
    }, 480);
  }
}

function finishMatch() {
  lastMode = 'match';
  const { done } = match.finish();
  audio.finish();

  $('#result-badge').textContent = match.wrongAttempts === 0 ? '🏆' : '🎉';
  $('#result-title').textContent = match.wrongAttempts === 0 ? '¡Perfecto!' : '¡Muy bien!';
  $('#result-score').textContent = `${match.matched} woorden gekoppeld`;
  $('#result-correct').textContent = match.matched;
  $('#result-done').textContent = `+${done}`;
  showMasteryGain();
  $('#mistakes-block').hidden = true;

  refreshStats();
  renderTree();
  show('screen-result');
}

/* ------------------------------------------------------------------ */
/* Flashcards                                                          */
/* ------------------------------------------------------------------ */

let flash = null;       // de lopende FlashDeck
let flashCard = null;   // { node, flipped, revealed, leaving } van de kaart op tafel

/* Hoe ver je een kaart moet wegvegen voor ze telt, in pixels. */
const SWIPE = 90;

const vocabFor = themeIds =>
  themeIds.flatMap(id => data.atomsForTheme(id)).filter(a => a.kind === 'vocab');

function renderFlashSettings() {
  const dirs = flashcards.savedDirections();
  document.querySelectorAll('.flash-dirs .chip').forEach(chip =>
    chip.setAttribute('aria-pressed', String(dirs.includes(chip.dataset.dir))));
}

function toggleFlashSettings(open = $('#flash-settings').hidden) {
  $('#flash-settings').hidden = !open;
  $('#btn-flash-settings').setAttribute('aria-expanded', String(open));
}

function toggleFlashDirection(dir) {
  const dirs = flashcards.savedDirections();
  const next = dirs.includes(dir) ? dirs.filter(d => d !== dir) : [...dirs, dir];
  if (!next.length) return toast('Minstens één richting moet aan staan.');
  flashcards.saveDirections(next);
  renderFlashSettings();
  if (!flash || flash.done || !flashCard) return;
  // Nog niet omgedraaid: de kaart op tafel mag meteen mee veranderen.
  flash.setDirections(next, { keepCurrent: flashCard.revealed });
  if (!flashCard.revealed) nextFlashCard();
}

function startFlash(themeIds = lastRound) {
  speech.arm();
  const atoms = vocabFor(themeIds);
  if (!atoms.length) {
    toast('Geen woorden in deze selectie.');
    return;
  }
  lastRound = themeIds;
  flash = new flashcards.FlashDeck({ atoms, directions: flashcards.savedDirections() });
  renderFlashSettings();
  toggleFlashSettings(false);
  show('screen-flash');
  nextFlashCard();
}

function nextFlashCard() {
  updateFlashProgress();
  if (flash.done) return finishFlash();
  window.scrollTo(0, 0);

  const hint = $('#flash-hint');
  hint.hidden = false;
  hint.textContent = 'Tik op de kaart om ze om te draaien.';
  $('#btn-flash-flip').hidden = false;
  $('#flash-grade').hidden = true;
  $('#flash-end').hidden = true;

  const node = flashCardNode(flash.current);
  flashCard = { node, flipped: false, revealed: false, leaving: false };
  speech.newQuestion();
  $('#flash-stage').replaceChildren(node);
  $('#flash-live').textContent = faceText(flash.current, 'front');
  $('#btn-flash-flip').focus({ preventScroll: true });
}

function updateFlashProgress() {
  $('#flash-counter').textContent = `${flash.known}/${flash.total}`;
  const pct = flash.total ? (flash.known / flash.total) * 100 : 0;
  $('#flash-progress').style.width = `${pct}%`;
  $('#flash-progress').parentElement.setAttribute('aria-valuenow', Math.round(pct));
}

function flashCardNode(card) {
  const node = flashcardNode(card, speech);
  bindFlashGestures(node);
  return node;
}

/* Tikken draait om; na het omdraaien kan je de kaart ook wegvegen: naar
 * rechts is gekend, naar links nog niet. */
function bindFlashGestures(node) {
  let drag = null;
  const setDrag = dx => {
    node.style.setProperty('--drag', `${dx}px`);
    node.style.setProperty('--tilt', `${dx / 18}deg`);
    node.dataset.lean = dx > SWIPE / 2 ? 'known' : dx < -SWIPE / 2 ? 'again' : '';
  };

  node.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('.speaker') || flashCard?.leaving) return;
    drag = { x: e.clientX, dx: 0, moved: false };
    node.setPointerCapture(e.pointerId);
  });
  node.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    if (Math.abs(drag.dx) > 6) drag.moved = true;
    if (!drag.moved || !flashCard.revealed) return;
    node.classList.add('is-dragging');
    setDrag(drag.dx);
  });
  const end = e => {
    if (!drag) return;
    const { dx, moved } = drag;
    drag = null;
    node.classList.remove('is-dragging');
    if (flashCard.revealed && Math.abs(dx) > SWIPE) return gradeFlash(dx > 0);
    setDrag(0);
    if (!moved && e.type === 'pointerup') flipFlashCard();
  };
  node.addEventListener('pointerup', end);
  node.addEventListener('pointercancel', end);
}

function flipFlashCard() {
  if (!flashCard || flashCard.leaving) return;
  const { node } = flashCard;
  const card = flash.current;
  flashCard.flipped = !flashCard.flipped;
  setFlipped(node, flashCard.flipped);
  $('#flash-live').textContent = faceText(card, flashCard.flipped ? 'back' : 'front');

  if (flashCard.revealed) return;
  flashCard.revealed = true;
  $('#flash-hint').textContent = 'Wist je het? Veeg naar rechts of links, of kies hieronder.';
  $('#btn-flash-flip').hidden = true;
  $('#flash-grade').hidden = false;
  // Het Spaanse antwoord hoor je meteen: zo oefen je ook de uitspraak.
  if (card.direction === 'nl2es') speech.speak(card.atom.es);
}

function gradeFlash(known) {
  if (!flashCard?.revealed || flashCard.leaving) return;
  flashCard.leaving = true;
  const { node } = flashCard;
  flash.answer(known);
  updateFlashProgress();

  node.dataset.lean = known ? 'known' : 'again';
  node.style.setProperty('--drag', known ? '130%' : '-130%');
  node.style.setProperty('--tilt', known ? '16deg' : '-16deg');
  node.classList.add('is-leaving');
  setTimeout(nextFlashCard, prefersReducedMotion() ? 0 : 300);
}

function finishFlash() {
  flashCard = null;
  speech.stop();
  audio.finish();
  storage.touchStreak();
  storage.save();
  refreshStats();

  const { total, knownFirstTry } = flash;
  const perfect = knownFirstTry === total;
  const missed = [...flash.missed].map(id => data.getAtom(id));

  $('#flash-hint').hidden = true;
  $('#btn-flash-flip').hidden = true;
  $('#flash-grade').hidden = true;
  $('#flash-end').hidden = false;
  $('#flash-live').textContent = '';

  $('#flash-stage').replaceChildren(el('div', { class: 'flash-done' },
    el('div', { class: 'result-badge' }, perfect ? '🏆' : '🎉'),
    el('h2', { class: 'result-title' }, perfect ? '¡Perfecto!' : '¡Muy bien!'),
    el('p', { class: 'result-score' }, `${knownFirstTry} van ${total} meteen gekend`),
    missed.length ? el('section', { class: 'mistakes' },
      el('h3', { class: 'mistakes-title' }, 'Nog eens bekijken'),
      el('ul', { class: 'mistakes-list' }, missed.map(atom =>
        el('li', { class: 'mistake' },
          el('span', { class: 'mistake-text' },
            el('span', { lang: 'es' }, atom.es),
            el('span', { class: 'mistake-a', lang: 'nl' }, atom.nl[0])))))) : null,
  ));
  $('#btn-flash-restart').focus({ preventScroll: true });
}

function onFlashKey(e) {
  if (e.key === 'Escape' && !$('#flash-settings').hidden) { toggleFlashSettings(false); return; }
  if (!flashCard || flashCard.leaving || !$('#flash-settings').hidden) return;
  // Een knop met focus reageert zelf al op Enter en spatie.
  if (['Enter', ' '].includes(e.key) && document.activeElement?.tagName === 'BUTTON') return;
  if ([' ', 'Enter', 'ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); flipFlashCard(); return; }
  if (!flashCard.revealed) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); gradeFlash(true); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); gradeFlash(false); }
}

/* ------------------------------------------------------------------ */
/* Instellingen                                                        */
/* ------------------------------------------------------------------ */

function openSettings() {
  const s = storage.get().settings;
  $('#set-sound').checked = s.sound !== false;
  $('#set-speech').checked = s.speech !== false;
  $('#set-motion').checked = s.reducedMotion === true;
  $('#set-size').value = String(lessonSize());
  const n = storage.get().reports.length;
  $('#reports-count').textContent = n ? `(${n})` : '';
  const nm = storage.getMistakes().length;
  $('#mistakes-count').textContent = nm ? `(${nm})` : '';

  $('#speech-status').textContent = speech.available()
    ? ''
    : ' — geen Spaanse stem gevonden op dit toestel';
  refreshVoiceSettings();

  const prog = storage.get().progress;
  const boxes = Object.values(prog);
  const mastered = boxes.filter(b => b[0] >= 4).length;
  const best = storage.get().streak.best;
  $('#progress-info').textContent = boxes.length
    ? `${boxes.length} items geoefend, ${mastered} goed beheerst.${best > 1 ? ` Langste reeks: ${best} dagen op rij.` : ''}`
    : 'Nog niets geoefend.';

  show('screen-settings');
}

/* ------------------------------------------------------------------ */
/* Recente fouten                                                      */
/* ------------------------------------------------------------------ */

function renderRecentMistakes() {
  const items = storage.getMistakes()
    .map(m => ({ ...m, atom: data.getAtom(m.atomId), correct: false }))
    .filter(m => m.atom);
  const list = $('#recent-list');
  clear(list);
  $('#recent-info').textContent = items.length
    ? `${items.length} ${items.length === 1 ? 'oefening' : 'oefeningen'}. Een fout verdwijnt na ${storage.MISTAKE_CLEAR_AFTER} keer na elkaar juist.`
    : 'Geen recente fouten. ¡Muy bien!';
  $('#btn-mistakes-clear').disabled = !items.length;
  $('#btn-mistakes-practice').disabled = !items.length;

  for (const m of items) {
    const [q, a] = mistakeLines(m);
    list.append(reviewRow({
      mark: `${m.streak}/${storage.MISTAKE_CLEAR_AFTER}`,
      markLabel: `${m.streak} van ${storage.MISTAKE_CLEAR_AFTER} keer juist`,
      q, a,
      detail: el('div', { class: 'mistake-detail', hidden: true }, ...detailRows(m)),
    }));
  }
}

/** Een les met enkel de oefeningen uit de recente fouten: uit de aangevinkte
 *  onderdelen (startscherm), of alle fouten (instellingen). */
let lastMistakesScoped = false;
function startMistakesLesson({ scoped = false } = {}) {
  lastMistakesScoped = scoped;
  startLesson([], { items: itemsForMistakes(scoped ? mistakeScope() : null), mistakes: true });
}

/** Een herhaling door elkaar, over alles wat je al eens oefende. */
function startReviewLesson() {
  startLesson([], { items: itemsForReview(), review: true });
}

/**
 * De getallenles, voor thema's met enkel getallen: vooral hardop. Kan de browser zelf niet
 * luisteren, dan doet het gehoor van de spreekmodus het. Lukt spreken helemaal
 * niet, dan blijven luisteren, schrijven en lezen over.
 */
async function startNumbers(themeIds) {
  audio.arm();
  speech.arm();
  if (!recognition.supported() && voice.supported() && !speakingPaused()) await downloadVoice(['tts', 'stt'], () => startNumbers(themeIds));
  startLesson(themeIds, { numbers: true });
  if (speakingPaused()) {
    toast('Spreken staat even op pauze: nu enkel luisteren, lezen en schrijven.', 4000, {
      label: 'Toch spreken', run: () => { pauseSpeaking(0); startNumbers(themeIds); },
    });
  } else if (!recognition.supported() && !voice.ready('stt')) {
    toast('Zonder spraakherkenning: nu enkel luisteren, lezen en schrijven.', 4000);
  }
}

/* ------------------------------------------------------------------ */
/* Spreekmodus                                                         */
/* ------------------------------------------------------------------ */

/**
 * Wat er in de spreekmodus nagezegd wordt. Met een selectie: de zinnen en
 * woorden van die onderdelen; zonder: alle zinnen en dialoogregels.
 */
function itemsForSpeaking(themeIds) {
  const atoms = themeIds.length
    ? themeIds.flatMap(id => data.atomsForTheme(id))
    : data.allAtoms().filter(a => a.kind === 'sentence' || a.kind === 'dialogue');
  const seen = new Set();
  return atoms
    .filter(a => !seen.has(a.id) && seen.add(a.id) && sayText(a) != null)
    .map(atom => ({ atomId: atom.id, direction: 'say', key: scheduler.itemKey(atom.id, 'say'), atom }));
}

/**
 * Haalt de stem en de spraakherkenning op (of laadt ze uit de cache), met een
 * voortgangsvenster. Vraagt eerst toestemming als er iets gedownload moet worden.
 * @param restart  wat "Start" doet als het downloaden op de achtergrond klaar is
 * @returns {Promise<boolean>} klaar om te gebruiken
 */
async function downloadVoice(parts = ['tts', 'stt'], restart = null) {
  const speakOnly = !parts.includes('stt');
  if (!voice.supported()) {
    toast('Deze browser kan de spreekmodus niet aan: microfoon of WebAssembly ontbreekt.', 4000);
    return false;
  }
  if (parts.every(p => voice.ready(p))) return true;
  const have = await voice.installed();
  const fresh = parts.some(p => !have[p]);
  if (fresh) {
    const ok = await ask({
      title: speakOnly ? '🔊 Spaanse stem' : '🎙️ Spreekmodus',
      text: speakOnly
        ? `Er is geen Spaanse stem op dit toestel. Een stem die op je toestel zelf draait, wordt één keer gedownload (± ${voice.megabytes(parts)} MB — best via wifi). Daarna werkt ze ook offline.`
        : `Een stem en spraakherkenning die op je toestel zelf draaien, worden één keer gedownload (± ${voice.megabytes(parts)} MB — best via wifi). Daarna werkt het ook offline, en je stem verlaat je toestel nooit.`,
      ok: 'Downloaden',
    });
    if (!ok) return false;
    // Zonder deze vraag mag de browser de modellen opruimen als de schijf vol raakt.
    storage.persist();
  }
  const dlg = $('#voice-dialog');
  const bar = $('#voice-progress');
  const what = speakOnly ? 'Stem' : 'Spreekmodus';
  $('#voice-dialog-title').textContent = fresh ? `${what} downloaden` : `${what} laden`;
  $('#voice-dialog-text').textContent = fresh ? 'Even geduld…' : speakOnly ? 'Stem opstarten…' : 'Stem en gehoor opstarten…';
  bar.value = 0;
  // Wie niet wil wachten, sluit het venster: het downloaden loopt door, maar de
  // les start dan niet vanzelf op een onverwacht moment.
  let hidden = false;
  dlg.addEventListener('close', () => { hidden = true; }, { once: true });
  dlg.showModal();
  try {
    await voice.prepare(parts, p => {
      bar.value = p;
      if (fresh) $('#voice-dialog-text').textContent = `${Math.round(p * 100)}% van ± ${voice.megabytes(parts)} MB`;
      if (p >= 1) $('#voice-dialog-text').textContent = 'Opstarten…';
    });
    speech.setNeuralInstalled(true);
    if (hidden) {
      toast(speakOnly ? 'De stem is klaar.' : 'De spreekmodus is klaar.', 3000,
        { label: 'Start', run: () => (restart ? restart() : speakOnly ? startListenMode() : startSpeakMode()) });
    }
    return !hidden;
  } catch (err) {
    console.error(err);
    toast(navigator.onLine === false
      ? `Geen verbinding: ${speakOnly ? 'de stem' : 'de spreekmodus'} moet één keer gedownload worden.`
      : 'Downloaden lukte niet. Probeer het later opnieuw.', 4500);
    return false;
  } finally {
    if (dlg.open) dlg.close();
  }
}

/* ------------------------------------------------------------------ */
/* Luisterles                                                          */
/* ------------------------------------------------------------------ */

/** Wat je in de luisterles hoort: de geselecteerde onderdelen, of anders alle zinnen. */
function itemsForListening(themeIds) {
  const listenEnv = { ...env, ...LISTEN_ENV };
  const base = themeIds.length
    ? data.itemsFor(themeIds.flatMap(id => data.atomsForTheme(id)))
    : data.itemsFor(data.allAtoms().filter(a => a.kind === 'sentence' || a.kind === 'dialogue'));
  const seen = new Set();
  return base.filter(i => !seen.has(i.key) && seen.add(i.key) && supportsAny(i, listenEnv));
}

async function startListenMode(themeIds = [...selected]) {
  audio.arm();
  speech.arm();
  if (!speech.available()) {
    // Zonder stem van de browser kan de stem van de spreekmodus het overnemen.
    const canDownload = voice.supported() && storage.get().settings.speech !== false;
    if (!canDownload) {
      toast('Er is geen Spaanse stem op dit toestel: luisteren lukt hier niet.', 4000);
      return;
    }
    if (storage.get().settings.voice === false && (await voice.installed()).tts) {
      storage.get().settings.voice = true;
      storage.save();
    }
    if (!(await downloadVoice(['tts']))) return;
    refreshVoiceSettings();
    if (!speech.available()) return;
  }
  if (speech.listeningPaused()) {
    toast(`Je zette de luisteroefeningen even op pauze. Ze komen vanzelf terug.`, 3500, {
      label: 'Toch luisteren', run: () => { speech.pauseListening(0); startListenMode(themeIds); },
    });
    return;
  }
  const themes = themeIds;
  const items = itemsForListening(themes);
  if (!items.length) {
    toast('Niets om naar te luisteren in deze selectie.');
    return;
  }
  startLesson(themes, { items, listen: true });
}

async function startSpeakMode(themeIds = [...selected]) {
  audio.arm();
  speech.arm();
  if (!(await downloadVoice())) return;
  const themes = themeIds;
  const items = itemsForSpeaking(themes);
  if (!items.length) {
    toast('Geen zinnen of woorden om na te zeggen in deze selectie.');
    return;
  }
  startLesson(themes, { items, speak: true });
}

async function refreshVoiceSettings() {
  const ok = voice.supported();
  const have = await voice.installed();
  const on = have.tts && have.stt;
  $('#voice-info').textContent = !ok
    ? 'Deze browser kan de spreekmodus niet aan (microfoon of WebAssembly ontbreekt).'
    : on
    ? `Stem en spraakherkenning staan op dit toestel (± ${voice.megabytes(['tts', 'stt'])} MB). Ze werken offline; je stem verlaat je toestel niet.`
    : `Nog niet gedownload (± ${voice.megabytes(['tts', 'stt'])} MB). Na het downloaden spreekt deze stem ook alle andere oefeningen uit.`;
  $('#set-voice').checked = storage.get().settings.voice !== false;
  $('#set-voice').disabled = !have.tts;
  $('#btn-voice-get').hidden = !ok || on;
  $('#btn-voice-remove').hidden = !have.tts && !have.stt;
}

/* Recente fouten opent vanuit de instellingen of vanuit Oefenen; ✕ gaat terug. */
let mistakesFrom = 'screen-settings';
function openRecentMistakes(from = 'screen-settings') {
  mistakesFrom = from;
  renderRecentMistakes();
  show('screen-mistakes');
}

/* ------------------------------------------------------------------ */
/* Gemelde fouten                                                      */
/* ------------------------------------------------------------------ */

/** Alles wat je nodig hebt om de oefening in de data terug te vinden en te
 *  verbeteren: het volledige atoom plus de naam van het thema. */
function reportEntry(id) {
  const atom = data.getAtom(id);
  const reason = storage.getReportReason(id) || undefined;
  if (!atom) return { id, missing: true, reason };
  const theme = data.getTheme(atom.theme);
  const themeLabel = theme && [theme.section, theme.label].filter(Boolean).join(' · ');
  return { ...atom, themeLabel, reason };
}

function reportLabel(atom) {
  switch (atom.kind) {
    case 'vocab': return [atom.es, atom.nl.join(', ')];
    case 'conjugation': return [`${atom.verb} · ${data.PERSON_LABELS[atom.person]}`, atom.form];
    case 'choice': return [atom.prompt, atom.answer];
    case 'reading': return [atom.q, atom.answer];
    case 'numeral': return [atom.label, atom.gen];
    default: return [atom.es ?? atom.rule ?? atom.id, Array.isArray(atom.nl) ? atom.nl.join(', ') : (atom.nl ?? '')];
  }
}

function renderReports() {
  const ids = storage.get().reports;
  const list = $('#reports-list');
  clear(list);
  $('#reports-info').textContent = ids.length
    ? `${ids.length} ${ids.length === 1 ? 'oefening' : 'oefeningen'} gemeld. Tik op een regel voor alle gegevens.`
    : 'Nog geen fouten gemeld. Meld een fout met ⚠️ tijdens of na een les.';
  $('#btn-export').disabled = !ids.length;
  $('#btn-reports-clear').disabled = !ids.length;

  for (const id of ids) {
    const entry = reportEntry(id);
    const [q, a] = entry.missing ? [id, '(niet meer in de cursus)'] : reportLabel(entry);
    const detail = el('pre', { class: 'report-json', hidden: true }, JSON.stringify(entry, null, 2));
    const reason = el('textarea', {
      class: 'report-reason', rows: 2, maxlength: 500,
      placeholder: 'Wat is er mis? (optioneel)',
      'aria-label': `Reden voor melding: ${q}`,
      onchange: e => {
        storage.setReportReason(id, e.target.value);
        detail.textContent = JSON.stringify(reportEntry(id), null, 2);
      },
    });
    reason.value = storage.getReportReason(id);
    const remove = el('button', {
      class: 'icon-btn icon-btn--sm', type: 'button',
      title: 'Melding verwijderen', 'aria-label': `Melding verwijderen: ${q}`,
      onclick: () => { storage.unreport(id); renderReports(); },
    }, '🗑️');
    list.append(reviewRow({ q, a, detail, extras: [remove, reason] }));
  }
}

function openReports() {
  renderReports();
  show('screen-reports');
}

function applyMotionPreference() {
  document.body.classList.toggle('reduce-motion', storage.get().settings.reducedMotion === true);
}

/* ------------------------------------------------------------------ */
/* Opstarten                                                           */
/* ------------------------------------------------------------------ */

function wire() {
  $('#btn-start').addEventListener('click', startFromFab);
  for (const tab of document.querySelectorAll('.tab')) {
    tab.addEventListener('click', () => {
      // Nog eens op het actieve tabblad: terug naar boven.
      if (tab.dataset.screen === homeTab && document.body.classList.contains('on-tab')) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      openTab(tab.dataset.screen);
    });
  }
  $('#btn-reader-close').addEventListener('click', closeBook);
  $('#btn-reader-chapters').addEventListener('click', bookReader.chooseChapter);
  // Onthoud welk onderdeel het laatst aangevinkt of meteen gestart werd.
  const rememberRow = e => {
    const box = e.target.closest('.row')?.querySelector('.row-check');
    if (box) lastRowId = box.id;
  };
  $('#theme-tree').addEventListener('change', rememberRow);
  $('#theme-tree').addEventListener('click', e => { if (e.target.closest('.row-go')) rememberRow(e); });
  // Na het nakijken: wat er nog voorgelezen wordt eerst laten uitspreken,
  // terwijl de oefening nog in beeld staat; pas dan naar de volgende.
  let advancing = false;
  $('#btn-check').addEventListener('click', async () => {
    if (!answered) return doCheck();
    if (advancing) return;
    advancing = true;
    // Kennismakingskaarten (geen feedback) gaan meteen verder.
    try { if (!$('#feedback').hidden) await speech.whenQuiet(); } finally { advancing = false; }
    session.next();
    nextQuestion();
  });

  $('#btn-quit').addEventListener('click', async () => {
    speech.stop();
    stopListening();
    const answered = session?.scored.length ?? 0;
    if (answered && !session.done) {
      const stop = await ask({
        title: 'Les stoppen?',
        text: 'Wat je al beantwoordde, is bewaard.',
        ok: 'Stoppen', cancel: 'Verder oefenen',
      });
      if (!stop) return;
      // Na een paar vragen toch een uitslag: dat werk mag gezien worden.
      if (answered >= 3) {
        session.questions = answered;
        return finishLesson();
      }
    }
    renderTree(); refreshStats(); showHome();
  });
  matchGridKeys($('#screen-match .match-grid'));
  $('#btn-quit-match').addEventListener('click', () => {
    // Wat je al gekoppeld hebt telt mee, ook als je vroeger stopt.
    if (match?.matched) match.finish();
    renderTree(); refreshStats(); showHome();
  });

  document.querySelectorAll('.flash-dirs .chip').forEach(chip =>
    chip.addEventListener('click', () => toggleFlashDirection(chip.dataset.dir)));
  $('#btn-flash-settings').addEventListener('click', () => toggleFlashSettings());
  // Tik buiten het paneeltje: dicht.
  document.addEventListener('pointerdown', e => {
    if ($('#flash-settings').hidden || e.target.closest('#flash-settings, #btn-flash-settings')) return;
    toggleFlashSettings(false);
  });
  $('#btn-flash-flip').addEventListener('click', flipFlashCard);
  $('#btn-flash-known').addEventListener('click', () => gradeFlash(true));
  $('#btn-flash-again').addEventListener('click', () => gradeFlash(false));
  $('#btn-flash-restart').addEventListener('click', () => startFlash());
  const leaveFlash = () => { speech.stop(); flashCard = null; showHome(); };
  $('#btn-quit-flash').addEventListener('click', leaveFlash);
  $('#btn-flash-home').addEventListener('click', leaveFlash);

  $('#btn-home').addEventListener('click', showHome);
  $('#btn-result-mistakes').addEventListener('click', () => startMistakesLesson({ scoped: true }));
  $('#btn-again').addEventListener('click', () => {
    if (lastMode === 'match') return startMatch();
    if (lastLesson?.mistakes) return startMistakesLesson({ scoped: lastMistakesScoped });
    if (lastLesson?.review) return startReviewLesson();
    if (lastLesson?.numbers) return startNumbers(lastLesson.themes);
    if (lastLesson?.speak) return startSpeakMode(lastLesson.themes);
    if (lastLesson?.listen) return startListenMode(lastLesson.themes);
    const themes = lastLesson?.themes ?? [...selected];
    // Dezelfde soorten als de vorige les, ook als die met ▶ bij één soort startte.
    themes.length ? startLesson(themes, { kinds: lastLesson?.kinds }) : showHome();
  });

  $('#btn-report').addEventListener('click', async () => {
    if (!session?.current) return;
    const id = session.current.atomId;
    // Wat je intypte, staat er al: dan zie je bij het nakijken meteen wat er niet aanvaard werd.
    const given = session.results.findLast(r => r.index === session.index)?.given;
    const typed = typeof given === 'string' && given.trim() ? `Mijn antwoord: ${given.trim()}` : '';
    const reason = await ask({
      title: 'Fout in deze oefening melden',
      text: 'Wat is er mis? (mag leeg blijven)',
      input: storage.getReportReason(id) || typed, ok: 'Melden',
    });
    if (reason === null) return;
    storage.report(id);
    storage.setReportReason(id, reason);
    toast('Genoteerd — je kan dit later nakijken via Instellingen.');
  });

  $('#btn-settings').addEventListener('click', openSettings);
  $('#btn-settings-close').addEventListener('click', () => { renderTree(); refreshStats(); showHome(); });

  $('#set-sound').addEventListener('change', e => { storage.get().settings.sound = e.target.checked; storage.save(); });
  $('#set-speech').addEventListener('change', e => { storage.get().settings.speech = e.target.checked; storage.save(); });
  $('#set-voice').addEventListener('change', e => { storage.get().settings.voice = e.target.checked; storage.save(); });
  $('#btn-voice-get').addEventListener('click', async () => {
    if (await downloadVoice()) toast('Stem en spraakherkenning staan op je toestel.');
    refreshVoiceSettings();
  });
  $('#btn-voice-remove').addEventListener('click', async () => {
    const sure = await ask({
      title: 'Spreekmodus van dit toestel halen?',
      text: 'De stem en de spraakherkenning worden verwijderd. Je voortgang blijft. Je kan ze later opnieuw downloaden.',
      ok: 'Verwijderen', danger: true,
    });
    if (!sure) return;
    await voice.remove();
    speech.setNeuralInstalled(false);
    refreshVoiceSettings();
    toast('Verwijderd.');
  });
  $('#set-size').addEventListener('change', e => {
    storage.get().settings.lessonSize = Number(e.target.value);
    storage.save();
  });

  $('#btn-backup').addEventListener('click', () => {
    const blob = new Blob([storage.exportState()], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `vamos-voortgang-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#btn-restore').addEventListener('click', () => $('#restore-file').click());
  $('#restore-file').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const n = storage.importState(await file.text());
      renderTree(); refreshStats(); openSettings();
      toast(`Kopie teruggezet: ${n} ${n === 1 ? 'item' : 'items'} bijgewerkt.`);
    } catch (err) {
      toast(err instanceof SyntaxError ? 'Dat bestand kan ik niet lezen.' : err.message, 3500);
    }
  });

  $('#set-motion').addEventListener('change', e => {
    storage.get().settings.reducedMotion = e.target.checked;
    storage.save();
    applyMotionPreference();
  });

  $('#btn-reports').addEventListener('click', openReports);
  $('#btn-mistakes').addEventListener('click', () => openRecentMistakes());
  $('#btn-mistakes-close').addEventListener('click', () => {
    if (mistakesFrom === 'screen-settings') return openSettings();
    renderPractice();
    showHome();
  });
  $('#btn-mistakes-practice').addEventListener('click', () => startMistakesLesson());
  $('#btn-mistakes-clear').addEventListener('click', async () => {
    if (!storage.getMistakes().length) return;
    if (!await ask({ title: 'Alle recente fouten wissen?', ok: 'Wissen', danger: true })) return;
    storage.clearMistakes();
    renderRecentMistakes();
    toast('Recente fouten gewist.');
  });
  $('#btn-reports-close').addEventListener('click', openSettings);

  $('#btn-reports-clear').addEventListener('click', async () => {
    if (!storage.get().reports.length) return;
    if (!await ask({ title: 'Alle gemelde fouten wissen?', ok: 'Wissen', danger: true })) return;
    storage.clearReports();
    renderReports();
    toast('Meldingen gewist.');
  });

  $('#btn-export').addEventListener('click', async () => {
    const reports = storage.get().reports;
    if (!reports.length) return toast('Nog geen fouten gemeld.');
    const json = JSON.stringify(reports.map(reportEntry), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      toast(`${reports.length} ${reports.length === 1 ? 'melding' : 'meldingen'} gekopieerd.`);
    } catch {
      toast('Kopiëren lukte niet.');
      console.log(json);
    }
  });

  $('#btn-update').addEventListener('click', checkForUpdate);

  $('#btn-reset').addEventListener('click', async () => {
    if (!await ask({
      title: 'Alle voortgang wissen?',
      text: 'Dozen, recente fouten, oefeningen en streak gaan verloren. Je instellingen en gemelde fouten blijven.',
      ok: 'Alles wissen', danger: true,
    })) return;
    storage.resetAll();
    books.forgetPlaces();
    selected.clear();
    renderTree();
    refreshStats();
    applyMotionPreference();
    toast('Voortgang gewist.');
    show('screen-start');
    renderPractice();
    renderBooks();
  });

  // Ctrl+Enter (of Cmd+Enter) klikt altijd op de knop "Controleer"/"Verder",
  // waar de focus ook staat. In de capture-fase, zodat een invoerveld de
  // toets niet eerst zelf afhandelt.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.repeat) return;
    if ($('#dialog').open || !$('#screen-lesson').classList.contains('is-active')) return;
    e.preventDefault();
    e.stopPropagation();
    const btn = $('#btn-check');
    if (!btn.disabled && !(answered && nextLocked)) btn.click();
  }, true);

  // Toetsenbord op de desktop: Enter bevestigt, cijfers kiezen een optie.
  document.addEventListener('keydown', e => {
    // Een open dialoogvenster regelt zijn eigen toetsen.
    if ($('#dialog').open) return;
    if ($('#screen-flash').classList.contains('is-active')) return onFlashKey(e);
    if (!$('#screen-lesson').classList.contains('is-active')) return;
    // De invoervelden bevestigen zelf op Enter (en roepen preventDefault aan).
    // Diezelfde toetsaanslag bubbelt hier naartoe, en `answered` staat dan al
    // op true: zonder deze test sloeg één Enter de uitslag meteen over.
    if (e.defaultPrevented) return;
    // Op het verbeterscherm gaan pijltje rechts en onder ook naar de volgende.
    if (answered && ['Enter', 'ArrowRight', 'ArrowDown'].includes(e.key)) {
      if (nextLocked) { e.preventDefault(); return; }
      e.preventDefault();
      session.next();
      nextQuestion();
      return;
    }
    // Enter op een optie kiest ze én bevestigt meteen, anders moest je na de
    // pijltjes nog naar de knop "Controleer".
    if (e.key === 'Enter' && !answered && document.activeElement?.matches('#question-root .option')) {
      e.preventDefault();
      document.activeElement.click();
      if (!$('#btn-check').disabled) doCheck();
      return;
    }
    // Schuifbord: Enter op een kaartje controleert (in plaats van het een kolom
    // op te schuiven). Pijltjes zonder focus pakken het eerste kaartje; daarna
    // regelt het kaartje zelf boven/onder (rij) en links/rechts (kolom).
    const sortTiles = [...document.querySelectorAll('#question-root .sort-tile:not(:disabled)')];
    if (sortTiles.length && !answered) {
      const onTile = document.activeElement?.matches('#question-root .sort-tile');
      if (e.key === 'Enter' && onTile) {
        e.preventDefault();
        if (!$('#btn-check').disabled) doCheck();
        return;
      }
      if (!onTile && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        sortTiles[0].focus();
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          sortTiles[0].dispatchEvent(new KeyboardEvent('keydown', { key: e.key, bubbles: false }));
        }
        return;
      }
    }
    // Pijltjes lopen rond door de opties en kiezen meteen. De lijst is soms één
    // kolom, soms een raster, dus links/boven en rechts/onder betekenen hetzelfde.
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (step && !answered && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      const opts = [...document.querySelectorAll('#question-root .option:not(:disabled)')];
      if (!opts.length) return;
      e.preventDefault();
      const n = opts.length;
      let current = opts.indexOf(document.activeElement);
      if (current < 0) current = opts.findIndex(o => o.classList.contains('is-selected'));
      const target = opts[current < 0 ? 0 : (current + step + n) % n];
      target.focus();
      target.click();
      return;
    }
    if (/^[1-9]$/.test(e.key) && !answered) {
      const opts = document.querySelectorAll('#question-root .option');
      const target = opts[Number(e.key) - 1];
      if (target && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); target.click(); }
    }
  });
}

/** Zet de knop "Zoeken naar nieuwe versie" na een zoektocht weer klaar. */
function resetUpdateButton() {
  const btn = $('#btn-update');
  btn.disabled = false;
  btn.textContent = 'Zoeken naar nieuwe versie';
}

/** Op vraag van de gebruiker: is er een nieuwere sw.js? Dan installeren en herladen. */
async function checkForUpdate() {
  const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration().catch(() => null);
  // Geen service worker (bv. file:// of lokaal zonder http): gewoon vers laden.
  if (!reg) { location.reload(); return; }
  const btn = $('#btn-update');
  btn.disabled = true;
  btn.textContent = 'Zoeken…';
  try {
    await reg.update();
  } catch {
    toast('Zoeken lukte niet — ben je offline?');
    resetUpdateButton();
    return;
  }
  if (!reg.installing && !reg.waiting) {
    toast(`Je hebt al de nieuwste versie (${VERSION}).`);
    resetUpdateButton();
    return;
  }
  // De nieuwe versie neemt het over (skipWaiting + clients.claim); de
  // controllerchange-handler in boot() herlaadt dan meteen.
  updateRequested = true;
  btn.textContent = 'Nieuwe versie laden…';
}
let updateRequested = false;

async function boot() {
  $('#app-version').textContent = `Versie ${VERSION}`;
  try {
    data.init();
  } catch (err) {
    document.body.innerHTML =
      '<p style="padding:2rem;font:1rem system-ui">Oefendata niet gevonden. Is <code>data/course.js</code> aanwezig?</p>';
    console.error(err);
    return;
  }

  storage.load();
  storage.watchSaveErrors(() =>
    toast('Je voortgang kon niet bewaard worden — is de opslag vol, of zit je in een privévenster?', 6000));
  // Voortgang uit een ander tabblad: boom en tellers bijwerken.
  storage.watch(() => { renderPractice(); renderTree(); refreshStats(); });
  applyMotionPreference();
  wire();
  // Het laatst aangevinkte onderdeel staat er weer; thema's die niet meer bestaan niet.
  const known = new Set(data.tree().flatMap(g => g.themes.map(t => t.id)));
  for (const id of storage.getSelection()) if (known.has(id)) selected.add(id);
  renderTree();
  refreshStats();

  // De stemmenlijst komt asynchroon binnen; daarna kunnen luisteroefeningen mee.
  await speech.init();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // Een nieuwe versie neemt het over zodra ze geïnstalleerd is; de pagina
    // draait dan nog de oude code. Bij de allereerste installatie is er niets
    // te melden.
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updateRequested) { location.reload(); return; }
      if (!hadController) return;
      toast('Er is een nieuwe versie.', 15000, { label: 'Herladen', run: () => location.reload() });
    });
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline is optioneel */ });
  }
}

boot();
