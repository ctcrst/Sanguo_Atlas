const $ = (q, node = document) => node.querySelector(q),
  $$ = (q, node = document) => Array.from(node.querySelectorAll(q));
const app = $('#content'),
  layer = $('#layer'),
  D = JSON.parse($('#sgdata').textContent);
const { book: B, records: R, people: P, events: E, art: A, guide: G, atlas: M, bios: BIO, ties: T } = D;
// Recover the editor's aligned simplified paragraphs, including context-specific exceptions.
for (const shelf of [B, R, D.works, D.preface])
  for (const c of shelf) {
    c.charCount = 0;
    c.s = c.p.map((line, j) => {
      const letters = Array.from(line, (ch) => D.mapchars[ch] || ch);
      c.charCount += letters.length;
      for (const [i, ch] of c.corrections?.[j] || []) letters[i] = ch;
      return letters.join('');
    });
  }
const h = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const safeRe = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clamp = (x, a, b) => Math.min(b, Math.max(a, Number.isFinite(+x) ? Math.trunc(+x) : a));
const fmt = (x) => Number(x).toLocaleString('zh-CN'),
  pad = (x) => String(x).padStart(2, '0');
const uniq = (xs) => [...new Set(xs)],
  countBy = (xs) => xs.reduce((r, x) => ((r[x] = (r[x] || 0) + 1), r), Object.create(null));
const options = (values, chosen = '') =>
  values
    .map((v) => {
      const [key, label] = Array.isArray(v) ? v : [v, v];
      return `<option value="${h(key)}" ${String(chosen) === String(key) ? 'selected' : ''}>${h(label)}</option>`;
    })
    .join('');
const H = (...parts) => '#' + parts.map((x) => encodeURIComponent(String(x ?? ''))).join('/');
function decode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return '';
  }
}
const partsOf = (hash) => (hash || '#home').slice(1).split('/').map(decode);
const isLocal = (x) => typeof x === 'string' && /^#[a-z]+(?:\/|$)/.test(x) && x.length < 1600;
const link = (text, to, cls = '', attrs = '') =>
  `<a class="${cls}" href="${h(to)}" ${attrs}>${text}</a>`;
const ext = (text, url, cls = 'out') =>
  /^https:\/\//.test(url)
    ? `<a class="${cls}" href="${h(url)}" target="_blank" rel="noopener noreferrer">${text}${icon('out', 14)}</a>`
    : '';
const btn = (text, op, attrs = '', cls = 'btn') =>
  `<button type="button" class="${cls}" data-do="${op}" ${attrs}>${text}</button>`;
const tool = (id, label, op, attrs = '', cls = 'icon-btn') =>
  btn(icon(id), op, `aria-label="${h(label)}" title="${h(label)}" ${attrs}`, cls);
const dataAttr = (key, v) => `data-${key}="${h(v)}"`;
const handlers = Object.create(null),
  pages = Object.create(null);
let route = [],
  page = '',
  mounted = [],
  cleanup = [],
  scopeTimer = 0,
  toastClock = 0,
  renderedHash = '',
  updateProgress = null;
const ready = (f) => mounted.push(f),
  dispose = (f) => cleanup.push(f);
const short = (x) =>
  String(x || '')
    .replaceAll('　', ' ')
    .trim();
// Preserve the UTF-16 size limit without leaving half a supplementary character.
const textPrefix = (text, limit) =>
  text.slice(0, text.codePointAt(limit - 1) > 0xffff ? limit - 1 : limit);
const titleOf = (n, trad = false) => (trad ? B[n - 1].title : B[n - 1].t).split('　');
const chapterName = (n) => titleOf(n)[0],
  evRef = (i) => [E[i].n, E[i].p, E[i].key];
const eraFor = (n) => G.eras.findIndex((e) => n >= e.start && n <= e.end);
const isSmall = () => matchMedia('(max-width: 760px)').matches;
const chars = {};
for (const [a, b] of Object.entries(D.mapchars)) chars[a] = b;
Object.assign(chars, {
  阪: '坂',
  淝: '肥',
  彝: '夷',
  鎗: '枪',
  锺: '钟',
  係: '系',
  関: '关',
  呂: '吕',
  禰: '祢',
  鍼: '针',
  髙: '高',
  祕: '秘',
  顧: '顾',
  靑: '青',
  說: '说',
  後: '后',
  纔: '才',
  勅: '敕',
  媿: '愧',
  麋: '糜',
});
const fold = (x) =>
  String(x ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u3400-\u{10ffff}]/gu, (c) => chars[chars[c] || c] || chars[c] || c);
const compact = (x) => fold(x).replace(/[\s，。！？：「」『』、（）《》“”‘’·•—；,.!?:;"'()\-]/g, '');
const has = (s, q) => compact(s).includes(compact(q));
const bookWordCount = B.reduce((a, c) => a + c.charCount, 0);
const sourceById = new Map(D.sources.map((x) => [x.id, x]));
const sourceLink = (id, text = '') => {
  let x = sourceById.get(id);
  return x ? ext(text || `[${id}] ${h(x.title)}`, x.url) : '';
};
const sourceTag = (id) =>
  link(`[${id}]`, H('sources', id), 'source-tag', `title="${h(sourceById.get(id)?.title)}"`);
const paths = {
  search: 'M20 20l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Z',
  book: 'M12 6C9 3 5 4 2 4v15c3 0 7-1 10 2 3-3 7-2 10-2V4c-3 0-7-1-10 2Zm0 0v15',
  list: 'M4 5h2m4 0h10M4 12h2m4 0h10M4 19h2m4 0h10',
  right: 'm9 5 7 7-7 7',
  left: 'm15 5-7 7 7 7',
  down: 'm5 9 7 7 7-7',
  up: 'm5 15 7-7 7 7',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  back: 'M21 12H3m7 7-7-7 7-7',
  return: 'M20 5v7a3 3 0 0 1-3 3H4m5-5-5 5 5 5',
  close: 'M5 5l14 14M19 5 5 19',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  out: 'M13 4h7v7m0-7L10 14M9 5H4v15h15v-5',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  moon: 'M20.8 14.2A9 9 0 0 1 9.8 3.1a9.1 9.1 0 1 0 11 11.1Z',
  mark: 'M6 3h12v18l-6-4-6 4V3Z',
  heart: 'M12 20 3.6 11.7a5.4 5.4 0 1 1 8.4-6 5.4 5.4 0 1 1 8.4 6Z',
  brush: 'm5 15 12-12 4 4-12 12-6 2 2-6Zm9-9 4 4M5 15l4 4',
  settings: 'M4 6h9m4 0h3M4 12h3m4 0h9M4 18h9m4 0h3M13 4v4h4V4zM7 10v4h4v-4zM13 16v4h4v-4z',
  check: 'm4 12 5 5L20 6',
  copy: 'M8 8h12v13H8ZM4 16V3h12',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  small: 'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  people:
    'M15.5 20a6.5 6.5 0 0 0-13 0M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm4-3a3.5 3.5 0 0 1 0 7m1 3q4 1 4 5',
  nodes:
    'M9 5a3 3 0 1 1 6 0 3 3 0 1 1-6 0ZM2 18a3 3 0 1 1 6 0 3 3 0 1 1-6 0Zm14 0a3 3 0 1 1 6 0 3 3 0 1 1-6 0ZM10 8l-4 7M14 8l4 7M8 18h8',
  map: 'm2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
  photo: 'M3 4h18v16H3ZM3 17l5-6 6 6 3-4 4 4M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  home: 'M2 10 12 3l10 7M5 8v13h14V8m-9 13v-7h4v7',
  more: 'M4 4h6v6H4Zm10 0h6v6h-6ZM4 14h6v6H4Zm10 0h6v6h-6Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  random: 'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  undo: 'M4 11a8.5 8.5 0 1 1 2 7M4 4v7h7',
  layers: 'm2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  pin: 'M19 9c0 5-7 13-7 13S5 14 5 9a7 7 0 1 1 14 0Zm-4.5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  download: 'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  upload: 'M12 15V3m-5 5 5-5 5 5M3 15v5h18v-5',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5M12 7v.2',
  library: 'M3 4h4v16H3Zm6 0h4v16H9Zm6 1 4-1 3 15-4 1Z',
  filter: 'M3 5h18l-7 8v6l-4 2v-8Z',
  lock: 'M5 10h14v11H5Zm3 0V7a4 4 0 1 1 8 0v3M12 14v3',
  flag: 'M5 22V3c6-3 8 4 15 0v10c-7 4-9-3-15 0',
};
function icon(name, size = 19) {
  return `<svg class="ico" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || paths.more}"/></svg>`;
}
const imgCache = new Map();
function artURL(file) {
  if (!imgCache.has(file)) {
    const tag = document.getElementById('im-' + file);
    if (!tag?.nextElementSibling) return '';
    const raw = atob(tag.textContent.trim()),
      bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    imgCache.set(file, URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })));
  }
  return imgCache.get(file);
}
const image = (file, label = '', cls = '', priority = false) =>
  `<img data-art="${h(file)}" class="${cls}" alt="${h(label)}" decoding="async" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
function hydrate(node) {
  for (const img of $$('img[data-art]:not([src])', node)) {
    const url = artURL(img.dataset.art);
    if (url) img.src = url;
  }
}
function put(node, html) {
  node.innerHTML = html;
  hydrate(node);
}
// Only decode art already mounted on the page. Each signal follows a completely parsed batch.
function newArt(ev) {
  hydrate(document);
  const line = $('#inking');
  line.hidden = ev.detail >= 100;
  line.style.width = ev.detail + '%';
  if (line.hidden) document.removeEventListener('sg:art', newArt);
}
document.addEventListener('sg:art', newArt);
function initials(name) {
  return `<span class="initials" aria-hidden="true"><i>${h(name)}</i></span>`;
}
function portrait(name, cls = 'portrait') {
  const art = A.portraits[name];
  return `<span class="${cls}">${art ? image(art.file, `${name} · 人物图像`) : initials(name)}</span>`;
}
const stateKey = 'sh-rwz-reader-v1';
let persistent = true;
const libraryDefaults = () => ({
  prefs: {
    theme: 'paper',
    script: 's',
    size: 21,
    leading: 2.05,
    width: 740,
    face: 'song',
    vertical: false,
    names: true,
    plates: false,
    limit: 0,
    scene: 0,
  },
  positions: {},
  visited: {},
  marks: {},
  notes: {},
  stars: {},
  recent: [],
  scores: [],
  wrong: [],
  last: '',
  lastAny: '',
});
const shelfNames = { b: '三国演义', r: '三国志', p: '卷首', w: '外集' },
  collections = { b: B, r: R, p: D.preface, w: D.works };
function locationKey(s, n, p) {
  return [s, n, p].join(':');
}
function validKey(k) {
  if (typeof k !== 'string' || !/^[brpw]:[1-9]\d{0,2}:(?:0|[1-9]\d{0,4})$/.test(k)) return false;
  const [s, n, p] = k.split(':');
  return !!collections[s]?.[n - 1]?.s[+p];
}
function sanitize(raw) {
  const x = libraryDefaults();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return x;
  const a = raw.prefs || {},
    p = x.prefs;
  for (const [field, values] of Object.entries({
    theme: ['paper', 'white', 'night'],
    script: ['s', 'p'],
    face: ['song', 'kai', 'sans'],
  }))
    if (values.includes(a[field])) p[field] = a[field];
  for (const field of ['vertical', 'names', 'plates'])
    if (typeof a[field] === 'boolean') p[field] = a[field];
  for (const [field, lo, hi] of [
    ['size', 16, 36],
    ['width', 520, 1000],
    ['limit', 0, 120],
    ['scene', 0, 4],
  ])
    if (Number.isInteger(a[field])) p[field] = clamp(a[field], lo, hi);
  if (typeof a.leading === 'number' && a.leading >= 1.5 && a.leading <= 2.6) p.leading = a.leading;
  for (const k of ['last', 'lastAny']) if (validKey(raw[k])) x[k] = raw[k];
  if (!x.last.startsWith('b:')) x.last = '';
  for (const [key, val] of Object.entries(raw.positions || {}))
    if (Number.isInteger(val) && validKey(`${key}:${val}`)) x.positions[key] = val;
  for (const [key, val] of Object.entries(raw.visited || {}))
    if (/^[1-9]\d{0,2}$/.test(key) && +key <= 120 && Number.isInteger(val))
      x.visited[key] = clamp(val, 1, 100);
  for (const [key, val] of Object.entries(raw.marks || {}))
    if (validKey(key) && val) x.marks[key] = true;
  for (const [key, val] of Object.entries(raw.notes || {}))
    if (validKey(key) && typeof val === 'string' && val.trim()) x.notes[key] = val;
  for (const [key, val] of Object.entries(raw.stars || {}))
    if (isLocal(key) && typeof val === 'string') x.stars[key] = textPrefix(val, 180);
  if (Array.isArray(raw.recent)) x.recent = raw.recent.filter(validKey).slice(0, 32);
  if (Array.isArray(raw.wrong))
    x.wrong = uniq(raw.wrong.filter((i) => Number.isInteger(i) && D.quiz[i]));
  if (Array.isArray(raw.scores))
    x.scores = raw.scores
      .filter(
        (y) =>
          y &&
          typeof y.date === 'string' &&
          Number.isInteger(y.score) &&
          Number.isInteger(y.total) &&
          y.total > 0 &&
          y.total <= D.quiz.length &&
          y.score >= 0 &&
          y.score <= y.total
      )
      .map((y) => ({
        score: y.score,
        total: y.total,
        date: y.date.slice(0, 20),
        ...(Number.isSafeInteger(y.stamp) && { stamp: y.stamp }),
      }))
      .slice(0, 24);
  return x;
}
function mergeNote(a, b) {
  const separator = '\n\n〔合并批注〕\n';
  return uniq([a, b].filter(Boolean).flatMap((text) => text.split(separator))).join(separator);
}
// Count duplicates in legacy backups, but replay only the scores actually added by a tab.
function newScores(previous, current) {
  const key = (x) => JSON.stringify([x.date, x.score, x.total, x.stamp]),
    counts = countBy(previous.map(key));
  return current.filter((item) => {
    const k = key(item);
    if (!counts[k]) return true;
    counts[k]--;
    return false;
  });
}
function recentScores(scores) {
  return scores
    .sort((x, y) => y.date.localeCompare(x.date) || (y.stamp || 0) - (x.stamp || 0))
    .slice(0, 24);
}
function mergeRecent(first, rest) {
  const seen = new Set(),
    list = [];
  for (const k of [...first, ...rest]) {
    const chapter = k.slice(0, k.lastIndexOf(':'));
    if (!seen.has(chapter)) {
      list.push(k);
      seen.add(chapter);
    }
  }
  return list.slice(0, 32);
}
const libraryMaps = ['prefs', 'marks', 'positions', 'notes', 'stars', 'visited'];
// A backup contributes missing progress, never a fresh reading action. Apply the
// same merge to the open tab and to the newest shared state when replaying it.
function mergeBackupData(current, incoming) {
  Object.assign(current.marks, incoming.marks);
  Object.assign(current.stars, incoming.stars);
  for (const [key, note] of Object.entries(incoming.notes))
    current.notes[key] = mergeNote(current.notes[key], note);
  for (const [key, pct] of Object.entries(incoming.visited))
    current.visited[key] = Math.max(pct, current.visited[key] || 0);
  current.positions = { ...incoming.positions, ...current.positions };
  current.recent = mergeRecent(current.recent, incoming.recent);
  current.wrong = uniq([...current.wrong, ...incoming.wrong]);
  current.scores = recentScores([...current.scores, ...newScores(current.scores, incoming.scores)]);
  current.last ||= incoming.last;
  current.lastAny ||= incoming.lastAny;
  return current;
}
// Replay only this tab's edits. A deletion must not discard an unseen newer annotation.
function rebaseLibrary(old, current, shared) {
  for (const section of libraryMaps) {
    const a = old[section],
      b = current[section],
      c = shared[section];
    for (const k of uniq([...Object.keys(a), ...Object.keys(b)])) {
      if (a[k] === b[k]) continue;
      if (!Object.hasOwn(b, k)) {
        if (section !== 'notes' || c[k] === a[k]) delete c[k];
      } else if (section === 'notes' && c[k] && a[k] !== c[k]) c[k] = mergeNote(c[k], b[k]);
      else if (section === 'visited') c[k] = Math.max(c[k] || 0, b[k]);
      else c[k] = b[k];
    }
  }
  for (const k of ['last', 'lastAny']) if (current[k] !== old[k]) shared[k] = current[k];
  if (current.recent[0] !== old.recent[0] && current.recent.length)
    shared.recent = mergeRecent(current.recent.slice(0, 1), shared.recent);
  shared.recent = mergeRecent(
    shared.recent,
    current.recent.filter((k) => !old.recent.includes(k))
  );
  shared.wrong = uniq([
    ...shared.wrong.filter((k) => !old.wrong.includes(k) || current.wrong.includes(k)),
    ...current.wrong.filter((k) => !old.wrong.includes(k)),
  ]);
  const additions = newScores(old.scores, current.scores);
  // Each journal edit applies once. Two real attempts may share a score and clock tick.
  if (additions.length) shared.scores = recentScores([...additions, ...shared.scores]);
  return shared;
}
// A synchronous, uniquely named edit survives pagehide even if another tab owns the
// checkpoint lock. Never write a full stale snapshot over a different writer's edits.
const editPrefix = stateKey + ':edit:';
// A replacement must sort after every pending edit, even if a damaged clock
// has already reached the end of its original 16-digit field.
const editClock = (key) => BigInt(key.slice(editPrefix.length).split('-', 1)[0]);
const editKeys = () =>
  Object.keys(localStorage)
    .filter(
      (k) => k.startsWith(editPrefix) && /^\d{16,}-\d+-\d+-\d+-\d+$/.test(k.slice(editPrefix.length))
    )
    .sort((a, b) => Number(editClock(a) - editClock(b)) || (a < b ? -1 : a > b ? 1 : 0));
function libraryEdit(before, after, attempt) {
  // Record a completion as a single addition, not as a diff of two capped lists.
  // The oldest result displaced by the cap may be identical to this new one.
  if (attempt) {
    before.scores = [];
    after.scores = [attempt];
  }
  for (const field of libraryMaps) {
    for (const k of Object.keys(before[field]))
      if (before[field][k] === after[field][k]) {
        delete before[field][k];
        delete after[field][k];
      }
  }
  for (const field of ['last', 'lastAny', 'recent', 'scores', 'wrong'])
    if (JSON.stringify(before[field]) === JSON.stringify(after[field])) {
      delete before[field];
      delete after[field];
    }
  return { before, after };
}
const shelfObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
function parseShelfRecord(raw) {
  try {
    const row = JSON.parse(raw);
    return shelfObject(row) ? row : null;
  } catch {
    return null;
  }
}
function readShelf() {
  for (let attempt = 0; attempt < 4; attempt++) {
    const raw = localStorage.getItem(stateKey),
      base = raw === null ? {} : parseShelfRecord(raw),
      keys = editKeys();
    const applied = new Set(Array.isArray(base?.applied) ? base.applied : []);
    // Only a full replacement supersedes corrupt data. Do not checkpoint a
    // partial recovery or let ordinary edits stand in for the missing record.
    let state = base && sanitize(base);
    for (const key of keys) {
      if (applied.has(key)) continue;
      const value = localStorage.getItem(key);
      if (value === null) continue;
      const edit = parseShelfRecord(value);
      if (!shelfObject(edit?.after)) {
        state = null;
        continue;
      }
      if (!edit.merge && !Object.hasOwn(edit, 'before')) {
        state =
          shelfObject(edit.after.prefs) && shelfObject(edit.after.notes) ? sanitize(edit.after) : null;
      } else if (state) {
        const after = sanitize(edit.after);
        if (edit.merge) mergeBackupData(state, after);
        else
          state = shelfObject(edit.before) ? rebaseLibrary(sanitize(edit.before), after, state) : null;
      }
    }
    // A checkpoint might have retired entries while this reader was enumerating them.
    if (raw !== localStorage.getItem(stateKey)) continue;
    if (!state) throw new Error('Unreadable library record');
    return { state, keys };
  }
  throw new Error('书斋正在更新');
}
async function checkpoint() {
  // Without Web Locks the journal remains the durable source and is still readable.
  try {
    if (!navigator.locks) return;
    await navigator.locks.request(stateKey, () => {
      const { state, keys } = readShelf();
      if (!keys.length) return;
      // If interrupted after the atomic snapshot, its receipt prevents double replay.
      localStorage.setItem(stateKey, JSON.stringify({ ...state, applied: keys }));
      for (const key of keys) localStorage.removeItem(key);
    });
  } catch {
    toast('记录已另存，请在书斋导出备份');
  }
}
let lib = libraryDefaults();
try {
  const data = readShelf();
  lib = data.state;
  if (data.keys.length) checkpoint();
} catch {
  persistent = false;
}
let pref = lib.prefs,
  savedLocal = JSON.stringify(lib);
function copyField(source, target, key) {
  if (Object.hasOwn(source, key)) target[key] = source[key];
  else delete target[key];
}
// A refresh is best-effort. A temporarily busy reader must not disable future writes.
function refreshShelf() {
  try {
    return readShelf().state;
  } catch {
    toast('暂时未能读取最新记录，已保留本页内容');
    return null;
  }
}
function save({ replace = false, backup = null, attempt = null } = {}) {
  // After a failed write, keep the complete session exportable. A smaller edit must
  // not silently switch us back to the incomplete on-disk copy. Only an explicit
  // replacement can safely re-establish a new baseline.
  if (savedLocal === null && !replace) return;
  const next = JSON.stringify(lib);
  if (!replace && !attempt && savedLocal === next) return;
  const edit = replace
    ? { after: lib }
    : backup
      ? { merge: true, after: backup }
      : libraryEdit(JSON.parse(savedLocal), JSON.parse(next), attempt);
  try {
    // A failed startup read is different: no writes were lost. Retry before
    // appending this tab's changes, never assume the existing shelf is empty.
    if (!persistent && !replace) readShelf();
    const previous = editKeys().at(-1),
      tick = previous ? editClock(previous) + 1n : 0n,
      now = BigInt(Date.now());
    const clock = String(tick > now ? tick : now).padStart(16, '0');
    const key = editPrefix + clock + '-' + crypto.getRandomValues(new Uint32Array(4)).join('-');
    localStorage.setItem(key, JSON.stringify(edit));
  } catch {
    savedLocal = null;
    persistent = false;
    toast('无法持久保存，请在书斋导出备份');
    return;
  }
  // setItem committed the edit. A failed refresh or compaction must not turn
  // this successful save, or subsequent notes, into session-only changes.
  persistent = true;
  const changed = uniq([...Object.keys(edit.before?.notes || {}), ...Object.keys(edit.after.notes)]);
  if (replace || changed.length) {
    const state = refreshShelf();
    if (state) for (const k of changed) copyField(state.notes, lib.notes, k);
  }
  savedLocal = JSON.stringify(lib);
  checkpoint();
}
// Refresh just this entry before editing, without disturbing a pending scroll position.
function syncParagraph(key) {
  if (!persistent) return;
  const state = refreshShelf();
  if (!state) return;
  const baseline = JSON.parse(savedLocal);
  for (const field of ['notes', 'marks'])
    if (lib[field][key] === baseline[field][key]) {
      copyField(state[field], lib[field], key);
      copyField(state[field], baseline[field], key);
    }
  savedLocal = JSON.stringify(baseline);
}
// Do not change the active reader's layout or a note being edited in response to another tab.
function latestLibrary() {
  if (savedLocal === null || JSON.stringify(lib) !== savedLocal) return lib;
  return refreshShelf() || lib;
}
function syncLibrary() {
  const latest = latestLibrary();
  if (latest !== lib) {
    lib = latest;
    pref = lib.prefs;
    savedLocal = JSON.stringify(lib);
    persistent = true;
  }
}
function visible(n) {
  return !pref.limit || n <= pref.limit;
}
function allowed(x) {
  return !pref.limit || Math.max(...(x.refs || []).map((a) => a[0]), x.n || 0) <= pref.limit;
}
function limited(label = '这部分会提到后文。') {
  return `<div class="note-box">${icon('lock')}${h(label)} ${btn('调整防剧透', 'spoilers', '', 'plain')}</div>`;
}
function applyPrefs() {
  const root = document.documentElement;
  root.dataset.theme = pref.theme;
  root.style.setProperty('--reading-size', pref.size + 'px');
  root.style.setProperty('--reading-width', pref.width + 'px');
  root.style.setProperty('--leading', pref.leading);
  root.dataset.face = pref.face;
  $('[name="theme-color"]').content =
    pref.theme === 'night' ? '#182724' : pref.theme === 'white' ? '#fff' : '#f5f0e4';
}
function toast(text) {
  const target = $('#notice');
  target.textContent = text;
  target.classList.add('show');
  clearTimeout(toastClock);
  toastClock = setTimeout(() => target.classList.remove('show'), 2600);
}
let previousFocus = null;
function popup(title, html, cls = '') {
  if (!layer.open) previousFocus = document.activeElement;
  layer.className = cls;
  put(
    layer,
    `<div class="dialog-frame"><div class="dialog-top"><h2 id="layerTitle">${h(title)}</h2>${tool('close', '关闭', 'close')}</div><div class="dialog-content">${html}</div></div>`
  );
  if (!layer.open) layer.showModal();
  document.body.classList.add('modal');
  const focus = $('[autofocus]', layer) || $('button', layer);
  focus?.focus({ preventScroll: true });
}
function closePopup() {
  if (layer.open) layer.close();
  document.body.classList.remove('modal');
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  previousFocus = null;
}
layer.addEventListener('cancel', (ev) => {
  ev.preventDefault();
  closePopup();
});
layer.addEventListener('click', (ev) => {
  if (ev.target === layer) closePopup();
});
function updateStar(el) {
  const on = !!lib.stars[el.dataset.url];
  el.setAttribute('aria-pressed', on);
  el.classList.toggle('chosen', on);
  el.innerHTML = icon('heart', 17) + (on ? '已收藏' : '收藏');
}
function star(url, name) {
  const on = !!lib.stars[url];
  return btn(
    icon('heart', 17) + (on ? '已收藏' : '收藏'),
    'star',
    `data-url="${h(url)}" data-title="${h(name)}" aria-pressed="${on}"`,
    'btn quiet small' + (on ? ' chosen' : '')
  );
}
const personLink = (name, cls = 'name-link') =>
  Object.hasOwn(P, name) ? link(h(name), H('person', name), cls) : h(name);
const whoList = (names) => `<div class="who-list">${names.map((x) => personLink(x)).join('')}</div>`;
function refURL([n, p, q = ''], s = 'b') {
  return H('read', s, n, p, q);
}
const refName = ([n, p], s = 'b') =>
  (s === 'b' ? chapterName(n) : s === 'r' ? '卷' + n : collections[s][n - 1]?.t) +
  ' · 第' +
  (+p + 1) +
  '段';
const readLink = (ref, s = 'b', title = '', cls = 'textlink') =>
  link((title || refName(ref, s)) + icon('arrow', 16), refURL(ref, s), cls);
const resumeURL = (key = lib.last) =>
  key && validKey(key) ? H('read', ...key.split(':')) : H('read', 'b', 1);
function quote(ref, s = 'b', caption = '') {
  return link(
    `<q>${h(ref[2])}</q><span>${h(caption || refName(ref, s))}${icon('arrow', 15)}</span>`,
    refURL(ref, s),
    'quote-link'
  );
}
function empty(title, about = '', more = '') {
  return `<div class="empty"><span class="diamond"></span><b>${h(title)}</b><p>${h(about)}</p>${more}</div>`;
}
function sectionHead(title, aside = '', eyebrow = '') {
  return `<div class="section-head"><div>${eyebrow ? `<small>${h(eyebrow)}</small>` : ''}<h2>${h(title)}</h2></div>${aside}</div>`;
}
function pageHead(kicker, title, desc = '', aside = '', scene = 1) {
  return `<header class="page-head scene-${scene}">${image('scroll' + scene, '', 'head-image')}<div><small class="eyebrow">${h(kicker)}</small><h1>${h(title)}</h1>${desc ? `<p>${h(desc)}</p>` : ''}</div>${aside ? `<div class="page-aside">${aside}</div>` : ''}</header>`;
}
const rowArrow = () => icon('right', 17);
const tag = (text, cls = '') => `<span class="tag ${cls}">${h(text)}</span>`;
function tabs(choices, active, label = '分栏') {
  return `<nav class="tabs" aria-label="${label}">${choices.map(([id, name, href]) => link(name, href || H(id), 'tab' + (active === id ? ' active' : ''), active === id ? 'aria-current="page"' : '')).join('')}</nav>`;
}
function crumb(items) {
  return `<div class="crumb">${btn(icon('back', 16) + '返回', 'back', '', 'plain')}${items.map(([name, to]) => `<i>/</i>${to ? link(h(name), to) : `<span>${h(name)}</span>`}`).join('')}</div>`;
}
function searchBox(id, caption, initial = '', extra = '') {
  return `<label class="find-box">${icon('search', 18)}<input id="${id}" type="search" autocapitalize="off" autocomplete="off" maxlength="100" aria-label="${h(caption)}" placeholder="${h(caption)}" value="${h(initial)}" ${extra}></label>`;
}
function renderBatch(node, arr, render, num = 24, cls = '', none = '没有符合条件的条目', start = 0) {
  let cursor = 0;
  node.innerHTML = '';
  if (!arr.length) {
    node.innerHTML = empty(none);
    return;
  }
  const list = document.createElement('div');
  list.className = cls;
  node.append(list);
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'btn more-btn';
  function next(n = num) {
    const end = Math.min(cursor + n, arr.length);
    let html = '';
    for (; cursor < end; cursor++) html += render(arr[cursor], cursor);
    list.insertAdjacentHTML('beforeend', html);
    hydrate(list);
    if (cursor < arr.length) {
      more.innerHTML = `再看 ${Math.min(num, arr.length - cursor)} 条 <small>${fmt(cursor)} / ${fmt(arr.length)}</small> ${icon('down', 15)}`;
      node.append(more);
    } else more.remove();
  }
  more.addEventListener('click', () => next());
  next(Math.max(num, start));
}
function bind(id, type, fn) {
  const el = $(id);
  if (el) el.addEventListener(type, fn);
  return el;
}
function shuffle(a) {
  const copy = a.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function toggleTheme() {
  pref.theme = pref.theme === 'night' ? 'paper' : 'night';
  save();
  applyPrefs();
  mast();
  if (layer.open && layer.classList.contains('settings')) showSettings();
}
Object.assign(handlers, {
  close: closePopup,
  theme: toggleTheme,
  top: () => window.scrollTo(0, 0),
  back: () => {
    if (history.state?.sgDepth > 0) history.back();
    else visit(H('home'));
  },
  star(el) {
    const k = el.dataset.url;
    if (!isLocal(k)) return;
    if (lib.stars[k]) delete lib.stars[k];
    else lib.stars[k] = el.dataset.title;
    save();
    for (const b of $$('[data-do="star"]')) if (b.dataset.url === k) updateStar(b);
    if (page === 'library') refresh();
    toast(lib.stars[k] ? '已收入书斋' : '已取消收藏');
  },
  random() {
    const ids = E.map((_, i) => i).filter((i) => visible(E[i].n));
    go('event', ids[Math.floor(Math.random() * ids.length)]);
  },
});
