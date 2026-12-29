"""Walk every event's real browser link and check that the highlighted line is on screen."""
import sys
from playwright.sync_api import sync_playwright
from build import OUT, load


def walk(engine):
    events = load('events')
    images = []
    failures = []
    total = 0
    pages = set()
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        context = browser.new_context(offline=True, locale='zh-CN', viewport={'width':1280, 'height':840})
        context.on('request', lambda r: failures.append(r.url) if r.url.startswith(('https:', 'http:')) else None)
        # Stay below browser history rate limits; each batch uses a new native session history.
        for base in range(0, len(events), 40):
            tab = context.new_page()
            tab.on('pageerror', lambda exc: failures.append(str(exc)))
            tab.goto(OUT.as_uri() + '#events', wait_until='domcontentloaded')
            tab.evaluate('document.fonts.ready')
            if not base:
                images = tab.evaluate('''async () => {
                  const ids = Array.from(document.querySelectorAll('script[id^="im-"]'));
                  const loaded = [];
                  for(const node of ids){
                    const image = new Image();
                    image.src = 'data:image/webp;base64,' + node.textContent;
                    await image.decode();
                    if(image.naturalWidth && image.naturalHeight)loaded.push(node.id);
                  }
                  return loaded;
                }''')
                assert len(set(images)) == 480, len(images)
            result = tab.evaluate('''([base, expected]) => {
              const get=s=>document.querySelector(s);
              while(get('#eventResults .more-btn'))get('#eventResults .more-btn').click();
              const links = Array.from(document.querySelectorAll('#eventResults h3 a'));
              const rows = [];
              for(let j=0;j<expected.length;j++){
                const e=expected[j];
                const jump=document.createElement('a');
                jump.href=links[base+j].getAttribute('href');
                document.body.append(jump);jump.click();jump.remove();
                const title=get('.event-main h1').textContent;
                get('.event-main .source-leaf .primary').click();
                const target=get('#target'), bar=get('.reader-bar').getBoundingClientRect().bottom;
                const onPage=target && Array.from(target.getClientRects()).some(r=>r.bottom>bar && r.top<innerHeight && r.right>0 && r.left<innerWidth);
                const key=get('#target')?.closest('p')?.querySelector('.para-index')?.dataset.key;
                const ok=title===e.name && onPage && target.textContent===e.key && key===`b:${e.n}:${e.p}`;
                rows.push(ok ? e.n : {id:base+j, title, onPage, key, selected:target?.textContent});
              }
              return [links.length, rows];
            }''', [base, events[base:base+40]])
            count, rows = result
            assert count == len(events), count
            failures.extend(x for x in rows if not isinstance(x, int))
            pages.update(x for x in rows if isinstance(x, int))
            total += len(rows)
            tab.close()
            print(f'{engine}: {total}/{len(events)} event passages, failures: {len(failures)}', flush=True)
        browser.close()
    assert not failures, failures[:10]
    assert total == len(events) and pages == set(range(1, 121))
    print(f'{engine}: PASS · {total} links across {len(pages)} chapters · {len(images)} WebP images decoded offline')


if __name__ == '__main__':
    for browser_engine in sys.argv[1:] or ['chromium']:
        walk(browser_engine)
