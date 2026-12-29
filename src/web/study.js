// Editorial trails. Every assertion in an event is accessible beside its source paragraph.
const storyTabs = [
  ['story', '九篇脉络'],
  ['years', '纪年长轴'],
  ['events', '情节索引'],
];
const warTabs = [
  ['atlas', '山河舆图'],
  ['battles', '战役'],
  ['strategy', '谋略'],
];
const studyTabs = [
  ['history', '史演对读'],
  ['records', '三国志 · 全文'],
  ['objects', '名物与语典'],
  ['verses', '诗词书表'],
  ['works', '诗文外集'],
];
const eventChips = (ids) =>
  ids
    .filter((i) => visible(E[i].n))
    .map((i) => link(h(E[i].name), H('event', i), 'pill'))
    .join('');
function eventRow(i, mini = false) {
  const e = E[i];
  if (!e || !visible(e.n)) return '';
  return `<article class="event-row ${mini ? 'mini' : ''}"><div class="event-stamp">${link(h(chapterName(e.n)), readingURL('b', e.n))}</div><div><h3>${link(h(e.name) + rowArrow(), H('event', i))}</h3>${mini ? '' : `<p>${h(e.why)}</p>`}<div class="event-low">${mini ? '' : whoList(e.who)}${readLink(evRef(i), 'b', mini ? '原文' : '读原段')}</div></div></article>`;
}
const eventList = (ids, mini = false) =>
  `<div class="event-list">${ids.map((i) => eventRow(i, mini)).join('')}</div>`;
function neighboring(idx, arr, mode, key = 'name') {
  const allowedAt = (i) => arr[i] && allowed(arr[i]) && (mode !== 'era' || visible(arr[i].end));
  return `<nav class="neighbors" aria-label="翻篇">${allowedAt(idx - 1) ? link(icon('left', 16) + h(arr[idx - 1][key]), H(mode, idx - 1)) : '<span></span>'}${allowedAt(idx + 1) ? link(h(arr[idx + 1][key]) + icon('right', 16), H(mode, idx + 1)) : ''}</nav>`;
}
const crossPage = (title, to, small = '') =>
  link(
    `<span>${h(title)}${small ? `<small>${h(small)}</small>` : ''}</span>${rowArrow()}`,
    to,
    'side-link'
  );
function connectedEntries(ids, omit = '') {
  const selected = ids.map((i) => E[i]);
  const hasRef = (x) =>
    x.refs.some(([n, p]) => selected.some((e) => e.n === n && Math.abs(e.p - p) <= 1));
  const items = [];
  for (const [key, route, word] of [
    ['battles', 'battle', '战役'],
    ['strategies', 'plan', '谋略'],
    ['essays', 'essay', '史演'],
    ['objects', 'object', '名物'],
  ]) {
    if (route === omit) continue;
    G[key].forEach((x, i) => {
      if (allowed(x) && (x.ids ? x.ids.some((id) => ids.includes(id)) : hasRef(x)))
        items.push(crossPage(x.name, H(route, i), word));
    });
  }
  for (const [name, x] of Object.entries(M.places))
    if (x.events.some((i) => ids.includes(i)))
      items.push(crossPage(name, H('atlas', 'place', name), '舆图 · ' + x.now));
  return items.length ? `<section><h2>延伸阅读</h2>${items.join('')}</section>` : '';
}
function eventPage(index) {
  const id = clamp(index, 0, E.length - 1),
    e = E[id];
  if (!visible(e.n)) return `<div class="wrap narrow">${limited()}</div>`;
  const [n, p, key] = evRef(id),
    spot = B[n - 1].s[p],
    era = G.eras[eraFor(n)],
    related = idsAt(n).filter((i) => i !== id),
    art = plateAt(n, p > B[n - 1].s.length * 0.5 ? 1 : 0);
  const versions = D.episodes.filter((x) => x.ref[0] === n && Math.abs(x.ref[1] - p) <= 4);
  return `<div class="wrap detail-wrap">${crumb([
    ['情节索引', H('events')],
    [chapterName(n), readingURL('b', n)],
  ])}<div class="study-columns"><article class="event-main"><div class="headline"><div><small class="eyebrow">${chapterName(n)}　/　${visible(era.end) ? era.name : '本篇'}</small><h1>${h(e.name)}</h1></div>${star(H('event', id), e.name)}</div>
 ${G.topics[id]?.filter((v) => v !== e.name).length ? `<p class="fine">又检作：${h(G.topics[id].filter((v) => v !== e.name).join('、'))}</p>` : ''}
 <p class="dek">${h(e.why)}</p>${whoList(e.who)}
 <div class="source-leaf"><small>原书 · 第 ${p + 1} 段</small><blockquote>${fragmentText(spot, key, 247)}</blockquote><div class="actions">${readLink([n, p, key], 'b', '回原文看上下文', 'btn primary')}${btn(icon('brush', 15) + '记一笔', 'para', dataAttr('key', locationKey('b', n, p)), 'plain')}</div></div>
 ${moreArt((x) => x.event === id)}
 <section>${sectionHead('本回始末', btn('看图与提要', 'outline', `data-n="${n}"`, 'plain'))}<p>${h(D.summaries[n - 1])}</p>${eventList(related, true)}</section>${neighboring(id, E, 'event')}
 </article><aside class="study-side"><section>${plateBlock(art)}<p class="fine">本回配图 · 题名据回目 ${sourceTag(2)}</p></section>${connectedEntries([id])}${versions.length ? `<section><h2>荧屏重温</h2>${versions.map((x) => crossPage(x.name, H('episodes', x.n), '央视版 · 第 ' + x.n + ' 集')).join('')}</section>` : ''}</aside></div></div>`;
}
function eventIndex(filter = '', term = '') {
  const saved = restoredView() || {};
  ready(() => {
    const state = () => ({
      era: $('#evEra').value,
      q: $('#evQuery').value,
      shown: $$('.event-results .event-row').length,
    });
    function update(init = false) {
      const { era, q } = state(),
        k = compact(q);
      const hits = novelIds.filter(
        (i) =>
          visible(E[i].n) &&
          (!era || eraFor(E[i].n) === +era) &&
          (!k || searchEvents[i].includes(k) || +k === E[i].n || has(E[i].key, k))
      );
      $('#evCount').textContent = hits.length + ' 则';
      renderBatch(
        $('#eventResults'),
        hits,
        (i) => eventRow(i),
        22,
        'event-list',
        '没有找到该事件',
        init ? saved.shown : 0
      );
    }
    bind('#evQuery', 'input', () => update());
    bind('#evEra', 'change', () => update());
    trackView(state);
    update(true);
  });
  return `<div class="wrap">${pageHead('事有本末　/　原文互证', '情节索引', `${E.length} 则情节，按书中先后编排。可搜常用典故、人物或回数。`, btn(icon('random') + ' 随机一则', 'random', '', 'btn quiet'), 2)}${tabs(storyTabs, 'events')}<div class="inset"><div class="filterbar">${searchBox('evQuery', '例如：三顾茅庐、关羽、46', saved.q ?? term)}<select id="evEra" aria-label="筛选篇章">${options([['', '全书'], ...G.eras.map((e, i) => [i, pad(i + 1) + ' · ' + (visible(e.end) ? e.name : `第 ${e.start}—${e.end} 回`)])], saved.era ?? filter)}</select><small id="evCount"></small></div><div id="eventResults" class="event-results"></div></div></div>`;
}
function storyPage() {
  const lead = visible(120) ? '从黄巾起事到晋军入建业。' : '从黄巾起事读起。';
  return `<div class="wrap">${pageHead('一百二十回　/　九篇合读', '天下大势', lead + '循着朝廷、粮道和人物的离合，重读近百年兴亡。', link('按年读' + icon('arrow'), H('years'), 'btn quiet'), 4)}${tabs(storyTabs, 'story')}
 ${!pref.limit ? `<section class="grand-summary"><div class="quote-sign">分合</div><div><h2>从桃园一席，到石头城一帆</h2><p>开头三人立誓报国，朝廷却在一次次借兵中失去号令。曹操迎帝、破袁绍，北方先定；孙氏经营江东，刘备转徙半生，直到赤壁一役，三方面才有了相持的余地。</p><p>荆州让孙刘得以相援，也让两家反目。关羽失地、刘备东征，隆中所画的两路北进只余一路。此后蜀汉不断出兵，魏国的权柄却一层层转到司马氏手中。邓艾越阴平，王濬顺流而下，收束天下的并不是桃园中人，也不是当年赤壁的胜负双方。</p></div></section>` : limited('总叙与分篇后文已随阅读进度收起。')}
 <div class="era-list">${G.eras.map((x, i) => (visible(x.end) ? link(`<span class="era-num">${pad(i + 1)}</span><div><div class="era-label"><span>${x.years}</span><small>第 ${x.start}—${x.end} 回</small></div><h2>${x.name}</h2><p>${h(x.question)}</p></div><div class="era-illustration">${image(plateAt(E[x.ids[Math.floor(x.ids.length / 2)]].n, 0).file, '')}</div>${rowArrow()}`, H('era', i), 'era-card') : `<div class="era-card locked"><span class="era-num">${pad(i + 1)}</span><div>第 ${x.start}—${x.end} 回</div>${icon('lock')}</div>`)).join('')}</div>
 <p class="fine">分篇和问题为本志编排，年代只作阅读参照。小说的先后与史书纪年不总相同。</p></div>`;
}
function eraPage(idx) {
  const i = clamp(idx, 0, G.eras.length - 1),
    x = G.eras[i],
    ok = visible(x.end),
    chapters = B.slice(x.start - 1, x.end).filter((c) => visible(c.n));
  return `<div class="wrap detail-wrap">${crumb([['九篇脉络', H('story')], ['第 ' + (i + 1) + ' 篇']])}${ok ? pageHead('第 ' + x.start + '—' + x.end + ' 回　/　' + x.years, x.name, x.question, star(H('era', i), x.name), i % 5) : limited()}<div class="study-columns"><article>${ok ? `<p class="dek">${h(x.intro)}</p>${whoList(x.who)}<div class="reading-lens"><h2>何以转折</h2><p>${h(x.pivot)}</p></div>` : ''}${sectionHead('逐回提要', link('查全篇事件' + rowArrow(), H('events', i), 'textlink'))}${chapters.map((c) => chapterRow(c, true)).join('')}${neighboring(i, G.eras, 'era')}</article><aside class="study-side"><section><h2>牵动大势的几幕</h2>${eventList(x.ids, true)}</section><section><h2>其时战局</h2>${G.battles.map((b, idx) => (allowed(b) && b.refs.some(([n]) => n >= x.start && n <= x.end) ? crossPage(b.name, H('battle', idx), b.place) : '')).join('')}</section></aside></div></div>`;
}
function yearPage() {
  return `<div class="wrap">${pageHead(visible(120) ? '黄巾至西晋　/　184—280' : '黄巾起事　/　自 184 年起', '纪年长轴', '以通行纪年为路标，链接小说中与之相应的场景。虚构情节不据此断年。', link('史演对读' + rowArrow(), H('history'), 'btn quiet'), 2)}${tabs(storyTabs, 'years')}<ol class="year-line">${G.years.map(([y, i, title]) => (visible(E[i].n) ? `<li><time>${y}</time><div><h2>${link(h(title) + rowArrow(), H('event', i))}</h2><p>${h(E[i].why)}</p>${readLink(evRef(i))}</div></li>` : '')).join('')}</ol></div>`;
}
const rangeOf = (x) => {
  const nums = x.refs.map(([n]) => n),
    a = Math.min(...nums),
    b = Math.max(...nums);
  return `第 ${a}${a !== b ? '—' + b : ''} 回`;
};
const studyGroups = {
  battles: ['battles', 'battle', '战役', '胜负从哪里开始？从兵力以外的粮道、地形、迟疑和联盟读起。'],
  strategy: ['strategies', 'plan', '谋略', '看谁掌握了消息，谁相信了假消息，谁又借局势推了一把。'],
  history: [
    'essays',
    'essay',
    '史演对读',
    '把小说、陈寿纪传和裴松之注放在一起看。史书不载，不等于事情必无。',
  ],
  objects: ['objects', 'object', '名物与语典', '兵器、官职、印信、车马与熟悉的成语，追到书里看一眼。'],
  verses: [
    'verses',
    'verse',
    '诗词书表',
    '名篇、诗赞、书表与回末联语。题名与分段供检索，未署题者多取首句。',
  ],
};
function studyIndex(mode, cat = '', term = '') {
  const [key, sub, title, desc] = studyGroups[mode],
    war = ['battles', 'strategy'].includes(mode),
    items = G[key],
    multi = uniq(items.map((x) => x.category).filter(Boolean)),
    saved = restoredView() || {};
  const printItem = ([x, i]) => {
    const ref = x.refs[0];
    let preview = x.stakes || x.desc || x.why || x.story || '';
    if (mode === 'verses') preview = B[ref[0] - 1].s.slice(ref[1], x.end + 1).join(' ');
    const stamp = x.category || x.place || x.who?.slice(0, 3).join('、');
    return `<article class="study-tile"><div class="tile-kicker"><small>${h(stamp)}</small><span>${rangeOf(x)}</span></div><h2>${link(h(x.name) + rowArrow(), H(sub, i))}</h2><p>${h(preview.slice(0, 96))}${preview.length > 96 ? '…' : ''}</p><div class="tile-actions">${link(mode === 'history' ? '辨史与演' : '展开' + rowArrow(), H(sub, i), 'textlink')}${readLink(ref, 'b', '原文')}</div></article>`;
  };
  ready(() => {
    const state = () => ({
      q: $('#studyQuery').value,
      category: $('#studyCat')?.value || '',
      shown: $$('.study-tile').length,
    });
    function update(init = false) {
      const { q, category } = state();
      const norm = compact(q);
      let result = [];
      items.forEach((x, i) => {
        if (!allowed(x) || (category && category !== x.category)) return;
        const ref = x.refs[0];
        if (
          !norm ||
          x.refs.some(([n]) => n === +norm) ||
          has(
            [
              x.name,
              x.desc,
              x.place,
              x.why,
              x.story,
              x.history,
              x.note,
              x.sides,
              x.stakes,
              x.outcome,
              ...(x.who || []),
              ...x.refs.map((r) => r[2]),
              ...(x.ids || []).map((i) => eventTerms(i)),
              mode === 'verses' ? B[ref[0] - 1].s.slice(ref[1], x.end + 1).join(' ') : '',
            ].join(' '),
            norm
          )
        )
          result.push([x, i]);
      });
      $('#studyFound').textContent = fmt(result.length) + ' 则';
      renderBatch(
        $('#studyList'),
        result,
        printItem,
        24,
        'study-grid',
        '无匹配条目',
        init ? saved.shown : 0
      );
    }
    bind('#studyQuery', 'input', () => update());
    bind('#studyCat', 'change', () => update());
    trackView(state);
    update(true);
  });
  return `<div class="wrap">${pageHead((war ? '战局' : '史鉴') + '　/　' + items.length + ' 则', title, desc, mode === 'history' ? link('读《三国志》', H('records'), 'btn primary') : war ? link(icon('map') + ' 地图', H('atlas'), 'btn quiet') : '', war ? 3 : 1)}${tabs(war ? warTabs : studyTabs, mode)}<div class="filterbar">${searchBox('studyQuery', mode === 'verses' ? '题名、诗句或回数' : '关键词、人物或回次', saved.q ?? term)}${multi.length ? `<select id="studyCat" aria-label="筛选类别">${options([['', '全部类别'], ...multi], saved.category ?? cat)}</select>` : ''}<small id="studyFound"></small></div><div id="studyList"></div></div>`;
}
function citationChunk(ref, s) {
  const [n, p, key] = ref;
  return `<div class="source-chunk"><blockquote>${fragmentText(collections[s][n - 1].s[p], key, 125)}</blockquote>${readLink(ref, s, s === 'r' ? h(short(R[n - 1].title)) + ' · ' + (p + 1) + ' 段' : '')}</div>`;
}
function studyDetail(mode, index) {
  const [key, sub, title] = studyGroups[mode],
    arr = G[key],
    i = clamp(index, 0, arr.length - 1),
    x = arr[i];
  if (!allowed(x)) return `<div class="wrap narrow">${limited()}</div>`;
  const ref = x.refs[0],
    chapter = ref[0],
    ids = x.ids || [],
    spot = G.eras[eraFor(chapter)];
  let part = '';
  const header = `${crumb([[title, H(mode)], [rangeOf(x)]])}<div class="headline"><div><small class="eyebrow">${h(x.category || title)}　/　${rangeOf(x)}</small><h1>${h(x.name)}</h1></div>${star(H(sub, i), x.name)}</div>`;
  if (mode === 'history') {
    part = `${whoList(x.who)}<div class="reading-pair"><section><h2>演义怎样写 ${sourceTag(1)}</h2><p>${h(x.story)}</p>${x.refs.map((r) => citationChunk(r, 'b')).join('')}</section><section><h2>史传怎样记 ${sourceTag(9)}</h2><p>${h(x.history)}</p>${x.record.map((r) => citationChunk(r, 'r')).join('')}</section></div><section class="reading-lens"><h2>两相参看</h2><p>${h(x.note)}</p></section>`;
  } else if (mode === 'verses') {
    const lines = B[chapter - 1][pref.script].slice(ref[1], x.end + 1);
    part = `<section class="verse-leaf"><small>${chapterText(chapter)}</small>${lines.map((line) => `<p>${h(line)}</p>`).join('')}<div class="actions">${readLink(ref, 'b', '回原文', 'btn primary small')}${btn(icon('brush', 16) + ' 写批注', 'para', dataAttr('key', locationKey('b', chapter, ref[1])), 'btn small quiet')}</div></section><div class="inset">${sectionHead('同回情节')}${eventList(idsAt(chapter), true)}</div>`;
  } else if (mode === 'objects') {
    part = `<p class="dek">${h(x.desc)}</p>${x.refs.map((r) => citationChunk(r, 'b')).join('')}${sectionHead('同类名物')}<div class="pills">${arr.map((z, j) => (z.category === x.category && i !== j && allowed(z) ? link(h(z.name), H(sub, j), 'pill') : '')).join('')}</div>`;
  } else {
    part = `<div class="study-columns"><article>${x.sides ? `<div class="actions">${tag(x.sides)}${link(icon('pin', 15) + h(x.place), H('atlas', 'place', x.place), 'textlink')}</div><p class="dek">${h(x.stakes)}</p>` : ''}<section class="reading-lens"><h2>${mode === 'battles' ? '决胜处' : '读计'}</h2><p>${h(x.why)}</p>${x.outcome ? `<p><b>余波　</b>${h(x.outcome)}</p>` : ''}</section>${sectionHead('循事读原文')}${eventList(ids)}</article><aside class="study-side"><section>${plateBlock(plateAt(chapter, 0))}<p class="fine">${chapterName(chapter)} · 回目版画 ${sourceTag(2)}</p></section>${connectedEntries(ids, sub)}${visible(spot.end) ? crossPage(spot.name, H('era', eraFor(chapter)), '本篇脉络') : ''}</aside></div>`;
  }
  return `<div class="wrap detail-wrap ${mode === 'objects' ? 'narrow' : ''}">${header}${part}${neighboring(i, arr, sub)}</div>`;
}
Object.assign(pages, {
  story: storyPage,
  era: eraPage,
  events: eventIndex,
  event: eventPage,
  years: yearPage,
});
for (const [mode, [, child]] of Object.entries(studyGroups)) {
  pages[mode] = (...x) => studyIndex(mode, ...x);
  pages[child] = (index) => studyDetail(mode, index);
}
