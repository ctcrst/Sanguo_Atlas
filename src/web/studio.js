const libraryTabs = [
  ['library', '阅读历程'],
  ['quiz', '灯下问答'],
  ['sources', '版本与出处'],
];
const shelfTabs = [
  ['recents', '最近读过'],
  ['marks', '书签'],
  ['notes', '批注'],
  ['stars', '收藏'],
];
const today = () => {
  const t = new Date();
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};
const nKeys = (x) => Object.keys(x).length;
function starVisible(url) {
  if (!pref.limit) return true;
  const [kind, a, b, cut] = partsOf(url);
  switch (kind) {
    case 'event':
      return !!E[+a] && visible(E[+a].n);
    case 'era':
      return !!G.eras[+a] && visible(G.eras[+a].end);
    case 'person':
      return isPersonVisible(a);
    case 'compare':
    case 'graph':
      return isPersonVisible(a) && isPersonVisible(b) && (!cut || visible(+cut));
    case 'gallery':
      return artMap.has(b) && artPermitted(artMap.get(b).art);
    case 'atlas':
      return Object.hasOwn(M.places, b) && M.places[b].hits.some(([n]) => visible(n));
    case 'episodes':
      return !!D.episodes[a - 1] && visible(D.episodes[a - 1].ref[0]);
    case 'game':
    case 'work':
      return true;
    default: {
      const def = Object.values(studyGroups).find(([, mode]) => mode === kind);
      return !!def && !!G[def[0]][+a] && allowed(G[def[0]][+a]);
    }
  }
}
const hiddenEntry = (k) => k.startsWith('b:') && !visible(+k.split(':')[1]);
function shelfRow(k, part) {
  const [s, n, p] = k.split(':');
  if (hiddenEntry(k))
    return `<article class="shelf-row"><h3>${refName([n, p])}</h3>${limited('已隐藏超出进度的回目、原段和批注。')}</article>`;
  const where = labelFor(s, n),
    text = collections[s][n - 1][pref.script][p];
  const note = lib.notes[k];
  return `<article class="shelf-row"><div class="shelf-caption"><small>${shelfNames[s]} · 第 ${+p + 1} 段</small><h3>${link(h(where) + rowArrow(), resumeURL(k))}</h3></div><p class="shelf-line">${h(textPrefix(text, 100))}${text.length > 100 ? '…' : ''}</p>
 ${note ? `<p class="written">${h(note)}</p>` : ''}<div class="actions">${btn(icon('brush', 16) + (note ? '编辑批注' : '加批注'), 'para', dataAttr('key', k), 'plain')}${part === 'marks' ? btn('移除书签', 'unmark', dataAttr('key', k), 'plain') : ''}${link('回到这一段' + rowArrow(), resumeURL(k), 'textlink')}</div></article>`;
}
function libraryPage(part = 'recents') {
  if (!shelfTabs.some(([i]) => i === part)) part = 'recents';
  const done = Object.values(lib.visited).filter((n) => n >= 100).length,
    opened = nKeys(lib.visited);
  const values = {
    recents: lib.recent,
    marks: Object.keys(lib.marks).reverse(),
    notes: Object.keys(lib.notes).reverse(),
    stars: Object.entries(lib.stars)
      .filter(([url]) => starVisible(url))
      .reverse(),
  };
  const saved = restoredView() || {};
  ready(() => {
    function display(initial = false) {
      const q = compact($('#libraryQuery').value),
        list = values[part].filter((row) => {
          if (!q) return true;
          if (part === 'stars') return has(row[1], q);
          if (hiddenEntry(row)) return false;
          const [s, n, p] = row.split(':');
          return has([labelFor(s, n), lib.notes[row], collections[s][n - 1].s[p]].join(' '), q);
        });
      renderBatch(
        $('#shelfList'),
        list,
        (row) =>
          part === 'stars'
            ? `<article class="saved-ref">${link(h(row[1]) + rowArrow(), row[0])}${star(row[0], row[1])}</article>`
            : shelfRow(row, part),
        18,
        '',
        q
          ? '未找到记录'
          : {
              recents: '还没有阅读记录',
              marks: '点正文旁的段号，即可收藏这一段',
              notes: '在原文段号处写下第一则批注',
              stars: '遇到喜欢的人物、情节或图版，点心形收藏',
            }[part],
        initial ? saved.shown : 0
      );
    }
    bind('#libraryQuery', 'input', () => display());
    bind('#backupFile', 'change', readBackup);
    trackView(() => ({ q: $('#libraryQuery').value, shown: $$('.shelf-row,.saved-ref').length }));
    display(true);
  });
  return `<div class="wrap">${pageHead('一人一卷　/　本机保存', '我的书斋', `翻过 ${opened} 回，读到回末 ${done} 回。${lib.last ? '上次读到 ' + refName(lib.last.split(':').slice(1)) + '。' : '点段号，留下你的第一枚书签。'}`, link(icon('book') + (lib.last ? '继续阅读' : '开始阅读'), resumeURL(), 'btn primary'), 2)}${tabs(libraryTabs, 'library')}
 <div class="library-layout"><div>${tabs(
   shelfTabs.map(([id, name]) => [id, name + ' ' + values[id].length, H('library', id)]),
   part,
   '我的记录'
 )}${searchBox('libraryQuery', '在本栏记录中查找', saved.q)}<div id="shelfList"></div></div>
 <aside class="library-tools"><section><h2>读书小历</h2><div class="calendar">${B.map(({ n }) => link(n, readingURL('b', n), lib.visited[n] === 100 ? 'finished' : lib.visited[n] ? 'begun' : '', `title="${chapterName(n)} · ${lib.visited[n] || 0}%"`)).join('')}</div><p class="fine">淡色为翻阅，深色为读至回末。点回数从头读。</p></section>
 <section><h2>本机与备份</h2><p class="fine">${persistent ? '记录保存在当前浏览器，不会上传。移动文件、切换浏览器或清理缓存可能丢失存档。' : '当前环境禁止或无法保存，关闭后可能丢失记录。'} 请定期导出 JSON 备份。</p><div class="actions">${btn(icon('download', 16) + '导出备份', 'export', '', 'btn small primary')}${btn(icon('upload', 16) + '导入', 'import', '', 'btn quiet small')}<input type="file" id="backupFile" accept=".json,application/json" hidden>${btn('批注另存为文本', 'notesExport', '', 'plain')}${downloadBook()}</div></section>
 <section><h2>阅读偏好</h2>${btn('字号与版式' + icon('settings', 16), 'settings', '', 'side-link')}${btn('防剧透 · ' + (pref.limit ? '第 ' + pref.limit + ' 回' : '关') + icon('lock', 16), 'spoilers', '', 'side-link')}${btn('使用说明' + icon('info', 16), 'help', '', 'side-link')}</section></aside></div></div>`;
}
function downloadFile(name, content, type) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }));
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function exportNotes() {
  const notes = Object.entries(latestLibrary().notes).filter(([k]) => !hiddenEntry(k));
  if (!notes.length) {
    toast(pref.limit ? '当前进度内还没有批注' : '还没有批注');
    return;
  }
  if (pref.limit) toast('文本只含当前进度内的批注；完整存档请用导出备份');
  const lines = notes.map(([k, note]) => {
    const [s, n, p] = k.split(':');
    return `《${shelfNames[s]}》${labelFor(s, n)}  第 ${+p + 1} 段\n${collections[s][n - 1][pref.script][p]}\n\n批注：${note}`;
  });
  downloadFile(
    '三国读书札记-' + today() + '.txt',
    '\ufeff' + lines.join('\n\n————————\n\n'),
    'text/plain'
  );
}
let pendingBackup = null;
async function readBackup(ev) {
  const field = ev.target,
    file = field.files?.[0];
  field.value = '';
  if (!file) return;
  try {
    if (file.size > 16000000) throw new Error();
    const d = JSON.parse(await file.text());
    if (
      d?.edition !== stateKey ||
      !d.library ||
      !d.library.prefs ||
      !d.library.notes ||
      typeof d.library.notes !== 'object' ||
      Array.isArray(d.library.notes)
    )
      throw new Error();
    pendingBackup = sanitize(d.library);
    const other = pendingBackup;
    popup(
      '导入书斋备份',
      `<p>文件中有 ${nKeys(other.notes)} 则批注、${nKeys(other.marks)} 枚书签、${nKeys(other.stars)} 件收藏。</p><p>合并会保留现有偏好和进度；同一段的不同批注将并排保留。替换会覆盖当前记录。</p><div class="actions">${btn('合并记录', 'mergeBackup', '', 'btn primary small')}${btn('替换当前书斋', 'replaceBackup', '', 'btn quiet small')}${btn('取消', 'close', '', 'plain')}</div>`
    );
  } catch {
    pendingBackup = null;
    toast('无法识别，请选择本书导出的 JSON 文件');
  }
}
function importBackup(replace) {
  const x = pendingBackup;
  if (!x) return;
  if (replace) {
    lib = x;
    quizGame = null;
  } else {
    syncLibrary();
    mergeBackupData(lib, x);
  }
  pendingBackup = null;
  pref = lib.prefs;
  save({ replace, backup: x });
  applyPrefs();
  closePopup();
  refresh(false);
  toast(persistent ? '已导入书斋' : '已导入本次会话，请导出备份');
}
let quizGame = null;
function quizPage(stage = '') {
  const available = D.quiz.map((_, i) => i).filter((i) => visible(E[D.quiz[i].event].n)),
    retry = lib.wrong.filter((id) => available.includes(id));
  if (quizGame && !quizGame.ids.every((i) => available.includes(i))) quizGame = null;
  if (stage === 'play' && quizGame) {
    ready(showQuestion);
    return `<div class="wrap quiz-wrap">${crumb([['灯下问答', H('quiz')]])}<div id="quizBoard"></div></div>`;
  }
  return `<div class="wrap">${pageHead('书斋　/　以读会友', '灯下问答', '每题都可回到原文查证。按《演义》作答，不以史传代替小说。', btn(icon('random') + ' 随机一段', 'random', '', 'btn quiet'), 4)}${tabs(libraryTabs, 'quiz')}<div class="quiz-intro"><div><small class="eyebrow">${available.length} 道题可选</small><h2>合上书，记得几分？</h2><p>题目与选项随机排列。答完可看解析，把拿不准的故事再读一遍。</p><div class="actions">${[
    5, 10, 20, 56,
  ]
    .filter((k, i, arr) => i === 0 || available.length > arr[i - 1])
    .map((k, i) =>
      btn(
        (Math.min(k, available.length) === available.length ? '全部 · ' : '') +
          Math.min(k, available.length) +
          ' 题',
        'startQuiz',
        `data-count="${k}"`,
        'btn ' + (!i ? 'primary' : 'quiet')
      )
    )
    .join('')}</div>
 ${retry.length ? btn('重温错题 · ' + retry.length, 'startQuiz', 'data-wrong="1"', 'textlink') : ''}${quizGame && !quizGame.over ? link('继续本轮', H('quiz', 'play'), 'textlink') : ''}</div><aside><h3>近期答卷</h3>${
   lib.scores.length
     ? lib.scores
         .slice(0, 6)
         .map(
           (x) => `<div class="score-line"><span>${h(x.date)}</span><b>${x.score} / ${x.total}</b></div>`
         )
         .join('')
     : '<p class="fine">尚未完成一轮</p>'
 }</aside></div></div>`;
}
function beginGame(el, d) {
  const pool = (d.wrong ? lib.wrong : D.quiz.map((_, i) => i)).filter((i) =>
    visible(E[D.quiz[i].event].n)
  );
  if (!pool.length) return;
  const ids = shuffle(pool).slice(0, +d.count || pool.length);
  quizGame = {
    ids,
    order: ids.map((id) => shuffle(D.quiz[id].options)),
    step: 0,
    picks: [],
    points: 0,
    over: false,
  };
  go('quiz', 'play');
}
function showQuestion() {
  const s = quizGame,
    container = $('#quizBoard');
  if (!s || !container) return;
  if (s.over) {
    put(
      container,
      `<div class="score-card"><small class="eyebrow">本轮得分</small><h1>${s.points} <small>/ ${s.ids.length}</small></h1><p>${s.points === s.ids.length ? '全答对了。再换几个人物试试？' : '再读一次原文，留意决定答案的那句话。'}</p><div class="actions">${link('返回问答', H('quiz'), 'btn primary')}${s.points !== s.ids.length ? btn('重温错题', 'startQuiz', 'data-wrong="1"', 'btn quiet') : ''}</div></div>${sectionHead('答卷回看')}${s.ids
        .map((id, j) => {
          const x = D.quiz[id];
          return `<div class="review-line"><b>${j + 1} · ${h(x.question)}</b><p>所选：${h(s.picks[j])}　正确：${h(x.answer)}</p>${readLink(evRef(x.event))}</div>`;
        })
        .join('')}`
    );
    return;
  }
  const j = s.step,
    x = D.quiz[s.ids[j]],
    picked = s.picks[j],
    done = picked !== undefined;
  put(
    container,
    `<div class="quiz-box"><div class="results-meta"><span>第 ${j + 1} / ${s.ids.length} 题</span><span>已答对 ${s.points} 题</span></div><progress max="${s.ids.length}" value="${s.picks.length}"></progress><h1>${h(x.question)}</h1><div class="answers">${s.order[j].map((v, i) => btn(`<b>${'甲乙丙丁'[i]}</b>${h(v)}${done && v === x.answer ? icon('check') : done && v === picked ? icon('close') : ''}`, 'answer', `data-i="${i}" ${done ? 'disabled' : ''}`, 'answer' + (done && v === x.answer ? ' correct' : done && v === picked ? ' incorrect' : ''))).join('')}</div>
 ${done ? `<div class="quiz-answer" aria-live="polite"><h3>${picked === x.answer ? '答对了' : '答案是「' + h(x.answer) + '」'}</h3><p>${h(x.why)}</p><div class="actions">${readLink(evRef(x.event), 'b', '回看原文')}${btn((j === s.ids.length - 1 ? '查看答卷' : '下一题') + icon('arrow', 16), 'nextQuestion', '', 'btn primary small')}</div></div>` : ''}</div>`
  );
}
function respondQuiz(el, d) {
  const s = quizGame;
  if (!s || s.picks[s.step] !== undefined || s.over) return;
  const id = s.ids[s.step],
    x = D.quiz[id],
    word = s.order[s.step][+d.i];
  s.picks.push(word);
  if (x.answer === word) {
    s.points++;
    lib.wrong = lib.wrong.filter((j) => j !== id);
  } else if (!lib.wrong.includes(id)) lib.wrong.push(id);
  save();
  showQuestion();
}
function nextQuestion() {
  const s = quizGame;
  if (!s || s.over || s.picks[s.step] === undefined) return;
  if (++s.step >= s.ids.length) {
    s.over = true;
    const attempt = { date: today(), score: s.points, total: s.ids.length, stamp: Date.now() };
    lib.scores = [attempt, ...lib.scores].slice(0, 24);
    save({ attempt });
  }
  showQuestion();
  window.scrollTo(0, 0);
}
function sourcesPage(id = '') {
  const active = sourceById.get(+id),
    kinds = uniq(D.sources.map((s) => s.section));
  if (active)
    ready(() => {
      if (!recovering) $('#src-' + active.id)?.scrollIntoView({ block: 'center' });
    });
  return `<div class="wrap">${pageHead('书斋　/　凡例与书目', '版本与出处', `收录 ${D.sources.length} 项资料。网页内的数字引文可到此核对；外链点开才会联网。`, btn('使用说明', 'help', '', 'btn quiet'), 0)}${tabs(libraryTabs, 'sources')}
 <div class="inset sources-wrap"><section><h2>阅读凡例</h2><p>《三国演义》据维基文库毛氏评改系统的一百二十回本 ${sourceTag(1)}，以总目为准。保留卷首《序》《读三国志法》《凡例》。移除网页标记、按标点重排较长段落，回目有异者另注。第 ${[4, 9, 80, 107, 117].map((n) => link(n, readingURL('b', n), 'textlink')).join('、')} 回可参看异文。</p>
 <p>《三国志》采用维基文库点校本 ${sourceTag(9)}，含裴松之注；保留正文及夹注阅读层，不收网页菜单、脚注跳标与校勘附件。传名按卷内小题索引，部分注语原有括号不齐。正文附 OpenCC 简体转写，少数字形保留异体或另作校正。论及原字请切回繁体，查证时请核对底本。</p>
 <p>篇名、提要、导读、小传与关联问题为本志编写。原文中的人名依据安全别称表和同名限制标引，字面命中不等于本人出场。人物名录元数据与部分短注见 ${sourceTag(12)}。身份标签涵盖一生经历，不是某年的官职表。关系、地图、改编的对照均为选编，不把情节改写当作历史证据。</p>
 <p>《三国志图像》每回两图，由扫描本分幅、旋正、裁切；以目录配题。人物像另取清刊本与民国绣像，局部调色用作索引。地图为现代地貌上的读书示意，地名仅示大致区域，不可作测绘与考古依据。</p></section>
 <section><h2>署名与许可</h2><p>古籍与古画原作已进入公有领域。维基文库、维基百科贡献者的整理文本及改编内容，以及本志导读、整理数据和新绘的程昱像，依 ${ext('CC BY-SA 4.0 署名—相同方式共享', 'https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hans')} 分享；改动如上，原页与编辑历史可由下列链接追溯。图片来源及具体权利说明见各幅图源页。现代游戏、影视等的商标与作品权利归相应权利人，本志未打包商业游戏、音视频或其素材。</p>
 <p>国芳锦绘取自大英博物馆藏图 ${sourceTag(62)}，各幅原图和馆藏号见图注；周曰校本七图 ${sourceTag(8)} 依故事顺序排列。程昱像由本志据小说和史传新绘，不是传世画像。</p>
 <p>费祎塑像照片《Fei Yi 2016 Han Zhao Lie Miao》，Morio 摄于 2016 年 6 月 9 日，成都汉昭烈庙 ${sourceTag(69)}。缩放、裁切、转 WebP，原照与改编图依 ${ext('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/')} 共享。${sourceLink(69, '原照与署名')}</p>
 <p>本志原创程序按 MIT 许可发布。第三方文字、图像与字库保留各自许可。${ext('GitHub · Sanguo_Atlas', 'https://github.com/ctcrst/Sanguo_Atlas')}</p>
 <details><summary>原创程序 · MIT License</summary><pre>${h(D.mit)}</pre></details>
 <p>标题字库为马善政毛笔楷书与站酷小薇体的 WOFF2 子集，正文使用设备上的中文字体。另有「山河补字」，从花园明朝 ${sourceTag(71)} 选取两部书用到的 52 个字形，供离线阅读 ${sourceTag(72)}。</p>${D.licenses.map((text, i) => `<details><summary>${['马善政毛笔楷书', '站酷小薇体', '山河补字（Shanhe Ext）'][i]} · SIL Open Font License 1.1</summary><pre>${h(text)}</pre></details>`).join('')}</section>
 ${kinds
   .map(
     (k) =>
       `<section><h2>${h(k)}</h2>${D.sources
         .filter((x) => x.section === k)
         .map(
           (x) =>
             `<article class="source-item ${active === x ? 'highlight' : ''}" id="src-${x.id}"><div><b>[${x.id}]</b>${ext(h(x.title), x.url)}<small>查阅 ${h(x.accessed)}</small></div><p>${h(x.scope)}</p></article>`
         )
         .join('')}</section>`
   )
   .join(
     ''
   )}<p class="fine">编号按整理时的登记顺序保留，未采用的候选来源不列，故有跳号。</p></div></div>`;
}
function help() {
  popup(
    '怎样把玩这本书',
    `<div class="how-to"><h3>从人入书</h3><p>选一个人物，沿大事记回到原文。人名点读打开短笺，关闭后仍在原处。关系图可拖动回数，也可输入两人的名字、字号并读。</p><h3>从书寻事</h3><p>按 <kbd>/</kbd> 或 <kbd>⌘ / Ctrl + K</kbd> 搜索。输入「温酒斩华雄」等俗称找情节，输入原句查段落。进入原文时，金色标出对应句。按 <kbd>←</kbd> <kbd>→</kbd> 翻篇，竖排时左右移动。</p><h3>把字留在书旁</h3><p>点段号可加书签、批注、复制原段。书斋在本机记录阅读进度，请定期导出备份。专注阅读可按 <kbd>Esc</kbd> 退出。</p><h3>先读不看结局</h3><p>防剧透按回次隐藏后文；籍贯标签、史籍、外集与改编资料仍可能透露故事。数字引文为内置出处，带 ${icon('out', 14)} 的链接需联网。</p></div><div class="actions">${btn('阅读设置', 'settings', '', 'btn quiet small')}${btn('防剧透', 'spoilers', '', 'btn quiet small')}${link('版本与出处', H('sources'), 'textlink')}</div>`,
    'wide'
  );
}
Object.assign(pages, { library: libraryPage, quiz: quizPage, sources: sourcesPage });
Object.assign(handlers, {
  unmark(el, d) {
    delete lib.marks[d.key];
    save();
    refresh();
  },
  export: () =>
    downloadFile(
      '山河人物志-备份-' + today() + '.json',
      JSON.stringify({ edition: stateKey, date: today(), library: latestLibrary() }, null, 2),
      'application/json'
    ),
  notesExport: exportNotes,
  import: () => $('#backupFile').click(),
  mergeBackup: () => importBackup(false),
  replaceBackup: () => importBackup(true),
  startQuiz: beginGame,
  answer: respondQuiz,
  nextQuestion,
  help,
});
