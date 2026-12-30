"""Bind the prepared reading edition into one portable file. Python 3.9+, standard library only."""
import base64
import json
from pathlib import Path
import re
import tempfile

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
OUT = ROOT / 'index.html'
SHELVES = ('book', 'records', 'preface', 'works')
FONTS = ('mashanzheng', 'zcoolxiaowei', 'shanheext')
TABLES = SHELVES + ('summaries', 'events', 'people', 'ties', 'guide', 'art', 'atlas', 'games',
                    'timeline', 'episodes', 'collection', 'quiz', 'sources', 'bios', 'mapchars')
JS = 'base reader search people study atlas museum studio main'.split()
CSS = 'base reader people study museum studio mobile'.split()


def text(path):
    return path.read_text(encoding='utf-8')


def load(name):
    if name not in TABLES:
        raise ValueError('Unknown table: ' + name)
    return json.loads(text(SRC / 'data' / (name + '.json')))


def material():
    data = {k: load(k) for k in TABLES}
    data['licenses'] = [text(SRC / 'fonts' / (k + '-OFL.txt')) for k in FONTS]
    data['mit'] = text(ROOT / 'LICENSE')
    return data


def image_ids(data):
    """Whitelist only illustrations linked by the catalogue, plus the five vistas and two maps/scrolls."""
    art = data['art']
    files = {'terrain', 'fullscroll', *(f'scroll{i}' for i in range(5))}
    for group in art.values():
        for item in (group.values() if isinstance(group, dict) else group):
            name = item['file']
            if not re.fullmatch('[a-zA-Z0-9_-]+', name):
                raise ValueError('Invalid illustration identifier')
            files.add(name)
    return sorted(files)


def pack(data):
    # The public source contains both complete texts. In the download, share the traditional
    # layer and store the exact contextual exceptions to the one-character conversion table.
    # Use Unicode scalar offsets here and Array.from() in JS, not UTF-16 substring indices.
    encoded = dict(data)
    convert = str.maketrans(data['mapchars'])
    for shelf in SHELVES:
        encoded[shelf] = []
        for chapter in data[shelf]:
            c = dict(chapter)
            simplified = c.pop('s')
            if len(simplified) != len(c['p']):
                raise ValueError('Paragraph count differs: ' + c['title'])
            corrections = {}
            for index, (base, simple) in enumerate(zip(c['p'], simplified)):
                if len(base) != len(simple) or len(base.encode('utf-16-le')) != len(simple.encode('utf-16-le')):
                    raise ValueError(f"Unaligned text: {c['title']} paragraph {index + 1}")
                changes = [[i, b] for i, (a, b) in enumerate(zip(base.translate(convert), simple)) if a != b]
                if changes:
                    corrections[index] = changes
            if corrections:
                c['corrections'] = corrections
            encoded[shelf].append(c)
    payload = json.dumps(encoded, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return payload.replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def b64(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def assemble(out, data, web, art, fonts):
    """Render navigation and text as soon as the cover arrives, then stream the art in batches."""
    code = '\n'.join(text(web / (name + '.js')) for name in JS)
    styles = '\n'.join(text(web / (name + '.css')) for name in CSS)
    if '</script' in code.lower() or '</style' in styles.lower():
        raise ValueError('Unexpected inline tag boundary')
    for tag, name in zip(('@@BRUSH@@', '@@HEADING@@', '@@EXT@@'), FONTS):
        styles = styles.replace(tag, 'data:font/woff2;base64,' + b64(fonts / (name + '.woff2')))
    code = "(()=>{\n'use strict';\n" + code + '\n})();'
    shell = text(web / 'index.html').replace('@@STYLE@@', styles).replace('@@CODE@@', code)
    shell = shell.replace('@@DATA@@', pack(data))
    header, rest = shell.split('@@FIRST@@')
    script, footer = rest.split('@@ART@@')
    if '@@' in header + script + footer:
        raise ValueError('Unreplaced template token')
    files = image_ids(data)
    portraits = data['art']['portraits']
    cover = ['scroll0'] + [portraits[n]['file'] for n in '刘备 关羽 张飞 诸葛亮 曹操 孙权 周瑜 赵云'.split()]
    cover += ['w098']
    priority = ['terrain', 'w091', 'scroll3', 'w001', 'w002', 'k06', 'scroll1', 'scroll2', 'scroll4']
    priority += [v['file'] for v in portraits.values()]
    later = [x for x in dict.fromkeys(priority + files) if x not in cover]
    if sorted(cover + later) != files:
        raise ValueError('Cover and catalogue do not agree')

    def image(key):
        payload = b64(art / (key + '.webp'))
        return f'<script type="application/octet-stream" id="im-{key}">{payload}</script>\n'

    temporary = None
    try:
        with tempfile.NamedTemporaryFile('w', encoding='utf-8', newline='\n', dir=out.parent,
                                         prefix='.binding-', delete=False) as page:
            temporary = Path(page.name)
            page.write(header)
            for key in cover:
                page.write(image(key))
            page.write(script)
            for i, key in enumerate(later, 1):
                page.write(image(key))
                if i % 12 == 0 or i == len(later):
                    progress = (100 * i) // len(later)
                    page.write('<script>document.dispatchEvent(new CustomEvent("sg:art",'
                               + '{detail:' + str(progress) + '}))</script>\n')
            page.write(footer)
        temporary.chmod(0o644)
        temporary.replace(out)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)
    print(f'{out.name}: {out.stat().st_size:,} bytes · {len(files)} embedded WebP images')


def build():
    assemble(OUT, material(), SRC / 'web', SRC / 'art', SRC / 'fonts')


if __name__ == '__main__':
    build()
