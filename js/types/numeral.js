/* Getallen, uren, data en prijzen — elke keer een ander voorbeeld.
 *
 * numeralSpeak     (maken)     je ziet 345, een klok, 15/3 of 12,50 € en zegt het
 *                              hardop. De belangrijkste vorm: schrijven doet ook
 *                              een Spanjaard in cijfers, zeggen moet je kunnen
 * numeralListen    (herkennen) je hoort het en typt het in cijfers — de vaardigheid
 *                              die je aan de kassa of de telefoon nodig hebt
 * numeralDictation (maken)     je hoort het en typt het voluit in het Spaans
 * numeralWrite     (maken)     je ziet het in cijfers en typt het voluit
 * numeralRead      (herkennen) je leest het voluit en kiest de cijfers, met
 *                              verraderlijke buren: sesenta of setenta, siete
 *                              menos cuarto of 7:45
 *
 * Staat het getal in een zin (sample.sentence), dan zie of hoor je de hele zin.
 * Zie js/numerals.js voor het rekenwerk en js/numeralCheck.js voor het nakijken. */

import { el, shuffle, optionList, accentBar, playIcon } from '../dom.js';
import { cantListen } from '../listenUi.js';
import { generate, spokenText, isDigits, confusables, digitPlaceholder } from '../numerals.js';
import { checkWritten, matchSpoken, spokenNumberWords, heardWords } from '../numeralCheck.js';
import { hintLadder } from '../hintLadder.js';
import { ipaWords } from '../phonetic.js';
import * as recognition from '../recognition.js';
import * as voice from '../voice/index.js';
import { record, errorText as recordError } from '../voice/recorder.js';
import { micPanel } from './speak.js';

const isNumeral = item => item.atom.kind === 'numeral';

const WRITE_PROMPT = {
  number: 'Schrijf het getal voluit',
  year: 'Lees het jaartal voor: schrijf het voluit',
  time: '¿Qué hora es? Schrijf het uur voluit',
  date: '¿Qué fecha es? Schrijf de datum voluit',
  price: '¿Cuánto cuesta? Schrijf de prijs voluit',
};

const SPEAK_PROMPT = {
  number: 'Zeg dit getal hardop in het Spaans',
  year: 'Zeg dit jaartal hardop in het Spaans',
  time: '¿Qué hora es? Zeg het uur hardop',
  date: '¿Qué fecha es? Zeg de datum hardop',
  price: '¿Cuánto cuesta? Zeg de prijs hardop',
};

/** Een wijzerplaat als inline SVG, met het uur ook in cijfers voor een schermlezer. */
export function clockFace([h, m]) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100');
  svg.setAttribute('class', 'clock');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Klok: ${h}:${String(m).padStart(2, '0')}`);
  const add = (tag, attrs) => {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
    return n;
  };
  add('circle', { r: 46, class: 'clock-rim' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const long = i % 3 === 0;
    add('line', {
      x1: Math.sin(a) * (long ? 34 : 38), y1: -Math.cos(a) * (long ? 34 : 38),
      x2: Math.sin(a) * 42, y2: -Math.cos(a) * 42, class: long ? 'clock-tick clock-tick--long' : 'clock-tick',
    });
  }
  const hand = (deg, len, cls) => {
    const a = (deg * Math.PI) / 180;
    add('line', { x1: 0, y1: 0, x2: Math.sin(a) * len, y2: -Math.cos(a) * len, class: cls });
  };
  hand(((h % 12) + m / 60) * 30, 22, 'clock-hand clock-hand--hour');
  hand(m * 6, 34, 'clock-hand clock-hand--minute');
  add('circle', { r: 3, class: 'clock-pin' });
  return svg;
}

/** Wat je ziet: een klok voor een uur, anders groot in cijfers. */
function shownValue(sample) {
  if (sample.kind === 'time') {
    return el('div', { class: 'q-prompt q-prompt--clock' }, clockFace(sample.value),
      el('span', { class: 'clock-digital' }, sample.display));
  }
  return el('div', { class: 'q-prompt' }, el('span', { class: 'q-word q-number' }, sample.display));
}

/** De zin met `middle` (cijfers, woorden of een gat) op de plaats van het getal. */
const sentenceLine = (sample, lang, middle) => {
  const [before, after] = sample.sentence[lang];
  return el('span', { lang }, before, el('strong', { class: 'q-slot' }, middle), after);
};
const sentenceBox = (...children) => el('div', { class: 'q-prompt q-prompt--sentence' }, ...children);
const GAP = '…………';

/** De zin in het Nederlands, met het getal in cijfers: onder de uitslag. */
const translationOf = sample => (sample.sentence ? sample.sentence.nl.join(sample.display) : null);

/** ▶ en 🐢 voor een getal of de zin waarin het staat; speelt meteen af. */
function numeralPlayers(sample, ctx) {
  const play = rate => ctx.speech.speak(spokenText(sample), { rate });
  ctx.speech.autoplay(() => play(0.9));
  return el('div', { class: 'q-prompt q-prompt--audio' },
    el('button', { class: 'play-big', type: 'button', 'aria-label': 'Speel opnieuw af', onclick: () => ctx.speech.tap(() => play(0.9)) }, playIcon()),
    el('button', { class: 'play-slow', type: 'button', 'aria-label': 'Speel traag af', onclick: () => ctx.speech.tap(() => play(0.6)) }, '🐢'));
}

/** Kijkt een voluit getypt antwoord na, met een woordje uitleg bij het uur. */
function checkTyped(sample, input) {
  const r = checkWritten(sample, input);
  if (!r.correct && sample.digital?.length && checkWritten({ words: sample.words, accepted: sample.digital }, input).correct) {
    return { correct: true, almost: true, expected: r.expected, note: `Klopt, maar na het halfuur tel je meestal af: ${sample.words}.` };
  }
  return r;
}

const LETTER_KEYS = ['á', 'é', 'í', 'ó', 'ú', 'ñ'];

function textInput(ctx, { lang, placeholder, label, inputmode = null }) {
  const input = el('input', {
    class: 'answer-input', type: 'text', lang, inputmode,
    autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
    placeholder, 'aria-label': label,
    oninput: () => ctx.ready(input.value.trim().length > 0),
    onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } },
  });
  return input;
}

const mark = (input, { correct, almost, close }) => {
  input.disabled = true;
  input.classList.add(almost || close ? 'is-almost' : correct ? 'is-correct' : 'is-wrong');
};

/* ------------------------------------------------------------------ */
/* Hardop zeggen                                                       */
/* ------------------------------------------------------------------ */

const ATTEMPTS = 3;

/** Luisteren met Whisper op het toestel, voor een browser zonder herkenning. */
function listenOnDevice(text) {
  const rec = record();
  return {
    stop: () => rec.stop(),
    done: rec.done
      .then(audio => voice.check(text, audio))
      .then(r => [r.heard].filter(Boolean))
      .then(heard => (heard.length ? heard : Promise.reject('no-speech')), err => Promise.reject(err?.code ?? err)),
  };
}

/** Het getal voluit, elk woord met zijn klankschrift; na een poging gekleurd. */
function saidWords(sample, heard) {
  const words = ipaWords(sample.words).filter(w => w.ipa != null);
  const ok = heard ? heardWords(spokenNumberWords(heard, sample.kind), sample.words) : [];
  return el('div', { class: 'say-card' },
    el('div', { class: 'say-line', lang: 'es' }, words.map((w, i) =>
      el('span', { class: `say-word${heard ? (ok[i] ? ' is-ok' : ' is-miss') : ''}` },
        el('span', { class: 'say-es' }, w.text),
        el('span', { class: 'say-ipa', 'aria-label': `uitspraak ${w.ipa}` }, w.ipa)))));
}

export const numeralSpeak = {
  id: 'numeralSpeak',
  label: 'Zeg het getal',

  // De herkenning van de browser, of Whisper als dat al geladen is.
  supports: (item, env) => isNumeral(item) && !env.noSpeaking && (recognition.supported() || voice.ready('stt')),

  render(item, root, ctx) {
    const sample = generate(item.atom);
    let best = null;
    let tries = 0;
    let finished = false;

    root.append(el('p', { class: 'q-instruction' },
      sample.sentence ? 'Zeg de zin hardop in het Spaans (enkel het getal mag ook)' : SPEAK_PROMPT[sample.kind]));
    if (sample.sentence) {
      root.append(sentenceBox(sentenceLine(sample, 'es', sample.display)),
        el('p', { class: 'q-hint', lang: 'nl' }, translationOf(sample)));
    } else root.append(shownValue(sample));

    const onHeard = heard => {
      if (finished) return null;
      tries++;
      best = matchSpoken(sample, heard);
      ctx.ready(true);
      if (best.correct || tries >= ATTEMPTS) { ctx.submit(); return null; }
      return `Ik hoorde: „${best.heard}”. Probeer nog eens (${tries + 1}/${ATTEMPTS}).`;
    };
    const mic = micPanel(ctx, onHeard, recognition.supported() ? {} : {
      listen: () => listenOnDevice(spokenText(sample)), errorText: recordError,
    });
    const hint = hintLadder(sample.words);
    root.append(mic.node, hint.node);

    return {
      focus() { mic.focus(); },
      check() {
        finished = true;
        const correct = Boolean(best?.correct);
        return hint.apply({
          correct, expected: `${sample.display} = ${sample.words}`, given: best?.heard ?? '',
          note: correct ? (tries > 1 ? `Gelukt bij poging ${tries}.` : null) : best ? `Ik hoorde: „${best.heard}”` : null,
        });
      },
      reveal() {
        mic.close();
        hint.disable();
        // Zien welk woord misliep, en horen hoe het klinkt.
        mic.node.replaceWith(saidWords(sample, best && !best.correct ? best.heard : null),
          el('div', { class: 'say-play' },
            el('button', { class: 'say-btn', type: 'button', onclick: () => ctx.speech.tap(() => ctx.speech.speak(sample.words)) }, playIcon(), ' Luister'),
            el('button', { class: 'say-btn', type: 'button', onclick: () => ctx.speech.tap(() => ctx.speech.speak(sample.words, { rate: 0.6 })) }, '🐢 Traag')));
        ctx.speech.speak(spokenText(sample));
      },
    };
  },
};

/* ------------------------------------------------------------------ */
/* Schrijven, luisteren en lezen                                       */
/* ------------------------------------------------------------------ */

/** Invoerveld, accentbalk en hint voor een voluit getypt getal. */
function spellOut(sample, root, ctx) {
  const input = textInput(ctx, { lang: 'es', placeholder: 'en español…', label: 'Voluit in het Spaans' });
  const hint = hintLadder(sample.words);
  root.append(input, accentBar(input, () => ctx.ready(input.value.trim().length > 0), LETTER_KEYS), hint.node);
  return {
    focus() { input.focus(); },
    check: () => hint.apply({ ...checkTyped(sample, input.value),
      expected: `${sample.display} = ${sample.words}`, given: input.value, translation: translationOf(sample) }),
    reveal(result) { mark(input, result); hint.disable(); },
  };
}

export const numeralWrite = {
  id: 'numeralWrite',
  label: 'Schrijf voluit',

  supports: isNumeral,

  render(item, root, ctx) {
    const sample = generate(item.atom);
    root.append(el('p', { class: 'q-instruction' }, sample.sentence ? 'Vul de zin aan: schrijf voluit wat er ontbreekt' : WRITE_PROMPT[sample.kind]));
    if (sample.sentence) {
      root.append(sentenceBox(sentenceLine(sample, 'es', GAP)), el('p', { class: 'q-hint' }, sentenceLine(sample, 'nl', sample.display)));
    } else root.append(shownValue(sample));
    const form = spellOut(sample, root, ctx);
    return {
      ...form,
      reveal(result) {
        form.reveal(result);
        // Na afloop: hoor hoe het klinkt.
        ctx.speech.speak(spokenText(sample));
      },
    };
  },
};

export const numeralDictation = {
  id: 'numeralDictation',
  label: 'Luister en schrijf voluit',

  supports: (item, { speech }) => isNumeral(item) && speech.available(),

  render(item, root, ctx) {
    const sample = generate(item.atom);
    root.append(el('p', { class: 'q-instruction' }, 'Wat hoor je? Schrijf het voluit in het Spaans.'), numeralPlayers(sample, ctx));
    if (sample.sentence) root.append(sentenceBox(sentenceLine(sample, 'es', GAP)));
    const form = spellOut(sample, root, ctx);
    root.append(cantListen(ctx));
    return form;
  },
};

export const numeralListen = {
  id: 'numeralListen',
  label: 'Luister en schrijf in cijfers',

  supports: (item, { speech }) => isNumeral(item) && speech.available(),

  render(item, root, ctx) {
    const sample = generate(item.atom);
    root.append(el('p', { class: 'q-instruction' }, 'Wat hoor je? Schrijf het in cijfers.'), numeralPlayers(sample, ctx));
    if (sample.sentence) root.append(sentenceBox(sentenceLine(sample, 'nl', GAP)));

    const input = textInput(ctx, {
      lang: 'nl', placeholder: `bv. ${digitPlaceholder(sample)}`, label: 'In cijfers',
      // Een uur of datum heeft een : of / nodig, en die staat niet op het cijferklavier.
      inputmode: { number: 'numeric', year: 'numeric', price: 'decimal' }[sample.kind] ?? null,
    });
    root.append(input, cantListen(ctx));

    return {
      focus() { input.focus(); },
      check() {
        const correct = isDigits(sample, input.value);
        return { correct, expected: `${sample.display} — ${sample.words}`, given: input.value, note: null, translation: translationOf(sample) };
      },
      reveal(result) { mark(input, result); },
    };
  },
};

export const numeralRead = {
  id: 'numeralRead',
  label: 'Lees en kies',

  supports: isNumeral,

  render(item, root, ctx) {
    const sample = generate(item.atom);
    const options = shuffle([sample.display, ...confusables(sample)]);
    root.append(
      el('p', { class: 'q-instruction' }, 'Welk getal staat er?'),
      sentenceBox(sample.sentence ? sentenceLine(sample, 'es', sample.words) : el('strong', { lang: 'es' }, sample.words)),
    );
    const opts = optionList(options, { compact: true, onChoose: () => ctx.ready(true) });
    root.append(opts.list);
    return {
      focus: opts.focus,
      check: () => ({ correct: opts.chosen() === sample.display, expected: `${sample.words} = ${sample.display}`,
        given: opts.chosen(), note: null, translation: translationOf(sample) }),
      reveal() { opts.reveal(sample.display); ctx.speech.speak(spokenText(sample)); },
    };
  },
};
