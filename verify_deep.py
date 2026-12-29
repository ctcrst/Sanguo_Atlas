"""Back/forward, graph favorites, annotation backup, picture provenance and spoiler regression tests."""
import json
import sys
from urllib.parse import unquote
from playwright.sync_api import sync_playwright, expect
from build import OUT, ROOT, load

STATE = 'sh-rwz-reader-v1'
QA = ROOT / '.qa'
QA.mkdir(exist_ok=True)
EVENTS = load('events')


def run(browser, name, mobile=False):
    label = name + ('-m' if mobile else '-d')
    ctx = browser.new_context(offline=True, accept_downloads=True, has_touch=mobile,
                              viewport={'width': 390, 'height': 844} if mobile else {'width': 1440, 'height': 960})
    errors = []
    p = ctx.new_page()
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    p.on('console', lambda e: errors.append(e.text[:150]) if e.type == 'error' else None)
    p.set_default_timeout(12000)
    p.set_default_navigation_timeout(30000)
    loc = p.locator

    def nav(route):
        p.evaluate('v=>location.hash=v', route)
        p.wait_for_function('v=>document.body.dataset.page===v', arg=route.split('/')[0])
        p.wait_for_timeout(60)
        assert not errors, errors

    def click(sel):
        loc(sel).filter(visible=True).first.click()

    def saved():
        return p.evaluate('k=>navigator.locks.request(k,()=>JSON.parse(localStorage.getItem(k)))', STATE)

    def back(page):
        p.go_back()
        p.wait_for_function('s=>document.body.dataset.page===s', arg=page)
        p.wait_for_timeout(120)

    def snap(title):
        p.evaluate('document.fonts.ready')
        p.wait_for_timeout(180)
        p.screenshot(path=QA / f'{label}-{title}.png', animations='disabled')

    def upload(data):
        loc('#backupFile').set_input_files({'name':'backup.json', 'mimeType':'application/json',
                                            'buffer': json.dumps(data, ensure_ascii=False).encode('utf-8')})
        expect(loc('#layer')).to_be_visible()

    def layout():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), p.url

    def start(route):
        p.goto(OUT.as_uri() + '#' + route, wait_until='domcontentloaded')
        expect(loc('body')).to_have_attribute('data-page', route.split('/')[0])

    def graph():
        nav('graph/关羽/曹操/50')
        expect(loc('#pair')).to_contain_text('华容')
        loc('#cut').fill('27')
        expect(loc('#pair')).not_to_contain_text('华容')
        expect(loc('#pair')).to_contain_text('刀尖')
        click('.page-aside [data-do="star"]')
        assert '#graph/关羽/曹操/27' in [unquote(k) for k in saved()['stars']], saved()['stars']
        click('#networkList [data-name="刘备"]')
        click('.page-aside [data-do="star"]')
        assert '#graph/关羽/刘备/27' in [unquote(k) for k in saved()['stars']]
        nav('library/stars')
        expect(loc('.saved-ref')).to_have_count(2)
        click('.saved-ref [data-do="star"]')
        expect(loc('.saved-ref')).to_have_count(1)
        click('.saved-ref a')
        expect(loc('#cut')).to_have_value('27')
        expect(loc('#pair')).not_to_contain_text('华容')

    def history():
        nav('book')
        loc('#bookQuery').fill('46')
        loc('#withBrief').check()
        expect(loc('.chapter-link')).to_have_count(1)
        click('.chapter-link')
        expect(loc('.para')).not_to_have_count(0)
        back('book')
        expect(loc('#bookQuery')).to_have_value('46')
        expect(loc('#withBrief')).to_be_checked()
        expect(loc('.chapter-link')).to_have_count(1)
        nav('records')
        loc('#otherQuery').fill('36')
        click('.volume a.volume-link')
        back('records')
        expect(loc('#otherQuery')).to_have_value('36')
        nav('event/191')
        click('.event-main .primary')
        expect(loc('#target')).to_have_text(EVENTS[191]['key'])
        expect(loc('#target')).to_be_in_viewport()
        p.wait_for_timeout(440)
        assert saved()['last'] == 'b:50:24', saved()['last']
        before = p.evaluate('scrollY')
        click('#p-24 .inline-person')
        click('.quick-person ~ .actions a.primary')
        back('read')
        expect(loc('#target')).to_be_in_viewport()
        assert abs(p.evaluate('scrollY') - before) < 3, (before, p.evaluate('scrollY'))
        p.wait_for_timeout(400)
        assert saved()['last'] == 'b:50:24', saved()['last']
        click('[data-do="readerMore"]')
        expect(loc('#layer [data-do="para"]')).to_have_attribute('data-key', 'b:50:24')
        click('#layer [data-do="close"]')
        click('[data-do="settings"]')
        click('[data-opt="vertical"]')
        click('#layer [data-do="close"]')
        expect(loc('#target')).to_be_in_viewport()
        x = loc('#textFlow').evaluate('e=>e.scrollLeft')
        assert abs(x) > 40, x
        click('[data-do="readerMore"]')
        click('#layer a[href="#library"]')
        back('read')
        assert abs(loc('#textFlow').evaluate('e=>e.scrollLeft')-x) < 3
        expect(loc('#target')).to_be_in_viewport()
        click('[data-do="settings"]')
        click('[data-opt="vertical"]')
        click('#layer [data-do="close"]')
        expect(loc('#target')).to_be_in_viewport()

    def backup():
        nav('read/b/5/43')
        click('#p-43 .para-index')
        click('[data-do="bookmark"]')
        loc('#noteText').fill('甲' * 6020)
        click('[data-do="saveNote"]')
        nav('library/marks')
        click('.shelf-row [data-do="para"]')
        click('[data-do="bookmark"]')
        expect(loc('#noteText')).to_have_value('甲' * 6020)
        click('#layer [data-do="close"]')
        expect(loc('.shelf-row')).to_have_count(0)
        with p.expect_download() as x:
            click('[data-do="export"]')
        dest = QA / f'{label}-bookmarks.json'
        x.value.save_as(dest)
        doc = json.loads(dest.read_text())
        key = 'b:5:43'
        assert doc['library']['notes'][key] == '甲' * 6020
        doc['library']['notes'][key] = '乙' * 6030 + '<img src=x>'
        doc['library']['stars'] = {'javascript:alert(1)': 'bad', '#event/191': '<svg onload=alert(1)>'}
        doc['library']['visited'] = {'5': 'not a number', '121': 15, '1': 12}
        doc['library']['notes']['b:005:0004'] = 'no'
        upload(doc)
        click('[data-do="mergeBackup"]')
        p.reload(wait_until='domcontentloaded')
        s = saved()
        assert s['notes'][key].endswith('乙' * 6030 + '<img src=x>') and s['notes'][key].startswith('甲' * 6020)
        assert 'b:005:0004' not in s['notes'] and '121' not in s['visited']
        assert all(k.startswith('#') for k in s['stars'])
        click('a[href="#library/notes"]')
        assert loc('img[src=x]').count() == 0
        expect(loc('.written').first).to_contain_text('<img src=x>')
        upload(doc)
        click('[data-do="replaceBackup"]')
        assert saved()['visited'] == {'1':12}, saved()['visited']
        expect(loc('.written').first).not_to_contain_text('甲')
        click('a[href="#library/stars"]')
        expect(loc('.saved-ref')).to_have_count(1)
        expect(loc('.saved-ref')).to_contain_text('<svg onload=alert(1)>')
        assert not loc('svg[onload]').count()

    def galleries():
        nav('gallery/color')
        expect(loc('.art-tile')).to_have_count(11)
        layout()
        loc('#artQuery').fill('云长')
        assert 2 < loc('.art-tile').count() < 11
        loc('#artQuery').fill('')
        click('#artList [data-file="k06"]')
        expect(loc('.picture-text')).to_contain_text('藏品号')
        expect(loc('.scene-credits a')).to_have_count(4)
        image = loc('#artView .light-image')
        image.evaluate('img => img.decode()')
        assert image.evaluate('img => img.naturalWidth > 1400 && img.clientWidth > 200')
        snap('color')
        if mobile:
            assert loc('.picture-text .primary').evaluate('''button =>
                button.getBoundingClientRect().bottom <= button.closest('.picture-text').getBoundingClientRect().bottom
            '''), 'Main action clipped by mobile image caption'
        click('[data-do="zoomIn"]')
        expect(loc('#artZoomLabel')).to_have_text('145%')
        click('[data-do="zoomReset"]')
        click('.picture-text .primary')
        expect(loc('#target')).to_have_text('于是把马头勒回')
        expect(loc('#target')).to_be_in_viewport()
        back('gallery')
        expect(loc('#layer')).to_be_visible(timeout=1300)
        expect(loc('.picture-text')).to_contain_text('关云长义释曹操')
        if mobile:
            box = loc('#artView').bounding_box()
            assert box['height'] / box['width'] < .75, box
        click('#layer [data-do="close"]')
        nav('person/丁奉')
        expect(loc('.bio-intro')).to_contain_text('东兴雪战')
        click('.bio-intro a')
        expect(loc('#target')).to_have_text('不用长枪大戟，止带短刀')
        back('person')
        expect(loc('#layer')).not_to_be_visible()
        nav('event/191')
        click('.scene-prints [data-file="k06"]')
        expect(loc('.picture-text')).to_contain_text('大英博物馆')
        click('#layer [data-do="close"]')
        nav('person/关羽')
        click('.scene-links [data-file="k06"]')
        click('#layer [data-do="close"]')
        nav('gallery/extra/x69')
        expect(loc('.picture-text')).to_contain_text('Morio')
        expect(loc('.scene-credits a').last).to_have_attribute('href','https://creativecommons.org/licenses/by-sa/4.0/')
        click('#layer [data-do="close"]')
        nav('person/程昱')
        click('.bio-picture button')
        expect(loc('.picture-text')).to_contain_text('本志新绘')
        click('.picture-text a[href^="#read/r/"]')
        expect(loc('#target')).to_have_text('长八尺三寸，美须髯')
        nav('gallery/ming')
        expect(loc('.art-tile')).to_have_count(7)
        layout()
        p.keyboard.press('/')
        loc('#omni').fill('风雪访孔明')
        click('#results a[href="#gallery/color/k02"]')
        expect(loc('.picture-text')).to_contain_text('第二次')
        click('#layer [data-do="close"]')
        nav('sources')
        expect(loc('#content')).to_contain_text('MIT License')
        expect(loc('#content')).to_contain_text('Morio')
        assert not loc('a[download]').count()

    def limits():
        nav('library')
        click('.library-tools [data-do="spoilers"]')
        loc('#limitPick').select_option('27')
        click('[data-do="limit"]:not([data-off])')
        nav('gallery/color')
        expect(loc('.art-tile')).to_have_count(5)
        nav('event/191')
        expect(loc('#content')).not_to_contain_text('华容')
        nav('read/b/50/24')
        expect(loc('.para')).to_have_count(0)
        p.keyboard.press('/')
        loc('#omni').fill('华容道义释曹操')
        p.wait_for_timeout(320)
        assert not loc('a[href="#event/191"]').count()
        click('#layer [data-do="close"]')
        click('[data-do="advance"]')
        expect(loc('#p-24')).to_be_in_viewport()
        layout()

    try:
        start('home')
        failures = []
        for case in (graph, history, backup, galleries, limits):
            try:
                case()
                assert not errors, errors
                print(label, case.__name__, 'PASS', flush=True)
            except Exception as exc:
                failures.append((case.__name__, str(exc)[:900], p.url.split('#')[-1], errors[:2]))
                print(label, failures[-1], flush=True)
                snap('fail-' + case.__name__)
                p.keyboard.press('Escape')
                p.evaluate('localStorage.clear()')
                p.goto(OUT.as_uri(), wait_until='domcontentloaded')
                p.reload(wait_until='domcontentloaded')
        assert not failures, failures
    finally:
        ctx.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in sys.argv[1:] or ['chromium', 'webkit', 'firefox']:
            browser = getattr(pw, engine).launch()
            run(browser, engine)
            run(browser, engine, True)
            browser.close()
