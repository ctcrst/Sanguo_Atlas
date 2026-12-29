const siteName = '三国演义 · 山河人物志';
const divisions = [
  ['home', '首页', 'home', ['home']],
  ['book', '原著', 'book', ['book', 'preface', 'read']],
  ['story', '脉络', 'clock', ['story', 'era', 'events', 'event', 'years']],
  ['people', '群英', 'people', ['people', 'person', 'compare']],
  ['graph', '关系', 'nodes', ['graph']],
  ['atlas', '战局', 'map', ['atlas', 'battles', 'battle', 'strategy', 'plan']],
  [
    'history',
    '史鉴',
    'layers',
    ['history', 'essay', 'records', 'objects', 'object', 'verses', 'verse', 'works'],
  ],
  ['gallery', '博物', 'photo', ['gallery', 'games', 'game', 'timeline', 'culture', 'work', 'episodes']],
  ['library', '书斋', 'library', ['library', 'quiz', 'sources']],
];
const menuGroups = [
  [
    '原著与脉络',
    [
      ['book', '全书目录'],
      ['preface', '卷首三篇'],
      ['story', '全书脉络'],
      ['years', '纪年长轴'],
      ['events', '情节索引'],
    ],
  ],
  [
    '人物与地理',
    [
      ['people', '人物志'],
      ['graph', '关系图'],
      ['compare', '人物对读'],
      ['atlas', '山河舆图'],
      ['battles', '战役'],
      ['strategy', '谋略'],
    ],
  ],
  [
    '史鉴与阅读',
    [
      ['history', '史演对读'],
      ['records', '陈寿三国志'],
      ['objects', '名物语典'],
      ['verses', '诗词书表'],
      ['works', '诗文外集'],
    ],
  ],
  [
    '博物与书斋',
    [
      ['gallery', '丹青馆'],
      ['games', '三国志历代'],
      ['timeline', '游戏年表'],
      ['culture', '周边藏品'],
      ['episodes', '央视版对照'],
      ['quiz', '灯下问答'],
      ['library', '我的书斋'],
      ['sources', '版本出处'],
    ],
  ],
];
const sectionNow = () => divisions.find((x) => x[3].includes(page)) || divisions[0];
function sealLogo() {
  return `<span class="seal-logo" aria-hidden="true"><i>三</i><i>国</i><i>演</i><i>义</i></span>`;
}
function mast() {
  const active = sectionNow()[0];
  put(
    $('#mast'),
    `<div class="mast-inner">${link(sealLogo() + '<span>山河人物志</span>', H('home'), 'brand', 'aria-label="三国演义·山河人物志首页"')}
 <nav class="mast-links" aria-label="主导航">${divisions.map(([key, label]) => link(label, H(key), key === active ? 'now' : '', key === active ? 'aria-current="page"' : '')).join('')}</nav>
 <div class="utility">${pref.limit ? tool('lock', '防剧透 · 第 ' + pref.limit + ' 回', 'spoilers', '', 'icon-btn limit-on') : ''}${btn(icon('search', 20) + '<span>搜书</span><kbd>/</kbd>', 'search', 'aria-label="搜索全书"', 'mast-search')}${tool(pref.theme === 'night' ? 'sun' : 'moon', pref.theme === 'night' ? '切换日间' : '夜读模式', 'theme')}${tool('more', '全部栏目', 'menu', '', 'icon-btn all-menu')}</div></div>`
  );
  const dockLink = (k, label, id) =>
    link(icon(id, 21) + `<span>${label}</span>`, H(k), active === k ? 'now' : '');
  put(
    $('#dock'),
    dockLink('home', '首页', 'home') +
      dockLink('book', '原著', 'book') +
      dockLink('people', '群英', 'people') +
      btn(icon('search', 21) + '<span>搜索</span>', 'search', '', 'dock-link') +
      btn(icon('more', 21) + '<span>更多</span>', 'menu', '', 'dock-link')
  );
}
function allMenu() {
  popup(
    '全志目录',
    `<div class="menu-grid">${menuGroups.map(([title, items]) => `<section><h3>${title}</h3>${items.map(([k, label]) => link(label + rowArrow(), H(k), 'side-link')).join('')}</section>`).join('')}</div><div class="actions">${btn('阅读设置', 'settings', '', 'btn quiet small')}${btn('防剧透', 'spoilers', '', 'btn quiet small')}${btn('怎么用', 'help', '', 'plain')}</div>`,
    'wide'
  );
}
const homeSets = [
  ['刘备', '关羽', '张飞', '诸葛亮', '曹操', '孙权', '周瑜', '赵云'],
  ['吕布', '貂蝉', '董卓', '王允', '袁绍', '孙策', '黄忠', '马超'],
  ['司马懿', '郭嘉', '贾诩', '徐庶', '庞统', '鲁肃', '陆逊', '吕蒙'],
  ['姜维', '邓艾', '钟会', '魏延', '张辽', '马谡', '关平', '周仓'],
];
const readingTrails = [
  {
    name: '一把火，如何点着？',
    place: '赤壁之战',
    hook: '从蒋干怀里的一封信，到江面上首尾相连的战船，沿着五个关节，重看这场逆转。',
    ids: [172, 174, 176, 180, 188],
    art: [49, 1],
    to: H('battle', 10),
    label: '战役详解',
  },
  {
    name: '千里走单骑，欠下几份情？',
    place: '辞曹寻兄',
    hook: '一匹赤兔马，一封辞别书，一领锦袍。到华容道烟起，小说才让关羽作出最后的回答。',
    ids: [93, 94, 95, 99, 100, 191],
    art: [26, 1],
    to: H('graph', '关羽', '曹操'),
    label: '两人关系',
  },
  {
    name: '一座空城，谁在试探谁？',
    place: '失街亭',
    hook: '马谡舍道上山，司马懿却不肯进城。两个看似相反的决定，各自凭什么作出？',
    ids: [358, 359, 360, 361, 363],
    art: [95, 1],
    to: H('essay', 20),
    label: '史演对读',
  },
  {
    name: '桃园一拜，天下从此分合',
    place: '英雄初会',
    hook: '先从一张榜文读起。凭什么这三个刚刚相识的人，愿意把身家性命托付给彼此？',
    ids: [0, 1, 2],
    art: [1, 0],
    to: H('essay', 0),
    label: '史演对读',
  },
];
let homeSet = 0,
  homeTrail = 0;
function heroScene() {
  return `${image('scroll' + pref.scene, '王希孟《千里江山图》局部', 'hero-image', true)}<span class="hero-shade"></span><span class="hero-frame"></span>`;
}
function drawHeroes() {
  const set = pref.limit
    ? personOrder.filter((n) => A.portraits[n] && isPersonVisible(n)).slice(0, 8)
    : homeSets[homeSet];
  put(
    $('#heroPeople'),
    set
      .map((n) =>
        link(
          `<span class="home-portrait">${image(A.portraits[n].file, n + ' · 人物图像', '', true)}<i class="frame-corners"></i></span><span class="caption-name"><b>${h(n)}</b>${P[n].zi ? `<small>${h(P[n].zi)}</small>` : `<small>${h(P[n].roles[0])}</small>`}</span>`,
          H('person', n),
          'home-person'
        )
      )
      .join('')
  );
  $('#heroPeople').scrollLeft = 0;
}
function drawTrail() {
  if (!readingTrails[homeTrail].ids.every((i) => visible(E[i].n))) homeTrail = 3;
  const x = readingTrails[homeTrail],
    plate = plateAt(...x.art);
  put(
    $('#trail'),
    `<div class="trail-art">${btn(image(plate.file, artTitle(plate)) + '<span>' + icon('full', 16) + ' ' + h(artTitle(plate)) + '</span>', 'art', dataAttr('file', plate.file), 'art-button')}</div><div class="trail-body">
 <div class="trail-labels">${readingTrails.map((v, i) => (v.ids.every((j) => visible(E[j].n)) ? btn(h(v.place), 'trail', `data-i="${i}" aria-pressed="${homeTrail === i}"`, 'plain') : '')).join('')}</div>
 <h2>${h(x.name)}</h2><p>${h(x.hook)}</p><div class="trail-steps">${x.ids.map((j, i) => link(`<small>${pad(i + 1)}</small>${h(E[j].name)}`, H('event', j))).join('')}</div><div class="actions">${link(x.label + icon('arrow', 16), x.to, 'btn quiet small')}${readLink(evRef(x.ids[0]), 'b', '从原文读起')}</div></div>`
  );
}
function homePage() {
  const last = lib.last && visible(+lib.last.split(':')[1]) ? lib.last : '',
    recent = last ? chapterName(+last.split(':')[1]) : '',
    limit = pref.limit;
  ready(() => {
    drawHeroes();
    drawTrail();
  });
  return `<div class="home"><section class="hero"><div id="heroScene">${heroScene()}</div><div class="hero-inner"><div class="hero-copy"><div class="hero-kicker">罗贯中 著 <i></i> 毛氏评改本 <i></i> 一百二十回</div><h1>三国演义<span class="title-seal" aria-hidden="true">全本</span></h1><p>滚滚长江东逝水，浪花淘尽英雄。</p><div class="hero-actions">${link(icon('book', 20) + (last ? '继续阅读' : '开始阅读'), resumeURL(last), 'btn primary')}${link(icon('list', 20) + '全书目录', H('book'), 'btn glass')}</div>${last ? link('上回读至 ' + recent + ' · 第 ' + (+last.split(':')[2] + 1) + ' 段 ' + rowArrow(), resumeURL(last), 'last-where') : ''}</div>
 <div class="colophon">${btn(icon('full', 15) + '<span>王希孟《千里江山图》局部</span>', 'scroll', 'title="欣赏长卷"', 'art-signature')}<div>${tool('left', '前一景', 'prevScene')}<span id="sceneNum">${pad(pref.scene + 1)} / 05</span>${tool('right', '后一景', 'nextScene')}</div></div></div></section>
 <div class="wrap home-wrap">${limit ? `<div class="note-box">${icon('lock')} 正在防剧透 · 已展开至第 ${limit} 回 ${btn('调整进度', 'spoilers', '', 'plain')}</div>` : ''}
 <section class="home-heroes"><div class="home-title"><div><span class="little-rule"></span><h2>群英列传</h2><small>${fmt(allNames.length)} 人入志</small></div><div>${limit ? '' : `<div class="step-buttons">${tool('left', '上一组人物', 'prevHeroes')}${tool('right', '下一组人物', 'nextHeroes')}</div>`}${link('全部人物' + icon('arrow', 17), H('people'), 'textlink')}</div></div><div id="heroPeople" class="hero-people"></div></section>
 <section class="home-study"><div class="home-title"><div><span class="little-rule"></span><h2>重读名场</h2><small>循事回到原文</small></div>${link('情节索引' + icon('arrow', 17), H('events'), 'textlink')}</div><div id="trail" class="trail"></div></section>
 <section class="home-history"><div class="home-title"><div><span class="little-rule"></span><h2>天下大势</h2><small>九篇读通百年</small></div>${link('看全书脉络' + icon('arrow', 17), H('story'), 'textlink')}</div>
 <div class="era-ribbon">${G.eras.map((e, i) => link(`<span>${pad(i + 1)}</span><b>${visible(e.end) ? e.name : '第' + (i + 1) + '篇'}</b><small>${visible(e.end) ? e.years : `${e.start}—${e.end} 回`}</small>`, H('era', i))).join('')}</div></section>
 <div class="home-links">${link(`${image('terrain', '山川地貌')}<div><small>山河舆图</small><h2>循江河，识战局</h2><p>城池、行迹与战役</p>${icon('arrow', 23)}</div>`, H('atlas'), 'home-slice map-slice')}${link(`${image(plateAt(visible(46) ? 46 : 1, 0).file, '回目版画')}<div><small>史演对读</small><h2>小说与史传之间</h2><p>二十五问，双向溯源</p>${icon('arrow', 23)}</div>`, H('history'), 'home-slice')}${link(`${image('scroll3', '山川画卷')}<div><small>博物与珍藏</small><h2>从书页到游戏</h2><p>历代作品与周边藏品</p>${icon('arrow', 23)}</div>`, H('games'), 'home-slice games-slice')}</div></div></div>`;
}
function rotateScene(d) {
  pref.scene = (pref.scene + d + 5) % 5;
  save();
  put($('#heroScene'), heroScene());
  $('#sceneNum').textContent = pad(pref.scene + 1) + ' / 05';
}
Object.assign(handlers, {
  menu: allMenu,
  prevScene: () => rotateScene(-1),
  nextScene: () => rotateScene(1),
  prevHeroes: () => {
    homeSet = (homeSet + homeSets.length - 1) % homeSets.length;
    drawHeroes();
  },
  nextHeroes: () => {
    homeSet = (homeSet + 1) % homeSets.length;
    drawHeroes();
  },
  trail: (el, d) => {
    homeTrail = +d.i;
    drawTrail();
  },
});
pages.home = homePage;
function downloadBook() {
  return /^https?:$/.test(location.protocol)
    ? `<a class="plain" download="三国演义·山河人物志.html" href="./index.html">${icon('download', 15)} 保存离线版</a>`
    : '';
}
function foot() {
  put(
    $('#foot'),
    `<div class="foot-inner"><div>${sealLogo()}<span>三国演义 · 山河人物志</span></div><div>${btn('使用说明', 'help', '', 'plain')}${link('版本与出处', H('sources'))}${link('灯下问答', H('quiz'))}${link('我的书斋', H('library'))}${downloadBook()}${btn('回页首' + icon('up', 14), 'top', '', 'plain')}</div></div>`
  );
}
// Local hash navigation. Views remember active filters and list depth as well as scroll position.
let recovering = false,
  viewGetter = null,
  activeView = null,
  depth = history.state?.sgDepth || 0;
const memoryViews = new Map(),
  trackView = (fn) => {
    viewGetter = fn;
  },
  restoredView = () => activeView?.local;
const viewKey = () => depth + '|' + renderedHash;
function snapshot() {
  if (!page) return;
  updateProgress?.();
  const art = layer.open && $('#artView') ? lightBoxState?.arr[lightBoxState.i]?.file : null;
  closePopup();
  memoryViews.set(viewKey(), {
    y: window.scrollY,
    x: $('#textFlow')?.scrollLeft || 0,
    local: viewGetter?.(),
    art,
  });
  if (memoryViews.size > 80) memoryViews.delete(memoryViews.keys().next().value);
}
function displayPage(hash, restore = null) {
  for (const fn of cleanup.splice(0)) fn();
  mounted = [];
  viewGetter = null;
  activeView = restore;
  recovering = !!restore;
  renderedHash = hash || '#home';
  if (!layer.open) syncLibrary();
  route = partsOf(renderedHash);
  page = route[0] || 'home';
  document.body.dataset.page = page;
  applyPrefs();
  mast();
  const make = pages[page];
  const content = make
    ? make(...route.slice(1))
    : `<div class="wrap">${empty('未找到这一页', '地址可能已经改变。', link('返回首页', H('home'), 'btn primary'))}</div>`;
  put(app, content);
  foot();
  window.scrollTo(0, 0);
  for (const fn of mounted.splice(0)) fn();
  if (restore) {
    window.scrollTo(0, restore.y || 0);
    if ($('#textFlow')) $('#textFlow').scrollLeft = restore.x || 0;
    reading?.restore();
  }
  if (restore?.art && artMap.has(restore.art) && artPermitted(artMap.get(restore.art).art))
    lightbox(restore.art);
  const label = $('h1', app)?.textContent || sectionNow()[1];
  document.title = page === 'home' ? siteName : label + ' · ' + siteName;
  recovering = false;
  activeView = null;
  updateTop();
  if (!layer.open) app.focus({ preventScroll: true });
}
function visit(hash) {
  if (!isLocal(hash)) return;
  snapshot();
  if (hash === renderedHash) {
    displayPage(hash);
    return;
  }
  const target = depth + 1;
  try {
    history.pushState({ sgDepth: target }, '', hash);
    depth = target;
    displayPage(location.hash || '#home');
  } catch (err) {
    if (err.name !== 'SecurityError') throw err;
    location.hash = hash;
  }
}
const go = (...args) => visit(H(...args));
function refresh(keep = true) {
  const view = keep ? { y: scrollY, x: $('#textFlow')?.scrollLeft || 0, local: viewGetter?.() } : null;
  displayPage(renderedHash, view);
}
function fromHistory() {
  const hash = location.hash || '#home';
  if (hash === renderedHash) return;
  snapshot();
  if (typeof history.state?.sgDepth === 'number') depth = history.state.sgDepth;
  else {
    // WebKit creates native fragment entries in auto mode, even after a manual entry.
    // Mark the new entry before a later Back can overwrite the reader's paragraph.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    depth++;
    try {
      history.replaceState({ sgDepth: depth }, '');
    } catch {}
  }
  displayPage(hash, memoryViews.get(depth + '|' + hash));
}
function updateTop() {
  $('#toTop').hidden = scrollY < 680 || document.body.classList.contains('focus-reading');
}
function readerShortcut(ev) {
  if (!reading) return;
  const { s, n } = reading,
    d = ev.key === 'ArrowLeft' ? -1 : 1;
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
    ev.preventDefault();
    if (pref.vertical) {
      handlers.vstep(null, { dir: d });
      return;
    }
    const to = pageStep(s, n, d);
    if (to) visit(to);
  } else if (ev.key === 'Escape' && document.body.classList.contains('focus-reading')) focusReader();
}
document.addEventListener('click', (ev) => {
  if (ev.defaultPrevented || ev.button !== 0 || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey)
    return;
  const node = ev.target.closest('button[data-do],a[href^="#"]');
  if (!node) return;
  if (node.tagName === 'A') {
    const hash = node.getAttribute('href');
    if (hash === '#content') {
      ev.preventDefault();
      app.focus();
      return;
    }
    if (isLocal(hash)) {
      ev.preventDefault();
      visit(hash);
    }
    return;
  }
  const fn = handlers[node.dataset.do];
  if (fn && !node.disabled) {
    ev.preventDefault();
    fn(node, node.dataset, ev);
  }
});
document.addEventListener('keydown', (ev) => {
  if (ev.defaultPrevented || ev.isComposing) return;
  const typing = ev.target.matches('input,textarea,select') || ev.target.isContentEditable;
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
    if (typing || layer.open) return;
    ev.preventDefault();
    openSearch();
    return;
  }
  if (typing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (layer.open) {
    if (layer.classList.contains('lightbox') && ['ArrowLeft', 'ArrowRight'].includes(ev.key)) {
      ev.preventDefault();
      stepArt(ev.key === 'ArrowLeft' ? -1 : 1);
    }
    return;
  }
  if (ev.key === '/') {
    ev.preventDefault();
    openSearch();
    return;
  }
  if (page === 'read') readerShortcut(ev);
});
window.addEventListener('popstate', fromHistory);
window.addEventListener('hashchange', fromHistory);
window.addEventListener('pagehide', () => updateProgress?.());
window.addEventListener('scroll', updateTop, { passive: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
try {
  history.replaceState({ sgDepth: depth }, '');
} catch {}
$('#toTop').innerHTML = icon('up');
displayPage(location.hash || '#home');
if (!persistent) toast('当前环境无法持久保存，请在书斋导出备份');
