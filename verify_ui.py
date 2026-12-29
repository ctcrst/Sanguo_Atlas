"""Offline acceptance checks against the actual, self-contained edition, not the source tree."""

import sys
import time
from playwright.sync_api import sync_playwright, expect
from build import OUT, ROOT, load

QA = ROOT / ".qa"
QA.mkdir(exist_ok=True)
EVENTS = load("events")
BOOK = load("book")
STATE = "sh-rwz-reader-v1"


def check(browser, engine, mobile=False):
    vp = {"width": 390, "height": 844} if mobile else {"width": 1440, "height": 960}
    ctx = browser.new_context(
        offline=True,
        viewport=vp,
        accept_downloads=True,
        has_touch=mobile,
        locale="zh-CN",
    )
    p = ctx.new_page()
    p.set_default_timeout(6500)
    p.set_default_navigation_timeout(30000)
    errs = []
    bad = []
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.on(
        "request",
        lambda r: bad.append(r.url) if r.url.startswith(("http:", "https:")) else None,
    )
    p.on("console", lambda e: errs.append(e.text[:160]) if e.type == "error" else None)
    lab = engine + ("-m" if mobile else "-d")
    L = p.locator

    def shot(name):
        p.evaluate("document.fonts.ready")
        p.wait_for_timeout(180)
        p.screenshot(path=QA / f"{lab}-{name}.png", animations="disabled")

    def go(url):
        p.evaluate("(v)=>{location.hash=v}", url)
        p.wait_for_function("h=>document.body.dataset.page===h", arg=url.split("/")[0])
        p.wait_for_timeout(100)
        assert not errs, errs

    def layout():
        w = p.evaluate("document.documentElement.scrollWidth - innerWidth")
        assert w <= 1, (p.url, w)

    def key():
        return p.evaluate("k=>navigator.locks.request(k,()=>JSON.parse(localStorage.getItem(k)))", STATE)

    def click(sel):
        L(sel).filter(visible=True).first.click()

    def text(sel):
        return L(sel).first.inner_text()

    try:
        start = time.perf_counter()
        p.goto(OUT.as_uri(), wait_until="domcontentloaded")
        L(".hero h1").wait_for()
        elapsed = time.perf_counter() - start
        shot("home")
        layout()
        print(lab, "opened in", round(elapsed, 2), "s", flush=True)
        assert p.evaluate('document.fonts.check("64px Brush","三国演义")')
        click(".hero .primary")
        expect(L("#p-5")).to_contain_text("话说天下大势")
        layout()
        shot("read")
        click('[data-do="toc"]')
        expect(L("#layer")).to_be_visible()
        click('#layer [data-do="close"]')
        click('[data-do="search"]')
        L("#omni").fill("草船借箭")
        click('#results a[href="#event/174"]')
        expect(L("h1")).to_contain_text("草船借箭")
        layout()
        shot("event")
        click(".event-main .primary")
        expect(L("#target")).to_have_text(EVENTS[174]["key"])
        expect(L("#target")).to_be_in_viewport()
        layout()
        click('[data-do="script"]')
        expect(L("#target")).to_be_in_viewport()
        ref = EVENTS[174]
        k = "b:%d:%d" % (ref["n"], ref["p"])
        assert L("#target").inner_text() in BOOK[ref["n"] - 1]["p"][ref["p"]]
        click('[data-do="script"]')
        click(f"#p-{ref['p']} .para-index")
        click('[data-do="bookmark"]')
        L("#noteText").fill("赤壁 <img src=x onerror=alert(1)> & 札记")
        click('[data-do="saveNote"]')
        assert key()["marks"][k] and key()["notes"][k].endswith("札记")
        p.reload(wait_until="domcontentloaded")
        expect(L("#target")).to_be_in_viewport()
        assert k in key()["notes"]
        assert not L("img[src=x]").count()
        click('[data-do="settings"]')
        click('[data-opt="vertical"]')
        click('#layer [data-do="close"]')
        expect(L(".vertical")).to_be_visible()
        layout()
        shot("vertical")
        click('[data-do="settings"]')
        click('[data-opt="vertical"]')
        click('#layer [data-do="close"]')
        go("book")
        L("#bookQuery").fill("120")
        expect(L(".chapter-link")).to_have_count(1)
        click(".chapter-link")
        expect(L("h1")).to_contain_text("三分")
        layout()
        go("people")
        L("#personQuery").fill("孔明")
        click(".person-tile")
        expect(L("h1")).to_contain_text("诸葛亮")
        layout()
        shot("person")
        go("graph/关羽/曹操")
        expect(L("#pair")).to_contain_text("华容")
        layout()
        shot("graph")
        L("#cut").fill("30")
        assert "华容" not in text("#pair")
        go("compare/诸葛亮/周瑜")
        layout()
        shot("compare")
        expect(L("#content")).to_contain_text("周瑜")
        go("read/r/36/0/恩若兄弟")
        expect(L("#target")).to_have_text("恩若兄弟")
        expect(L("#target")).to_be_in_viewport()
        layout()
        go("atlas/place/赤壁")
        expect(L("#geoInfo")).to_contain_text("赤壁")
        layout()
        shot("map")
        click('[data-do="mapPlus"]')
        go("gallery")
        click('#artList [data-do="art"]')
        expect(L("#layer img")).to_be_visible()
        shot("light")
        click('#layer [data-do="close"]')
        go("games")
        expect(L("#content")).to_contain_text("三国志14")
        layout()
        shot("games")
        go("episodes")
        expect(L("#content")).to_contain_text("桃园三结义")
        layout()
        go("library/notes")
        expect(L("#content")).to_contain_text("札记")
        assert not L("img[src=x]").count()
        layout()
        with p.expect_download() as x:
            click('[data-do="export"]')
        file = QA / (lab + ".json")
        x.value.save_as(file)
        assert "赤壁" in file.read_text()
        go("quiz")
        click('[data-do="startQuiz"]')
        click('[data-do="answer"]')
        expect(L("#quizBoard")).to_contain_text("原文")
        layout()
        go("sources/6")
        expect(L("#src-6")).to_be_in_viewport()
        layout()
        for url in [
            "story",
            "era/3",
            "events",
            "battles",
            "battle/2",
            "strategy",
            "objects",
            "verses",
            "history",
            "essay/0",
            "records",
            "culture",
            "work/3",
            "gallery/qing",
            "atlas/route/5",
            "library",
            "book",
            "people",
            "home",
        ]:
            go(url)
            layout()
        assert not errs, errs
        assert not bad, bad
        print(
            lab,
            "PASS: offline read/search/anchors, bookmarks + export, graph date, people, map, gallery, quiz, screens. External requests:",
            len(bad),
            flush=True,
        )
    except Exception:
        print(lab, "FAIL", p.url, errs[:3], bad[:3], flush=True)
        shot("FAIL")
        raise
    finally:
        ctx.close()


def main():
    assert OUT.exists(), "No portable edition to test"
    with sync_playwright() as pw:
        for e in sys.argv[1:] or ["chromium", "webkit", "firefox"]:
            b = getattr(pw, e).launch()
            check(b, e)
            check(b, e, True)
            b.close()


if __name__ == "__main__":
    main()
