'use strict';
let route = 'home',
  filter = '',
  keyword = '',
  queueMode = 'loop',
  focusId = '',
  activeDraft = null;
const $main = $('#main'),
  sheet = $('#sheet');
const theme = () => (document.documentElement.dataset.theme === 'day' ? 'day' : 'night');
const fmt = (s, sep = ' . ') => (s || '').split('-').join(sep),
  sub = (x) => x.content || x.weather || x.artist || '';
const moodIcon = (m) => (Object.hasOwn(moods, m) ? moods[m] : 'moon');
const month = (s) => (s ? +s.slice(5, 7) + ' 月' : ''),
  n2 = (i) => String(i).padStart(2, '0');
const iconBtn = (action, icon, title, more = '', style = '') =>
  `<button type="button" class="icon-btn ${style}" data-do="${action}" aria-label="${title}" title="${title}" ${more}>${ic(icon)}</button>`;
const trigger = (id, text, icon = '', cl = 'subtle', more = '') =>
  `<button type="button" class="${cl}" data-do="${id}" ${more}>${icon ? ic(icon, 17) : ''}${text}</button>`;
const empty = (msg = '还没有内容', ico = 'moon') =>
  `<div class="empty">${ic(ico, 30)}<p>${msg}</p></div>`;
const sectionHead = (title, en, icon, dest = '', text = '查看全部') =>
  `<div class="section-head"><h2>${ic(icon, 24)}${title}</h2>${en ? `<em>${en}</em>` : ''}${dest ? `<a href="#${dest}">${text}${ic('right', 14)}</a>` : ''}</div>`;
const plural = {
  diary: '篇',
  gallery: '张',
  music: '首',
  notes: '张',
  capsule: '封',
  knowledge: '个',
  map: '处',
};
const roomTitle = (name, en, desc = '', right = '') =>
  `<div class="room-head"><div><p class="kicker">${ic(name, 18)} ${en}</p><h1>${spaces[name]}${types.includes(name) ? `<small>${list(name).length} ${plural[name] || '条'}</small>` : ''}</h1>${desc ? `<p class="intro">${desc}</p>` : ''}</div><div class="end">${right}${db.key && actions[name] ? trigger('write', actions[name], 'plus', 'cta', `data-id="${name}"`) : ''}</div></div>`;
function home() {
  const p = profile(),
    days = Math.max(
      1,
      Math.floor((Date.parse(today()) - Date.parse(p.since || '2019-02-17')) / 86400000) + 1,
    );
  return `<div class="wrap"><section class="cover" aria-label="浮光">
  <div class="inscription"><h1><span>浮光</span><em>Fulgor</em>
  <svg class="orbit" viewBox="0 0 345 124" fill="none" aria-hidden="true"><defs><linearGradient id="glint"><stop stop-color="#fff2cb" stop-opacity="0"/><stop offset=".2" stop-color="#fff2cb"/><stop offset=".72" stop-color="#ffd99c"/><stop offset="1" stop-color="#ffd99c" stop-opacity="0"/></linearGradient></defs><path d="M59 36C159 -4 307 -9 299 25C288 66 72 132 13 114C-14 105 25 76 54 61" stroke="url(#glint)" stroke-width=".82" opacity=".64"/><g fill="#ffdfad"><path d="m269 2 1.65 10.2L278 14l-7.35 1.7L269 26l-1.6-10.3-7.4-1.7 7.4-1.8zM283 1l.8 5.4 4.2 1.1-4.2 1-1 5.4-.8-5.4-4-1 4-1.1zM28 108l1 5 4 1.3-4 1.2-1 6-1-6-4-1.2 4-1.3Z"/><circle cx="145" cy="97" r="2"/><circle cx="219" cy="12" r="1.6"/></g></svg></h1>
  <p class="signature">${esc(p.content)}</p><p class="facts">${p.place ? `<span>${ic('map', 16)}${esc(p.place)}</span><b></b>` : ''}<span>${ic('calendar', 16)}相伴 ${days.toLocaleString('en-US')} 天</span></p></div>
  ${db.key ? trigger('write', '记录此刻', 'feather', 'wander', `data-id="diary"`) : list('diary').length ? trigger('random', '随机读一篇', 'shuffle', 'wander') : ''}
 </section>
 <div class="layout" id="content" tabindex="-1"><section class="journal">${sectionHead('近日手记', 'Journal', 'feather', 'diary')}
 <div class="posts">${list('diary').slice(0, 3).map(diaryCard).join('') || empty('还没有公开的日记', 'feather')}</div></section>
 <aside class="side"><section>${sectionHead('随身听', 'Music', 'headset', 'music', '歌单')}<div data-player="home">${playerBox()}</div></section>
 <section class="shots">${sectionHead('光影拾遗', 'Gallery', 'camera', 'gallery', '进入相册')}<div class="mosaic">${
   list('gallery')
     .slice(0, 3)
     .map((x, i) => photoCard(x, i, true))
     .join('') || empty('等待第一张照片', 'camera')
 }</div></section></aside></div>
 ${list('notes').length ? `<section class="more-home">${sectionHead('便签', 'Notes', 'notes', 'notes')}${genericList(list('notes').slice(0, 2))}</section>` : ''}
 <section class="more-home">${sectionHead('漫游', 'Explore', 'ai')}<div class="explore">${[
   ['timeline', '时间留下的脚印'],
   ['map', '在地图上重逢'],
   ['capsule', '寄给未来的信'],
   ['knowledge', '相互连接的想法'],
 ]
   .map(
     ([key, txt], i) =>
       `<a href="#${key}" class="tile" style="--tile:url(${esc(new URL(art(['alpine', 'dusk', 'window', 'drops'][i]), document.baseURI).href)})">${ic(key, 23)}<div><h3>${spaces[key]}</h3><small>${txt}</small></div>${ic('diagonal', 15)}</a>`,
   )
   .join('')}</div></section></div>`;
}
function diaryCard(x) {
  return `<button type="button" class="post surface" data-open="${esc(x.id)}"><span class="post-art"><img loading="lazy" alt="" src="${art(x.art)}"></span>
 <span class="post-body"><span class="dateline"><time>${fmt(x.date, '.')}</time>${x.mood ? `<i></i><span class="mood">${ic(moodIcon(x.mood), 16)}${esc(x.mood)}</span>` : ''}</span>
 <strong>${esc(x.title)}</strong><span class="excerpt">${esc(x.content)}</span>
 <span class="post-meta">${x.place ? `<span>${ic('map', 14)}${esc(x.place)}</span>` : ''}${(x.tags || [])
   .slice(0, 3)
   .map((t) => `<span class="hash">${esc(t)}</span>`)
   .join('')}</span></span><span class="read">${ic('diagonal', 17)}</span></button>`;
}
function photoCard(x, i, mini = false) {
  return `<button type="button" data-open="${esc(x.id)}" class="shot ${mini ? 'smallshot' : ''}" title="${esc(x.title)}"><img src="${url(x.thumb || x.src)}" alt="${esc(x.title)}" ${i > 1 ? 'loading="lazy"' : ''}><span><strong>${esc(x.title)}</strong>${mini ? '' : `<small>${esc(x.place)}　${fmt(x.date, '.')}</small>`}</span></button>`;
}
function adminTools(x) {
  if (x.legacyOnly)
    return db.key
      ? `<div class="edit-tools">${trigger('migrate-mood', '将旧站心情导入云端', 'plus', 'soft')}</div>`
      : '';

  return db.key
    ? `<div class="edit-tools">${trigger('edit', '编辑', 'edit', 'subtle', `data-id="${esc(x.id)}"`)}${x.type !== 'profile' ? trigger('delete', '删除', 'trash', 'subtle danger', `data-id="${esc(x.id)}"`) : ''}</div>`
    : '';
}
function stepButtons() {
  return `<div class="step">${iconBtn('before', 'left', '上一条')}${iconBtn('after', 'right', '下一条')}</div>`;
}
function showItem(id) {
  const x = byId(id);
  if (!x) return;
  focusId = id;
  if (x.type === 'music') {
    go('music');
    playSong(id);
    return;
  }
  const top = `<div class="detail-line"><span>${ic(x.type, 16)} ${spaces[x.type]}</span>${stepButtons()}</div>`;
  const more = `<div class="detail-line bottom">${adminTools(x)}${x.type === 'diary' ? trigger('save-md', '保存为 Markdown', 'download') : ''}</div>`;
  if (x.type === 'gallery')
    return openSheet(
      `<div class="image-full"><img alt="${esc(x.title)}" src="${url(x.large || x.src)}"><div class="img-arrows">${stepButtons()}</div></div><div class="caption"><div><h2 id="dialog-title">${esc(x.title)}</h2><div class="dateline">${fmt(x.date, '.')} ${x.place ? ' · ' + esc(x.place) : ''}</div></div><a class="subtle" href="${url(x.src)}" target="_blank" rel="noopener noreferrer">查看大图 ${ic('diagonal', 15)}</a></div><div class="prose">${esc(x.content)}</div>${adminTools(x)}`,
      'lightbox',
    );
  if (x.type === 'diary')
    return openSheet(
      `<div class="reading-art" style="background-image:linear-gradient(180deg,#060c2055,transparent 70%),url(${art(x.art)})">${top}</div><article class="reading"><div class="dateline">${fmt(x.date, '.')}${x.mood ? `<i></i>${ic(moodIcon(x.mood), 16)}${esc(x.mood)}` : ''}${x.place ? '　' + esc(x.place) : ''}</div><h2 id="dialog-title">${esc(x.title)}</h2><div class="prose">${esc(x.content)}</div>${x.music ? `<p class="listen-to">${ic('music', 15)}${esc(x.music)}</p>` : ''}<div class="tags">${(x.tags || []).map((t) => `<span class="hash">${esc(t)}</span>`).join('')}</div>${more}</article>`,
      'reader',
    );
  const other =
    x.type === 'knowledge'
      ? (x.links || []).map(byId).filter(Boolean)
      : x.type === 'map'
        ? db.items.filter((i) => i.place && x.title.includes(i.place))
        : [];
  return openSheet(
    `${top}<div class="dateline">${fmt(x.date, '.')} ${esc(x.time)} ${esc(x.place)} ${esc(x.kind)}</div><h2 id="dialog-title">${esc(x.title)}</h2>${x.type === 'mood' ? `<p class="m-val">${ic(moodIcon(x.title))} ${x.value} / 100</p>` : ''}${x.unlock ? `<p class="muted">${x.sealed ? '开启于' : '已开启 · '}${x.unlock}</p><p class="intro">${esc(x.preview)}</p>` : ''}<div class="prose">${x.sealed ? '信件仍在封存中。' : esc(sub(x))}</div>${other.length ? `<p class="kicker">相关记忆</p>${genericList(other)}` : ''}${more}`,
    'item',
  );
}
function searchText(x) {
  return [x.title, x.content, x.place, x.artist, x.date, x.mood, x.weather, x.preview, ...(x.tags || [])]
    .join(' ')
    .toLowerCase();
}
const filtered = (kind) =>
  list(kind).filter(
    (x) =>
      (!filter || [x.mood, x.place, x.kind, x.date?.slice(0, 7), ...(x.tags || [])].includes(filter)) &&
      (!keyword || searchText(x).includes(keyword.toLowerCase())),
  );
function filterBar(kind) {
  const opts = [
    ...new Set(
      list(kind)
        .flatMap((x) =>
          kind === 'diary' ? [x.mood, ...(x.tags || [])] : [x.place || x.date?.slice(0, 7)],
        )
        .filter(Boolean),
    ),
  ];
  return `<div class="filterbar"><div class="chips">${['', ...opts].map((t) => `<button class="chip ${filter === t ? 'on' : ''}" type="button" data-filter="${esc(t)}">${esc(t || '全部')}</button>`).join('')}</div><label class="search-field">${ic('search', 17)}<input id="inline-find" value="${esc(keyword)}" type="search" placeholder="搜索${spaces[kind]}" aria-label="搜索${spaces[kind]}"></label></div>`;
}
function results(kind) {
  const a = filtered(kind);
  return a.length
    ? `<div class="${kind === 'diary' ? 'posts archive' : 'wall'}">${kind === 'diary' ? a.map(diaryCard).join('') : a.map((x, i) => photoCard(x, i)).join('')}</div>`
    : empty('没有匹配的' + spaces[kind], 'search');
}
function finder(kind) {
  return (
    roomTitle(
      kind,
      kind === 'diary' ? 'Journal' : 'Gallery',
      '',
      kind === 'diary' ? trigger('drafts', '本机草稿', 'notes', 'soft') : '',
    ) +
    filterBar(kind) +
    `<div id="matches">${results(kind)}</div>`
  );
}
function genericList(items) {
  return `<div class="entries">${items.map((x) => `<button type="button" data-open="${esc(x.id)}" class="entry surface"><span class="symbol">${ic(x.sealed ? 'lock' : x.type === 'mood' ? moodIcon(x.title) : x.type, 21)}</span><span><small>${[x.kind || spaces[x.type], x.date, x.place, x.time, x.type === 'mood' ? x.value + '/100' : ''].filter(Boolean).map(esc).join(' · ')}</small><strong>${esc(x.title)}</strong>${sub(x) || x.preview || x.unlock ? `<span class="excerpt">${x.unlock ? `${esc(x.unlock)} ${x.sealed ? '开启' : '已开启'}　` : ''}${esc(x.preview || sub(x))}</span>` : ''}</span>${ic('right', 16)}</button>`).join('')}</div>`;
}
function timePage() {
  let dates = {};
  const data = db.items
    .filter((x) => x.date && ['diary', 'timeline', 'gallery', 'mood', 'notes'].includes(x.type))
    .filter((x) => !filter || x.type === filter);
  for (const x of data) (dates[x.date] ??= []).push(x);
  return (
    roomTitle('timeline', 'Timeline') +
    `<div class="chips">${['', 'diary', 'gallery', 'mood', 'timeline', 'notes'].map((k) => `<button type="button" class="chip ${filter === k ? 'on' : ''}" data-filter="${k}">${k === 'timeline' ? '大事记' : spaces[k] || '全部'}</button>`).join('')}</div><div class="timeline">${
      Object.keys(dates)
        .sort()
        .reverse()
        .map(
          (d) => `<div class="timeline-day"><time>${fmt(d, '.')}</time>${genericList(dates[d])}</div>`,
        )
        .join('') || empty()
    }</div>`
  );
}
function moodPage() {
  const a = list('mood'),
    last = a[0],
    s = a.slice(0, 14).reverse();
  const pos = (i) => (s.length > 1 ? 6 + (88 * i) / (s.length - 1) : 50);
  const path = s.map((x, i) => `${pos(i)},${100 - safeNum(x.value)}`).join(' ');
  return (
    roomTitle('mood', 'Mood journal') +
    (last
      ? `<section class="weather surface"><div><p class="kicker">${last.date} · ${esc(last.time)}</p><h2>${ic(moodIcon(last.title), 36)} ${esc(last.title)}</h2><p>${esc(last.weather)} ${last.place ? ' · ' + esc(last.place) : ''}</p></div><div class="chart"><small>最近 ${s.length} 次记录　·　均值 ${Math.round(s.reduce((v, x) => v + Number(x.value), 0) / s.length)}</small><div><svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".25"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#water)" points="${pos(0)},100 ${path} ${pos(s.length - 1)},100"/><polyline points="${path}" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>${s.map((x, i) => `<button data-open="${esc(x.id)}" style="left:${pos(i)}%;bottom:${safeNum(x.value)}%" title="${x.date} · ${x.value}"><b>${x.value}</b></button>`).join('')}</div><div class="chart-foot"><span>${s[0].date}</span><span>${last.date}</span></div></div></section>${sectionHead('心情手札', 'Moments', 'mood')}` +
        genericList(a)
      : empty('还没记录心情', 'mood'))
  );
}
function atlas(kind) {
  const points = list(kind),
    map = kind === 'map';
  const xy = (p, dim) => safeNum(p[map ? ['left', 'top'][dim] : ['x', 'y'][dim]], 10, 90);
  return (
    roomTitle(
      kind,
      map ? 'Places' : 'Constellation',
      map ? '点选记忆里的地点，重看当时的照片和文字。' : '点选星星，查看想法与它的连线。',
    ) +
    `<div class="atlas ${kind}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${
      map
        ? '<path d="M-5 37Q16 27 26 39T47 46T63 62T105 81M20 114Q39 64 53 76T74 58T103 10M48 -4Q58 17 48 23T26 39T18 85" fill="none" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>'
        : points
            .map((x) =>
              (x.links || [])
                .map(byId)
                .filter(Boolean)
                .map(
                  (y) =>
                    `<line x1="${xy(x, 0)}" y1="${xy(x, 1)}" x2="${xy(y, 0)}" y2="${xy(y, 1)}" vector-effect="non-scaling-stroke"/>`,
                )
                .join(''),
            )
            .join('')
    }</svg>${points.map((x) => `<button style="left:${xy(x, 0)}%;top:${xy(x, 1)}%" data-open="${esc(x.id)}">${ic(map ? 'map' : 'star', 23)}<span>${esc(x.title)}</span></button>`).join('')}</div>` +
    (points.length ? genericList(points) : empty())
  );
}
function letters(kind) {
  const a = list(kind);
  return (
    roomTitle(
      kind,
      kind === 'notes' ? 'Notes' : 'Time capsule',
      kind === 'notes' ? '' : '封存期间只显示预览，开启日北京时间零点起，正文对所有人可见。',
    ) +
    (a.length
      ? genericList(a)
      : empty(kind === 'capsule' ? '还没有寄往未来的信。' : '便签本还是空的。', kind))
  );
}
function echoPage() {
  const a = list('ai');
  return (
    roomTitle('ai', 'Echoes') +
    `<div class="echo surface"><div class="echo-content"><p class="kicker">${ic('ai', 19)} ${db.ai && db.key ? 'Workers AI · 仅使用公开记录' : '本地回顾 · 不发送给 AI'}</p><h2>再读一次，那时的自己。</h2><p id="echo-output">${esc(recall(0))}</p><div class="inline">${trigger('recall', '换一段', 'shuffle', 'soft')}${db.ai && db.key ? trigger('ai', '用 AI 回顾', 'ai', 'cta') : ''}${db.key ? trigger('remember', '收藏', 'heart', 'soft') : ''}</div></div></div>` +
    sectionHead('回声收藏', 'Echoes', 'heart') +
    (a.length ? genericList(a) : empty('还没有收藏的回声', 'ai'))
  );
}
function recall(i) {
  const a = list('diary'),
    x = a[i % a.length];
  if (!x) return '写下日记，这里会留下一段回声。';
  const y = list('gallery').find((t) => t.date === x.date || (t.place && t.place === x.place));
  return `${fmt(x.date, '.')} ${x.place || ''} ｜ 《${x.title}》\n\n${(x.content || '').slice(0, 210)}${(x.content || '').length > 210 ? '……' : ''}${y ? '\n\n相册里，' + (y.place || '那天') + '还留着一张《' + y.title + '》。' : ''}`;
}
function morePage() {
  return (
    roomTitle('more', 'Explore') +
    `<div class="more-grid">${['mood', 'music', 'timeline', 'map', 'knowledge', 'capsule', 'notes', 'ai', 'settings'].map((k) => `<a class="surface entry" href="#${k}"><span class="symbol">${ic(k, 23)}</span><strong>${spaces[k]}</strong>${ic('right', 16)}</a>`).join('')}</div>`
  );
}
function settings() {
  const p = profile();
  return (
    roomTitle('settings', 'Preferences') +
    `<section class="options"><div class="surface panel bio"><img src="${art('portrait')}" alt=""><div><h2>${esc(p.nickname)}</h2><p>${esc(p.place)}　·　${esc(p.since)} 起</p><div class="tags">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>${db.key ? trigger('edit', '修改资料', 'edit', 'soft', 'data-id="profile"') : ''}</div>
 <div class="surface panel"><h3>${ic('lock')}站主管理</h3><p>${db.key ? '已登录 · 会话仅留在当前页面，刷新后需重新登录。' : !API ? '当前为静态版。填写 config.js 中的 Worker 地址后，可登录发布。' : db.status === 'online' ? `Cloudflare 已连接 · ${db.storage} · 访客模式` : db.status === 'loading' ? '正在连接 Cloudflare…' : '暂时无法连接后台，请检查网络及 ALLOWED_ORIGIN。'}</p><div class="inline">${db.key ? trigger('logout', '退出管理', 'lock', 'soft') + trigger('export', '导出云端记录', 'download', 'soft') : API ? trigger('login', '站主登录', 'lock', 'cta') : ''}${API ? trigger('refresh', '重新加载', 'loop', 'soft') : ''}</div></div>
 <div class="surface panel"><h3>${ic('sun')}阅读外观</h3><p>手动选择主题，仅在这台设备生效。</p><div class="inline">${['night', 'day'].map((m, i) => trigger('theme', i ? '晨光' : '月夜', i ? 'sun' : 'moon', m === theme() ? 'cta' : 'soft', `data-id="${m}"`)).join('')}</div></div>
 <div class="surface panel"><h3>${ic('feather')}本机草稿</h3><p>草稿保存在本机浏览器，不会自动公开。可导入旧版日记。</p><div class="inline">${trigger('drafts', '查看草稿', 'diary', 'soft')}${trigger('import', '读取旧版', 'notes', 'soft')}${trigger('backup', '导出草稿', 'download', 'soft')}${trigger('old-files', '旧版附件', 'gallery', 'soft')}</div></div>
 <div class="surface panel"><h3>${ic('notes')}私密文本</h3><p>在浏览器内加密或解密，兼容旧版 AES-GCM 密文。不保存密码。</p>${trigger('vault', '打开工具', 'lock', 'soft')}</div></section>`
  );
}
const pages = {
  home,
  diary: () => finder('diary'),
  gallery: () => finder('gallery'),
  music: () => musicPage(),
  mood: moodPage,
  timeline: timePage,
  knowledge: () => atlas('knowledge'),
  map: () => atlas('map'),
  capsule: () => letters('capsule'),
  notes: () => letters('notes'),
  ai: echoPage,
  more: morePage,
  settings,
};
