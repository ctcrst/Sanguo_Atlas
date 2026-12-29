const museumTabs = [
  ['gallery', '丹青馆'],
  ['games', '三国志历代'],
  ['timeline', '游戏年表'],
  ['culture', '周边藏品'],
  ['episodes', '央视八十四集'],
];
const plateAt = (n, half = 0) => A.prints[2 * (n - 1) + half];
const artSections = {
  prints: '回目版画',
  color: '国芳锦绘',
  ming: '明刊七图',
  groups: '合绘绣像',
  qing: '清刊单像',
  extra: '人物拾遗',
  scroll: '江山长卷',
};
const artMap = new Map();
for (const group of ['prints', 'groups', 'qing', 'color', 'ming', 'extra'])
  for (const art of A[group]) artMap.set(art.file, { art, group });
const artTitle = (x) => (x.c ? titleOf(x.c)[x.half + 1] : x.name || x.names.join(' · '));
const artCaption = (x) =>
  x.ref
    ? [x.year && x.year + ' 年', x.serial && '图 ' + x.serial, chapterName(x.ref[0])]
        .filter(Boolean)
        .join(' · ')
    : x.c
      ? `${chapterName(x.c)} · ${x.half ? '下联' : '上联'}`
      : x.names
        ? '合绘 · 扫描页 ' + x.page
        : '清刊本 · 人物像';
const artPermitted = (x) =>
  !pref.limit ||
  (x.ref ? visible(x.ref[0]) : x.c ? visible(x.c) : (x.names || [x.name]).every(isPersonVisible));
const curatedArt = [...A.color, ...A.ming, ...A.extra];
function artTerms(x) {
  return [
    artTitle(x),
    artCaption(x),
    x.archive,
    x.year,
    x.serial,
    x.accession,
    x.caption,
    ...(x.names || []).flatMap(personTerms),
    x.event != null ? eventTerms(x.event) : '',
  ].join(' ');
}
function moreArt(filter, brief = false) {
  const list = curatedArt.filter((x) => artPermitted(x) && filter(x));
  if (!list.length) return '';
  if (brief)
    return `<section class="scene-links"><h2>图中故事</h2>${list.map((x) => btn(`${icon('photo', 15)}<span>${h(artTitle(x))}</span>${rowArrow()}`, 'art', dataAttr('file', x.file), 'side-link')).join('')}</section>`;
  return `<section><h2>图文对读</h2><div class="scene-prints">${list.map(artCard).join('')}</div></section>`;
}
function plateBlock(x) {
  return `<figure class="plate-block">${btn(image(x.file, artTitle(x)) + `<span class="zoom-badge">${icon('full', 16)}</span>`, 'art', dataAttr('file', x.file), 'art-button')}<figcaption>${h(artTitle(x))}</figcaption></figure>`;
}
function platesFor(n) {
  return `<div class="plate-pair">${plateBlock(plateAt(n, 0))}${plateBlock(plateAt(n, 1))}</div>`;
}
function artCard(x) {
  return `<article class="art-tile">${btn(`<span class="art-sheet ${artMap.get(x.file).group}">${image(x.file, artTitle(x))}<i class="zoom-badge">${icon('full', 17)}</i></span><small>${h(artCaption(x))}</small><b>${h(artTitle(x))}</b>`, 'art', dataAttr('file', x.file), 'art-button')}</article>`;
}
function galleryPage(cat = 'prints', pick = '') {
  const kind = Object.hasOwn(artSections, cat) ? cat : 'prints',
    scroll = kind === 'scroll',
    saved = restoredView() || {};
  const kinds = Object.entries(artSections).map(([k, v]) => [
    k,
    v + (k === 'scroll' ? '' : ' · ' + A[k].length),
    H('gallery', k),
  ]);
  const intro = {
    color: '歌川国芳《通俗三国志》三枚续。将大英博物馆所藏的三十三张锦绘，依画面拼回十一场故事。',
    ming: '明万历十九年（1591）周曰校刊本。从跃马檀溪到风雪访贤，连看七幅。画题据情节拟定，可与毛氏本对读。',
    extra: '古书题赞、帝王画卷、庙中塑像与本志新绘。点开看出处、题解与书中原段。',
  };
  const caption =
    intro[kind] ||
    (kind === 'prints'
      ? '《三国志图像》大魁堂本。每回两图，按回目配题，可翻至扫描原页。'
      : kind === 'groups'
        ? '1930 年《增像全图三国演义》卷首，三人合绘。人物志中的部分肖像裁自此处。'
        : kind === 'qing'
          ? '清刊本独幅人物像，题签和版式各有不同。古刻本塑造的人物，不作写实肖像。'
          : '北宋王希孟《千里江山图》，故宫博物院藏。借青绿山水设境，并非三国遗址图。');
  const id = { prints: 2, groups: 13, qing: 5, scroll: 10, color: 62, ming: 8 }[kind];
  ready(() => {
    if (!scroll) {
      const state = () => ({ q: $('#artQuery').value, shown: $$('.art-tile').length });
      function update(init = false) {
        const q = compact($('#artQuery').value),
          list = A[kind].filter(
            (x) =>
              artPermitted(x) &&
              (!q ||
                (x.c || x.ref?.[0]) === +q ||
                has(artTerms(x), q) ||
                (x.c && idsAt(x.c).some((i) => has(eventTerms(i), q))))
          );
        $('#artCount').textContent = list.length + ' 图';
        renderBatch(
          $('#artList'),
          list,
          artCard,
          20,
          'art-grid',
          '没有这幅画，换个题名或回数试试。',
          init ? saved.shown : 0
        );
      }
      bind('#artQuery', 'input', () => update());
      trackView(state);
      update(true);
      if (artMap.has(pick) && !recovering) lightbox(pick);
    } else {
      panorama('#scrollView', '#scrollRange');
      if (pick === 'view' && !recovering) showScroll();
    }
  });
  return `<div class="wrap">${pageHead('插图与绣像　/　古籍图录', '丹青馆', '循回目赏版画，依题签识人物。点图放大，左右翻看。', btn(icon('photo') + ' 展开长卷', 'scroll', '', 'btn quiet'), 2)}${tabs(museumTabs, 'gallery')}${tabs(kinds, kind, '图册')}<div class="collection-note">${h(caption)} ${id ? sourceTag(id) : ''}</div>
 ${scroll ? `<div class="panorama-inline">${scrollStrip('scrollView', 'scrollRange')}<div class="actions">${btn(icon('full', 16) + ' 全屏细览', 'scroll', '', 'btn quiet')}${sourceLink(10, '查原作')}</div></div>` : `<div class="filterbar">${searchBox('artQuery', kind === 'prints' ? '回数、人物、回目或故事' : '姓名、图题或年代', saved.q)}<small id="artCount"></small></div><div id="artList" class="${kind}"></div>`}</div>`;
}
let lightBoxState = null;
function lightbox(file) {
  if (!artMap.has(file)) return;
  const { group, art: x } = artMap.get(file);
  if (!artPermitted(x)) {
    spoilers(x.c || x.ref?.[0] || 0);
    return;
  }
  const arr = A[group].filter(artPermitted),
    i = arr.indexOf(x),
    n = x.c;
  const title = artTitle(x),
    archive =
      x.archive ||
      (group === 'prints'
        ? '大魁堂《三国志图像》'
        : group === 'groups'
          ? '《增像全图三国演义》'
          : '清刊本人物图');
  const detail = x.ref
    ? `<p>${h(x.caption)}</p><div class="actions">${readLink(x.ref, 'b', '读原段', 'btn small primary')}${star(H('gallery', group, file), title)}${x.record ? readLink(x.record, 'r', '读史传') : ''}</div>
 ${x.event != null ? link(h(E[x.event].name) + rowArrow(), H('event', x.event), 'textlink') : ''}
 <div class="who-list"><small>故事人物</small>${x.names
   .filter(isPersonVisible)
   .map((n) => personLink(n))
   .join('')}</div>
 ${x.accession ? `<p class="fine">藏品号 ${h(x.accession)}</p>` : ''}<div class="scene-credits">${ext(x.record ? '绘制依据' : '查看图源', x.url)}${(x.panels || []).map((url, j) => ext(['左幅', '中幅', '右幅'][j], url)).join('')}${x.license ? ext('CC BY-SA 4.0', x.license) : ''}</div>`
    : '';
  lightBoxState = { arr, i, scale: 1 };
  popup(
    title,
    `<div class="viewer-body"><div class="paper-view ${group}" id="artView" tabindex="0">${image(x.file, title, 'light-image', true)}</div><aside class="picture-text"><small class="eyebrow">${h(artCaption(x))}</small><h3>${h(title)}</h3><p>${h(archive)}${x.page ? ' · 扫描页 ' + x.page + (x.side ? '，' + x.side + '幅' : '') : ''} ${sourceTag(x.source)}</p>
 ${detail || (n ? `<p>${h(D.summaries[n - 1])}</p><div class="actions">${link('读本回' + icon('arrow', 16), readingURL('b', n), 'btn small primary')}${star(H('gallery', group, file), title)}</div><div class="pills">${eventChips(idsAt(n))}</div>` : `<div class="who-list">${(x.names || [x.name]).map((n) => personLink(n)).join('')}</div>${star(H('gallery', group, file), title)}`)}
 ${x.ref ? '' : `<p class="fine">${n ? '图名按回目编配，不逐字摹录题签。' : '人物形象出自古籍版画。'} ${ext('查看图源', x.url + (x.page ? '#page/' + x.page : ''))}</p>`}</aside></div>
 <div class="viewer-bar"><div>${tool('left', '上一幅', 'prevArt', i === 0 ? 'disabled' : '')}<span>${i + 1} / ${arr.length}</span>${tool('right', '下一幅', 'nextArt', i === arr.length - 1 ? 'disabled' : '')}</div><div>${tool('minus', '缩小', 'zoomOut')}<button id="artZoomLabel" type="button" data-do="zoomReset" class="plain">100%</button>${tool('plus', '放大', 'zoomIn')}</div></div>`,
    'lightbox'
  );
  panFrame($('#artView'));
  const el = $('.light-image');
  el.addEventListener('dblclick', () => scaleArt(lightBoxState.scale > 1 ? 1 : 2));
}
function scaleArt(zoom) {
  const box = $('#artView'),
    node = $('.light-image'),
    s = lightBoxState;
  if (!box || !s || !node?.naturalWidth || !node.clientWidth || !node.clientHeight) return;
  const z = Math.max(1, Math.min(5, zoom));
  if (!s.fit) s.fit = [node.clientWidth, node.clientHeight];
  const ratio = z / s.scale,
    midX = box.scrollLeft + Math.min(node.clientWidth, box.clientWidth) / 2,
    midY = box.scrollTop + Math.min(node.clientHeight, box.clientHeight) / 2;
  s.scale = z;
  node.style.maxWidth = 'none';
  node.style.maxHeight = 'none';
  node.style.width = Math.round(s.fit[0] * z) + 'px';
  node.style.height = Math.round(s.fit[1] * z) + 'px';
  box.scrollLeft = midX * ratio - box.clientWidth / 2;
  box.scrollTop = midY * ratio - box.clientHeight / 2;
  $('#artZoomLabel').textContent = Math.round(z * 100) + '%';
}
function stepArt(d) {
  const s = lightBoxState,
    other = s?.arr[s.i + d];
  if (other) lightbox(other.file);
}
function scrollStrip(id, slider) {
  return `<div class="panorama" id="${id}" tabindex="0" aria-label="长卷，可拖动横向赏画">${image('fullscroll', '北宋 · 王希孟《千里江山图》', 'roll', true)}</div><div class="roll-control"><small>卷尾</small><input type="range" min="0" max="1000" value="1000" id="${slider}" aria-label="画卷位置"><small>卷首</small></div>`;
}
function panorama(id, slider) {
  const box = $(id),
    el = $(slider),
    img = $('img', box);
  panFrame(box);
  const move = () =>
    (box.scrollLeft = (+el.value / 1000) * Math.max(0, box.scrollWidth - box.clientWidth));
  el.addEventListener('input', move);
  box.addEventListener(
    'scroll',
    () =>
      (el.value = Math.round((1000 * box.scrollLeft) / Math.max(1, box.scrollWidth - box.clientWidth)))
  );
  if (img.naturalWidth) move();
  else img.addEventListener('load', move, { once: true });
}
function showScroll() {
  popup(
    '王希孟 · 千里江山图',
    `${scrollStrip('bigRoll', 'bigRollSlider')}<div class="dialog-bottom"><span class="fine">北宋 · 故宫博物院藏　由右向左展卷，拖动画面或滑杆。${sourceTag(10)}</span>${sourceLink(10, '原图')}</div>`,
    'scroll-dialog'
  );
  panorama('#bigRoll', '#bigRollSlider');
}
const seriesAnchor = (i) => (i < 14 ? 'rtk_' + pad(i + 1) : ['rtk_hd', 'rtk_8r', '', 'rtk_in'][i - 14]);
const studioURL = (a) => sourceById.get(6).url + (a ? '#' + a : '');
const gameTags = (x) => `<div class="pills">${x.tags.map((t) => tag(t)).join('')}</div>`;
function gameMini(t, i) {
  return link(
    `<div class="spine ${'c' + (i % 4)}"><strong>${i < 14 ? pad(i + 1) : ['霸', '新', '英', '网'][i - 14]}</strong><small>${i < 14 ? '本传' : '别篇'}</small></div><div><small>${h(t.date)}${t.pk ? ' · 加强版 ' + h(t.pk) : ''}</small><h2>${h(t.name)}</h2><p>${h(t.mode)}</p>${gameTags(t)}</div>${rowArrow()}`,
    H('game', i),
    'game-card'
  );
}
function gamePair(a, b) {
  const cards = [a, b]
    .map((i, j) => {
      const x = D.games[i];
      return `<section><select id="gamePick${j}" aria-label="${j ? '右侧' : '左侧'}作品">${options(
        D.games.map((v, i) => [i, v.name]),
        i
      )}</select><div class="tile-kicker"><span>${h(x.date)}</span><small>${x.pk ? '加强版 ' + h(x.pk) : i >= 14 ? '衍生作品' : '本传'}</small></div><h3>${h(x.mode)}</h3><p>${h(x.intro)}</p>${gameTags(x)}${link('看本作资料' + rowArrow(), H('game', i), 'textlink')}</section>`;
    })
    .join('');
  return `<div class="compare-grid game-pair">${cards}</div>`;
}
function gamesPage() {
  const saved = restoredView() || {};
  ready(() => {
    const state = () => ({ a: +$('#gamePick0').value, b: +$('#gamePick1').value });
    const redraw = ({ a, b }) => {
      put($('#gameCompare'), gamePair(a, b));
      for (const j of [0, 1]) bind('#gamePick' + j, 'change', () => redraw(state()));
    };
    redraw({ a: saved.a ?? 7, b: saved.b ?? 10 });
    trackView(state);
  });
  return `<div class="wrap">${pageHead('博物　/　光荣特库摩', '三国志历代', '从 1985 年初代到第十四代，另选英杰传、Internet、霸道和 8 REMAKE。', link('全部游戏年表' + rowArrow(), H('timeline'), 'btn quiet'), 3)}${tabs(museumTabs, 'games')}
 <div class="collection-note">发行年月依日本官方系列史 ${sourceTag(6)}。每一代都有玩法介绍、官网图像入口与一回联读。另见 ${link('智冠《三国演义》系列', H('culture', '游戏'), 'textlink')}。</div>
 <div class="game-nav">${D.games
   .slice(0, 14)
   .map((x, i) => link(pad(i + 1), H('game', i), 'generation', `aria-label="${h(x.name)}"`))
   .join(
     ''
   )}${btn('两代对比', 'gameCompare', '', 'plain')}</div><div class="games-grid">${D.games.map(gameMini).join('')}</div><section id="compareGames">${sectionHead('选两代，看看变化')}<div id="gameCompare"></div></section></div>`;
}
function gamePage(index) {
  const i = clamp(index, 0, D.games.length - 1),
    x = D.games[i],
    n = x.chapter;
  return `<div class="wrap detail-wrap">${crumb([['三国志历代', H('games')], [x.name]])}<div class="study-columns"><article><div class="headline"><div><small class="eyebrow">${i < 14 ? '本传 / 第 ' + (i + 1) + ' 代' : '衍生与重制'}　·　${h(x.date)}</small><h1>${h(x.name)}</h1></div>${star(H('game', i), x.name)}</div><p class="fine">日文原名：${h(x.jp)}　${x.pk ? '威力加强版：' + h(x.pk) : ''} ${sourceTag(6)}</p>${gameTags(x)}<h2>${h(x.mode)}</h2><p class="dek">${h(x.intro)}</p><div class="actions">${ext(seriesAnchor(i) ? '看官方图像与介绍' : '查官方年表', studioURL(seriesAnchor(i)), 'btn quiet small')}${link('对比历代', H('games'), 'plain')}</div>
 ${visible(n) ? `<section class="reading-lens"><h2>重读这回</h2><p>${h(x.bridge)}</p>${link(h(short(B[n - 1].t)) + icon('arrow', 16), readingURL('b', n), 'textlink')}</section>${eventList(idsAt(n), true)}` : limited()}</article><aside class="study-side">${visible(n) ? `<section>${plateBlock(plateAt(n, i % 2))}<p class="fine">${chapterName(n)}古籍版画，非游戏截图。${sourceTag(2)}</p></section>` : ''}<section><h2>同系列</h2>${D.games.map((x, j) => (j !== i && Math.abs(i - j) <= 2 ? crossPage(x.name, H('game', j), x.date) : '')).join('')}</section></aside></div>${neighboring(i, D.games, 'game')}</div>`;
}
function gamesTimeline(mode = '三国志') {
  const groups = uniq(D.timeline.map((x) => x.series));
  const series = groups.includes(mode) ? mode : groups[0];
  const editions = D.timeline.filter((x) => x.series === series);
  return `<div class="wrap">${pageHead('博物　/　发行与改版', '游戏年表', '按系列列出本传、加强版与部分衍生作品；各地区发行时间可能不同。', '', 2)}${tabs(museumTabs, 'timeline')}${tabs(
    groups.map((g) => [
      g,
      (g === '无双' ? '真·三国无双' : g === '群英传' ? '三国群英传' : g) +
        ' · ' +
        D.timeline.filter((x) => x.series === g).length,
      H('timeline', g),
    ]),
    series,
    '游戏系列'
  )}
 <div class="inset"><p class="fine">${series === '三国志' ? '保留日本官方原名。「パワーアップキット」为威力加强版。' : series === '群英传' ? '早期版本年代有出入，部分只列大致时期。' : '选录主要编号作品与《起源》，不含全部衍生版本。'}</p><div class="timeline-table">${editions
   .map((x) => {
     const j = D.games.findIndex((y) => y.jp === x.name);
     return `<div><time>${h(x.date)}</time><b>${j >= 0 ? link(h(x.name) + rowArrow(), H('game', j), 'textlink') : h(x.name)}</b><span>${x.anchor ? ext('官方图录', studioURL(x.anchor)) : ''}${sourceTag(x.source)}</span></div>`;
   })
   .join('')}</div></div></div>`;
}
const workIndex = (x) => D.works.findIndex((t) => x.source === t.source) + 1;
const cultureGroups = uniq(D.collection.map((x) => x.category));
function workCard(x, i) {
  const n = E[x.event].n,
    art = plateAt(n, i % 2),
    edition = workIndex(x);
  return `<article class="artifact">${visible(n) ? btn(image(art.file, artTitle(art)) + `<span>第 ${n} 回图</span>`, 'art', dataAttr('file', art.file), 'archive-cover') : ''}<div><small>${h(x.category)} · ${h(x.date)}</small><h2>${link(h(x.name) + rowArrow(), H('work', i))}</h2><span class="fine">${h(x.maker)} ${sourceTag(x.source)}</span><p>${h(x.intro)}</p><div class="actions">${link('查看藏品' + rowArrow(), H('work', i), 'textlink')}${edition ? link('读全文', H('read', 'w', edition), 'textlink') : x.source === 24 ? link('分集目录', H('episodes'), 'textlink') : ''}</div></div></article>`;
}
function culturePage(category = '') {
  const chosen = cultureGroups.includes(category) ? category : '',
    saved = restoredView();
  ready(() => {
    const field = bind('#cultureQuery', 'input', update);
    function update() {
      const q = compact(field.value);
      const result = D.collection
        .map((x, i) => [x, i])
        .filter(
          ([x]) =>
            (!chosen || x.category === chosen) &&
            (!q || has([x.maker, x.name, x.intro, x.date].join(' '), q))
        );
      put(
        $('#collectList'),
        result.map(([x, i]) => workCard(x, i)).join('') || empty('没有找到这件藏品')
      );
      $('#collectCount').textContent = result.length + ' 件';
    }
    update();
    trackView(() => ({ q: field.value }));
  });
  return `<div class="wrap">${pageHead('博物　/　跨越媒介', '周边藏品', '从智冠的三国演义到街机、电视剧、连环画与杂剧，循着改编重返原著。', link('光荣历代', H('games'), 'btn quiet'), 0)}${tabs(museumTabs, 'culture')}
 ${tabs([['', '全部', H('culture')], ...cultureGroups.map((k) => [k, k, H('culture', k)])], chosen, '藏品种类')}<div class="filterbar">${searchBox('cultureQuery', '作品、作者、厂商或年代', saved?.q)}<small id="collectCount"></small></div><p class="fine">配图为关联回目的古籍版画，非商品包装、剧照或游戏截图。现代作品仅收资料与导读。</p><div id="collectList" class="artifact-list"></div></div>`;
}
function workPage(index) {
  const i = clamp(index, 0, D.collection.length - 1),
    x = D.collection[i],
    e = E[x.event],
    ed = workIndex(x);
  return `<div class="wrap detail-wrap">${crumb([
    ['周边藏品', H('culture')],
    [x.category, H('culture', x.category)],
  ])}<div class="study-columns"><article><div class="headline"><div><small class="eyebrow">${h(x.category)}　/　${h(x.date)}</small><h1>${h(x.name)}</h1></div>${star(H('work', i), x.name + ' · ' + x.category)}</div><p class="muted">${h(x.maker)} ${sourceTag(x.source)}</p><p class="dek">${h(x.intro)}</p><div class="actions">${ed ? link('读全文', H('read', 'w', ed), 'btn primary small') : x.source === 24 ? link('84 集与原著对照', H('episodes'), 'btn primary small') : ''}${sourceLink(x.source, '查看资料')}</div>
 ${visible(e.n) ? `<section class="reading-lens"><h2>带着一个问题回原书</h2><p>${h(x.question)}</p>${quote(evRef(x.event))}</section>${eventRow(x.event)}` : limited()}</article><aside class="study-side">${visible(e.n) ? `<section>${plateBlock(plateAt(e.n, i % 2))}<p class="fine">${chapterName(e.n)} · 原著版画 ${sourceTag(2)}</p></section>` : ''}<section><h2>同类藏品</h2>${D.collection.map((z, j) => (z.category === x.category && j !== i ? crossPage(z.name, H('work', j), z.date) : '')).join('')}</section></aside></div>${neighboring(i, D.collection, 'work')}</div>`;
}
function episodesPage(episode = '') {
  const selected = episode ? clamp(episode, 1, 84) : 0,
    saved = restoredView() || {},
    parts = uniq(D.episodes.map((x) => x.part));
  ready(() => {
    const field = bind('#epQuery', 'input', update),
      pick = bind('#epPart', 'change', update);
    function update() {
      const q = compact(field.value);
      const result = D.episodes.filter(
        (x) =>
          visible(x.ref[0]) &&
          (!pick.value || x.part === pick.value) &&
          (!q || x.n === +q || has(x.name + ' ' + x.ref[2], q))
      );
      let prev = '';
      put(
        $('#epList'),
        result
          .map((x) => {
            const caption = prev !== x.part ? `<h2>${h(x.part)}</h2>` : '';
            prev = x.part;
            return (
              caption +
              `<article id="ep-${x.n}" class="episode ${x.n === selected ? 'highlight' : ''}"><div><small>第 ${pad(x.n)} 集</small><h3>${h(x.name)}</h3></div>${quote(x.ref)}<div>${ext('央视节目页', x.url)}${star(H('episodes', x.n), '第 ' + x.n + ' 集 · ' + x.name)}</div></article>`
            );
          })
          .join('') || empty('没有匹配的剧集')
      );
      $('#episodeCount').textContent = result.length + ' 集';
    }
    update();
    trackView(() => ({ q: field.value, part: pick.value }));
    if (selected && !recovering) $('#ep-' + selected)?.scrollIntoView({ block: 'center' });
  });
  return `<div class="wrap">${pageHead('1994　/　央视版　三国演义', '八十四集对照', '每集选一处原著相近场景，按主题联读，并非台词逐字出处。节目页需联网。', link('影视藏品', H('culture', '影视'), 'btn quiet'), 1)}${tabs(museumTabs, 'episodes')}<div class="inset"><div class="filterbar">${searchBox('epQuery', '集数、集名、引文', saved.q)}<select id="epPart" aria-label="分部">${options([['', '五部全览'], ...parts], saved.part)}</select><small id="episodeCount"></small>${sourceTag(23)}${sourceTag(24)}</div><div id="epList"></div></div></div>`;
}
Object.assign(pages, {
  gallery: galleryPage,
  games: gamesPage,
  game: gamePage,
  timeline: gamesTimeline,
  culture: culturePage,
  episodes: episodesPage,
  work: workPage,
});
Object.assign(handlers, {
  art: (el, d) => lightbox(d.file),
  prevArt: () => stepArt(-1),
  nextArt: () => stepArt(1),
  zoomIn: () => scaleArt(lightBoxState.scale * 1.45),
  zoomOut: () => scaleArt(lightBoxState.scale / 1.45),
  zoomReset: () => scaleArt(1),
  platePair: (el, d) =>
    popup(
      chapterName(+d.n) + ' · 两幅版画',
      platesFor(+d.n) +
        `<p class="fine">大魁堂《三国志图像》· 点击放大 ${sourceTag(2)}</p>` +
        moreArt((x) => x.ref[0] === +d.n),
      'wide'
    ),
  scroll: showScroll,
  gameCompare: () => $('#compareGames').scrollIntoView({ block: 'start' }),
});
