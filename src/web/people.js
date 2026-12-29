// The hand-edited ties are deliberately kept separate from literal co-occurrence.
const heads = [
  '刘备',
  '关羽',
  '张飞',
  '诸葛亮',
  '曹操',
  '孙权',
  '周瑜',
  '赵云',
  '吕布',
  '貂蝉',
  '司马懿',
  '陆逊',
];
const featured = uniq([...heads, ...Object.keys(BIO)]);
const allNames = Object.keys(P),
  personOrder = uniq([...featured, ...allNames.sort((a, b) => P[b].count - P[a].count)]);
const graphSet = new Set(T.flatMap((t) => [t.a, t.b]));
const factions = [
  '蜀汉',
  '曹魏',
  '东吴',
  '东汉',
  '群雄',
  '西晋',
  ...uniq(allNames.flatMap((n) => P[n].groups)).filter(
    (n) => !['蜀汉', '曹魏', '东吴', '东汉', '群雄', '西晋'].includes(n)
  ),
];
const careers = [
  '君主',
  '诸侯',
  '统帅',
  '谋士',
  '武将',
  '文臣',
  ...uniq(allNames.flatMap((n) => P[n].roles)).filter(
    (n) => !['君主', '诸侯', '统帅', '谋士', '武将', '文臣'].includes(n)
  ),
];
const isPersonVisible = (n) =>
  Object.hasOwn(P, n) &&
  (!pref.limit || P[n].hits.some(([ch]) => visible(ch)) || P[n].events.some((i) => visible(E[i].n)));
const firstMention = (n) => P[n].hits[0]?.[0] || E[P[n].events[0]]?.n || 121;
const allegiance = (name) => P[name].groups[0];
const clan = (name) =>
  ({ 蜀汉: 'shu', 东吴: 'wu', 曹魏: 'wei', 东汉: 'han', 西晋: 'jin' })[allegiance(name)] || 'other';
const nameTabs = [
  ['people', '人物志'],
  ['graph', '关系图'],
  ['compare', '人物对读'],
];
function personTile(name) {
  const p = P[name],
    zi = p.zi ? '字 ' + p.zi : p.alt.filter((a) => a !== name)[0];
  return link(
    `${portrait(name)}<div class="person-tile-meta"><h3>${h(name)}</h3>${zi ? `<small>${h(zi)}</small>` : ''}<p><i class="clan ${clan(name)}">${h(p.groups[0])}</i> · ${h(p.roles.slice(0, 2).join(' / '))}</p></div>`,
    H('person', name),
    'person-tile'
  );
}
function nameForm(id, hint, value, only = null) {
  return `<label class="pick-person"><input id="${id}" type="text" value="${h(value)}" autocomplete="off" maxlength="16" placeholder="${hint}" aria-label="${hint}" list="${id}List"><datalist id="${id}List">${personOrder
    .filter((n) => isPersonVisible(n) && (!only || only.has(n)))
    .map((n) => `<option value="${h(n)}">${h(P[n].zi)}</option>`)
    .join('')}</datalist></label>`;
}
function bioIntro(name) {
  return BIO[name]?.intro || P[name].sketch || P[name].bio || '';
}
function peopleIndex(group = '', job = '', name = '') {
  const saved = restoredView() || {};
  const sets = [
    ['', '全部人物'],
    ['featured', '人物长传'],
    ['portrait', '有图像'],
    ['ties', '有关系考据'],
    ['record', '传记可对读'],
    ['events', '有情节索引'],
    ['史有其人', '史有其人'],
    ['小说人物', '小说人物'],
    ['史演有异', '史演有异'],
    ['神异人物', '神异人物'],
    ['unclassified', '未标史构'],
  ];
  const values = () => ({
    q: $('#personQuery').value,
    g: $('#groupPick').value,
    j: $('#jobPick').value,
    t: $('#typePick').value,
    order: $('#orderPick').value,
    shown: $$('.person-tile').length,
  });
  ready(() => {
    function draw(initial = false) {
      const { q, g, j, t, order } = values();
      const pool = compact(q) ? lookupPeople(q) : personOrder.filter(isPersonVisible);
      const list = pool.filter((n) => {
        const p = P[n];
        if ((g && !p.groups.includes(g)) || (j && !p.roles.includes(j))) return false;
        if (t === 'featured') return !!BIO[n];
        if (t === 'portrait') return !!A.portraits[n];
        if (t === 'ties') return graphSet.has(n);
        if (t === 'record') return !!p.record || BIO[n]?.record;
        if (t === 'events') return p.events.length > 0;
        return !t || (t === 'unclassified' ? !p.kind : t === p.kind);
      });
      if (order === 'count') list.sort((a, b) => P[b].count - P[a].count);
      if (order === 'first') list.sort((a, b) => firstMention(a) - firstMention(b));
      if (order === 'name') list.sort((a, b) => a.localeCompare(b, 'zh-CN'));
      $('#personCount').textContent = '共 ' + fmt(list.length) + ' 人';
      renderBatch(
        $('#personList'),
        list,
        personTile,
        36,
        'people-grid',
        '没有符合条件的人物，试试清除筛选',
        initial ? saved.shown : 0
      );
      $$('[data-do="pickGroup"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.g === g));
    }
    bind('#personQuery', 'input', () => draw());
    for (const id of ['#groupPick', '#jobPick', '#typePick', '#orderPick'])
      bind(id, 'change', () => draw());
    bind('#clearPerson', 'click', () => {
      $('#personQuery').value = '';
      for (const sel of $$('.people-filters select')) sel.selectedIndex = 0;
      draw();
    });
    trackView(values);
    draw(true);
  });
  return `<div class="wrap">${pageHead('群英列传　/　人物索引', '人物志', `${fmt(allNames.length)} 位人物，${featured.length} 篇长传，${Object.keys(A.portraits).length} 帧人物图像。按字号、阵营或身份交叉查阅。`, link(icon('nodes') + ' 人物关系', H('graph'), 'btn quiet'), 4)}${tabs(nameTabs, 'people')}
 <div class="people-filters"><div class="pills people-clans">${['', ...factions.slice(0, 6)].map((g) => btn(g || '全部阵营', 'pickGroup', dataAttr('g', g), 'pill')).join('')}</div>
 <div class="filterbar">${searchBox('personQuery', '姓名、字号、别称', saved.q ?? name)}<select id="groupPick" aria-label="阵营与地域">${options([['', '阵营与地域'], ...factions], saved.g ?? group)}</select><select id="jobPick" aria-label="职业与身份">${options([['', '职业与身份'], ...careers], saved.j ?? job)}</select><select id="typePick" aria-label="收录类型">${options(sets, saved.t)}</select><select id="orderPick" aria-label="排序">${options(
   [
     ['', '推荐顺序'],
     ['first', '首次检出'],
     ['count', '提及次数'],
     ['name', '姓名拼音'],
   ],
   saved.order
 )}</select><button class="plain" type="button" id="clearPerson">清除</button></div></div>
 <div class="results-meta"><span id="personCount"></span><span>一人可属多个阵营与身份，按一生经历标引。${sourceTag(12)}</span></div><div id="personList"></div></div>`;
}
function personTags(n) {
  const p = P[n];
  return `<div class="pills">${p.groups.map((g) => link(h(g), H('people', g), 'pill faction ' + clan(n))).join('')}${p.roles.map((g) => link(h(g), H('people', '', g), 'pill')).join('')}</div>`;
}
function basicInfo(n) {
  const p = P[n],
    bio = BIO[n];
  const labels = [
    ['字', p.zi],
    ['籍贯', p.place],
    ['别称', p.alt.filter((x) => x !== p.zi && x !== n).join('、')],
    ['称号与职衔', bio?.titles.join('、')],
    ['名录标记', p.kind],
  ];
  return `<dl class="fact-list">${labels.map(([k, v]) => (v ? `<div><dt>${k}</dt><dd>${h(v)}</dd></div>` : '')).join('')}</dl>`;
}
function personPicture(n) {
  const a = A.portraits[n];
  if (!a) return `<div class="unpictured">${initials(n)}<small>名章 · 暂缺图像</small></div>`;
  return `<figure class="bio-picture">${btn(image(a.file, n + ' · 人物图像') + `<span>${icon('full', 16)} 看全幅</span>`, 'art', dataAttr('file', a.group || a.file), 'art-button')}<figcaption>${h(a.archive || (a.group ? '《增像全图三国演义》局部' : '清刊本人物图'))} ${sourceTag(a.source)}</figcaption></figure>`;
}
function hitRef(name, hit) {
  const [n, p] = hit;
  const text = B[n - 1].s[p];
  let key = P[name].keys
    .slice()
    .sort((a, b) => b.length - a.length)
    .find((k) => text.includes(k));
  return [n, p, key || ''];
}
function resultParagraph([n, p, key], len = 95) {
  return link(
    `<span class="hit-place">${h(refName([n, p]))}</span><span>${fragmentText(B[n - 1].s[p], key, len)}</span>${rowArrow()}`,
    refURL([n, p, key]),
    'hit-line'
  );
}
function miniHitPanel(name) {
  const names = P[name].hits.filter(([n]) => visible(n));
  return names.length ? resultParagraph(hitRef(name, names[0])) : '';
}
function personConnections(name, cut = pref.limit || 120) {
  const bag = new Map();
  for (const t of T) {
    if (t.n > cut || !(t.a === name || t.b === name)) continue;
    const mate = t.a === name ? t.b : t.a;
    if (!bag.has(mate)) bag.set(mate, []);
    bag.get(mate).push(t);
  }
  return [...bag.entries()].sort(([a, x], [b, y]) => y.length - x.length || P[b].count - P[a].count);
}
function portraitButton(name, kind = 'small') {
  const art = A.portraits[name];
  return art
    ? btn(
        icon('photo', 16) + '看画像',
        'art',
        dataAttr('file', art.group || art.file),
        'btn quiet ' + kind
      )
    : '';
}
function quickPerson(name) {
  if (!isPersonVisible(name)) return;
  const p = P[name],
    intro = bioIntro(name),
    ids = p.events.filter((i) => visible(E[i].n));
  const here = reading?.s === 'b' ? reading.n : -1;
  const mentions = ids.filter((i) => E[i].n === here);
  popup(
    name + (p.zi ? ' · 字' + p.zi : ''),
    `<div class="quick-person">${portrait(name, 'quick-portrait')}<div>${personTags(name)}${p.place ? `<p class="muted">${h(p.place)}人</p>` : ''}${intro && !pref.limit ? `<p>${h(intro.slice(0, 136))}${intro.length > 136 ? '…' : ''}</p>` : p.ambiguity ? `<p>${h(p.ambiguity)}</p>` : miniHitPanel(name)}</div></div>${mentions.length ? `<h3>本回相关</h3>${eventList(mentions, true)}` : ''}<div class="actions">${link('人物详情' + icon('arrow', 16), H('person', name), 'btn primary small')}${graphSet.has(name) ? link('关系图', H('graph', name), 'btn quiet small') : ''}${portraitButton(name)}${btn('返回原处', 'close', '', 'plain')}</div>`,
    'wide'
  );
}
function renderMentions(name) {
  const p = P[name],
    hits = p.hits.filter(([n]) => visible(n));
  if (!hits.length) return '';
  const byChapter = countBy(hits.map(([n]) => n));
  const max = Math.max(...Object.values(byChapter));
  const saved = restoredView() || {};
  ready(() => {
    const pick = $('#mentionPick');
    function list(init = false) {
      const selected = pick.value,
        arr = hits.filter(([n]) => !selected || n === +selected);
      $$('.hit-strip button').forEach((el) => el.classList.toggle('on', selected === el.dataset.n));
      renderBatch(
        $('#mentionList'),
        arr,
        (x) => resultParagraph(hitRef(name, x)),
        8,
        '',
        '未检出',
        init ? saved.hits : 0
      );
    }
    pick.addEventListener('change', () => list());
    list(true);
    trackView(() => ({
      hits: $$('#mentionList .hit-line').length,
      chapter: pick.value,
      events: $$('#lifeList .event-row').length,
    }));
  });
  return `<section class="indexed" id="mentions">${sectionHead('原文踪迹', `<select aria-label="按回查看提及" id="mentionPick">${options([['', '全部 ' + fmt(hits.length) + ' 段'], ...Object.keys(byChapter).map((n) => [n, chapterName(+n) + ' · ' + byChapter[n] + ' 段'])], saved.chapter)}</select>`)}
 <p class="fine">${h(p.keys.join('、'))} · ${Object.keys(byChapter).length} 回${pref.limit ? '' : '，' + fmt(p.count) + ' 次字面命中'}。称谓、同名须结合语境辨认，不等于本人出场。</p>
 <div class="hit-strip" aria-label="各回命中段落分布">${B.map(({ n }) => `<button type="button" data-do="hitChapter" data-n="${n}" aria-label="第 ${n} 回，${byChapter[n] || 0} 段" title="第 ${n} 回 · ${byChapter[n] || 0} 段" ${byChapter[n] ? '' : 'disabled'} style="--pct:${Math.max(3, Math.round((100 * (byChapter[n] || 0)) / max))}%"></button>`).join('')}</div><div class="strip-scale"><span>第 1 回</span><span>第 60 回</span><span>第 120 回</span></div><div id="mentionList"></div></section>`;
}
function bioPage(name = '刘备') {
  if (!Object.hasOwn(P, name))
    return `<div class="wrap narrow">${empty('未收录此名', '试试别称、字号或查阅原文。', link('人物志', H('people'), 'btn quiet'))}</div>`;
  if (!isPersonVisible(name)) return `<div class="wrap narrow">${limited()}</div>`;
  const entry = P[name],
    bio = BIO[name],
    intro = bioIntro(name),
    ids = entry.events.filter((i) => visible(E[i].n)),
    relations = personConnections(name),
    record = bio?.record || entry.record,
    qs = G.essays.map((e, i) => [e, i]).filter(([e]) => e.who.includes(name) && allowed(e));
  const against = relations[0]?.[0] || (name === '刘备' ? '曹操' : '刘备');
  const saved = restoredView();
  if (ids.length)
    ready(() =>
      renderBatch($('#lifeList'), ids, (i) => eventRow(i), 8, 'event-list', '', saved?.events || 0)
    );
  return `<div class="wrap bio-wrap">${crumb([['人物志', H('people')], [name]])}<div class="bio-banner"><div class="bio-left">${personPicture(name)}</div><div class="bio-overview"><div class="headline"><div><small class="eyebrow">${bio ? '人物长传' : entry.sketch ? '人物小传' : '人物名录'}　/　${h(entry.groups[0])}</small><h1>${h(name)}${entry.zi ? `<small>字 ${h(entry.zi)}</small>` : ''}</h1></div>${star(H('person', name), name)}</div>${personTags(name)}
 ${entry.ambiguity ? `<div class="note-box">${h(entry.ambiguity)}</div>` : ''}
 ${pref.limit ? limited('已收起完整生平，以下仅列进度内线索。') : intro ? `<p class="bio-intro">${h(intro)}${bio ? '' : entry.sketchRef ? ' ' + readLink(entry.sketchRef, 'b', '读这一段') : sourceTag(12)}</p>` : `<div class="index-mention"><small>原书片段 · 据称谓检索</small>${miniHitPanel(name)}</div>`}
 <div class="actions">${relations.length ? link(icon('nodes', 16) + ' 看关系图', H('graph', name, against), 'btn primary small') : ''}${link('人物对读', H('compare', name, against), 'btn quiet small')}${record ? readLink(record, 'r', '读《三国志》', 'btn quiet small') : ''}${btn('搜原文', 'search', dataAttr('q', name), 'plain')}</div></div></div>
 <div class="bio-columns"><div class="bio-content">${bio && !pref.limit ? `<section class="reading-lens"><h2>细读一笔</h2><p>${h(bio.lens)}</p>${bio.quotes.map((ref) => quote(ref)).join('')}</section>` : ''}
 ${ids.length ? `<section>${sectionHead('大事记', `<span class="count">${ids.length} 则</span>`)}<div id="lifeList"></div></section>` : ''}
 ${renderMentions(name)}</div><aside class="bio-side"><section><h2>名籍</h2>${basicInfo(name)}<p class="fine">身份按全书经历标注，不限同一时期。字号、籍贯与名录标记参照 ${sourceTag(12)}，不作史实裁断。</p></section>
 ${
   relations.length
     ? `<section><h2>关系人物</h2>${relations
         .slice(0, 7)
         .map(([n, ts]) =>
           link(
             `${portrait(n, 'mini-portrait')}<b>${h(n)}</b><small>${h(
               uniq(ts.map((t) => t.type))
                 .slice(0, 2)
                 .join(' · ')
             )}</small>${rowArrow()}`,
             H('graph', name, n),
             'tie-line'
           )
         )
         .join(
           ''
         )}${link('全部 ' + relations.length + ' 人' + rowArrow(), H('graph', name), 'textlink')}</section>`
     : ''
 }
 ${moreArt((x) => x.names.includes(name) && x.file !== A.portraits[name]?.group, true)}
 ${record || qs.length ? `<section><h2>史演参看</h2>${record ? (record[2] ? quote(record, 'r') : readLink(record, 'r', h(short(R[record[0] - 1].title)))) : ''}${qs.map(([x, i]) => link(h(x.name) + rowArrow(), H('essay', i), 'side-link')).join('')}</section>` : ''}</aside></div></div>`;
}
function pairInputs(mode, left, right) {
  return `<form id="pairForm" class="pair-inputs"><span>以</span>${nameForm('pickLeft', '姓名或字', left, mode === 'graph' ? graphSet : null)}${tool('undo', '交换人物', 'swapPair')} ${nameForm('pickRight', '另一位人物', right)}<button type="submit" class="btn primary small">${mode === 'graph' ? '查关系' : '开始对读'}</button><span class="fine">也可输入字号</span></form>`;
}
function applyPair(swap = false) {
  const a = findName($('#pickLeft').value.trim()),
    b = findName($('#pickRight').value.trim());
  if (!a || !b || !isPersonVisible(a) || !isPersonVisible(b)) {
    toast('未找到人物，请选择名录中的姓名或检查进度');
    return;
  }
  if (a === b) {
    toast('请选择两位不同的人物');
    return;
  }
  go(page, ...(swap ? [b, a] : [a, b]), ...(page === 'graph' ? [$('#cut').value] : []));
}
function startPair() {
  bind('#pairForm', 'submit', (ev) => {
    ev.preventDefault();
    applyPair();
  });
}
function pairHits(a, b, cut = pref.limit || 120) {
  const set = new Set(P[b].hits.map((x) => x.join(':')));
  return P[a].hits.filter((x) => x[0] <= cut && set.has(x.join(':')));
}
function pathOf(a, b, cut) {
  const edges = new Map();
  for (const t of T) {
    if (t.n > cut) continue;
    for (const [x, y] of [
      [t.a, t.b],
      [t.b, t.a],
    ]) {
      if (!edges.has(x)) edges.set(x, new Set());
      edges.get(x).add(y);
    }
  }
  const q = [[a]],
    seen = new Set([a]);
  while (q.length) {
    const path = q.shift(),
      end = path.at(-1);
    if (end === b) return path;
    for (const mate of edges.get(end) || []) {
      if (!seen.has(mate)) {
        seen.add(mate);
        q.push([...path, mate]);
      }
    }
  }
  return [];
}
const tieColors = [
  ['亲缘结义', '家族 婚姻 情缘 结义 承继 结盟'],
  ['知遇报恩', '引荐 知遇 师承 师友 求教 报恩 援救 赏识 点化 求贤 求情 传书 指点 敬重 医治'],
  [
    '同行主从',
    '献策 主从 协作 盟友 进谏 扶立 托付 护主 投奔 同盟 归降 归服 约定 招揽 信任 密诏 同谋 遗策',
  ],
  ['交锋离合', '交锋 敌对 生隙 背离 夺权 决裂 竞争 废立 中计 追责 试探 诀别 论辩'],
];
function tieCategory(x) {
  const i = tieColors.findIndex(([, v]) => v.split(' ').includes(x));
  return i < 0 ? 4 : i;
}
function radialGraph(a, b, neighbors) {
  let orbit = neighbors.slice(0, 8);
  const selected = neighbors.find(([n]) => n === b);
  if (selected && !orbit.includes(selected)) orbit[orbit.length - 1] = selected;
  const coords = orbit.map(([n, ts], i) => {
    const theta = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, orbit.length),
      t = ts.at(-1);
    return {
      n,
      x: 50 + Math.cos(theta) * 39,
      y: 50 + Math.sin(theta) * 39,
      t,
      col: tieCategory(t.type),
    };
  });
  return `<div class="radial"><div class="radial-paper"><i></i></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${coords.map(({ n, x, y, col }) => `<line x1="50" y1="50" x2="${x}" y2="${y}" class="tie-color-${col} ${n === b ? 'direct' : ''}"/>`).join('')}</svg>${link(portrait(a, 'orb-face') + `<b>${h(a)}</b>`, H('person', a), 'orb center')}${coords.map(({ n, x, y, t, col }) => `<span class="edge-title tie-color-${col}" style="left:${50 + (x - 50) * 0.52}%;top:${50 + (y - 50) * 0.52}%">${h(t.type)}</span>` + btn(portrait(n, 'orb-face') + `<b>${h(n)}</b>`, 'graphPick', `${dataAttr('name', n)} style="left:${x}%;top:${y}%" aria-pressed="${n === b}"`, 'orb satellite')).join('')}</div>`;
}
function graphDetails(a, b, cut) {
  const ties = personConnections(a, cut).find(([n]) => n === b)?.[1] || [],
    path = ties.length ? [] : pathOf(a, b, cut),
    shared = pairHits(a, b, cut),
    common = P[a].events.filter((i) => E[i].n <= cut && P[b].events.includes(i));
  return `<div class="pair-head"><h2>${personLink(a)}<i>与</i>${personLink(b)}</h2><div class="actions">${link('以' + h(b) + '为中心', H('graph', b, a, cut), 'plain')}${link('并读', H('compare', a, b), 'textlink')}</div></div><p class="fine">至第 ${cut} 回 · ${ties.length} 条转折 · 同段提及 ${shared.length} 次</p>
 ${
   ties.length
     ? `<ol class="tie-steps">${ties.map((t) => `<li><div>${tag(t.type, 'tie-color-' + tieCategory(t.type))}<small>${chapterName(t.n)}</small>${t.event != null ? link(h(E[t.event].name), H('event', t.event), 'textlink') : ''}</div><p>${h(t.desc)}</p>${readLink([t.n, t.p, t.key], 'b', '「' + h(t.key) + '」')}</li>`).join('')}</ol>`
     : `<div class="note-box">未收录这两人截至本回的直接关系。${path.length ? '可沿下列人物逐对查证。' : ''}</div>${
         path.length
           ? `<div class="indirect">${path
               .slice(0, -1)
               .map((name, i) =>
                 link(h(name) + ' → ' + h(path[i + 1]), H('graph', name, path[i + 1], cut), 'pill')
               )
               .join('')}</div>`
           : ''
       }`
 }
 ${common.length ? `<details><summary>同一情节 · ${common.length} 则</summary>${eventList(common, true)}</details>` : ''}
 ${
   shared.length
     ? `<details><summary>同段提及 · 查看例句</summary><p class="fine">同段出现不等于有直接交往。</p>${shared
         .slice(0, 5)
         .map((item) => resultParagraph(hitRef(a, item)))
         .join('')}</details>`
     : ''
 }`;
}
function pairNames(first, second, mode) {
  const a = isPersonVisible(first)
    ? first
    : mode === 'graph' && isPersonVisible('关羽')
      ? '关羽'
      : '刘备';
  let b = isPersonVisible(second) && second !== a ? second : '';
  if (!b)
    b =
      (!first || a === '关羽' || a === '刘备') && isPersonVisible('曹操') && a !== '曹操'
        ? '曹操'
        : personConnections(a)[0]?.[0] || heads.find((n) => n !== a && isPersonVisible(n));
  return [a, b];
}
function graphPage(first = '', second = '', max = '') {
  const [a, other] = pairNames(first, second, 'graph');
  let b = other;
  const cap = pref.limit || 120;
  const saved = restoredView() || {};
  const cut = clamp(saved.cut ?? (max || cap), 1, cap);
  if (saved.b && saved.b !== a && isPersonVisible(saved.b)) b = saved.b;
  ready(() => {
    startPair();
    const range = $('#cut');
    function draw() {
      const end = +range.value,
        kind = $('#tieKind').value;
      const neighbors = personConnections(a, end).filter(
        ([, ts]) => !kind || ts.some((t) => tieCategory(t.type) === +kind)
      );
      put($('#pairStar'), star(H('graph', a, b, end), a + '与' + b + ' · 关系至第' + end + '回'));
      $('#cutLabel').textContent = '第 ' + end + ' 回';
      $('#pickRight').value = b;
      $('#graphCount').textContent =
        '共 ' + neighbors.length + ' 人 · 图示 ' + Math.min(8, neighbors.length) + ' 人';
      put($('#graphCanvas'), radialGraph(a, b, neighbors));
      put($('#pair'), graphDetails(a, b, end));
      put(
        $('#networkList'),
        neighbors
          .map(([n, ts]) =>
            btn(
              h(n) + ` <small>${ts.length}</small>`,
              'graphPick',
              dataAttr('name', n) + ` aria-pressed="${b === n}"`,
              'pill'
            )
          )
          .join('') || '<p class="fine">本回之前未录入此类关系。可向后拖动回次或切换类别。</p>'
      );
    }
    range.addEventListener('input', draw);
    bind('#tieKind', 'change', draw);
    handlers.graphPick = (el, d) => {
      b = d.name;
      draw();
      if (isSmall()) $('#pair').scrollIntoView({ block: 'start' });
    };
    trackView(() => ({ cut: +range.value, b, kind: $('#tieKind').value }));
    draw();
  });
  return `<div class="wrap">${pageHead('交游谱　/　以事系人', '关系图', `${graphSet.size} 人、${T.length} 条关系转折。滑动回次，看两人的关系怎样变化。`, '<span id="pairStar"></span>', 1)}${tabs(nameTabs, 'graph')}${pairInputs('graph', a, b)}
 <div class="graph-controls"><label for="cut">读到 <b id="cutLabel"></b></label><input id="cut" aria-label="关系图截至回次" type="range" min="1" max="${cap}" value="${cut}"><select id="tieKind" aria-label="关系类别">${options([['', '全部关系'], ...tieColors.map(([name], i) => [i, name]), [4, '其他往来']], saved.kind)}</select></div>
 <div class="graph-layout"><section><div id="graphCanvas"></div><div class="results-meta"><span id="graphCount"></span><span>线旁为最近一次关系</span></div><div id="networkList" class="pills"></div><p class="fine">点外圈或名单选人，点中心看小传。连线为选编线索，并非全部交往；类别筛选只作用于图和名单。</p></section><section id="pair" class="pair-body"></section></div></div>`;
}
function comparePage(first = '', second = '') {
  const [a, b] = pairNames(first, second, 'compare'),
    shared = pairHits(a, b),
    common = P[a].events.filter((i) => visible(E[i].n) && P[b].events.includes(i));
  ready(() => {
    startPair();
    if (shared.length) renderBatch($('#commonHits'), shared, (x) => resultParagraph(hitRef(a, x)), 10);
  });
  function side(n) {
    const entry = P[n],
      record = BIO[n]?.record || entry.record,
      ids = entry.events.filter((i) => visible(E[i].n));
    return `<section><div class="compare-head">${portrait(n, 'quick-portrait')}<div><h2>${personLink(n)}</h2>${personTags(n)}</div></div>${basicInfo(n)}<p>${pref.limit ? '' : h(BIO[n]?.lens || bioIntro(n))}</p>${record ? readLink(record, 'r', '参看《三国志》') : ''}<details><summary>各自经历 · ${ids.length} 则</summary>${eventList(ids, true) || miniHitPanel(n)}</details></section>`;
  }
  return `<div class="wrap">${pageHead('群英　/　并读', '人物对读', '将两人生平并列，再从交会的情节与同段称谓找出线索。', star(H('compare', a, b), a + '与' + b + ' · 对读'), 3)}${tabs(nameTabs, 'compare')}${pairInputs('compare', a, b)}<div class="compare-grid">${side(a)}${side(b)}</div>
 <section class="compare-lower">${sectionHead('情节交会', link('查两人关系' + rowArrow(), H('graph', a, b), 'textlink'))}${common.length ? eventList(common, true) : '<p class="fine">未检出同时列为主要人物的选编情节。</p>'}
 ${sectionHead('同段提及', `<small>${shared.length} 段</small>`)}<p class="fine">同段也可能只是转述、回忆或评议，须读原文辨别。</p><div id="commonHits"></div></section></div>`;
}
Object.assign(pages, { people: peopleIndex, person: bioPage, graph: graphPage, compare: comparePage });
Object.assign(handlers, {
  quick: (el, d) => quickPerson(d.name),
  pickGroup: (el, d) => {
    const select = $('#groupPick');
    select.value = d.g;
    select.dispatchEvent(new Event('change'));
  },
  swapPair: () => applyPair(true),
  hitChapter: (el, d) => {
    const sel = $('#mentionPick');
    sel.value = sel.value === d.n ? '' : d.n;
    sel.dispatchEvent(new Event('change'));
  },
});
