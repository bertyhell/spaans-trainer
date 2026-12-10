/* De lezer van het tabblad Boeken.
 *
 * Eén hoofdstuk tegelijk in beeld. Elke zin (bij een gedicht: elke regel) is
 * een eigen <span>, en elk woord is aantikbaar voor zijn betekenis (de
 * woordenlijst van het boek, anders de cursus). Onderaan: van het begin van het
 * hoofdstuk, vorige zin, en voorlezen / pauze. Het voorlezen gaat zin per zin
 * (speech.reader) en loopt aan het einde door naar het volgende hoofdstuk.
 *
 * Waar je bent, onthoudt js/books.js: de zin die voorgelezen wordt, of — als
 * er niets speelt — de bovenste zin die je in beeld hebt. Die zin is licht
 * gemarkeerd: daar begint ▶. */

import { el, clear, PLAY_SVG } from './dom.js';
import { glossInto, hideGloss } from './gloss.js';
import { ICONS } from './readAloud.js';
import * as speech from './speech.js';
import * as books from './books.js';
import { splitSentences } from './books.js';

const $ = sel => document.querySelector(sel);

/* ------------------------------------------------------------------ */

let book = null;          // de catalogusregel
let text = null;          // {chapters, glossary}
let lookup = null;
let chapter = 0;
let parts = [];           // [{say, node}] van het hoofdstuk in beeld
let mark = 0;             // de zin waar ▶ begint
let player = null;
let mainBtn = null;
let backBtn = null;
let onLeave = () => {};
let lastManualScroll = 0;
let wakeLock = null;

/**
 * Opent een boek waar je gebleven was.
 * @param leave  wat ✕ doet (terug naar de boekenplank)
 */
export async function open(id, { leave }) {
  onLeave = leave;
  book = books.bookById(id);
  if (!book) return false;
  speech.arm();
  $('#reader-book').textContent = book.title;
  $('#reader-chapter').textContent = '';
  $('#reader-count').textContent = '';
  $('#reader-text').replaceChildren(el('p', { class: 'reader-loading' }, 'Het boek wordt geladen…'));
  clear($('#reader-nav'));
  clear($('#reader-controls'));
  $('#reader-note').hidden = true;

  try {
    text = await books.loadText(book);
  } catch {
    return false;
  }
  if (book?.id !== id) return true;   // intussen een ander boek gekozen
  lookup = books.glossLookup(text);
  const place = books.placeIn(id);
  showChapter(place && !place.finished ? place.chapter : 0, place && !place.finished ? place.part : 0);
  return true;
}

/** Het boek dicht: voorlezen stoppen. */
export function close() {
  player?.stop();
  player = null;
  releaseWake();
  hideGloss();
  book = null;
}

/* ------------------------------------------------------------------ */
/* Een hoofdstuk tekenen                                               */
/* ------------------------------------------------------------------ */

function showChapter(index, part = 0, { play = false } = {}) {
  player?.stop();
  hideGloss();
  const chapters = text.chapters;
  chapter = Math.max(0, Math.min(index, chapters.length - 1));
  const ch = chapters[chapter];

  $('#reader-chapter').textContent = ch.title;
  $('#reader-count').textContent = `${chapter + 1}/${chapters.length}`;
  $('#btn-reader-chapters').setAttribute('aria-label', `${book.title}, ${ch.title}. Kies een hoofdstuk`);

  parts = [];
  const root = $('#reader-text');
  const nodes = [glossInto(el('h2', { class: 'reader-title' }), ch.title, lookup)];
  for (const block of ch.blocks) {
    if (typeof block === 'string') {
      const p = el('p', {});
      for (const s of splitSentences(block)) addPart(p, s);
      nodes.push(p);
    } else if (block.h) {
      const h = el('h3', { class: 'reader-sub' });
      // Een sterretjesrij of een Romeins cijfer lees je niet voor.
      if (block.h === '* * *' || /^[IVXLC]+\.?$/.test(block.h)) h.textContent = block.h;
      else addPart(h, block.h);
      nodes.push(h);
    } else if (block.v) {
      const p = el('p', { class: 'reader-verse' });
      for (const line of block.v.split('\n')) addPart(p, line);
      nodes.push(p);
    }
  }
  root.replaceChildren(...nodes);
  renderNav();
  renderControls();

  mark = Math.max(0, Math.min(part, parts.length - 1));
  showMark();
  if (part > 0) parts[mark]?.node.scrollIntoView({ block: 'center' });
  else window.scrollTo(0, 0);
  books.savePlace(book.id, chapter, mark);
  if (play) startAt(0);
}

function addPart(parent, sentence) {
  const say = sentence.trim();
  if (!say) return;
  const node = glossInto(el('span', { class: 'say-part' }), say, lookup);
  parts.push({ say, node });
  parent.append(node);
  const tail = sentence.slice(sentence.trimEnd().length);
  if (tail) parent.append(tail);
}

function renderNav() {
  const nav = $('#reader-nav');
  const last = chapter === text.chapters.length - 1;
  nav.replaceChildren(
    chapter > 0 ? el('button', {
      class: 'btn btn--ghost', type: 'button', onclick: () => showChapter(chapter - 1),
    }, '← Vorig hoofdstuk') : null,
    last ? el('p', { class: 'reader-end' }, 'Fin — het einde van het boek.') : el('button', {
      class: 'btn btn--primary', type: 'button', onclick: () => showChapter(chapter + 1),
    }, 'Volgend hoofdstuk →'),
  );
}

/* ------------------------------------------------------------------ */
/* Voorlezen                                                           */
/* ------------------------------------------------------------------ */

const control = (cls, label, icon, act) => el('button', {
  class: `speaker read-ctl ${cls}`, type: 'button', 'aria-label': label, title: label, onclick: act,
}, el('span', { class: 'read-ctl-icon', 'aria-hidden': 'true', html: icon }));

function renderControls() {
  const box = $('#reader-controls');
  const note = $('#reader-note');
  if (!speech.available()) {
    clear(box);
    note.hidden = false;
    note.textContent = 'Voorlezen kan niet: er is geen Spaanse stem op dit toestel. '
      + 'In Instellingen → Spreekmodus kan je er een downloaden.';
    player = mainBtn = backBtn = null;
    return;
  }
  note.hidden = true;
  player = speech.reader(parts.map(p => p.say), { onChange: onPlayer, onEnd: chapterDone });

  const restart = control('read-restart', 'Van het begin van het hoofdstuk', ICONS.restart, () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    startAt(0);
  });
  backBtn = control('read-back', 'Vorige zin', ICONS.back, () => {
    const st = player.state;
    startAt(Math.max(0, (st.done ? mark : st.current) - 1));
  });
  mainBtn = control('read-aloud', 'Lees voor', PLAY_SVG, () => {
    const st = player.state;
    if (st.done) startAt(mark);
    // Gepauzeerd en intussen elders gaan lezen: dan vanaf daar.
    else if (st.paused) (mark === st.current ? player.resume() : startAt(mark));
    else player.pause();
  });
  box.replaceChildren(restart, backBtn, mainBtn);
  onPlayer(player.state);
}

function startAt(i) {
  if (!player) return;
  speech.arm();
  mark = i;
  lastManualScroll = 0;
  player.play(i);
}

function onPlayer({ current, generating, waiting, paused, done }) {
  parts.forEach(({ node }, i) => {
    node.classList.toggle('is-playing', i === current && !waiting);
    node.classList.toggle('is-generating', i === generating && (i !== current || waiting));
  });
  if (current >= 0 && current !== mark) {
    mark = current;
    showMark();
    books.savePlace(book.id, chapter, mark);
  }
  if (current >= 0 && !paused) follow(parts[current].node);

  const state = done ? 'idle' : paused ? 'paused' : waiting ? 'waiting' : 'playing';
  if (mainBtn) {
    mainBtn.dataset.state = state;
    mainBtn.setAttribute('aria-busy', String(state === 'waiting'));
    const [label, icon] = state === 'idle' ? ['Lees voor', PLAY_SVG]
      : state === 'paused' ? ['Verder voorlezen', PLAY_SVG]
      : ['Pauzeer', ICONS.pause];
    mainBtn.setAttribute('aria-label', label);
    mainBtn.title = label;
    mainBtn.firstChild.innerHTML = icon;
  }
  if (state === 'playing' || state === 'waiting') holdWake();
  else releaseWake();
}

/** Het hoofdstuk is helemaal voorgelezen: door naar het volgende. */
function chapterDone() {
  if (!book) return;
  if (chapter < text.chapters.length - 1) {
    showChapter(chapter + 1, 0, { play: true });
  } else {
    books.savePlace(book.id, chapter, parts.length - 1, { finished: true });
  }
}

function showMark() {
  parts.forEach(({ node }, i) => node.classList.toggle('is-mark', i === mark));
}

/* ------------------------------------------------------------------ */
/* Scrollen                                                            */
/* ------------------------------------------------------------------ */

/** Het stuk van het scherm tussen de kop en de knoppenbalk. */
function viewport() {
  const top = $('#screen-reader .topbar').getBoundingClientRect().bottom;
  const bottom = $('#reader-bar').getBoundingClientRect().top;
  return { top, bottom };
}

/** De zin die voorgelezen wordt in beeld houden — tenzij je net zelf scrolde
 *  of een woordbetekenis openstaat. */
function follow(node) {
  if (Date.now() - lastManualScroll < 5000 || document.querySelector('.gloss-pop')) return;
  const { top, bottom } = viewport();
  const r = node.getBoundingClientRect();
  if (r.top >= top + 8 && r.bottom <= bottom - 8) return;
  const target = window.scrollY + r.top - top - (bottom - top) * 0.25;
  window.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
}

/* Zelf gescrold terwijl er niets speelt: ▶ begint dan bij de bovenste zin in
 * beeld, tenzij de gemarkeerde zin nog zichtbaar is. */
let scrollTimer = null;
function onScrolled() {
  if (!book || !parts.length || !$('#screen-reader').classList.contains('is-active')) return;
  const st = player?.state;
  if (st && !st.done && !st.paused) return;
  const { top, bottom } = viewport();
  const visible = n => { const r = n.getBoundingClientRect(); return r.bottom > top && r.top < bottom; };
  if (visible(parts[mark].node)) return;
  const first = parts.findIndex(p => p.node.getBoundingClientRect().top >= top);
  if (first < 0) return;
  mark = first;
  showMark();
  books.savePlace(book.id, chapter, mark);
}

if (typeof window !== 'undefined') {
  const manual = () => { lastManualScroll = Date.now(); };
  window.addEventListener('wheel', manual, { passive: true });
  window.addEventListener('touchmove', manual, { passive: true });
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) manual();
  });
  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(onScrolled, 250);
  }, { passive: true });
  // Het scherm mag niet uitgaan midden in een hoofdstuk; na terugkomen opnieuw vragen.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wakeLock === 'lost') holdWake();
  });
}

async function holdWake() {
  if (wakeLock && wakeLock !== 'lost') return;
  try {
    wakeLock = await navigator.wakeLock?.request('screen') ?? null;
    wakeLock?.addEventListener('release', () => { if (wakeLock) wakeLock = 'lost'; });
  } catch { wakeLock = null; }
}

function releaseWake() {
  const lock = wakeLock;
  wakeLock = null;
  if (lock && lock !== 'lost') lock.release().catch(() => {});
}

/* ------------------------------------------------------------------ */
/* Hoofdstukken kiezen                                                 */
/* ------------------------------------------------------------------ */

export function chooseChapter() {
  if (!text) return;
  const dlg = $('#chapter-dialog');
  const list = $('#chapter-list');
  list.replaceChildren(...text.chapters.map((ch, i) => el('li', {},
    el('button', {
      type: 'button', 'aria-current': String(i === chapter),
      onclick: () => { dlg.close(); if (i !== chapter) showChapter(i); },
    },
      el('span', { class: 'chapter-n' }, `${i + 1}.`),
      el('span', { lang: 'es' }, ch.title),
      i < chapter ? el('span', { class: 'chapter-read', 'aria-label': 'gelezen' }, '✓') : null))));
  dlg.showModal();
  list.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'center' });
}

export const leave = () => onLeave();
