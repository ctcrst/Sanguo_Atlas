// The compact secondary index drops punctuation only for lookup; snippets always use the book text.
const eventTerms = (i) => [E[i].name, ...(G.topics[i] || []), ...E[i].who, E[i].why].join(' ');
const personTerms = (name) => [name, P[name].zi, ...P[name].alt, ...P[name].keys].filter(Boolean);
const searchNames = Object.keys(P).map((name) => [name, personTerms(name).map(compact)]);
const searchEvents = novelIds.map((i) => compact(eventTerms(i)));
const textIndex = Object.create(null);
function indexedText(s) {
  if (!textIndex[s])
    textIndex[s] = collections[s].flatMap((c, j) => c.s.map((x, p) => [j + 1, p, compact(x)]));
  return textIndex[s];
}
function findName(q, only = null) {
  const norm = compact(q);
  if (!norm) return '';
  if (Object.hasOwn(P, q) && (!only || only.has(q))) return q;
  const exact = searchNames
    .filter(([n, keys]) => (!only || only.has(n)) && keys.includes(norm))
    .map((x) => x[0]);
  return exact.sort((a, b) => P[b].count - P[a].count)[0] || '';
}
function lookupPeople(q) {
  const norm = compact(q);
  return searchNames
    .filter(([name, keys]) => isPersonVisible(name) && keys.some((key) => key.includes(norm)))
    .sort(
      ([a, ka], [b, kb]) =>
        Number(kb.includes(norm)) - Number(ka.includes(norm)) || P[b].count - P[a].count
    )
    .map((x) => x[0]);
}
function searchHit(title, to, kind, excerpt = '', art = '') {
  return link(
    `${art}<span class="result-body"><span class="result-caption"><b>${title}</b><small>${h(kind)}</small></span>${excerpt ? `<span class="found-line">${excerpt}</span>` : ''}</span>${rowArrow()}`,
    to,
    'search-hit'
  );
}
function searchCatalog(q) {
  const menu = [];
  const add = (label, kind, url, extra = '') => {
    if (has(label + ' ' + extra, q)) menu.push([label, kind, url]);
  };
  for (const [name, data] of Object.entries(M.places))
    if (!pref.limit || data.hits.some(([n]) => visible(n)))
      add(name, '舆图', H('atlas', 'place', name), data.terms.join(' '));
  for (const [mode, key, kind] of [
    ['battle', 'battles', '战役'],
    ['plan', 'strategies', '谋略'],
    ['object', 'objects', '名物'],
    ['verse', 'verses', '诗文'],
    ['essay', 'essays', '史演'],
  ]) {
    G[key].forEach((x, i) => {
      if (allowed(x)) add(x.name, kind, H(mode, i), x.category || x.who?.join(' '));
    });
  }
  for (const { group, art } of artMap.values())
    if (artPermitted(art))
      add(artTitle(art), artSections[group], H('gallery', group, art.file), artTerms(art));
  D.games.forEach((x, i) =>
    add(
      x.name,
      '游戏',
      H('game', i),
      [x.jp, ...x.tags, x.date, i < 14 ? '三国志' + (i + 1) : ''].join(' ')
    )
  );
  D.collection.forEach((x, i) => add(x.name, x.category, H('work', i), x.maker + ' ' + x.date));
  D.episodes.forEach((x) => {
    if (visible(x.ref[0])) add(x.name, `央视 · ${x.n} 集`, H('episodes', x.n));
  });
  return menu;
}
function lookup(q, scope = 'all') {
  const needle = compact(q);
  if (!needle) return [];
  const groups = [];
  const add = (key, title, arr, render) => {
    if (arr.length) groups.push({ key, title, arr, render });
  };
  const people = lookupPeople(needle),
    events = novelIds
      .filter((i) => visible(E[i].n) && searchEvents[i].includes(needle))
      .sort(
        (a, b) =>
          Number([E[b].name, ...(G.topics[b] || [])].some((x) => compact(x) === needle)) -
          Number([E[a].name, ...(G.topics[a] || [])].some((x) => compact(x) === needle))
      );
  add('names', '人物', people, (n) =>
    searchHit(
      h(n) + (P[n].zi ? '　<small>字 ' + h(P[n].zi) + '</small>' : ''),
      H('person', n),
      P[n].groups[0] + ' · ' + P[n].roles.slice(0, 2).join(' / '),
      '',
      portrait(n, 'mini-portrait')
    )
  );
  add('events', '情节', events, (i) =>
    searchHit(h(E[i].name), H('event', i), chapterName(E[i].n), fragmentText(E[i].why, needle, 65))
  );
  const chapters = B.filter(
    (c) => visible(c.n) && (+needle === c.n || has(c.t, needle) || needle === '第' + c.n + '回')
  );
  add('titles', '回目', chapters, (c) => searchHit(h(short(c.t)), readingURL('b', c.n), '读本回'));
  const craft = searchCatalog(needle);
  add('guide', '专题与周边', craft, ([label, kind, url]) => searchHit(h(label), url, kind));
  for (const s of ['b', 'r', 'p', 'w']) {
    const matches = indexedText(s).filter(
      ([n, p, x]) => (s !== 'b' || visible(n)) && x.includes(needle)
    );
    add(s, shelfNames[s] + '原文', matches, ([n, p]) => {
      const c = collections[s][n - 1],
        found = findOffset(c.s[p], needle);
      const k = found ? c.s[p].slice(...found) : q;
      return searchHit(
        h(labelFor(s, n)),
        refURL([n, p, k], s),
        '第 ' + (p + 1) + ' 段',
        fragmentText(c.s[p], k, 94)
      );
    });
  }
  return groups;
}
let latestQuery = '',
  searchState = null;
function drawResults(query, scope = 'all') {
  clearTimeout(scopeTimer);
  const target = $('#results'),
    filters = $('#searchFilters');
  if (!target || !filters) return;
  if (!compact(query)) {
    searchState = { query, scope, list: [], limit: pref.limit };
    filters.innerHTML = '';
    const examples = [
      '桃园三结义',
      '关羽',
      '温酒斩华雄',
      '青梅煮酒',
      '三顾茅庐',
      '草船借箭',
      '赤壁',
      '七擒孟获',
      '空城计',
      '五丈原',
    ];
    put(
      target,
      `<div class="suggestions"><h3>试着查找</h3><div class="actions">${examples
        .filter(
          (x) =>
            !pref.limit ||
            lookupPeople(x).length ||
            searchEvents.some((t, i) => visible(E[i].n) && t.includes(x))
        )
        .map((x) => btn(h(x), 'suggest', dataAttr('q', x), 'pill'))
        .join(
          ''
        )}</div>${latestQuery ? `<div class="fine">上次搜索　${btn(h(latestQuery), 'suggest', dataAttr('q', latestQuery), 'plain')}</div>` : ''}<p class="fine">可查回数、字号、故事俗称、名物和逐段原文。检索兼顾简繁与部分异体，忽略常用标点，原文按命中段落计数。</p></div>`
    );
    return;
  }
  latestQuery = query;
  const list =
    searchState?.query === query && searchState.limit === pref.limit ? searchState.list : lookup(query);
  // Keep the chosen scope while an intermediate query needs a wider fallback.
  searchState = { query, list, scope, limit: pref.limit };
  if (!list.some((x) => x.key === scope)) scope = 'all';
  filters.innerHTML = list.length
    ? [['all', '综合'], ...list.map((x) => [x.key, `${x.title} ${fmt(x.arr.length)}`])]
        .map(([k, label]) =>
          btn(h(label), 'resultScope', `data-s="${k}" aria-pressed="${k === scope}"`, 'pill')
        )
        .join('')
    : '';
  if (!list.length) {
    put(target, empty('未检出「' + query + '」', '试试更短的字句、人物本名，或检查防剧透进度。'));
    return;
  }
  if (scope === 'all') {
    put(
      target,
      list
        .map(
          ({ title, arr, key, render }) =>
            `<div class="results-part"><div class="result-label"><span>${h(title)} · ${fmt(arr.length)}</span>${arr.length > 3 ? btn('展开全部' + rowArrow(), 'resultScope', `data-s="${key}"`, 'plain') : ''}</div>${arr.slice(0, 3).map(render).join('')}</div>`
        )
        .join('')
    );
  } else {
    const { arr, render } = list.find((x) => x.key === scope);
    renderBatch(target, arr, render, 24, 'result-stack');
  }
  target.scrollTop = 0;
}
function openSearch(q = '', scope = 'all') {
  clearTimeout(scopeTimer);
  searchState = null;
  popup(
    '搜书',
    `${searchBox('omni', '搜人名、典故、原文、回数…', q, 'autofocus')}<div id="searchFilters" class="pills"></div><div id="results" aria-live="polite"></div>`,
    'wide search-dialog'
  );
  // An IME can dispatch both events for one commit. Keep one result list under the pointer.
  const schedule = (ev) => {
    clearTimeout(scopeTimer);
    if (!ev.isComposing)
      scopeTimer = setTimeout(() => {
        if (input.isConnected && layer.open && input.value.trim() !== searchState?.query)
          drawResults(input.value.trim(), searchState?.scope || scope);
      }, 105);
  };
  const input = bind('#omni', 'input', schedule);
  input.addEventListener('compositionend', schedule);
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.isComposing) {
      ev.preventDefault();
      clearTimeout(scopeTimer);
      drawResults(input.value.trim(), searchState?.scope || scope);
      $('#results a')?.focus();
    }
  });
  drawResults(q, scope);
  input.focus();
  input.select();
}
Object.assign(handlers, {
  search: (el, d) =>
    openSearch(d.q || '', d.s === 'r' ? 'r' : d.s === 'p' ? 'p' : d.s === 'w' ? 'w' : 'all'),
  suggest: (el, d) => {
    $('#omni').value = d.q;
    drawResults(d.q, searchState?.scope);
  },
  resultScope: (el, d) => drawResults($('#omni').value.trim(), d.s),
});
