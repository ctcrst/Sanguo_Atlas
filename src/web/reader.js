// Four shelves, a common paragraph address, two aligned text layers.
const bookTabs = [
  ['book', '一百二十回'],
  ['preface', '卷首三篇'],
  ['records', '陈寿 · 三国志'],
  ['works', '诗文外集'],
];
const novelIds = E.map((_, i) => i),
  idsAt = (n) => novelIds.filter((i) => E[i].n === n);
const chapterTOC = (s, n) =>
  s === 'r' ? H('records') : s === 'b' ? H('book', eraFor(n)) : s === 'w' ? H('works') : H('preface');
const labelFor = (s, n) => {
  const c = collections[s][n - 1];
  return s === 'r' ? short(c.title) : s === 'b' ? short(c.t) : c.t;
};
const readingURL = (s, n) => H('read', s, n);
const shortLabel = (s, n) =>
  s === 'b' ? chapterName(n) : s === 'r' ? '卷' + n : collections[s][n - 1].t;
const chapterText = (n, sep = '　') => titleOf(n).slice(1).map(h).join(sep);
function chapterRow(c, details = false) {
  const [name, left, right] = titleOf(c.n),
    pct = lib.visited[c.n],
    on = visible(c.n);
  return `<div class="chapter-row ${pct ? 'visited' : ''}">${link(`<span class="chapter-no">${name}</span><span class="chapter-title">${on ? `<span>${h(left)}</span> <span>${h(right)}</span>` : '未展开的回目'}${details && on ? `<small>${h(D.summaries[c.n - 1])}</small>` : ''}</span><span class="chapter-end">${pct ? `<small>${pct === 100 ? '读毕' : pct + '%'}</small>` : ''}${on ? rowArrow() : icon('lock', 14)}</span>`, readingURL('b', c.n), 'chapter-link')}${on ? btn('提要', 'outline', `data-n="${c.n}"`, 'row-note') : ''}</div>`;
}
function novelBook(which = '', q = '') {
  const saved = restoredView() || {};
  const eras = [
    ['', '全部回目'],
    ...G.eras.map((x, i) => [i, `第 ${x.start}—${x.end} 回${visible(x.end) ? ' · ' + x.name : ''}`]),
  ];
  const last = lib.last?.split(':');
  const done = Object.values(lib.visited).filter((v) => v === 100).length;
  ready(() => {
    function show() {
      const query = compact($('#bookQuery').value),
        ep = $('#eraPick').value,
        show = $('#withBrief').checked;
      const chapters = B.filter(
        (c) =>
          (ep === '' || +ep === eraFor(c.n)) &&
          (!query ||
            +query === c.n ||
            (visible(c.n) &&
              has(
                c.t +
                  ' ' +
                  D.summaries[c.n - 1] +
                  ' ' +
                  idsAt(c.n)
                    .map((i) => eventTerms(i))
                    .join(' '),
                query
              )))
      );
      $('#bookCount').textContent = chapters.length + ' 回';
      let prev = -1;
      put(
        $('#bookList'),
        chapters
          .map((c) => {
            const idx = eraFor(c.n),
              era = G.eras[idx];
            let head = '';
            if (idx !== prev) {
              prev = idx;
              head = `<div class="toc-division"><b>${pad(idx + 1)}</b><h2>${visible(era.end) ? h(era.name) : '第 ' + era.start + '—' + era.end + ' 回'}</h2>${visible(era.end) ? link('看脉络' + rowArrow(), H('era', idx), 'textlink') : ''}</div>`;
            }
            return head + chapterRow(c, show);
          })
          .join('') ||
          empty('未找到对应回目', '换个回数或人名，也可以直接搜索原文。', btn('搜索原文', 'search'))
      );
    }
    trackView(() => ({
      q: $('#bookQuery').value,
      which: $('#eraPick').value,
      brief: $('#withBrief').checked,
    }));
    bind('#bookQuery', 'input', show);
    bind('#eraPick', 'change', show);
    bind('#withBrief', 'change', show);
    show();
  });
  return `<div class="wrap">${pageHead('明 · 罗贯中　/　毛氏评改本', '三国演义', `一百二十回，约 ${Math.round(bookWordCount / 10000)} 万字（含标点）。可按回次、题名或情节查找。`, link(icon('book') + (lib.last ? '续读 · ' + chapterName(+last[1]) : '从第一回读起'), resumeURL(), 'btn primary'))}
 ${tabs(bookTabs, 'book', '书目')}<div class="book-layout"><aside class="book-side"><div class="shelf-mark"><span>原著阅读</span><b>${done} <small>/ 120 回读毕</small></b><progress value="${done}" max="120"></progress>${lib.last ? link('上次读到 ' + chapterName(+last[1]) + ' · ' + (+last[2] + 1) + ' 段', resumeURL(), 'textlink') : ''}</div><h3>卷首</h3>${D.preface.map((v, i) => link(h(v.t) + rowArrow(), readingURL('p', i + 1), 'side-link')).join('')}<h3>随读</h3>${link('全书脉络' + rowArrow(), H('story'), 'side-link')}${link('插图总览' + rowArrow(), H('gallery'), 'side-link')}${link('书签与批注' + rowArrow(), H('library', 'marks'), 'side-link')}${btn('防剧透设置' + icon('lock', 15), 'spoilers', '', 'side-link')}<p class="fine">${sourceTag(1)} 回目依底本总目，正文保留原有用字，另附简化转写。</p></aside>
 <div><div class="filterbar">${searchBox('bookQuery', '回数、回目、故事或提要', saved.q ?? q)}<select id="eraPick" aria-label="按篇选回">${options(eras, saved.which ?? which)}</select><label class="check"><input id="withBrief" type="checkbox" ${saved.brief ? 'checked' : ''}> 展开提要</label><small id="bookCount"></small></div><div id="bookList"></div></div></div></div>`;
}
function otherBooks(s) {
  const data = collections[s],
    rec = s === 'r',
    title = rec ? '三国志' : s === 'w' ? '诗文外集' : '卷首三篇',
    tab = rec ? 'records' : s === 'w' ? 'works' : 'preface';
  const desc = rec
    ? '六十五卷，魏书三十、蜀书十五、吴书二十。传主按卷内小题定位，夹注随文。'
    : s === 'w'
      ? '从杜甫、苏轼到关汉卿，另读诗文与舞台上的三国。'
      : '读序、读法与凡例，看看评书人如何安排一百二十回。';
  ready(() => {
    function list() {
      const q = compact($('#otherQuery').value);
      let html = '';
      data.forEach((c, i) => {
        const num = i + 1,
          sub = c.toc || [],
          id = rec ? 9 : c.source || (num === 2 ? 14 : 1);
        if (q && +q !== num && !has([c.title, c.t, c.author, ...sub.map((x) => x[0])].join(' '), q))
          return;
        html += `<article class="volume"><div>${link(`<span>${pad(num)}</span><h2>${h(short(c.t || c.title))}</h2>`, readingURL(s, num), 'volume-link')}${sourceTag(id)}${lib.positions[`${s}:${num}`] != null ? readLink([num, lib.positions[`${s}:${num}`]], s, '续读') : ''}</div>${c.author ? `<p>${h(c.author)}</p>` : ''}${sub.length ? `<div class="who-list">${sub.map(([x, p]) => link(h(x), refURL([num, p], s), 'name-link')).join('')}</div>` : ''}<p class="fine">${fmt(c.charCount)} 字符 · ${c.p.length} 段</p></article>`;
      });
      put($('#otherList'), html || empty('未检出书目', '可按篇名、作者、卷数或传主查找。'));
    }
    bind('#otherQuery', 'input', list);
    trackView(() => ({ q: $('#otherQuery').value }));
    list();
  });
  return `<div class="wrap">${pageHead(rec ? '西晋 · 陈寿撰　/　刘宋 · 裴松之注' : '别集 · 选读', title, desc, rec ? link('史演对读' + icon('arrow'), H('history'), 'btn primary') : '', 2)}${tabs(bookTabs, tab, '书目')}<div class="filterbar">${searchBox('otherQuery', rec ? '卷数、卷名或传主' : '篇名或作者', restoredView()?.q)}${btn(icon('search', 17) + ' 搜全文', 'search', `data-s="${s}"`, 'btn quiet')}</div><div id="otherList" class="volume-grid"></div></div>`;
}
function outline(n) {
  if (!visible(n)) {
    spoilers(n);
    return;
  }
  const era = G.eras[eraFor(n)];
  popup(
    chapterName(n) + ' · 提要',
    `<div class="outline"><h3>${chapterText(n, '<br>')}</h3><p>${h(D.summaries[n - 1])}</p><div class="actions">${link('读本回', readingURL('b', n), 'btn primary small')}${link('本篇脉络 · ' + (visible(era.end) ? era.name : '第' + (eraFor(n) + 1) + '篇'), H('era', eraFor(n)), 'btn quiet small')}</div>${eventList(idsAt(n), true)}${platesFor(n)}${moreArt((x) => x.ref[0] === n)}</div>`,
    'wide'
  );
}
const inParagraph = new Map(),
  nameKeys = new Map();
for (const [name, per] of Object.entries(P)) {
  for (const word of per.keys) nameKeys.set(word, name);
  for (const [n, p] of per.hits) {
    const k = n + ':' + p;
    if (!inParagraph.has(k)) inParagraph.set(k, new Set());
    inParagraph.get(k).add(name);
  }
}
const namesRe = new RegExp(
  [...nameKeys.keys()]
    .sort((a, b) => b.length - a.length)
    .map(safeRe)
    .join('|'),
  'g'
);
function findOffset(text, query) {
  if (!query) return null;
  const i = text.indexOf(query);
  if (i >= 0) return [i, i + query.length];
  const look = compact(query);
  if (!look) return null;
  const map = [];
  let flat = '';
  // Normalization can change UTF-16 length. Map each folded unit to the complete source character.
  let offset = 0;
  for (const ch of text) {
    const folded = compact(ch);
    flat += folded;
    for (let k = 0; k < folded.length; k++) map.push([offset, offset + ch.length]);
    offset += ch.length;
  }
  const p = flat.indexOf(look);
  return p < 0 ? null : [map[p][0], map[p + look.length - 1][1]];
}
function fragmentText(text, q = '', length = 104) {
  const find = findOffset(text, q);
  let lo = Math.max(0, (find?.[0] || 0) - Math.floor(length * 0.33)),
    end = Math.min(text.length, Math.max(lo + length, find?.[1] || 0));
  // Match offsets are UTF-16 indices. Expand a cut through a supplementary character.
  if (text.codePointAt(lo - 1) > 0xffff) lo--;
  if (text.codePointAt(end - 1) > 0xffff) end++;
  return (
    (lo ? '…' : '') +
    (find
      ? h(text.slice(lo, find[0])) +
        '<mark>' +
        h(text.slice(...find)) +
        '</mark>' +
        h(text.slice(find[1], end))
      : h(text.slice(lo, end))) +
    (end < text.length ? '…' : '')
  );
}
function displayParagraph(s, c, p, q) {
  const text = c[pref.script][p],
    simple = c.s[p];
  let target = q ? findOffset(simple, q) || findOffset(c.p[p], q) : null;
  const found = [];
  if (target) found.push({ a: target[0], z: target[1], kind: 'mark' });
  if (s === 'b' && pref.names) {
    const bag = inParagraph.get(c.n + ':' + p);
    if (bag)
      for (const match of simple.matchAll(namesRe)) {
        const name = nameKeys.get(match[0]),
          a = match.index,
          z = a + match[0].length;
        if (bag.has(name) && (!target || z <= target[0] || a >= target[1]))
          found.push({ a, z, name, kind: 'name' });
      }
  }
  if (s === 'r')
    for (const match of simple.matchAll(/〈[^〈〉]*〉/g)) {
      const a = match.index,
        z = a + match[0].length;
      if (!target || z <= target[0] || a >= target[1]) found.push({ a, z, kind: 'comment' });
    }
  let pos = 0,
    out = '';
  for (const { a, z, name, kind } of found.sort((l, r) => l.a - r.a)) {
    out += h(text.slice(pos, a));
    const t = h(text.slice(a, z));
    pos = z;
    if (kind === 'name')
      out += btn(t, 'quick', `${dataAttr('name', name)} title="查阅${h(name)}"`, 'inline-person');
    else if (kind === 'mark') out += `<mark id="target">${t}</mark>`;
    else out += `<span class="annotation">${t}</span>`;
  }
  return out + h(text.slice(pos));
}
function paraIcon(key, i) {
  return (
    (lib.marks[key] ? icon('mark', 14) : '') + (lib.notes[key] ? icon('brush', 14) : '') + pad(i + 1)
  );
}
const noteHint = (note) => (note ? textPrefix(note, 90) : '书签 · 批注 · 摘录');
function readerParagraph(s, n, c, i, p, q) {
  const key = locationKey(s, n, i),
    note = lib.notes[key],
    title = c.toc?.find(([, p0]) => p0 === i)?.[0];
  return `${title ? `<h3 class="inner-title">${h(title)}</h3>` : ''}<p id="p-${i}" data-p="${i}" class="para${p === i ? ' pointed' : ''}${c.v?.includes(i) ? ' verse' : ''}${i === 0 ? ' first' : ''}">${btn(paraIcon(key, i), 'para', `aria-label="第 ${i + 1} 段，书签和批注" title="${h(noteHint(note))}" ${dataAttr('key', key)}`, 'para-index' + (note || lib.marks[key] ? ' inked' : ''))}<span class="para-text">${displayParagraph(s, c, i, p === i ? q : '')}</span></p>`;
}
function pageStep(s, n, delta) {
  let next = +n + delta,
    mode = s;
  if (next > collections[s].length && s === 'p') {
    mode = 'b';
    next = 1;
  }
  if (next < 1 && s === 'b') {
    mode = 'p';
    next = 3;
  }
  return collections[mode][next - 1] ? readingURL(mode, next) : '';
}
function readerTools(s, n, c) {
  const label = shortLabel(s, n),
    extra = s === 'b' ? tool('layers', '本回提要与插图', 'outline', `data-n="${n}"`) : '';
  return `<nav class="reader-bar" aria-label="阅读工具"><div><div class="reader-left">${tool('back', '返回上页', 'back')}${btn(icon('list') + `<span>目录</span>`, 'toc', 'aria-label="目录"', 'reader-act')}<b>${h(label)}</b></div><div class="reader-actions">${extra}${tool('search', '全文检索', 'search', `data-s="${s}"`)}${btn(pref.script === 's' ? '繁' : '简', 'script', 'title="切换简繁" aria-label="切换简繁"', 'icon-btn script-switch')}${tool('settings', '阅读设置', 'settings')}${tool('full', '专注阅读', 'focus', 'id="focusMode"')}${tool('more', '更多操作', 'readerMore')}</div></div><div class="reading-meter"><i id="readPercent"></i></div></nav>`;
}
function bookSource(s, n) {
  const c = collections[s][n - 1],
    sid = s === 'b' ? 1 : s === 'r' ? 9 : s === 'w' ? c.source : n === 2 ? 14 : 1;
  const url =
    sourceById.get(sid).url +
    (s === 'b'
      ? '/第' + String(n).padStart(3, '0') + '回'
      : s === 'r'
        ? '/卷' + pad(n)
        : s === 'p' && n !== 2
          ? '/' + c.title
          : '');
  return `${ext('核对底本', url)} ${sourceTag(sid)}`;
}
function readerPage(key = 'b', num = 1, pos = '', query = '') {
  const s = Object.hasOwn(collections, key) ? key : 'b',
    n = clamp(num, 1, collections[s].length),
    c = collections[s][n - 1],
    p = pos === '' ? -1 : clamp(pos, 0, c.p.length - 1),
    q = textPrefix(query, 180);
  if (s === 'b' && !visible(n))
    return `<div class="wrap narrow">${crumb([['原著', H('book')]])}${sectionHead(chapterName(n))}${limited(`当前只展开至第 ${pref.limit} 回。`)}${btn('展开到本回并阅读', 'advance', `data-n="${n}"`, 'btn primary')}</div>`;
  const trad = pref.script === 'p',
    parts =
      s === 'b'
        ? titleOf(n, trad)
        : s === 'r'
          ? c.title.split('　')
          : [shelfNames[s], c[trad ? 'title' : 't']];
  const last = pageStep(s, n, -1),
    next = pageStep(s, n, 1),
    len = c.charCount;
  ready(() => startReader(s, n, p, q));
  return `<div class="reader-shell">${readerTools(s, n, c)}<article class="reading" lang="${trad ? 'zh-Hant' : 'zh-Hans'}">
 <header class="read-title"><div class="read-kicker"><i></i>${h(parts[0])}<i></i></div><h1>${parts
   .slice(1)
   .map((t) => `<span>${h(t)}</span>`)
   .join(' ')}</h1>
 <div class="read-meta"><span>${s === 'b' ? '罗贯中 · 毛氏评改本' : s === 'r' ? '陈寿撰 · 裴松之注' : h(c.author || '卷首')}</span><span>${fmt(len)} 字符</span><span>${trad ? '繁体底本' : '简体转写'}</span>${s === 'b' ? btn(icon('photo', 15) + ' 两幅插图', 'platePair', `data-n="${n}"`, 'plain') : ''}</div></header>
 ${s === 'r' && c.toc.length ? `<div class="who-list volume-pick">${c.toc.map(([name, ix]) => link(h(name), refURL([n, ix], s), 'name-link')).join('')}</div>` : ''}
 ${s === 'b' && pref.plates ? platesFor(n) : ''}
 ${pref.vertical ? `<div class="vertical-help">${btn(icon('left', 16) + ' 向左翻读', 'vstep', 'data-dir="-1"', 'plain')}<span>自右向左 · 可横向滑动</span>${btn('向右' + icon('right', 16), 'vstep', 'data-dir="1"', 'plain')}</div>` : ''}
 <div id="textFlow" class="text-flow ${pref.vertical ? 'vertical' : ''}" tabindex="0">${c.p.map((_, i) => readerParagraph(s, n, c, i, p, q)).join('')}</div>
 <div class="read-end"><span>◆</span>${h(shortLabel(s, n))} 终<span>◆</span></div>
 <div class="read-note">${c.variant ? `<p>回目异文：本回分页面作「${h(c.variant)}」，上方取总目录题名。</p>` : ''}${s === 'r' ? '<p>〈 〉内多为裴注；依点校本保留原字与注语，括号未配对处不另着色。</p>' : ''}<p>段号可加书签、写批注或摘录。${s === 'b' && pref.names ? '轻点正文人名，可看小传。' : ''}${bookSource(s, n)}</p></div>
 <div class="chapter-steps">${last ? link(icon('left') + (s === 'b' && n === 1 ? '凡例' : '上一' + (s === 'r' ? '卷' : s === 'b' ? '回' : '篇')), last, 'btn quiet') : '<span></span>'}${link('总目录', chapterTOC(s, n), 'textlink')}${next ? link((s === 'p' && n === 3 ? '第一回' : '下一' + (s === 'r' ? '卷' : s === 'b' ? '回' : '篇')) + icon('right'), next, 'btn primary') : link('回书斋', H('library'), 'btn primary')}</div>
 ${s === 'b' ? `<div class="read-after">${sectionHead('回望本回', btn('展开提要', 'outline', `data-n="${n}"`, 'plain'))}${eventList(idsAt(n), true)}${!pref.plates ? platesFor(n) : ''}</div>` : ''}</article></div>`;
}
let reading = null,
  readSaveClock = 0,
  restorePoint = null;
function moveToPara(p, center = false) {
  const el = $('#p-' + p);
  if (!el) return;
  const aim = $('#target', el) || el;
  if (pref.vertical) {
    const flow = $('#textFlow');
    flow.scrollIntoView({ block: 'center' });
    const box = flow.getBoundingClientRect(),
      a = aim.getBoundingClientRect();
    flow.scrollLeft += a.right - box.right + Math.min(box.width * 0.33, a.width < box.width ? 60 : 6);
  } else {
    const a = aim.getBoundingClientRect(),
      bar = $('.reader-bar').getBoundingClientRect().bottom;
    const top =
      bar +
      (center || aim.id === 'target'
        ? Math.max(10, (innerHeight - bar - Math.min(a.height, innerHeight * 0.6)) * 0.33)
        : 24);
    window.scrollBy(0, a.top - top);
  }
}
function startReader(s, n, p, q) {
  const flow = $('#textFlow'),
    paragraphs = $$('.para', flow),
    meter = $('#readPercent');
  reading = { s, n, p: Math.max(p, 0), q };
  const session = reading,
    saved = restoredView() || {};
  let frame = 0,
    locked = null;
  if (saved.focus) focusReader();
  const capture = (write = false, force = -1) => {
    if (session !== reading) return;
    const box = flow.getBoundingClientRect(),
      v = pref.vertical;
    let index = 0;
    const bar = $('.reader-bar').getBoundingClientRect().bottom;
    const edge = v ? box.right - 30 : bar + Math.min(115, innerHeight * 0.18);
    // Keep a cited paragraph selected until the reader actually scrolls away. Centering
    // a short quotation can otherwise mark the end of the preceding paragraph instead.
    const position = v ? flow.scrollLeft : scrollY;
    if (force >= 0) locked = { at: position, p: force };
    else if (locked && Math.abs(position - locked.at) > 1) locked = null;
    if (locked) index = locked.p;
    else {
      for (let i = 0; i < paragraphs.length; i++) {
        const r = paragraphs[i].getBoundingClientRect();
        if (v ? r.left <= edge : r.bottom >= edge) {
          index = i;
          break;
        }
        index = i;
      }
    }
    const end = v
      ? flow.scrollWidth <= flow.clientWidth + Math.abs(flow.scrollLeft) + 4
      : box.bottom < innerHeight + 12;
    const pct = end
      ? 100
      : Math.min(
          99,
          Math.max(
            1,
            Math.round(
              100 *
                (v
                  ? Math.abs(flow.scrollLeft) / Math.max(1, flow.scrollWidth - flow.clientWidth)
                  : (bar - box.top) / Math.max(1, box.height - innerHeight + bar))
            )
          )
        );
    meter.style.width = pct + '%';
    reading.p = index;
    const k = locationKey(s, n, index);
    lib.lastAny = k;
    lib.positions[s + ':' + n] = index;
    if (s === 'b') {
      lib.last = k;
      lib.visited[n] = Math.max(pct, lib.visited[n] || 0);
    }
    lib.recent = [k, ...lib.recent.filter((x) => !x.startsWith(s + ':' + n + ':'))].slice(0, 32);
    clearTimeout(readSaveClock);
    if (write) save();
    else readSaveClock = setTimeout(save, 340);
  };
  function listen() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        capture();
      });
  }
  const jump = restorePoint ?? p;
  restorePoint = null;
  const layout = () =>
    [
      innerWidth,
      innerHeight,
      pref.vertical,
      pref.script,
      pref.face,
      pref.size,
      pref.leading,
      pref.width,
      pref.names,
      pref.plates,
    ].join(':');
  trackView(() => ({
    anchor: session.p,
    focus: document.body.classList.contains('focus-reading'),
    layout: layout(),
  }));
  session.restore = () => {
    // A formerly protected page has a history entry but no previous reader position.
    const anchor = saved.anchor ?? jump;
    if (anchor >= 0 && saved.layout !== layout()) moveToPara(anchor);
    capture(true, anchor);
  };
  if (!recovering) {
    if (jump >= 0) moveToPara(jump, !!q);
    capture(true, jump);
  }
  window.addEventListener('scroll', listen, { passive: true });
  flow.addEventListener('scroll', listen, { passive: true });
  updateProgress = () => capture(true);
  dispose(() => {
    window.removeEventListener('scroll', listen);
    flow.removeEventListener('scroll', listen);
    cancelAnimationFrame(frame);
    clearTimeout(readSaveClock);
    save();
    reading = null;
    updateProgress = null;
    document.body.classList.remove('focus-reading');
  });
}
function redrawReading() {
  if (page !== 'read' || !reading) return;
  const focus = document.body.classList.contains('focus-reading');
  const target = $('#target'),
    r = target?.getBoundingClientRect(),
    inside =
      r &&
      r.bottom > $('.reader-bar').getBoundingClientRect().bottom &&
      r.top < innerHeight &&
      r.left < innerWidth &&
      r.right > 0;
  restorePoint = inside
    ? +target.closest('.para').dataset.p
    : scrollY < 60 && !$('#textFlow').classList.contains('vertical')
      ? -1
      : reading.p;
  refresh(false);
  if (focus) focusReader();
}
function focusReader() {
  const on = document.body.classList.toggle('focus-reading'),
    el = $('#focusMode');
  el.innerHTML = icon(on ? 'small' : 'full');
  el.title = on ? '退出专注' : '专注阅读';
  el.setAttribute('aria-label', el.title);
}
function showTOC() {
  if (!reading) return;
  const { s, n } = reading,
    arr = collections[s];
  popup(
    shelfNames[s] + ' · 目录',
    `${searchBox('tocFind', '回数、卷数或题名')}<div id="tocRows"></div><div class="dialog-bottom">${link('完整目录' + icon('arrow'), chapterTOC(s, n), 'textlink')}${btn('回到当前', 'currentTOC', '', 'plain')}</div>`,
    'toc-dialog'
  );
  function update() {
    const q = compact($('#tocFind').value);
    put(
      $('#tocRows'),
      arr
        .map((c, i) => {
          const num = i + 1,
            word = s === 'b' && !visible(num) ? chapterName(num) : labelFor(s, num);
          return !q || +q === num || has(word, q)
            ? link(h(word), readingURL(s, num), 'toc-item' + (num === n ? ' current' : ''))
            : '';
        })
        .join('') || empty('未找到回目')
    );
  }
  bind('#tocFind', 'input', update);
  update();
  $('.toc-item.current', layer)?.scrollIntoView({ block: 'center' });
}
function openNote(key) {
  if (!validKey(key)) return;
  const [s, n, p] = key.split(':');
  if (s === 'b' && !visible(+n)) return spoilers(+n);
  syncParagraph(key);
  const text = collections[s][n - 1][pref.script][p],
    note = lib.notes[key] || '',
    on = !!lib.marks[key];
  popup(
    refName([n, p], s),
    `<blockquote class="note-excerpt">${h(text)}</blockquote><div class="actions">${btn(icon('mark', 16) + (on ? '取消书签' : '加入书签'), 'bookmark', `${dataAttr('key', key)} aria-pressed="${on}"`, 'btn quiet small' + (on ? ' chosen' : ''))}${btn(icon('copy', 16) + '复制原段', 'copyPara', dataAttr('key', key), 'btn quiet small')}${page === 'read' ? '' : readLink([n, p], s, '读原段')}</div><label class="write-note">我的批注<textarea id="noteText" maxlength="${Math.max(8000, note.length + 250)}" rows="5" placeholder="在这里记下你的想法…">${h(note)}</textarea></label><div class="dialog-bottom"><small>留空保存可移除批注</small>${btn('保存批注', 'saveNote', dataAttr('key', key), 'btn primary')}</div>`,
    'note-dialog'
  );
}
function syncMark(key) {
  const p = key.split(':')[2],
    el = $(`#p-${p} .para-index`);
  if (el) {
    el.innerHTML = paraIcon(key, +p);
    el.classList.toggle('inked', !!lib.marks[key] || !!lib.notes[key]);
    el.title = noteHint(lib.notes[key]);
  }
}
function showSettings() {
  const pick = (name, label, data) =>
    `<div class="setting-line"><span>${label}</span><div class="segmented">${data.map(([v, l]) => btn(l, 'pref', `data-opt="${name}" ${dataAttr('val', v)} aria-pressed="${pref[name] === v}"`, 'segment')).join('')}</div></div>`;
  const flag = (name, label) =>
    `<div class="setting-line"><span>${label}</span>${btn(`<i></i>`, 'pref', `data-opt="${name}" aria-label="${label}" aria-pressed="${pref[name]}"`, 'switch')}</div>`;
  const range = (k, label, min, max, step) =>
    `<label class="setting-line"><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${pref[k]}" data-range="${k}"><output>${pref[k]}</output></label>`;
  popup(
    '阅读设置',
    `<div class="set-box">${pick('theme', '纸色', [
      ['paper', '米笺'],
      ['white', '素白'],
      ['night', '夜读'],
    ])}${pick('script', '字形', [
      ['s', '简体'],
      ['p', '繁體'],
    ])}${pick('face', '字体', [
      ['song', '宋体'],
      ['kai', '楷体'],
      ['sans', '黑体'],
    ])}${range('size', '字号', 16, 36, 1)}${range('leading', '行距', 1.5, 2.6, 0.05)}${range('width', '版心', 520, 1000, 20)}${flag('vertical', '传统竖排')}${flag('names', '演义人名点读')}${flag('plates', '回首显示版画')}</div><div class="dialog-bottom">${btn(icon('lock', 15) + '防剧透', 'spoilers', '', 'plain')}${btn('恢复排版', 'resetReading', '', 'plain')}${btn('完成', 'close', '', 'btn primary small')}</div>`,
    'settings'
  );
  for (const slider of $$('[data-range]', layer)) {
    slider.addEventListener('input', () => {
      pref[slider.dataset.range] = +slider.value;
      slider.nextElementSibling.textContent = slider.value;
      applyPrefs();
    });
    slider.addEventListener('change', () => {
      save();
      if (reading) redrawReading();
    });
  }
}
function spoilers(suggest = 0) {
  const n = suggest || pref.limit || +lib.last?.split(':')[1] || 1;
  popup(
    '防剧透',
    `<p>只展开读到的回目，隐藏后面的情节、原文和图版。人物全传、史书与改编作品可能越过进度；开启后请谨慎查阅。</p><div class="setting-line"><label for="limitPick">读到</label><select id="limitPick">${options(
      B.map((c) => [c.n, chapterName(c.n)]),
      n
    )}</select></div><div class="dialog-bottom">${btn('关闭限制', 'limit', 'data-off="1"', 'plain')}${btn('应用进度', 'limit', '', 'btn primary')}</div>`
  );
}
function setLimit(n) {
  updateProgress?.();
  pref.limit = n;
  save();
  closePopup();
  refresh(!!reading && (reading.s !== 'b' || visible(reading.n)));
  toast(n ? '已展开至 ' + chapterName(n) : '已关闭防剧透');
}
Object.assign(pages, {
  book: novelBook,
  preface: () => otherBooks('p'),
  records: () => otherBooks('r'),
  works: () => otherBooks('w'),
  read: readerPage,
});
Object.assign(handlers, {
  outline: (el, d) => outline(+d.n),
  toc: showTOC,
  currentTOC: () => {
    $('#tocFind').value = '';
    $('#tocFind').dispatchEvent(new Event('input'));
    $('.toc-item.current', layer)?.scrollIntoView({ block: 'center' });
  },
  para: (el, d) => openNote(d.key),
  bookmark(el, { key }) {
    if (lib.marks[key]) delete lib.marks[key];
    else lib.marks[key] = true;
    save();
    syncMark(key);
    if (page === 'library') refresh();
    const on = !!lib.marks[key];
    el.classList.toggle('chosen', on);
    el.setAttribute('aria-pressed', on);
    el.innerHTML = icon('mark', 16) + (on ? '取消书签' : '加入书签');
  },
  saveNote(el, { key }) {
    const text = $('#noteText').value.trim();
    if (text) lib.notes[key] = text;
    else delete lib.notes[key];
    save();
    syncMark(key);
    closePopup();
    if (page === 'library') refresh();
    if (!persistent) toast('仅本次有效，请及时导出');
    else if ((lib.notes[key] || '') !== text)
      toast(text ? '有不同版本，已合并批注' : '批注在别处有更新，已保留新版');
    else toast(text ? '批注已保存' : '已移除批注');
  },
  async copyPara(el, { key }) {
    const [s, n, p] = key.split(':'),
      text =
        collections[s][n - 1][pref.script][p] + '\n——《' + shelfNames[s] + '》' + refName([n, p], s);
    try {
      await navigator.clipboard.writeText(text);
      el.textContent = '已复制';
    } catch {
      const excerpt = $('.note-excerpt');
      if (!excerpt || !el.isConnected) return;
      const range = document.createRange();
      range.selectNodeContents(excerpt);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      el.textContent = '已选中，请手动复制';
    }
  },
  script() {
    pref.script = pref.script === 's' ? 'p' : 's';
    save();
    redrawReading();
  },
  focus: focusReader,
  settings: showSettings,
  pref(el, { opt, val }) {
    pref[opt] = val === undefined ? !pref[opt] : val;
    save();
    applyPrefs();
    if (reading) redrawReading();
    else mast();
    showSettings();
  },
  resetReading() {
    const { limit, scene } = pref;
    Object.assign(pref, libraryDefaults().prefs, { limit, scene });
    save();
    applyPrefs();
    if (reading) redrawReading();
    else mast();
    showSettings();
  },
  readerMore() {
    if (!reading) return;
    const { s, n, p } = reading;
    popup(
      '随读',
      `<div class="menu-list">${btn(icon('mark') + '本段书签与批注', 'para', dataAttr('key', locationKey(s, n, p)), 'side-link')}${link(icon('library') + '我的书斋', H('library'), 'side-link')}${link(icon('list') + '总目录', chapterTOC(s, n), 'side-link')}${btn(icon('lock') + '防剧透', 'spoilers', '', 'side-link')}${btn(icon('moon') + '切换昼夜', 'theme', '', 'side-link')}${btn(icon('full') + '切换专注阅读', 'toggleFocus', '', 'side-link')}${link(icon('home') + '回到首页', H('home'), 'side-link')}</div><p class="fine">横排时，← → 翻篇；按 / 搜索，按 Esc 退出专注。</p>`
    );
  },
  toggleFocus() {
    closePopup();
    focusReader();
  },
  vstep(el, d) {
    const node = $('#textFlow');
    node.scrollBy({ left: +d.dir * node.clientWidth * 0.85 });
  },
  spoilers: () => spoilers(),
  limit: (el, d) => setLimit(d.off ? 0 : +$('#limitPick').value),
  advance: (el, d) => setLimit(+d.n),
});
