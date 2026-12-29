// Pan a real relief image. Markers use its own x/y percentages; routes join scenes, not reconstructed marches.
const placeNames = Object.keys(M.places),
  keyCities = [
    '洛阳',
    '长安',
    '许都',
    '成都',
    '建业',
    '江陵',
    '襄阳',
    '赤壁',
    '官渡',
    '汉中',
    '徐州',
    '邺城',
    '长沙',
    '涿郡',
    '襄平',
    '永昌',
    '会稽',
    '天水',
    '寿春',
  ];
const factionInk = (group) =>
  ({
    曹氏: '#315775',
    曹魏: '#315775',
    袁氏: '#744b78',
    东吴: '#096456',
    孙氏: '#096456',
    刘备: '#aa3724',
    蜀汉: '#aa3724',
    相争: '#392319',
    西晋: '#685397',
    刘璋: '#795c25',
    朝廷: '#a63d26',
    刘表: '#694f73',
    关东诸镇: '#165f72',
  })[group] || '#493f31';
const cityOption = (name) => [name, name + ' · ' + M.places[name].now.split('，')[0]];
function panFrame(frame) {
  let drag = null;
  frame.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button,a,input')) return;
    drag = { x: e.clientX, y: e.clientY, sx: frame.scrollLeft, sy: frame.scrollTop };
    frame.setPointerCapture(e.pointerId);
    frame.classList.add('dragging');
    e.preventDefault();
  });
  frame.addEventListener('pointermove', (e) => {
    if (!drag) return;
    frame.scrollLeft = drag.sx + drag.x - e.clientX;
    frame.scrollTop = drag.sy + drag.y - e.clientY;
  });
  const end = () => {
    drag = null;
    frame.classList.remove('dragging');
  };
  frame.addEventListener('lostpointercapture', end);
  frame.addEventListener('pointercancel', end);
}
function placeDetails(name) {
  const obj = M.places[name],
    hits = obj.hits.filter(([n]) => visible(n)),
    matches = obj.events.filter((i) => visible(E[i].n));
  const battles = G.battles.map((x, i) => [x, i]).filter(([x]) => x.place === name && allowed(x));
  return `<div class="geo-heading"><div><span class="eyebrow">${h(obj.now)}</span><h2>${h(name)}</h2></div>${star(H('atlas', 'place', name), name + ' · 舆图')}</div>${pref.limit ? '' : `<p>${h(obj.info)}</p>`}${battles.map(([x, i]) => crossPage(x.name, H('battle', i), '战役')).join('')}${eventList(matches, true)}<details><summary>地名检索 · ${hits.length} 段</summary><p class="fine">检出「${h(obj.terms.join('、'))}」，同名地点请据上下文辨别。</p><div id="cityHits"></div></details>`;
}
function atlasPage(mode = 'stage', key = '', chosen = '') {
  const saved = restoredView() || {},
    stages = M.stages.map((s, i) => [i, s]).filter(([, s]) => visible(s.n)),
    tours = M.routes.map((r, i) => [i, r]).filter(([, r]) => r.legs.some(([, i]) => visible(E[i].n)));
  const cities = placeNames.filter(
    (n) =>
      !pref.limit ||
      M.places[n].hits.some(([c]) => visible(c)) ||
      M.places[n].events.some((i) => visible(E[i].n))
  );
  if (
    !['stage', 'route', 'place'].includes(mode) ||
    (mode === 'stage' && !stages.length) ||
    (mode === 'route' && !tours.length)
  )
    mode = 'place';
  if (mode === 'place' && cities.includes(key)) chosen = key;
  const current =
    mode === 'stage'
      ? stages.find(([i]) => i === (key === '' ? 2 : +key)) || stages.at(-1)
      : mode === 'route'
        ? tours.find(([i]) => i === (key === '' ? 0 : +key)) || tours[0]
        : null;
  const stage = mode === 'stage' ? current[1] : null,
    tour = mode === 'route' ? current[1] : null;
  const legs = tour ? tour.legs.filter(([, i]) => visible(E[i].n)) : [];
  const owner = Object.create(null);
  if (stage) for (const [g, names] of Object.entries(stage.groups)) for (const n of names) owner[n] = g;
  const emphasis = stage
    ? Object.keys(owner)
    : tour
      ? uniq(legs.map((x) => x[0]))
      : keyCities.filter((n) => cities.includes(n));
  const available = uniq([...emphasis, ...cities]);
  const restoreCity =
    available.includes(saved.city) && (!tour || saved.position < 0 || emphasis.includes(saved.city));
  let selected = restoreCity
    ? saved.city
    : available.includes(chosen)
      ? chosen
      : stage?.groups['相争']?.[0] || available[0];
  let position = restoreCity ? saved.position : -1;
  const tourWords = (r, i) =>
    r.legs.every(([, j]) => visible(E[j].n)) ? r.name : '行迹 ' + (i + 1) + ' · 已展开部分';
  const body = stage
    ? `<div class="stage-legend">${Object.keys(stage.groups)
        .map((k) => `<span style="--place-color:${factionInk(k)}"><i></i>${h(k)}</span>`)
        .join('')}</div>`
    : tour
      ? '<div class="stage-legend"><span>虚线连接叙事地点，序号标首到次序。</span></div>'
      : '<div class="stage-legend"><span>朱圈标出所选地点，放大可见更多地名。</span></div>';
  const area = `${stages.length ? link('时局', H('atlas', 'stage', 2), 'tab ' + (stage ? 'active' : '')) : ''}${tours.length ? link('行迹', H('atlas', 'route', 0), 'tab ' + (tour ? 'active' : '')) : ''}${link('地名录', H('atlas', 'place', selected), 'tab ' + (mode === 'place' ? 'active' : ''), 'id="placeTab"')}`;
  const opts = stage
    ? stages.map(([i, x]) => [i, `${pad(i + 1)} · ${x.name} / 第 ${x.n} 回`])
    : tour
      ? tours.map(([i, x]) => [i, tourWords(x, i)])
      : [];
  const description = stage
    ? stage.info
    : tour && tour.legs.length === legs.length
      ? tour.info
      : '点击山川间的地名，或从名录中寻找战场与城池。';
  const controls = `<div class="geo-controls"><div class="tabs">${area}</div>${current ? `<select id="stagePick" aria-label="${stage ? '时局' : '行迹'}">${options(opts, current[0])}</select>` : ''}<select id="cityPick" aria-label="查看地点">${options(available.map(cityOption), selected)}</select></div>`;
  ready(() => {
    const frame = $('#mapFrame'),
      map = $('#mapSheet'),
      overlay = $('#mapOverlay');
    panFrame(frame);
    let zoom = restoreCity ? saved.zoom || 1 : 1;
    const drawMarkers = () => {
      const points = uniq([
        selected,
        ...emphasis,
        ...keyCities.filter((x) => available.includes(x)),
        ...available,
      ]);
      const busy = [],
        labels = [],
        w = map.clientWidth,
        height = map.clientHeight;
      const lines = legs.length
        ? `<svg class="map-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${legs.map(([n]) => M.places[n].x + ',' + M.places[n].y).join(' ')}"/></svg>`
        : '';
      for (const name of points) {
        const x = M.places[name],
          important = emphasis.includes(name) || name === selected,
          color = owner[name] ? factionInk(owner[name]) : important ? '#9d3726' : '#4e5747',
          isPick = name === selected;
        const k = legs.findIndex(([n]) => name === n),
          cx = (x.x * w) / 100,
          cy = (x.y * height) / 100,
          box = name.length * (important ? 14 : 12) + 12;
        let place = '';
        if (important || mode === 'place' || zoom >= 1.5)
          for (const [loc, a, b] of [
            ['east', cx + 8, cy - 12],
            ['west', cx - box - 8, cy - 12],
            ['north', cx - box * 0.5, cy - 32],
            ['south', cx - box * 0.5, cy + 9],
          ]) {
            if (
              a < 0 ||
              b < 0 ||
              a + box > w ||
              b + 23 > height ||
              busy.some(([l, t, r, d]) => a < r && a + box > l && b < d && b + 23 > t)
            )
              continue;
            busy.push([a, b, a + box + 1, b + 24]);
            place = loc;
            break;
          }
        busy.push([cx - 4, cy - 4, cx + 4, cy + 4]);
        const label = place ? `<span class="city-label ${place}">${h(name)}</span>` : '';
        labels.push(
          btn(
            `<i>${k !== -1 ? (isPick && legs[position]?.[0] === name ? position + 1 : k + 1) : ''}</i>${label}`,
            'city',
            `${dataAttr('name', name)} aria-label="${h(name)}" title="${h(name)} · ${h(x.now)}" aria-pressed="${isPick}" style="left:${x.x}%;top:${x.y}%;--place-color:${color}"`,
            'city-pin' + (important ? ' important' : '') + (k !== -1 ? ' stop' : '')
          )
        );
      }
      overlay.innerHTML = lines + labels.reverse().join('');
    };
    const center = (x, y) => {
      frame.scrollLeft = (x * map.clientWidth) / 100 - frame.clientWidth * 0.5;
      frame.scrollTop = (y * map.clientHeight) / 100 - frame.clientHeight * 0.5;
    };
    const setSize = (z, focus = false) => {
      const cx = (frame.scrollLeft + frame.clientWidth / 2) / Math.max(1, map.clientWidth),
        cy = (frame.scrollTop + frame.clientHeight / 2) / Math.max(1, map.clientHeight);
      zoom = Math.max(1, Math.min(4, z));
      const width = Math.max(frame.clientWidth, (frame.clientHeight * M.width) / M.height) * zoom;
      map.style.width = width + 'px';
      map.style.height = (width * M.height) / M.width + 'px';
      drawMarkers();
      if (focus) {
        const loc = M.places[selected];
        center(
          zoom === 1 && !isSmall() && mode !== 'place' ? 50 : loc.x,
          zoom === 1 && !isSmall() && mode !== 'place' ? 52 : loc.y
        );
      } else center(cx * 100, cy * 100);
      $('#zoomLabel').textContent = Math.round(100 * zoom) + '%';
      $('[data-do="mapPlus"]').disabled = zoom >= 4;
      $('[data-do="mapMinus"]').disabled = zoom <= 1;
    };
    function show(city, idx = -1, focus = true) {
      selected = city;
      const x = M.places[city];
      position = legs[idx]?.[0] === city ? idx : legs.findIndex(([n]) => n === city);
      $('#cityPick').value = city;
      $('#placeTab').setAttribute('href', H('atlas', 'place', city));
      if (focus) center(x.x, x.y);
      drawMarkers();
      put($('#geoInfo'), placeDetails(city));
      renderBatch(
        $('#cityHits'),
        x.hits.filter(([n]) => visible(n)),
        ([n, p]) => resultParagraph([n, p, x.terms.find((term) => B[n - 1].s[p].includes(term))]),
        6
      );
      for (const btn of $$('.geo-list [data-do="city"]'))
        btn.setAttribute(
          'aria-pressed',
          btn.dataset.name === city && (btn.dataset.i === undefined || position === +btn.dataset.i)
        );
      if (tour) {
        $('#legPrev').disabled = position <= 0;
        $('#legNext').disabled = position === legs.length - 1;
        $('#legCount').textContent = position < 0 ? '路线之外' : position + 1 + ' / ' + legs.length;
        put(
          $('#legNow'),
          position < 0
            ? ''
            : link(h(E[legs[position][1]].name) + rowArrow(), H('event', legs[position][1]), 'textlink')
        );
      }
    }
    bind('#stagePick', 'change', (e) => go('atlas', mode, e.target.value));
    bind('#cityPick', 'change', (e) => show(e.target.value));
    bind('#legPrev', 'click', () => {
      if (position > 0) show(legs[position - 1][0], position - 1);
    });
    bind('#legNext', 'click', () => {
      if (position + 1 < legs.length) show(legs[position + 1][0], position + 1);
    });
    Object.assign(handlers, {
      city(el, d) {
        show(d.name, d.i !== undefined ? +d.i : -1);
        if (el.closest('.geo-list') && isSmall()) frame.scrollIntoView({ block: 'center' });
      },
      mapPlus: () => setSize(zoom * 1.45),
      mapMinus: () => setSize(zoom / 1.45),
      mapReset: () => setSize(1, true),
      mapPin: () => {
        const x = M.places[selected];
        center(x.x, x.y);
      },
    });
    setSize(zoom, true);
    show(selected, position, false);
    if (restoreCity && saved.zoom) {
      frame.scrollLeft = saved.x;
      frame.scrollTop = saved.y;
    }
    const observer = new ResizeObserver(() => {
      if (
        Math.abs(
          Math.max(frame.clientWidth, (frame.clientHeight * M.width) / M.height) * zoom - map.clientWidth
        ) > 1
      )
        setSize(zoom, true);
    });
    observer.observe(frame);
    dispose(() => observer.disconnect());
    trackView(() => ({ city: selected, position, zoom, x: frame.scrollLeft, y: frame.scrollTop }));
  });
  const stopList = tour
    ? legs
        .map(([n, i], j) =>
          btn(
            `<small>${pad(j + 1)}</small>${h(n)}`,
            'city',
            `${dataAttr('name', n)} data-i="${j}"`,
            'pill'
          )
        )
        .join('')
    : (stage ? emphasis : cities).map((n) => btn(h(n), 'city', dataAttr('name', n), 'pill')).join('');
  return `<div class="wrap atlas-wrap">${pageHead('山河　/　' + placeNames.length + ' 地 · ' + M.stages.length + ' 时局 · ' + M.routes.length + ' 条行迹', '山河舆图', '换一处城池，沿江河与山道重读人物的进退。', '', 3)}${tabs(warTabs, 'atlas')}${controls}<p class="geo-summary">${h(description)}</p>
 <div class="geo-layout"><div class="geo-main"><div class="map-outer"><div id="mapFrame" tabindex="0" aria-label="地形图，可拖动或使用方向键平移"><div id="mapSheet">${image('terrain', '现代山川地势示意', 'terrain', true)}<div id="mapOverlay"></div></div></div><div class="map-controls">${tool('plus', '放大地形', 'mapPlus')}<span id="zoomLabel"></span>${tool('minus', '缩小地形', 'mapMinus')}${tool('pin', '居中选中地点', 'mapPin')}${tool('undo', '复位', 'mapReset')}</div><span class="map-compass">北<i></i></span></div>
 ${body}${tour ? `<div class="leg-tools"><button type="button" id="legPrev" class="icon-btn" aria-label="上一站">${icon('left')}</button><span id="legCount"></span><div id="legNow"></div><button type="button" id="legNext" class="icon-btn" aria-label="下一站">${icon('right')}</button></div>` : ''}<div class="geo-list pills">${stopList}</div></div><aside id="geoInfo" class="geo-info"></aside></div>
 <p class="fine map-credit">图上方向以北为上，地名取今地约位，争议地点只作阅读示意。颜色仅示所选据点，非疆界复原。山川、海岸与水系用 Natural Earth 现代数据 ${[17, 18, 19, 20, 21].map(sourceTag).join(' ')}。</p></div>`;
}
pages.atlas = atlasPage;
