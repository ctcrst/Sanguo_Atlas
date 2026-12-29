"""Validate the public single-file release, its cross-references and all offline assets."""
import base64
import json
import re
import unittest
from collections import Counter

from build import FONTS, OUT, ROOT, SHELVES, SRC, image_ids, material


class Edition(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = OUT.read_text(encoding='utf-8')
        cls.data = material()
        cls.stored = json.loads(cls.html.split('id="sgdata">', 1)[1].split('</script>', 1)[0])

    def test_edition_and_layers(self):
        # Reconstruct the simplified reading layer independently of the browser.
        table = str.maketrans(self.stored['mapchars'])
        for shelf in SHELVES:
            for chapter in self.stored[shelf]:
                diff = chapter.pop('corrections', {})
                paragraphs = []
                for i, traditional in enumerate(chapter['p']):
                    letters = list(traditional.translate(table))
                    for offset, value in diff.get(str(i), []):
                        letters[offset] = value
                    simple = ''.join(letters)
                    self.assertEqual(len(traditional.encode('utf-16-le')), len(simple.encode('utf-16-le')))
                    paragraphs.append(simple)
                chapter['s'] = paragraphs
            self.assertEqual(self.stored[shelf], self.data[shelf])
        self.assertEqual(self.stored, self.data)
        self.assertEqual([c['n'] for c in self.data['book']], list(range(1, 121)))
        self.assertEqual([c['n'] for c in self.data['records']], list(range(1, 66)))
        self.assertEqual(len(self.data['summaries']), 120)
        self.assertEqual(len(self.data['preface']), 3)
        self.assertEqual(len(self.data['works']), 6)
        self.assertEqual(sum(len(''.join(c['p'])) for c in self.data['book']), 591309)
        self.assertEqual(sum(len(''.join(c['p'])) for c in self.data['records']), 844478)
        self.assertIn('话说天下大势', self.data['book'][0]['s'][5])
        self.assertIn('都付笑谈中', ''.join(self.data['book'][0]['s']))
        self.assertTrue(all(c['p'] and all(c['p']) and len(c['p']) == len(c['s'])
                            for k in SHELVES for c in self.data[k]))

    def check_ref(self, ref, shelf='book'):
        n, p, *query = ref
        self.assertTrue(1 <= n <= len(self.data[shelf]), ref)
        paragraphs = self.data[shelf][n-1]['s']
        self.assertTrue(0 <= p < len(paragraphs), ref)
        if query:
            self.assertIn(query[0], paragraphs[p], ref)

    def test_anchors(self):
        d = self.data
        self.assertEqual(len(d['events']), 456)
        self.assertEqual(len(d['ties']), 372)
        self.assertEqual(set(e['n'] for e in d['events']), set(range(1, 121)))
        for entry in d['events'] + d['ties']:
            self.check_ref([entry['n'], entry['p'], entry['key']])
            self.assertTrue(entry['key'])
        for entry in d['ties']:
            self.assertIn(entry['a'], d['people'])
            self.assertIn(entry['b'], d['people'])
            if entry.get('event') is not None:
                self.assertEqual(d['events'][entry['event']]['n'], entry['n'])
        for bio in d['bios'].values():
            for ref in bio['quotes']:
                self.check_ref(ref)
            if bio.get('record'):
                self.check_ref(bio['record'], 'records')
        for key in ['objects', 'essays', 'verses', 'battles', 'strategies']:
            for obj in d['guide'][key]:
                for ref in obj['refs']:
                    self.check_ref(ref)
                for ref in obj.get('record', []):
                    self.check_ref(ref, 'records')
                for name in obj.get('who', []):
                    self.assertIn(name, d['people'])
        for c in d['records']:
            for title, p in c['toc']:
                self.assertTrue(title)
                self.check_ref([c['n'], p], 'records')

    def test_people(self):
        d = self.data
        self.assertEqual(len(d['people']), 1113)
        self.assertEqual(len(d['bios']), 72)
        self.assertTrue(d['bios'].keys() <= d['art']['portraits'].keys() <= d['people'].keys())
        for name, person in d['people'].items():
            self.assertTrue(person['roles'] and person['groups'], name)
            if person.get('record'):
                self.check_ref(person['record'], 'records')
            for i in person['events']:
                self.assertIn(name, d['events'][i]['who'])
            for n, p, *_ in person['hits']:
                self.check_ref([n, p])
                self.assertTrue(any(word in d['book'][n-1]['s'][p] for word in person['keys']), (name, n, p))
        for e in d['events']:
            for name in e['who']:
                self.assertIn(name, d['people'])

    def test_portrait_introductions(self):
        d = self.data
        for name, person in d['people'].items():
            if name in d['art']['portraits'] or person['count'] >= 30:
                self.assertTrue(name in d['bios'] or person.get('bio') or person.get('sketch'), name)
            if person.get('sketch'):
                self.check_ref(person['sketchRef'])
                self.assertTrue(person['sketchRef'][2], name)

    def test_art(self):
        d = self.data
        art = d['art']
        self.assertEqual(len(art['portraits']), 130)
        self.assertEqual([(x['c'], x['half']) for x in art['prints']],
                         [(i, h) for i in range(1, 121) for h in (0, 1)])
        self.assertEqual(len(art['color']), 11)
        self.assertEqual(len(art['ming']), 7)
        self.assertEqual(len({u for x in art['color'] for u in x['panels']}), 33)
        sources = {x['id'] for x in d['sources']}
        self.assertEqual(len(sources), len(d['sources']))
        self.assertTrue(all(s['url'].startswith('https://') for s in d['sources']))
        for group in art.values():
            for x in group.values() if isinstance(group, dict) else group:
                self.assertIn(x['source'], sources)
                self.assertTrue(x['url'].startswith('https://'))
                if 'ref' in x:
                    self.check_ref(x['ref'])
                if 'record' in x:
                    self.check_ref(x['record'], 'records')
                for person in x.get('names', []):
                    self.assertIn(person, d['people'])
        extra = {x['name']: x for x in art['extra']}
        self.assertIn('Morio', extra['费祎']['caption'])
        self.assertIn('/by-sa/4.0/', extra['费祎']['license'])
        self.assertIn('新绘', extra['程昱']['archive'])

    def test_culture_and_map(self):
        d = self.data
        self.assertEqual(len(d['guide']['essays']), 25)
        self.assertEqual(len(d['guide']['eras']), 9)
        self.assertEqual([n for era in d['guide']['eras'] for n in range(era['start'], era['end'] + 1)],
                         list(range(1, 121)))
        self.assertGreaterEqual(len(d['games']), 14)
        self.assertEqual(len(d['episodes']), 84)
        self.assertEqual([ep['n'] for ep in d['episodes']], list(range(1, 85)))
        for ep in d['episodes']:
            self.check_ref(ep['ref'])
        self.assertGreaterEqual(len(d['collection']), 30)
        self.assertGreaterEqual(len(d['timeline']), 60)
        self.assertEqual(len(d['atlas']['places']), 82)
        for item in d['guide']['battles']:
            self.assertIn(item['place'], d['atlas']['places'])
        self.assertEqual(len(d['quiz']), 56)
        for q in d['quiz']:
            self.assertTrue(0 <= q['event'] < len(d['events']))

    def test_embedded_images(self):
        pattern = r'<script type="application/octet-stream" id="im-([A-Za-z0-9_-]+)">([A-Za-z0-9+/=]+)</script>'
        found = Counter()
        for match in re.finditer(pattern, self.html):
            key, payload = match.groups()
            found[key] += 1
            raw = base64.b64decode(payload, validate=True)
            self.assertEqual(raw[:4] + raw[8:12], b'RIFFWEBP')
            self.assertEqual(int.from_bytes(raw[4:8], 'little') + 8, len(raw))
            self.assertEqual(raw, (SRC/'art'/(key+'.webp')).read_bytes())
        self.assertEqual(found, Counter(image_ids(self.data)))
        self.assertEqual(set(found), {p.stem for p in (SRC/'art').glob('*.webp')})
        self.assertLess(self.html.index('id="im-scroll0"'), self.html.index('function homePage'))
        self.assertLess(self.html.index('function homePage'), self.html.index('id="im-w240"'))

    def test_local_only(self):
        self.assertNotIn('@@', self.html.split('<body>')[0])
        self.assertNotRegex(self.html, r'<(?:iframe|video|audio|script\s+src=|link\s+rel="stylesheet")')
        self.assertNotRegex(self.html, r'url\(\s*["\']?https?://')
        self.assertNotRegex(self.html, r'<img[^>]*\ssrc=["\']https?://')
        self.assertIn("connect-src 'none'", self.html)
        self.assertEqual((ROOT/'LICENSE').read_text(encoding='utf-8'), self.stored['mit'])
        self.assertEqual(len(FONTS), len(self.stored['licenses']))
        for name in FONTS:
            encoded = base64.b64encode((SRC/'fonts'/(name+'.woff2')).read_bytes()).decode('ascii')
            self.assertIn('data:font/woff2;base64,' + encoded, self.html)
        self.assertLess(OUT.stat().st_size, 50 * 1024**2)


if __name__ == '__main__':
    unittest.main()
