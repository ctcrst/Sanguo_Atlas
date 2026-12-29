"""Check restoration, progress limits and multi-tab edits against the standalone book."""
import json
import sys
from playwright.sync_api import sync_playwright, expect
from build import OUT


STATE = 'sh-rwz-reader-v1'


def open_page(ctx, route):
    tab = ctx.new_page()
    tab.goto(OUT.as_uri() + '#' + route, wait_until='domcontentloaded')
    expect(tab.locator('body')).to_have_attribute('data-page', route.split('/')[0])
    return tab


def stored(tab):
    # Wait behind any checkpoint requested by the UI before inspecting its snapshot.
    return tab.evaluate('k => navigator.locks.request(k, () => JSON.parse(localStorage.getItem(k)))', STATE)


def backup(tab, records, op='mergeBackup'):
    data = {'edition': STATE, 'library': {'prefs': {}, 'notes': {}, **records}}
    tab.locator('#backupFile').set_input_files({'name': 'notes.json', 'mimeType': 'application/json',
                                              'buffer': json.dumps(data).encode()})
    tab.locator(f'#layer [data-do="{op}"]').click()
    expect(tab.locator('#layer')).not_to_be_visible()


def restrict(tab, chapter):
    tab.locator('.library-tools [data-do="spoilers"]').click()
    tab.locator('#limitPick').select_option(str(chapter))
    tab.locator('[data-do="limit"]:not([data-off])').click()
    assert stored(tab)['prefs']['limit'] == chapter


def quiz(ctx):
    page = open_page(ctx, 'quiz/play')
    page.reload(wait_until='domcontentloaded')
    page.locator('[data-do="startQuiz"]').last.click()
    expect(page.locator('#quizBoard .quiz-box')).to_be_visible(timeout=2000)
    page.locator('.answer').first.click()
    expect(page.locator('.quiz-answer')).to_be_visible()
    page.locator('#mast a[href="#library"]').click()
    restrict(page, 1)
    page.locator('#content a[href="#quiz"]').click()
    expect(page.locator('a[href="#quiz/play"]')).to_have_count(0)
    page.locator('[data-do="startQuiz"]').first.click()
    expect(page.locator('.quiz-box')).to_contain_text('桃园盟誓')


def scores(ctx):
    page = open_page(ctx, 'library')
    first = {'date': '2026-03-12', 'score': 4, 'total': 5}
    second = {'date': '2026-03-13', 'score': 5, 'total': 5}
    backup(page, {'scores': [first, first]})
    assert stored(page)['scores'] == [first, first], 'Dropped scores in a merge'
    backup(page, {'scores': [second, first, first]})
    backup(page, {'scores': [second, first, first]})
    page.reload(wait_until='domcontentloaded')
    assert stored(page)['scores'] == [second, first, first], 'Duplicated or reordered scores'
    page.locator('#content a[href="#quiz"]').click()
    expect(page.locator('.score-line').first).to_contain_text('5 / 5')


def hidden(ctx):
    page = open_page(ctx, 'event/191')
    page.locator('.event-main [data-do="star"]').click()
    page.locator('.event-main .primary').click()
    page.locator('#p-24 .para-index').click()
    page.locator('[data-do="bookmark"]').click()
    page.locator('#noteText').fill('测试藏起第五十回的批注')
    page.locator('[data-do="saveNote"]').click()
    page.locator('[data-do="readerMore"]').click()
    page.locator('#layer a[href="#library"]').click()
    restrict(page, 27)
    for kind in ('recents', 'notes', 'marks'):
        page.locator(f'a[href="#library/{kind}"]').click()
        card = page.locator('.shelf-row').first
        expect(card).to_contain_text('第五十回')
        assert '智算华容' not in card.inner_text(), 'Chapter title leaked'
        assert '测试藏起' not in card.inner_text(), 'Annotation leaked'
        assert '于是把马头勒回' not in card.inner_text(), 'Quoted text leaked'
        card.locator('[data-do="spoilers"], [data-do="para"]').first.click()
        expect(page.locator('#limitPick')).to_be_visible()
        expect(page.locator('.note-excerpt')).to_have_count(0)
        page.locator('#layer [data-do="close"]').click()
        for word in ('华容', '测试藏起', '于是把马头勒回'):
            page.locator('#libraryQuery').fill(word)
            expect(page.locator('.shelf-row')).to_have_count(0)
    page.locator('a[href="#library/stars"]').click()
    expect(page.locator('.saved-ref a[href="#event/191"]')).to_have_count(0)
    restrict(page, 50)
    expect(page.locator('.saved-ref a[href="#event/191"]')).to_be_visible()
    page.locator('a[href="#library/notes"]').click()
    expect(page.locator('.written')).to_contain_text('测试藏起')


def route(ctx):
    page = open_page(ctx, 'atlas/route/0')
    page.locator('.geo-list button[data-i]').last.click()
    expect(page.locator('#cityPick')).to_have_value('白帝城')
    page.locator('#mast a[href="#library"]').click()
    restrict(page, 5)
    page.go_back()
    expect(page.locator('body')).to_have_attribute('data-page', 'atlas')
    expect(page.locator('#legCount')).to_have_text('1 / 1')
    expect(page.locator('#cityPick')).to_have_value('涿郡')
    expect(page.locator('#legNow a')).to_have_attribute('href', '#event/1')
    assert page.locator('#legPrev').is_disabled() and page.locator('#legNext').is_disabled()


def annotate(tab, paragraph, text):
    tab.locator(f'#p-{paragraph} .para-index').click()
    tab.locator('#noteText').fill(text)
    tab.locator('[data-do="saveNote"]').click()


def parallel(ctx):
    original = open_page(ctx, 'read/b/5/43')
    idle = open_page(ctx, 'home')
    reader = open_page(ctx, 'read/b/1/8')
    annotate(original, 43, '初读')
    assert stored(idle)['notes'].get('b:5:43') == '初读', 'Test needs a shared storage origin'
    idle.close()
    assert stored(original)['notes'].get('b:5:43') == '初读', 'Idle tab erased note'
    annotate(reader, 8, '又读')
    assert stored(original)['notes'] == {'b:5:43': '初读', 'b:1:8': '又读'}, 'Concurrent update lost'
    reader.evaluate('window.scrollTo(0, document.body.scrollHeight)')
    reader.close()
    original.locator('[data-do="readerMore"]').click()
    original.locator('#layer a[href="#library"]').click()
    original.locator('a[href="#library/notes"]').click()
    expect(original.locator('.written')).to_have_count(2)
    original.reload(wait_until='domcontentloaded')
    assert stored(original)['notes'] == {'b:5:43': '初读', 'b:1:8': '又读'}
    assert '1' in stored(original)['visited'] and '5' in stored(original)['visited']


def conflicts(ctx):
    one = open_page(ctx, 'read/b/5/43')
    two = open_page(ctx, 'read/b/5/43')
    for tab, text in ((one, '写意'), (two, '写实')):
        tab.locator('#p-43 .para-index').click()
        tab.locator('#noteText').fill(text)
    for tab in (one, two):
        tab.locator('[data-do="saveNote"]').click()
    note = stored(one)['notes']['b:5:43']
    assert '写意' in note and '写实' in note, 'Overlapping edits should retain both versions'
    one.reload(wait_until='domcontentloaded')
    annotate(one, 43, '')
    annotate(two, 42, '另一段')
    two.close()
    one.reload(wait_until='domcontentloaded')
    assert stored(one)['notes'] == {'b:5:42': '另一段'}, 'A stale tab revived a deleted note'


def merged_removal(ctx):
    one = open_page(ctx, 'read/b/5/43')
    two = open_page(ctx, 'read/b/5/43')
    for tab, text in ((one, '写意'), (two, '写实')):
        tab.locator('#p-43 .para-index').click()
        tab.locator('#noteText').fill(text)
    for tab in (one, two):
        tab.locator('[data-do="saveNote"]').click()
    merged = stored(two)['notes']['b:5:43']
    assert '写意' in merged and '写实' in merged
    two.locator('#p-43 .para-index').click()
    seen = two.locator('#noteText').input_value()
    two.locator('#noteText').fill('')
    two.locator('[data-do="saveNote"]').click()
    two.reload(wait_until='domcontentloaded')
    assert 'b:5:43' not in stored(two)['notes'], 'Deleting the merged note restored it instead'
    assert seen == merged, 'Reopening did not show the actual committed note'


def hold_checkpoint(tab):
    tab.evaluate('''k => new Promise((ready, reject) => {
        navigator.locks.request(k, () => new Promise(release => {
            window.unlockShelf = release; ready(true);
        })).catch(reject);
    })''', STATE)


def racing(ctx):
    one = open_page(ctx, 'read/b/5/43')
    two = open_page(ctx, 'read/b/1/8')
    for tab, p, text in ((one, 43, '温酒'), (two, 8, '桃园')):
        tab.locator(f'#p-{p} .para-index').click()
        tab.locator('#noteText').fill(text)
    before = stored(one)
    # Block the shared checkpoint, not the user's edits. Start both real saves
    # together and close one writer before either can fold its pending change.
    hold_checkpoint(one)
    try:
        instant = one.evaluate('Date.now() + 350')
        for tab in (one, two):
            tab.evaluate('''at => {setTimeout(() => document.querySelector('[data-do="saveNote"]').click(),
                                               Math.max(0, at - Date.now()))}''', instant)
        for tab in (one, two):
            expect(tab.locator('#layer')).not_to_be_visible()
        two.close()
        assert one.evaluate('k => JSON.parse(localStorage.getItem(k))', STATE) == before, 'Unserialized shared write'
        third = open_page(ctx, 'library/notes')
        expect(third.locator('.written')).to_have_count(2)
    finally:
        one.evaluate('window.unlockShelf()')
    assert stored(one)['notes'] == {'b:5:43': '温酒', 'b:1:8': '桃园'}, 'An overlapping write was lost'
    third.reload(wait_until='domcontentloaded')
    assert sorted(third.locator('.written').all_text_contents()) == sorted(['温酒', '桃园'])


def position(ctx):
    tab = open_page(ctx, 'read/b/50/0')
    tab.evaluate('document.getElementById("p-20").scrollIntoView({block:"center"})')
    tab.wait_for_function('k => +JSON.parse(localStorage.getItem(k)).positions["b:50"] > 5', arg=STATE)
    before = stored(tab)['last']
    y = tab.evaluate('scrollY')
    tab.locator('[data-do="readerMore"]').click()
    tab.locator('#layer [data-do="spoilers"]').click()
    tab.locator('#limitPick').select_option('50')
    tab.locator('[data-do="limit"]:not([data-off])').click()
    expect(tab.locator('#layer')).not_to_be_visible()
    tab.wait_for_timeout(440)
    assert abs(tab.evaluate('scrollY') - y) < 3, 'Changing the limit scrolled away from the current paragraph'
    assert stored(tab)['last'] == before, 'Changing the limit overwrote progress'
    tab.locator('[data-do="readerMore"]').click()
    tab.locator('#layer [data-do="spoilers"]').click()
    tab.locator('#limitPick').select_option('49')
    tab.locator('[data-do="limit"]:not([data-off])').click()
    expect(tab.locator('[data-do="advance"]')).to_be_visible()
    expect(tab.locator('.para')).to_have_count(0)
    assert stored(tab)['last'] == before


def swap(ctx):
    tab = open_page(ctx, 'graph/关羽/曹操/50')
    tab.locator('#cut').fill('27')
    tab.locator('[data-do="swapPair"]').click()
    assert tab.evaluate('decodeURIComponent(location.hash)') == '#graph/曹操/关羽/27', 'Swap reset the cutoff'
    expect(tab.locator('#cut')).to_have_value('27')
    expect(tab.locator('#pair')).not_to_contain_text('华容')
    tab.locator('#pickRight').fill('刘备')
    tab.locator('#pairForm button[type="submit"]').click()
    expect(tab.locator('#cut')).to_have_value('27')
    tab.locator('#pair a[href^="#compare/"]').click()
    tab.locator('[data-do="swapPair"]').click()
    assert tab.evaluate('decodeURIComponent(location.hash)') == '#compare/刘备/曹操'


def stale_backup(ctx):
    library = open_page(ctx, 'library')
    reader = open_page(ctx, 'read/b/50/20')
    fresh = stored(reader)
    assert fresh['last'] == 'b:50:20'
    old = {'last': 'b:50:1', 'lastAny': 'b:50:1', 'positions': {'b:50': 1, 'b:1': 2},
           'recent': ['b:50:1', 'b:1:2'], 'notes': {'b:1:2': '旧书的批注'}}
    backup(library, old)
    merged = stored(library)
    assert merged['positions'] == {'b:50': 20, 'b:1': 2}, 'Old backup overwrote progress from another tab'
    assert merged['recent'] == ['b:50:20', 'b:1:2']
    assert merged['last'] == merged['lastAny'] == fresh['last']
    assert merged['notes'] == old['notes']
    backup(library, old, 'replaceBackup')
    assert stored(library)['positions'] == old['positions'], 'Explicit replacement did not restore backup'


def reflow(ctx):
    tab = open_page(ctx, 'read/b/50/20')
    expect(tab.locator('#p-20')).to_be_in_viewport()
    tab.locator('[data-do="readerMore"]').click()
    tab.locator('#layer a[href="#library"]').click()
    tab.locator('.library-tools [data-do="settings"]').click()
    tab.locator('[data-range="size"]').press('End')
    tab.locator('#layer .dialog-bottom [data-do="close"]').click()
    assert stored(tab)['prefs']['size'] == 36
    tab.go_back()
    expect(tab.locator('body')).to_have_attribute('data-page', 'read')
    expect(tab.locator('#p-20')).to_be_in_viewport(timeout=1500)
    assert stored(tab)['last'] == 'b:50:20'


def directory(ctx):
    tab = open_page(ctx, 'atlas/route/0')
    tab.locator('.geo-list button[data-i]').last.click()
    expect(tab.locator('#cityPick')).to_have_value('白帝城')
    tab.locator('.geo-controls a[href^="#atlas/place/"]').click()
    assert tab.evaluate('decodeURIComponent(location.hash)') == '#atlas/place/白帝城', 'Selected city lost'
    expect(tab.locator('#cityPick')).to_have_value('白帝城')
    tab.locator('#cityPick').select_option('涿郡')
    tab.locator('.geo-controls a[href^="#atlas/place/"]').click()
    expect(tab.locator('#cityPick')).to_have_value('涿郡')


def protected_overview(ctx):
    tab = open_page(ctx, 'library')
    restrict(tab, 1)
    tab.locator('#mast a[href="#story"]').click()
    expect(tab.locator('.era-card.locked')).to_have_count(9)
    assert '晋军入建业' not in tab.locator('#content').inner_text(), 'Ending shown above the protected overview'
    tab.locator('#content a[href="#years"]').first.click()
    expect(tab.locator('.year-line')).to_be_visible()
    assert '西晋' not in tab.locator('#content').inner_text(), 'Ending shown on the protected timeline'


def note_shortcut(ctx):
    tab = open_page(ctx, 'read/b/1/8')
    tab.locator('#p-8 .para-index').click()
    draft = '桃园 · 此处留意三人的次序'
    tab.locator('#noteText').fill(draft)
    for key in ('Control+k', 'Meta+k'):
        tab.keyboard.press(key)
        assert tab.locator('#noteText').count(), 'Search shortcut discarded an unsaved draft'
        assert tab.locator('#noteText').input_value() == draft
        tab.locator('[data-do="saveNote"]').focus()
    tab.locator('[data-do="saveNote"]').click()
    assert stored(tab)['notes']['b:1:8'] == draft
    tab.keyboard.press('Control+k')
    expect(tab.locator('#omni')).to_be_visible()


def ime_results(ctx):
    tab = open_page(ctx, 'gallery/ming')
    tab.keyboard.press('/')
    # Firefox sends the committed text first via compositionend, then via input.
    # Replacing the anchor between pointerdown and pointerup cancels the click.
    tab.locator('#omni').evaluate('''input => {
        const query = '风雪访孔明';
        const results = document.getElementById('results');
        window.mountedHits = new Set();
        new MutationObserver(() => {
            const hit = results.querySelector('a[href="#gallery/color/k02"]');
            if (hit) mountedHits.add(hit);
        }).observe(results, {childList:true});
        input.dispatchEvent(new CompositionEvent('compositionstart', {bubbles:true}));
        input.value = query;
        input.dispatchEvent(new CompositionEvent('compositionend', {bubbles:true, data:query}));
        input.dispatchEvent(new InputEvent('input', {bubbles:true, data:query}));
    }''')
    hit = tab.locator('#results a[href="#gallery/color/k02"]')
    expect(hit).to_be_visible()
    tab.wait_for_timeout(200)
    assert tab.evaluate('mountedHits.size') == 1, 'One committed search replaced an active result'
    hit.click(delay=120)
    expect(tab.locator('.picture-text')).to_contain_text('第二次')


def full_storage(ctx):
    tab = open_page(ctx, 'library')
    # Use a fresh browser origin's actual quota, leaving room for a small write only.
    tab.evaluate('''() => {
        localStorage.setItem('qa-margin', 'x'.repeat(16384));
        for(let size=1048576, n=0; size>=16384 && n<64; size/=2){
            try{while(n<64)localStorage.setItem('qa-full-'+n++, 'x'.repeat(size))}
            catch(e){if(e.name!=='QuotaExceededError')throw e}
        }
        localStorage.removeItem('qa-margin');
    }''')
    large = '批注' * 50000
    backup(tab, {'notes': {'b:1:8': large}}, 'replaceBackup')
    expect(tab.locator('.library-tools')).to_contain_text('无法保存')
    backup(tab, {'notes': {'b:1:9': '小批注'}})
    with tab.expect_download() as download:
        tab.locator('[data-do="export"]').click()
    exported = json.loads(download.value.path().read_text(encoding='utf-8'))['library']
    assert exported['notes'].get('b:1:8') == large, 'Merging after a quota error erased session notes'
    assert exported['notes'].get('b:1:9') == '小批注'
    backup(tab, {'notes': {'b:2:1': '已恢复'}}, 'replaceBackup')
    assert stored(tab)['notes'] == {'b:2:1': '已恢复'}


def reset_scores(ctx):
    tab = open_page(ctx, 'library')
    backup(tab, {'scores': [{'date': '2025-01-01', 'score': 1, 'total': 5}]})
    tab.locator('#content a[href="#quiz"]').click()
    tab.locator('[data-do="startQuiz"]').first.click()
    expect(tab.locator('.quiz-box')).to_be_visible()
    other = open_page(ctx, 'library')
    backup(other, {}, 'replaceBackup')
    assert not stored(other)['scores']
    for _ in range(5):
        tab.locator('.answer').first.click()
        tab.locator('[data-do="nextQuestion"]').click()
    expect(tab.locator('.score-card')).to_be_visible()
    results = stored(tab)['scores']
    assert len(results) == 1 and results[0].get('stamp'), 'Stale tab restored an erased quiz result'


def repeated_scores(ctx):
    # A reduced-precision clock can report the same timestamp for distinct attempts.
    tab = open_page(ctx, 'library')
    restrict(tab, 1)
    tab.clock.set_fixed_time(tab.evaluate('Date.now()') / 1000)
    tab.locator('#content a[href="#quiz"]').click()
    for _ in range(2):
        tab.locator('[data-do="startQuiz"]').first.click()
        tab.locator('.answer').filter(has_text='关羽').click()
        tab.locator('[data-do="nextQuestion"]').click()
        tab.locator('.score-card a[href="#quiz"]').click()
    results = stored(tab)['scores']
    assert len(results) == 2 and results[0] == results[1], 'Equal scores from separate attempts were lost'
    tab.reload(wait_until='domcontentloaded')
    expect(tab.locator('.score-line')).to_have_count(2)


def full_scores(ctx):
    # If a new attempt displaces its exact twin, the two capped lists have the
    # same contents. The completion must still survive another tab's reset.
    tab = open_page(ctx, 'library')
    restrict(tab, 1)
    tab.clock.set_fixed_time(tab.evaluate('Date.now()') / 1000)
    tab.locator('#content a[href="#quiz"]').click()
    tab.locator('[data-do="startQuiz"]').first.click()
    tab.locator('.answer').filter(has_text='关羽').click()
    tab.locator('[data-do="nextQuestion"]').click()
    first = stored(tab)['scores'][0]
    assert first['score'] == first['total'] == 1
    other = open_page(ctx, 'library')
    for history in ([{**first, 'score': 0}] * 23 + [first], [first] * 24):
        tab.locator('#mast a[href="#library"]').click()
        backup(tab, {'scores': history, 'prefs': {'limit': 1}}, 'replaceBackup')
        assert stored(tab)['scores'] == history
        tab.locator('#content a[href="#quiz"]').click()
        tab.locator('[data-do="startQuiz"]').first.click()
        expect(tab.locator('.quiz-box')).to_be_visible()
        backup(other, {}, 'replaceBackup')
        assert stored(other)['scores'] == []
        tab.locator('.answer').filter(has_text='关羽').click()
        tab.locator('[data-do="nextQuestion"]').click()
        assert stored(tab)['scores'] == [first], 'Full history discarded a new attempt after a reset'


def parallel_scores(ctx):
    one = open_page(ctx, 'library')
    restrict(one, 1)
    two = open_page(ctx, 'library')
    now = one.evaluate('Date.now()') / 1000
    for tab in (one, two):
        tab.clock.set_fixed_time(now)
        tab.locator('#content a[href="#quiz"]').click()
        tab.locator('[data-do="startQuiz"]').first.click()
        tab.locator('.answer').filter(has_text='关羽').click()
    hold_checkpoint(one)
    try:
        for tab in (one, two):
            tab.locator('[data-do="nextQuestion"]').click()
            expect(tab.locator('.score-card')).to_be_visible()
        third = open_page(ctx, 'quiz')
        expect(third.locator('.score-line')).to_have_count(2)
    finally:
        one.evaluate('window.unlockShelf()')
    results = stored(two)['scores']
    assert len(results) == 2 and results[0] == results[1], 'Separate tabs lost a matching result'


def damaged_shelf(ctx):
    # Only an explicit replacement may supersede unreadable data. A second tab
    # must be able to read the replacement even before a checkpoint compacts it.
    tab = open_page(ctx, 'library/notes')
    for key, text in ((STATE, '恢复主存档'),
                      (STATE + ':edit:0000000000000001-1-2-3-4', '恢复未写完的记录'),
                      (STATE + ':edit:9999999999999999-1-2-3-4', '恢复时钟异常的记录')):
        tab.evaluate('k => localStorage.setItem(k, "{")', key)
        tab.reload(wait_until='domcontentloaded')
        expect(tab.locator('.library-tools')).to_contain_text('无法保存')
        assert tab.evaluate('k => localStorage.getItem(k)', key) == '{'
        notes = {'b:1:8': text}
        hold_checkpoint(tab)
        try:
            backup(tab, {'notes': notes}, 'replaceBackup')
            other = open_page(ctx, 'library/notes')
            expect(other.locator('.written')).to_have_text(text, timeout=2500)
            other.close()
        finally:
            tab.evaluate('window.unlockShelf()')
        assert stored(tab)['notes'] == notes
        tab.reload(wait_until='domcontentloaded')
        expect(tab.locator('.written')).to_have_text(text)
        expect(tab.locator('.library-tools')).not_to_contain_text('无法保存')


def startup_read(ctx):
    tab = open_page(ctx, 'read/b/5/43')
    annotate(tab, 43, '旧记')
    assert stored(tab)['notes'] == {'b:5:43': '旧记'}
    other = ctx.new_page()
    other.add_init_script('''(() => {
        const original = Storage.prototype.getItem;
        Storage.prototype.getItem = function(name) {
            if (name !== 'sh-rwz-reader-v1') return original.call(this, name);
            Storage.prototype.getItem = original;
            window.skippedRead = true;
            throw new Error('transient startup read');
        };
    })()''')
    other.goto(OUT.as_uri() + '#read/b/1/8', wait_until='domcontentloaded')
    assert other.evaluate('window.skippedRead')
    annotate(other, 8, '新记')
    assert stored(other)['notes'] == {'b:5:43': '旧记', 'b:1:8': '新记'}, 'Startup error disabled saves'
    tab.reload(wait_until='domcontentloaded')
    tab.evaluate('location.hash = "library/notes"')
    expect(tab.locator('.written')).to_have_count(2)


def transient_read(ctx):
    tab = open_page(ctx, 'read/b/5/43')
    assert stored(tab)['last'] == 'b:5:43'
    # Fail just the cross-tab read when opening the editor, not the following write.
    tab.evaluate('''key => {
        const original = Storage.prototype.getItem;
        Storage.prototype.getItem = function(name) {
            if (name !== key) return original.call(this, name);
            Storage.prototype.getItem = original;
            throw new Error('transient read failure');
        };
        document.querySelector('#p-43 .para-index').click();
        if (Storage.prototype.getItem !== original) throw new Error('read was not exercised');
    }''', STATE)
    tab.locator('#noteText').fill('此后仍可落笔')
    tab.locator('[data-do="saveNote"]').click()
    assert stored(tab)['notes'].get('b:5:43') == '此后仍可落笔', 'A failed read disabled later saves'
    tab.reload(wait_until='domcontentloaded')
    tab.locator('#p-43 .para-index').click()
    expect(tab.locator('#noteText')).to_have_value('此后仍可落笔')


def post_write_read(ctx):
    tab = open_page(ctx, 'library/notes')
    # The replacement is already durable. Failing the next read must not make
    # later edits session-only or discard the newly imported record.
    tab.evaluate('''key => {
        const get = Storage.prototype.getItem, set = Storage.prototype.setItem;
        Storage.prototype.setItem = function(name, data) {
            set.call(this, name, data);
            if (!name.startsWith(key + ':edit:')) return;
            Storage.prototype.setItem = set;
            Storage.prototype.getItem = function(k) {
                if (k !== key) return get.call(this, k);
                Storage.prototype.getItem = get;
                window.failedAfterWrite = true;
                throw new Error('transient read after journal commit');
            };
        };
    }''', STATE)
    backup(tab, {'notes': {'b:1:8': '导入的批注'}}, 'replaceBackup')
    assert tab.evaluate('window.failedAfterWrite'), 'Post-write read not exercised'
    tab.evaluate('location.hash="read/b/5/43"')
    annotate(tab, 43, '导入后写的新批注')
    tab.reload(wait_until='domcontentloaded')
    tab.evaluate('location.hash="library/notes"')
    expect(tab.locator('.written')).to_have_count(2, timeout=3000)
    assert stored(tab)['notes'] == {'b:1:8': '导入的批注', 'b:5:43': '导入后写的新批注'}


def unlock_history(ctx):
    tab = open_page(ctx, 'library')
    restrict(tab, 27)
    tab.evaluate('location.hash="read/b/50/24/于是把马头勒回"')
    expect(tab.locator('[data-do="advance"]')).to_be_visible()
    tab.locator('#foot a[href="#library"]').click()
    tab.locator('.library-tools [data-do="spoilers"]').click()
    tab.locator('[data-do="limit"][data-off]').click()
    assert not stored(tab)['prefs']['limit']
    tab.go_back()
    expect(tab.locator('#target')).to_have_text('于是把马头勒回')
    expect(tab.locator('#target')).to_be_in_viewport(timeout=1800)
    assert stored(tab)['last'] == 'b:50:24'


def search_scope(ctx):
    tab = open_page(ctx, 'home')
    tab.keyboard.press('/')
    field = tab.locator('#omni')
    field.fill('刘备')
    names = tab.locator('#searchFilters [data-s="names"]')
    names.click()
    expect(names).to_have_attribute('aria-pressed', 'true')
    for person, enter in [('关羽', False), ('张飞', True)]:
        field.fill(person)
        if enter:
            field.press('Enter')
        expect(tab.locator('#results .search-hit').first).to_contain_text(person)
        assert names.get_attribute('aria-pressed') == 'true', 'Typing reset the selected search category'
    # Temporarily unmatched text should show a fallback, not discard the filter.
    field.fill('草船借箭')
    expect(names).to_have_count(0)
    overall = tab.locator('#searchFilters [data-s="all"]')
    expect(overall).to_have_attribute('aria-pressed', 'true')
    field.fill('诸葛亮')
    expect(names).to_have_attribute('aria-pressed', 'true')
    field.fill('')
    expect(tab.locator('#results .suggestions')).to_be_visible()
    tab.locator('#results [data-do="suggest"][data-q="关羽"]').click()
    expect(names).to_have_attribute('aria-pressed', 'true', timeout=1800)
    field.fill('周瑜')
    expect(names).to_have_attribute('aria-pressed', 'true')
    overall.click()
    field.fill('曹操')
    expect(tab.locator('#results .search-hit').first).to_contain_text('曹操')
    expect(overall).to_have_attribute('aria-pressed', 'true')


def run(browser, name):
    failures = []
    for case in (full_storage, damaged_shelf, reset_scores, repeated_scores, full_scores, parallel_scores, startup_read,
                 transient_read, post_write_read, unlock_history, search_scope,
                 stale_backup, reflow, directory, protected_overview, note_shortcut, ime_results,
                 merged_removal, racing, position, swap, quiz, scores, hidden, route, parallel, conflicts):
        ctx = browser.new_context(offline=True, viewport={'width': 1440, 'height': 960})
        ctx.set_default_timeout(10000)
        ctx.set_default_navigation_timeout(40000)
        errors = []
        ctx.on('weberror', lambda err: errors.append(str(err.error)))
        ctx.on('request', lambda req: errors.append(req.url) if req.url.startswith(('https:', 'http:')) else None)
        try:
            case(ctx)
            assert not errors, errors
            print(name, case.__name__, 'PASS', flush=True)
        except Exception as error:
            failures.append((case.__name__, str(error)[:420], errors[:2]))
            print(name, 'FAIL', failures[-1], flush=True)
        finally:
            ctx.close()
    assert not failures, [r[0] for r in failures]


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in sys.argv[1:] or ['chromium', 'webkit', 'firefox']:
            b = getattr(pw, engine).launch()
            try:
                run(b, engine)
            finally:
                b.close()
