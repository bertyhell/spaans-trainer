/* Getallen, uren, data en prijzen — berekend in plaats van opgeslagen.
 *
 * Een "numeral"-atoom is een soort getal (n.31-99, t.kwartier, p.prijs …),
 * geen vast getal. Bij elke vraag kiest generate() een nieuw voorbeeld, zodat
 * er nooit twee keer hetzelfde komt. De Leitner-doos hoort bij de soort: wie
 * de kwartieren kent, krijgt ze minder vaak.
 *
 * Elk voorbeeld heeft drie gezichten:
 *   display   wat je ziet: "345", "7:15", "15/3", "12,50 €"
 *   words     hoe je het zegt: "trescientos cuarenta y cinco"
 *   accepted  andere juiste schrijfwijzen ("las siete y cuarto" naast "son las …")
 * en isDigits() kijkt een in cijfers getypt antwoord na. Een voluit geschreven
 * of uitgesproken antwoord: zie js/numeralCheck.js.
 *
 * Heeft het atoom `sentences`, dan staat het getal in een zin: sample.sentence
 * is { es: [voor, na], nl: [voor, na] }, met het getal ertussen. */

const UNITS = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve',
  'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve',
];
const TENS = { 3: 'treinta', 4: 'cuarenta', 5: 'cincuenta', 6: 'sesenta', 7: 'setenta', 8: 'ochenta', 9: 'noventa' };
const HUNDREDS = {
  1: 'ciento', 2: 'doscientos', 3: 'trescientos', 4: 'cuatrocientos', 5: 'quinientos',
  6: 'seiscientos', 7: 'setecientos', 8: 'ochocientos', 9: 'novecientos',
};

function below100(n) {
  if (n < 30) return UNITS[n];
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u ? `${TENS[t]} y ${UNITS[u]}` : TENS[t];
}

function below1000(n) {
  if (n === 100) return 'cien';
  if (n < 100) return below100(n);
  const h = Math.floor(n / 100);
  const r = n % 100;
  return r ? `${HUNDREDS[h]} ${below100(r)}` : HUNDREDS[h];
}

/** "uno" wordt "un" vóór een zelfstandig naamwoord of "mil": veintiún euros, un millón. */
export const apocope = words => words
  .replace(/veintiuno$/, 'veintiún')
  .replace(/(^|\s)uno$/, '$1un');

/** Zo hoog gaan de oefeningen. */
export const MAX_NUMBER = 100_000_000;

/** Vrouwelijk: doscientas, una, veintiuna. */
const feminineForm = words => words.replace(/ientos\b/g, 'ientas')
  .replace(/veintiún$/, 'veintiuna').replace(/(^|\s)un$/, '$1una');

/**
 * Een getal (0 – 999 999 999) voluit, in de telvorm: "uno", "veintiuno".
 * @param noun      true vóór een zelfstandig naamwoord: "un", "veintiún".
 * @param feminine  true vóór een vrouwelijk woord: "una", "doscientas". Het
 *                  aantal miljoenen blijft mannelijk: doscientos millones.
 */
export function numberWords(n, { noun = false, feminine = false } = {}) {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new RangeError(`getal buiten bereik: ${n}`);
  if (n >= 1_000_000) {
    const m = Math.floor(n / 1_000_000);
    const rest = n % 1_000_000;
    const head = m === 1 ? 'un millón' : `${apocope(below1000(m))} millones`;
    return rest ? `${head} ${numberWords(rest, { noun, feminine })}` : head;
  }
  let out;
  if (n < 1000) out = below1000(n);
  else {
    const th = Math.floor(n / 1000);
    const r = n % 1000;
    const head = th === 1 ? 'mil' : `${apocope(below1000(th))} mil`;
    out = r ? `${head} ${below1000(r)}` : head;
  }
  if (noun || feminine) out = apocope(out);
  return feminine ? feminineForm(out) : out;
}

/** In cijfers zoals je het leest: 4500, maar 45.000 en 12.345.678. */
export const groupDigits = n => (n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '.'));

/* ------------------------------------------------------------------ */
/* Nederlands                                                          */
/* ------------------------------------------------------------------ */

const NL_UNITS = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien',
  'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const NL_TENS = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];

/** Een getal voluit in het Nederlands: "tweeëntwintig", "vijf miljoen". */
export function dutchWords(n) {
  if (n < 20) return NL_UNITS[n];
  if (n < 100) {
    const u = n % 10;
    const ten = NL_TENS[Math.floor(n / 10)];
    return u ? `${NL_UNITS[u]}${/e$/.test(NL_UNITS[u]) ? 'ën' : 'en'}${ten}` : ten;
  }
  const part = (size, word, sep = '') => {
    const head = Math.floor(n / size);
    const rest = n % size;
    return `${head === 1 && size < 1e6 ? '' : dutchWords(head)}${sep}${word}${rest ? `${size > 100 ? ' ' : ''}${dutchWords(rest)}` : ''}`;
  };
  return n < 1000 ? part(100, 'honderd') : n < 1e6 ? part(1000, 'duizend') : part(1e6, 'miljoen', ' ');
}

/* Aan elkaar of los, met of zonder trema: Nederlandse spelling is hier geen leerstof. */
const squashNl = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s-]/g, '')
  .replace(/(honderd|duizend)en(?=(een|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|elf|twaalf)$)/, '$1');

/** Is dit het getal voluit in het Nederlands? Ook "negentienhonderd…" voor 19xx. */
function isDutch(n, input) {
  const forms = [dutchWords(n)];
  const h = Math.floor(n / 100);
  if (n >= 1100 && n < 10000 && h % 10) {
    const rest = n % 100 ? dutchWords(n % 100) : '';
    forms.push(`${dutchWords(h)}honderd${rest}`);
    if (rest) forms.push(`${dutchWords(h)}${rest}`);
  }
  return forms.some(f => squashNl(f) === squashNl(input));
}

/* ------------------------------------------------------------------ */
/* Het uur                                                             */
/* ------------------------------------------------------------------ */

const hourWord = h => (h === 1 ? 'una' : numberWords(h));

/**
 * "son las siete y cuarto" voor 7:15; na het halfuur telt het volgende uur:
 * 6:45 is "son las siete menos cuarto".
 * @returns {{words: string, accepted: string[]}}
 */
export function timeWords(h, m) {
  const hour = m > 30 ? (h % 12) + 1 : h;
  const rest = m === 0 ? '' : m === 15 ? ' y cuarto' : m === 30 ? ' y media' : m === 45 ? ' menos cuarto'
    : m < 30 ? ` y ${numberWords(m)}` : ` menos ${numberWords(60 - m)}`;
  // Wie kwartier of half in minuten zegt, heeft het ook juist.
  const restAlt = m === 15 ? ' y quince' : m === 30 ? ' y treinta' : m === 45 ? ' menos quince' : null;
  const lead = hour === 1 ? 'es la' : 'son las';
  const core = [`${hourWord(hour)}${rest}`, ...(restAlt ? [`${hourWord(hour)}${restAlt}`] : [])];
  if (m === 0) core.push(`${hourWord(hour)} en punto`);
  const accepted = core.flatMap(c => [`${lead} ${c}`, `${lead.split(' ')[1]} ${c}`, c]);
  // Zoals een digitale klok het leest: "las doce y cuarenta y cinco". Niet
  // fout, maar na het halfuur telt men meestal af van het volgende uur.
  const ownLead = h === 1 ? 'es la' : 'son las';
  const digital = m > 30
    ? [`${ownLead} ${hourWord(h)} y ${numberWords(m)}`, `${ownLead.split(' ')[1]} ${hourWord(h)} y ${numberWords(m)}`, `${hourWord(h)} y ${numberWords(m)}`]
    : [];
  return { words: `${lead} ${core[0]}`, accepted, digital };
}

/* ------------------------------------------------------------------ */
/* Datum en prijs                                                      */
/* ------------------------------------------------------------------ */

export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const NL_MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** @param year  optioneel: "el quince de marzo de mil novecientos ochenta y cuatro" */
export function dateWords(day, month, year = null) {
  const m = MONTHS[month - 1];
  const days = [numberWords(day), ...(day === 1 ? ['primero'] : [])];
  // Vanaf 2000 hoor je zowel "de dos mil cinco" als "del dos mil cinco".
  const tails = year == null ? [''] : [` de ${numberWords(year)}`, ...(year >= 2000 ? [` del ${numberWords(year)}`] : [])];
  return {
    words: `el ${days[0]} de ${m}${tails[0]}`,
    accepted: days.flatMap(d => tails.flatMap(t => [`el ${d} de ${m}${t}`, `${d} de ${m}${t}`])),
  };
}

export function priceWords(euros, cents) {
  const c = numberWords(cents);
  const ce = `${numberWords(cents, { noun: true })} ${cents === 1 ? 'céntimo' : 'céntimos'}`;
  if (!euros && cents) return { words: ce, accepted: [ce] };
  // Na een rond miljoen komt "de": un millón de euros.
  const round = euros && euros % 1_000_000 === 0;
  const e = `${numberWords(euros, { noun: true })}${round ? ' de' : ''} ${euros === 1 ? 'euro' : 'euros'}`;
  if (!cents) return { words: e, accepted: [e] };
  return {
    words: `${e} con ${c}`,
    // Zo zegt men het ook aan de kassa: "doce con cincuenta", "doce cincuenta".
    accepted: [`${e} con ${c}`, `${e} ${c}`, `${e} con ${ce}`, `${e} y ${ce}`, `${e} ${ce}`,
      `${numberWords(euros)} con ${c}`, `${numberWords(euros)} ${c}`],
  };
}

const priceDisplay = (e, c) => (c ? `${groupDigits(e)},${String(c).padStart(2, '0')} €` : `${groupDigits(e)} €`);

/* ------------------------------------------------------------------ */
/* Generatoren per soort                                               */
/* ------------------------------------------------------------------ */

const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const CENTS = [10, 20, 25, 30, 40, 45, 50, 60, 75, 80, 90, 95, 99];

/**
 * Een getal uit het bereik. Boven de duizend even vaak klein als groot (3 200
 * komt even vaak als 74 000), en meestal afgerond zoals in het echt: wie zegt
 * er ooit 73.418.962?
 * @param step  altijd een veelvoud hiervan
 */
function numberIn(min, max, step = null) {
  if (max < 1000 && !step) return rnd(min, max);
  const lo = Math.log(Math.max(1, min));
  const raw = Math.exp(lo + Math.random() * (Math.log(max) - lo));
  const steps = [1, 10, 100, 1000, 10_000, 100_000, 1_000_000].filter(s => s <= raw / 10);
  const by = step ?? Math.max(pick(steps), pick(steps));
  return Math.min(Math.floor(max / by) * by, Math.max(Math.ceil(min / by) * by, Math.round(raw / by) * by));
}

const valueIn = a => a.value ?? numberIn(a.min, a.max, a.step);

export const GENERATORS = {
  number(atom) {
    const n = valueIn(atom);
    // Vóór een naamwoord in een zin: veintiún días, doscientas personas.
    const words = numberWords(n, { noun: Boolean(atom.noun), feminine: atom.noun === 'f' });
    return { kind: 'number', value: n, display: groupDigits(n), words, accepted: [words] };
  },
  year(atom) {
    const n = atom.value ?? rnd(atom.min, atom.max);
    return { kind: 'year', value: n, display: String(n), words: numberWords(n), accepted: [numberWords(n)] };
  },
  time(atom) {
    const h = rnd(1, 12);
    const m = pick(atom.minutes);
    const { words, accepted, digital } = timeWords(h, m);
    return { kind: 'time', value: [h, m], display: `${h}:${String(m).padStart(2, '0')}`, words, accepted, digital };
  },
  /** Met min en max (jaren): een volledige datum. */
  date(atom = {}) {
    const month = rnd(1, 12);
    // 29 februari enkel zonder jaartal: dat bestaat niet elk jaar.
    const year = atom.min != null ? rnd(atom.min, atom.max) : null;
    const day = rnd(1, month === 2 && year == null ? 29 : MONTH_DAYS[month - 1]);
    const { words, accepted } = dateWords(day, month, year);
    return { kind: 'date', value: year == null ? [day, month] : [day, month, year],
      display: [day, month, ...(year == null ? [] : [year])].join('/'), words, accepted };
  },
  price(atom) {
    const euros = numberIn(atom.min ?? 1, atom.max ?? 99, atom.step);
    // Wat veel kost, kost een rond bedrag; onder een euro zijn er altijd centen.
    const cents = euros >= 100 ? 0 : euros && Math.random() < 0.3 ? 0 : pick(CENTS);
    const { words, accepted } = priceWords(euros, cents);
    return { kind: 'price', value: [euros, cents], display: priceDisplay(euros, cents), words, accepted };
  },
};

/** Het gat in een zin van een numeral-atoom. */
export const SLOT = '{n}';

/** Zet een voorbeeld in een zin uit atom.sentences. */
function inSentence(sample, s) {
  const [es, nl] = [s.es, s.nl].map(t => t.split(SLOT));
  // "dos millones de personas": na een rond miljoen komt "de".
  if (s.noun && sample.value && sample.value % 1_000_000 === 0) es[1] = ` de${es[1]}`;
  const out = { ...sample, sentence: { es, nl } };
  // In een zin valt "son" weg: el tren sale a las siete y cuarto.
  if (sample.kind === 'time') out.words = sample.words.replace(/^(es|son) /, '');
  return out;
}

/** Een nieuw voorbeeld voor dit atoom. */
export function generate(atom) {
  if (!atom.sentences) return GENERATORS[atom.gen](atom);
  const s = pick(atom.sentences);
  return inSentence(GENERATORS[atom.gen]({ ...atom, ...s }), s);
}

/** Wat de stem zegt: de hele zin, of enkel het getal. */
export const spokenText = sample =>
  (sample.sentence ? sample.sentence.es.join(sample.words) : sample.words);

/* ------------------------------------------------------------------ */
/* Antwoorden in cijfers                                               */
/* ------------------------------------------------------------------ */

const digitsOnly = s => String(s).replace(/[^\d]/g, '');

/**
 * Kijkt een antwoord in cijfers na. Vergevingsgezind in de schrijfwijze:
 * 7:15, 7.15, 7u15 en 19:15 zijn allemaal kwart over zeven; 12,50, 12.50 en
 * 12,5 € dezelfde prijs; 15/3, 15-03 en 15.3 dezelfde datum.
 */
export function isDigits(sample, input) {
  const raw = String(input ?? '').trim().toLowerCase();
  if (!raw) return false;
  switch (sample.kind) {
    case 'number':
    case 'year': {
      // Duizendtallen mogen met een punt of spatie: 12.000 of 12 000. "3,5 miljoen" mag ook.
      if (/^[\d .]+$/.test(raw)) return Number(digitsOnly(raw)) === sample.value;
      const big = raw.match(/^(\d+)(?:[.,](\d+))?\s*(duizend|miljoen)$/);
      if (big) {
        const size = big[3] === 'miljoen' ? 1_000_000 : 1000;
        return Math.round(Number(`${big[1]}.${big[2] ?? 0}`) * size) === sample.value;
      }
      return isDutch(sample.value, raw);
    }
    case 'time': {
      const m = raw.match(/^(\d{1,2})\s*[:.hu]\s*(\d{2})$/) ?? raw.match(/^(\d{1,2})$/);
      if (!m) return false;
      const [h, min] = [Number(m[1]), Number(m[2] ?? 0)];
      return h % 12 === sample.value[0] % 12 && min === sample.value[1];
    }
    case 'date': {
      const m = raw.match(/^(\d{1,2})\s*[/.\-\s]\s*(\d{1,2}|[a-z]+)(?:\s*[/.\-\s]\s*(\d{4}|\d{2}))?$/);
      if (!m) return false;
      const [day, month, year] = sample.value;
      const given = /^\d/.test(m[2]) ? Number(m[2]) : NL_MONTHS.indexOf(m[2]) + 1;
      const sameYear = year == null ? !m[3] : m[3] === String(year) || m[3] === String(year).slice(-2);
      return Number(m[1]) === day && given === month && sameYear;
    }
    case 'price': {
      // 85 cent, en 350.000 of 350 000 voor een huis.
      const cent = raw.match(/^(\d{1,2})\s*(?:c|cent)$/);
      if (cent) return !sample.value[0] && Number(cent[1]) === sample.value[1];
      const m = raw.replace(/€|eur(o|os)?/g, '').trim().replace(/(\d)[. ](?=\d{3}(?!\d))/g, '$1').match(/^(\d+)(?:[.,](\d{1,2}))?$/);
      if (!m) return false;
      const cents = m[2] ? Number(m[2].padEnd(2, '0')) : 0;
      return Number(m[1]) === sample.value[0] && cents === sample.value[1];
    }
    default:
      return false;
  }
}

/** Wat je typt bij een cijferantwoord, als voorbeeld in het invoerveld. */
const DIGIT_PLACEHOLDER = { number: '123', year: '1999', time: '7:15', date: '15/3', price: '12,50' };
export const digitPlaceholder = ({ kind, value }) =>
  (kind === 'date' && value.length === 3 ? '15/3/1999' : DIGIT_PLACEHOLDER[kind]);

/**
 * Drie verwarrende alternatieven in cijfers: sesenta/setenta, quinientos/
 * cincuenta, een uur te vroeg of te laat, dag en maand omgedraaid.
 */
export function confusables(sample) {
  const out = new Set();
  const add = v => { if (v !== sample.display) out.add(v); };
  switch (sample.kind) {
    case 'number':
    case 'year': {
      const n = sample.value;
      const fmt = v => (sample.kind === 'year' ? String(v) : groupDigits(v));
      const swap = { 6: 7, 7: 6, 5: 4, 4: 5, 2: 3, 3: 2, 9: 8, 8: 9 };
      const s = String(n);
      // Eén cijfer verwisseld met zijn "klankbuur": sesenta ↔ setenta.
      for (let i = 0; i < s.length && out.size < 2; i++) {
        if (swap[s[i]] != null) add(fmt(Number(s.slice(0, i) + swap[s[i]] + s.slice(i + 1))));
      }
      // Een nul te veel of te weinig: cien mil ↔ un millón.
      if (n >= 10000) for (const v of [n / 10, n * 10]) if (Number.isInteger(v) && v <= MAX_NUMBER) add(fmt(v));
      // quinientos ↔ cincuenta: honderdtal en tiental door elkaar.
      if (n >= 100 && n < 1000 && n % 100 === 0) add(fmt(n / 10));
      for (const v of [n + 10, n - 10, n + 1, n - 1, n + 2, n + 20]) if (v >= 0) add(fmt(v));
      break;
    }
    case 'time': {
      const [h, m] = sample.value;
      const fmt = (hh, mm) => `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')}`;
      if (m > 30) add(fmt(h + 1, m));                    // "siete menos cuarto" ≠ 7:45
      if (m) add(fmt(h, 60 - m));
      add(fmt(h + 1, m));
      add(fmt(h - 1, m));
      add(fmt(h, (m + 15) % 60));
      break;
    }
    case 'date': {
      const [d, mo, y] = sample.value;
      const fmt = (dd, mm, yy = y) => [dd, mm, ...(y == null ? [] : [yy])].join('/');
      // Met een jaartal erbij: 1964 of 1974.
      if (y != null) add(fmt(d, mo, y % 100 >= 10 ? y - 10 : y + 10));
      if (mo <= 12 && d <= 12 && d !== mo) add(fmt(mo, d));
      add(fmt(d, (mo % 12) + 1));
      add(fmt((d % 28) + 1, mo));
      add(fmt(d, ((mo + 10) % 12) + 1));
      break;
    }
    case 'price': {
      const [e, c] = sample.value;
      const fmt = priceDisplay;
      if (e >= 1000) {
        // Een duur bedrag: dezelfde buren als het getal zelf.
        for (const v of confusables({ kind: 'number', value: e, display: groupDigits(e) })) add(`${v} €`);
        break;
      }
      add(fmt(e, c ? 0 : 50));
      add(fmt(e + 10, c));
      // Bij 1 € kan er geen euro af en bij 95 cent geen 5 cent bij: dan de andere kant op,
      // anders valt een buur samen met de prijs zelf of met 1 € (en zijn er maar twee).
      add(fmt(e > 1 ? e - 1 : e + 1, c));
      add(fmt(e, c + 5 < 100 ? c + 5 : c - 5));
      break;
    }
  }
  return [...out].slice(0, 3);
}
