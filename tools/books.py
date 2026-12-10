#!/usr/bin/env python3
"""Maakt de boeken van het tabblad Boeken uit Project Gutenberg.

    python3 -I tools/books.py

Haalt de HTML-uitgave van elk boek op (eenmalig, in .cache/books/), knipt de
Spaanse tekst eruit (zonder inleiding, noten, oefeningen en woordenlijst),
deelt ze in hoofdstukken en schrijft:

    books/<id>.json     de tekst, per hoofdstuk
    books/covers/<id>.jpg
    data/books.js       de catalogus (window.BOOKS), voor de boekenplank

De woordenlijst per boek (de betekenis van woorden die de cursus niet kent)
voegt tools/book-glossary.mjs daarna toe; dit script laat ze staan.

Oude spelling: vóór 1952 kregen a, o, e (los woord), fué, dió ... een accent.
Die accenten vallen weg, anders spreekt de stem ze verkeerd uit en vindt de
woordenlijst ze niet. De Alhambra (1833) krijgt daarnaast de accenten die toen
nog ontbraken (razon → razón) en j voor g of x (viage → viaje)."""

import html
import json
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / '.cache' / 'books'
OUT = ROOT / 'books'

# Een hoofdstuk langer dan dit wordt in delen geknipt: zo blijft een
# leesbeurt kort en springt "van het begin" niet tien minuten terug.
MAX_WORDS = 1600


# --------------------------------------------------------------------------
# HTML -> blokken
# --------------------------------------------------------------------------

SKIP_CLASS = re.compile(r'pagenum|linenum|lineno|fnanchor|tnote|caption|pg-boilerplate')
VERSE_CLASS = re.compile(r'\bstanza\b')
BLOCK_TAGS = {'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'td'}


class Blocks(HTMLParser):
    """Platte lijst van blokken: {'t': 'p'|'h1'..'h6'|'v', 'cls', 'text'}.
    'v' is een strofe of gedicht: regels gescheiden door \\n."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks, self.stack, self.cur, self.skip = [], [], None, 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get('class') or ''
        if tag == 'br':
            if self.cur is not None and not self.skip:
                self.cur['text'].append('\n' if self.cur['t'] == 'v' else ' ')
            return
        if tag in ('img', 'hr', 'meta', 'link', 'input', 'col'):
            return
        href = a.get('href', '')
        skipping = (tag in ('script', 'style', 'sup', 'head') or bool(SKIP_CLASS.search(cls))
                    or (tag == 'a' and href.startswith('#') and re.search(r'foot|note|fn', href, re.I)))
        self.stack.append((tag, skipping))
        if skipping:
            self.skip += 1
        if self.skip:
            return
        verse = tag == 'div' and VERSE_CLASS.search(cls)
        if self.cur is None and (tag in BLOCK_TAGS or verse):
            kind = 'v' if verse or tag == 'td' else ('p' if tag in ('p', 'li') else tag)
            self.cur = {'t': kind, 'cls': cls, 'text': [], 'depth': len(self.stack)}
        elif self.cur is not None and tag in BLOCK_TAGS:
            self.cur['text'].append(' ')

    def handle_endtag(self, tag):
        if tag in ('br', 'img', 'hr', 'meta', 'link', 'input', 'col'):
            return
        while self.stack:
            t, s = self.stack.pop()
            if s:
                self.skip -= 1
            if self.cur is not None and len(self.stack) < self.cur['depth']:
                self.flush()
            if t == tag:
                break

    def flush(self):
        raw = ''.join(self.cur['text'])
        if self.cur['t'] == 'v':
            # Een lege regel scheidt de strofen: elk een eigen blok.
            lines = [re.sub(r'[ \t\r\f\v]+', ' ', l).strip() for l in raw.split('\n')]
            stanzas, cur = [], []
            for l in lines + ['']:
                if l:
                    cur.append(l)
                elif cur:
                    stanzas.append('\n'.join(cur))
                    cur = []
            for s in stanzas:
                self.blocks.append({'t': 'v', 'cls': self.cur['cls'], 'text': s})
        else:
            txt = re.sub(r'\s+', ' ', raw).strip()
            if txt:
                self.blocks.append({'t': self.cur['t'], 'cls': self.cur['cls'], 'text': txt})
        self.cur = None

    def handle_data(self, d):
        if self.cur is not None and not self.skip:
            # In een gedicht maakt enkel <br> een nieuwe regel, niet de regeleinden in de bron.
            self.cur['text'].append(d.replace('\n', ' ') if self.cur['t'] == 'v' else d)


def fetch(gid):
    path = CACHE / f'pg{gid}.html'
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        url = f'https://www.gutenberg.org/cache/epub/{gid}/pg{gid}-images.html'
        print(f'  ophalen: {url}')
        req = urllib.request.Request(url, headers={'User-Agent': 'vamos-books/1.0'})
        path.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    p = Blocks()
    p.feed(path.read_text(encoding='utf-8', errors='replace'))
    return p.blocks


# --------------------------------------------------------------------------
# Tekst opschonen
# --------------------------------------------------------------------------

L = r'A-Za-zÁÉÍÓÚÜÑáéíóúüñ'
OLD_ACCENTS = {
    'á': 'a', 'Á': 'A', 'ó': 'o', 'Ó': 'O', 'é': 'e', 'É': 'E', 'ú': 'u', 'Ú': 'U',
    'fué': 'fue', 'Fué': 'Fue', 'fuí': 'fui', 'Fuí': 'Fui', 'dió': 'dio', 'Dió': 'Dio',
    'vió': 'vio', 'Vió': 'Vio', 'pié': 'pie', 'ví': 'vi', 'Ví': 'Vi', 'dí': 'di',
    'fuése': 'fuese', 'fuí': 'fui',
}
OLD_RE = re.compile(rf'(?<![{L}])({"|".join(sorted(map(re.escape, OLD_ACCENTS), key=len, reverse=True))})(?![{L}])')


def modernize(text):
    return OLD_RE.sub(lambda m: OLD_ACCENTS[m.group(1)], text)


def tidy(text):
    text = text.replace('­', '')                 # zacht afbreekstreepje
    text = re.sub(r'—\s*-\s*', '—', text)             # "—- Porque"
    text = re.sub(r'\[\d+\]|\[[A-Z]\]', '', text)      # voetnootcijfers die bleven staan
    text = re.sub(r' +([,;:.!?»)])', r'\1', text)
    text = re.sub(r'([«(¿¡]) +', r'\1', text)
    text = re.sub(r'\.{4,}', '...', text)
    return text.strip()


ROMAN = re.compile(r'^[IVXLC]+$')


def unshout(text):
    """"EL LEÓN, el rey de las selvas" → "El león, el rey de las selvas":
    kapitalen aan het begin van een alinea (het eerste woord in kleinkapitalen)."""
    m = re.match(rf'^([«—¿¡"]*)((?:[A-ZÁÉÍÓÚÑÜ]{{2,}}[,.]?\s+)*[A-ZÁÉÍÓÚÑÜ]{{2,}})(?=[,.;:!?]?\s+[a-záéíóúñü]|[,.;:!?]?$)', text)
    if not m or ROMAN.match(m.group(2)):
        return text
    words = m.group(2).lower()
    words = words[0].upper() + words[1:]
    return m.group(1) + words + text[m.end():]


PROPER = ['España', 'Estados Unidos', 'Méjico', 'México', 'Brasil', 'Chile', 'Argentina', 'Cuba', 'Panamá',
          'Suez', 'Coruña', 'Salamanca', 'Matsuyama', 'Tamburí', 'David', 'Madrid', 'Jalma', 'Aliatar',
          'Córdoba', 'Manzanares', 'Juan', 'Bolondrón', 'Casilda', 'Tony', 'Homero', 'París', 'Casas',
          'Ilíada', 'Alhambra', 'Ahmed', 'Al Kamel', 'Gallo', 'Pérez', 'Meñique', 'Nené', 'Pomposo', 'Bebé',
          'Edad de Oro', 'Segovia', 'Granada', 'Sevilla', 'Toledo']


def sentence_case(title):
    """"LAS MONEDAS DE ESPAÑA" → "Las monedas de España". Titels die al gemengd zijn, blijven."""
    title = re.sub(r'^\d+\.\s*', '', title).strip().rstrip('.')
    if title != title.upper():
        return title
    t = re.sub(r'\.\s*\(', ' (', title.lower())
    t = re.sub(r'\w', lambda m: m.group(0).upper(), t, count=1)
    for name in PROPER:
        t = re.sub(rf'(?<![{L}]){re.escape(name.lower())}(?![{L}])', name, t)
    t = re.sub(r'\(([ivx]+)\)', lambda m: f'({m.group(1).upper()})', t)
    return t


# --------------------------------------------------------------------------
# De boeken
# --------------------------------------------------------------------------

def starts(pattern):
    rx = re.compile(pattern)
    return lambda b: bool(rx.search(b['text']))


BOOKS = [
    {
        'id': 'first-reader', 'gutenberg': 15353,
        'title': 'A First Spanish Reader', 'author': 'Erwin W. Roessler en Alfred Remy', 'year': 1905,
        'level': 'A1–A2',
        'about': 'Korte stukjes over school, het gezin, de seizoenen en de landen waar Spaans gesproken wordt, '
                 'met spreekwoorden, raadsels en fabels. Bijna alles in de tegenwoordige tijd.',
        'cover': ('15353-01.png', (0, 0, 379, 560)),
        'from': lambda b: b['t'] == 'h4' and b['text'].startswith('1. LA ESCUELA'),
        'to': lambda b: b['t'] == 'h2' and b['text'] == 'PREGUNTAS',
        'chapter': lambda b: b['t'] == 'h4',
    },
    {
        'id': 'elementary-reader', 'gutenberg': 22065,
        'title': 'An Elementary Spanish Reader', 'author': 'Earl Stanley Harrison', 'year': 1913,
        'level': 'A2',
        'about': 'Sprookjes en volksverhalen: het kuiken dat denkt dat de hemel valt, de drie beren, '
                 'een prins die in een beer verandert. Eenvoudige zinnen, veel herhaling.',
        'cover': ('22065-006.png', None),
        'from': lambda b: b['t'] == 'h2' and b['text'] == 'EL CUENTO DEL POLLO',
        'to': lambda b: b['t'] == 'h2' and b['text'] == 'VOCABULARY',
        'chapter': lambda b: b['t'] == 'h2',
    },
    {
        'id': 'spanish-tales', 'gutenberg': 36805,
        'title': 'Spanish Tales for Beginners', 'author': 'E. C. Hills en Louise Reinhardt', 'year': 1910,
        'level': 'A2–B1',
        'about': 'Korte verhalen van Spaanse schrijvers rond 1900 — een leeuw die zijn zoon raad geeft, '
                 'een loterijbriefje, een walvis in Madrid — en een handvol gedichten en fabels.',
        'cover': ('cover36805.jpg', None),
        'from': lambda b: b['t'] == 'h3' and b['text'] == 'LOS CONSEJOS DE UN PADRE',
        'to': lambda b: b['t'] == 'h3' and b['text'] == 'NOTES',
        'chapter': lambda b: b['t'] == 'h3',
        'part': lambda b: b['t'] == 'h4',
        # De gedichten staan elk onder een eigen kopje: samen één hoofdstuk.
        'group': {'POESÍAS': 'Poesías'},
    },
    {
        'id': 'raton-perez', 'gutenberg': 36558,
        'title': 'Ratón Pérez', 'author': 'Luis Coloma', 'year': 1911,
        'level': 'B1',
        'about': 'Het verhaal van de muis die de melktandjes ophaalt, geschreven voor de kleine koning '
                 'Alfonso XIII. Koning Buby trekt mee door Madrid en ziet hoe arme kinderen leven.',
        'cover': ('cover36558.jpg', None),
        'from': starts(r'^Sembrad en los niños'),
        'to': starts(r'^Biblioteca de RAZÓN'),
        'fixes': [('ntre la muerte del rey', 'Entre la muerte del rey')],
        'single': 'Ratón Pérez',
    },
    {
        'id': 'edad-de-oro', 'gutenberg': 19898,
        'title': 'La Edad de Oro', 'author': 'José Martí', 'year': 1889,
        'level': 'B1',
        'about': 'Het tijdschrift dat Martí schreef voor de kinderen van Amerika: verhalen, gedichten '
                 'zoals "Los zapaticos de rosa", Homerus naverteld, en hoe mensen vroeger woonden.',
        'cover': ('19898-001.jpg', None),
        'from': lambda b: b['t'] == 'h2' and b['text'].startswith('A los niños que lean'),
        'chapter': lambda b: b['t'] == 'h2',
        'part': lambda b: b['t'] == 'h3',
        'numbered': {'La última página'},
    },
    {
        'id': 'alhambra', 'gutenberg': 52262,
        'title': 'Cuentos de la Alhambra', 'author': 'Washington Irving', 'year': 1833,
        'level': 'B2',
        'about': 'Irving logeert in het Moorse paleis van Granada en schrijft de legendes op die de '
                 'bewoners hem vertellen: de Arabische sterrenwichelaar, prins Ahmed en de taal van de vogels. '
                 'Spaanse vertaling uit 1833, spelling bijgewerkt.',
        'cover': ('cover52262.jpg', None),
        'from': lambda b: b['t'] == 'h2' and b['text'] == 'El Viage.',
        'chapter': lambda b: b['t'] == 'h2',
        'drop': lambda b: b['cls'] in ('tdl', 'tdr'),
        'rename': {'Historia del príncipe Ahmed Al Kamel, ó el peregrino de amor': 'El príncipe Ahmed al Kamel'},
        'old': True,
    },
]


def word_count(blocks):
    return sum(len((b if isinstance(b, str) else b.get('v') or b.get('h') or '').split()) for b in blocks)


def split_long(title, blocks):
    """Een te lang hoofdstuk in ongeveer gelijke delen, op een alinea-grens."""
    total = word_count(blocks)
    if total <= MAX_WORDS:
        return [{'title': title, 'blocks': blocks}]
    n = -(-total // MAX_WORDS)
    target = total / n
    parts, cur, acc = [], [], 0
    for b in blocks:
        cur.append(b)
        acc += word_count([b])
        if acc >= target * (len(parts) + 1) and len(parts) < n - 1:
            parts.append(cur)
            cur = []
    if cur:
        parts.append(cur)
    # Een kopje mag niet als laatste van een deel achterblijven.
    for i in range(len(parts) - 1):
        while parts[i] and isinstance(parts[i][-1], dict) and 'h' in parts[i][-1]:
            parts[i + 1].insert(0, parts[i].pop())
    return [{'title': f'{title} ({i + 1}/{len(parts)})', 'blocks': p} for i, p in enumerate(parts)]


def build(book):
    blocks = fetch(book['gutenberg'])
    lo = next(i for i, b in enumerate(blocks) if book['from'](b))
    # Zonder eindmarkering loopt het boek tot het einde (de licentie van
    # Gutenberg valt al weg: die staat in een pg-boilerplate-blok).
    hi = next((i for i, b in enumerate(blocks) if i > lo and book.get('to', lambda b: False)(b)), len(blocks))
    blocks = blocks[lo:hi]
    drop = book.get('drop', lambda b: False)

    chapters = []
    cur = None
    group = None
    counts = {}
    for b in blocks:
        if drop(b):
            continue
        text = b['text']
        for old, new in book.get('fixes', []):
            text = text.replace(old, new)
        is_chapter = book.get('chapter', lambda b: False)(b)
        is_part = book.get('part', lambda b: False)(b)

        if is_chapter:
            title = sentence_case(text)
            title = book.get('rename', {}).get(title, title)
            if title in book.get('numbered', ()):
                counts[title] = counts.get(title, 0) + 1
                title = f'{title} ({counts[title]})'
            if text in book.get('group', {}):
                group = book['group'][text]
                cur = {'title': group, 'blocks': []}
                chapters.append(cur)
                continue
            if group:
                # Een gedicht binnen de groep: een kopje, geen nieuw hoofdstuk.
                cur['blocks'].append({'h': title})
                continue
            cur = {'title': title, 'blocks': []}
            chapters.append(cur)
            continue
        if is_part:
            t = re.sub(r'^[—\s]+|[—\s]+$', '', text)
            cur['blocks'].append({'h': t})
            continue
        if cur is None:
            cur = {'title': book.get('single', book['title']), 'blocks': []}
            chapters.append(cur)

        if re.fullmatch(r'[*\s]+|[/\\]+', text):
            cur['blocks'].append({'h': '* * *'})
            continue
        if b['t'] == 'v':
            lines = [tidy(unshout(l)) for l in text.split('\n')]
            cur['blocks'].append({'v': '\n'.join(l for l in lines if l)})
        else:
            cur['blocks'].append(tidy(unshout(text)))

    out = []
    for ch in chapters:
        bl = ch['blocks']
        # Een kopje "I" vlak na de titel zegt niets: weg ermee.
        while bl and isinstance(bl[0], dict) and bl[0].get('h') in ('I', '* * *'):
            bl.pop(0)
        if not word_count(bl):
            continue
        out.extend(split_long(ch['title'], bl))
    return out


def apply_text(chapters, fn):
    for ch in chapters:
        ch['title'] = fn(ch['title'])
        ch['blocks'] = [fn(b) if isinstance(b, str) else {k: fn(v) for k, v in b.items()} for b in ch['blocks']]


def words_of(chapters):
    for ch in chapters:
        yield from re.findall(rf'[{L}]+', ch['title'])
        for b in ch['blocks']:
            t = b if isinstance(b, str) else b.get('v') or b.get('h') or ''
            yield from re.findall(rf'[{L}]+', t)


def old_spelling(chapters, known):
    """De Alhambra van 1833: razon → razón, viage → viaje, órden → orden,
    escursion → excursión. Eerst één aanpassing, dan twee; enkel wanneer precies
    één variant een gekend woord is (uit de cursus of de andere boeken)."""
    add = {'a': 'á', 'e': 'é', 'i': 'í', 'o': 'ó', 'u': 'ú'}
    remove = {v: k for k, v in add.items()}

    def edits(w):
        out = set()
        for i, c in enumerate(w):
            # Nooit op de laatste letter: hallé/halle, aumentó/aumento zijn allebei juist.
            for table in (add, remove) if i < len(w) - 1 else ():
                if c in table:
                    out.add(w[:i] + table[c] + w[i + 1:])
            if c in 'gx':
                out.add(w[:i] + 'j' + w[i + 1:])
            if c == 's' and i + 1 < len(w) and w[i + 1] in 'ctp':
                out.add(w[:i] + 'x' + w[i + 1:])
        if w.endswith('cion') or w.endswith('sion'):
            out.add(w[:-2] + 'ón')
        return out

    fixes = {}
    for w in set(words_of(chapters)):
        lw = w.lower()
        if lw in known or len(lw) < 3 or lw in ('mas', 'higo', 'higos'):
            continue
        one = edits(lw)
        hits = [c for c in one if c in known]
        if not hits:
            hits = list({c2 for c in one for c2 in edits(c) if c2 in known and c2 != lw})
        if len(hits) == 1:
            fix = hits[0]
            fixes[w] = fix[0].upper() + fix[1:] if w[0].isupper() else fix
    rx = re.compile(rf'(?<![{L}])({"|".join(map(re.escape, sorted(fixes, key=len, reverse=True)))})(?![{L}])')
    apply_text(chapters, lambda t: rx.sub(lambda m: fixes[m.group(1)], t))
    return fixes


def make_cover(book):
    try:
        from PIL import Image
    except ImportError:
        print('  (geen Pillow: omslag overgeslagen)')
        return
    name, crop = book['cover']
    im = Image.open(CACHE / 'img' / name).convert('RGB')
    if crop:
        im = im.crop(crop)
    w = 240
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    (OUT / 'covers').mkdir(parents=True, exist_ok=True)
    im.save(OUT / 'covers' / f"{book['id']}.jpg", quality=78, optimize=True, progressive=True)


def main():
    OUT.mkdir(exist_ok=True)
    known_path = CACHE / 'known-words.txt'
    built = {}
    for book in BOOKS:
        chapters = build(book)
        apply_text(chapters, modernize)
        built[book['id']] = chapters

    # Gekende woorden: de andere boeken, plus wat tools/book-glossary.mjs uit de cursus schreef.
    known = {w.lower() for bid, ch in built.items() if bid != 'alhambra' for w in words_of(ch)}
    if known_path.exists():
        known |= set(known_path.read_text(encoding='utf-8').split())
    for book in BOOKS:
        if book.get('old'):
            fixes = old_spelling(built[book['id']], known)
            print(f"  {book['id']}: {len(fixes)} woorden in moderne spelling")
            (CACHE / f"spelling-{book['id']}.tsv").write_text(
                ''.join(f'{a}\t{b}\n' for a, b in sorted(fixes.items())), encoding='utf-8')

    catalog = []
    for book in BOOKS:
        chapters = built[book['id']]
        path = OUT / f"{book['id']}.json"
        # De woordenlijst blijft staan: die maakt tools/book-glossary.mjs.
        glossary = {}
        if path.exists():
            glossary = json.loads(path.read_text(encoding='utf-8')).get('glossary', {})
        data = {'id': book['id'], 'chapters': chapters, 'glossary': glossary}
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        make_cover(book)
        words = sum(word_count(c['blocks']) for c in chapters)
        catalog.append({
            'id': book['id'], 'title': book['title'], 'author': book['author'], 'year': book['year'],
            'level': book['level'], 'about': book['about'], 'gutenberg': book['gutenberg'],
            'cover': f"books/covers/{book['id']}.jpg", 'file': f"books/{book['id']}.json",
            'words': words, 'chapters': [c['title'] for c in chapters],
            'chapterWords': [word_count(c['blocks']) for c in chapters],
        })
        print(f"  {book['id']}: {len(chapters)} hoofdstukken, {words} woorden")

    js = ('/* Boeken voor het tabblad Boeken.\n *\n * GEGENEREERD BESTAND — niet met de hand aanpassen.\n'
          ' * Opnieuw maken:  python3 -I tools/books.py\n *\n'
          ' * Teksten uit Project Gutenberg (publiek domein); de tekst zelf staat in books/<id>.json. */\n'
          'window.BOOKS = ' + json.dumps(catalog, ensure_ascii=False, indent=1) + ';\n')
    (ROOT / 'data' / 'books.js').write_text(js, encoding='utf-8')


if __name__ == '__main__':
    sys.exit(main())
