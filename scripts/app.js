'use strict';
let noticeTimer,
  recallIndex = 0,
  focusBefore = null;
function toast(txt) {
  clearTimeout(noticeTimer);
  if (sheet.open) {
    $('#toast').classList.remove('show');
    let el = $('.notice', sheet);
    if (!el) {
      el = document.createElement('p');
      el.className = 'notice';
      el.setAttribute('role', 'status');
      sheet.append(el);
    }
    el.textContent = txt;
    noticeTimer = setTimeout(() => el.remove(), 4200);
    return;
  }
  $('#toast').textContent = txt;
  $('#toast').classList.add('show');
  noticeTimer = setTimeout(() => $('#toast').classList.remove('show'), 3700);
}
const handle = (e) => {
  console.error(e);
  toast(e.message || '操作失败，请重试。');
};
function applyTheme(next) {
  document.documentElement.dataset.theme = next;
  document.querySelector('meta[name="theme-color"]').content = next === 'day' ? '#f8f5ef' : '#0a1226';
  try {
    localStorage.setItem('fulgor.theme', next);
  } catch {}
  renderNav();
  if (route === 'settings') render();
}
function renderNav() {
  const primary = ['home', 'diary', 'gallery', 'mood', 'timeline', 'music'],
    mobile = ['home', 'diary', 'gallery', 'timeline', 'more'];
  const nav = (k, small = false) =>
    `<a href="#${k}" class="nav-link" ${route === k || (k === 'more' && !(small ? mobile : primary).includes(route)) ? 'aria-current="page"' : ''}>${small ? ic(k === 'more' ? 'grid' : k, 21) : ''}${spaces[k]}${!small && k === 'more' ? ic('down', 13) : ''}</a>`;
  $('#header').innerHTML =
    `<a class="logo" href="#home" aria-label="浮光首页"><img src="assets/mark.svg" alt=""><strong>${esc(profile().title.slice(0, 6))}</strong><span>FULGOR</span></a><nav class="wide-nav" aria-label="主导航">${primary.map((k) => nav(k)).join('')}<div class="extra">${nav('more')}<div class="flyout surface">${['knowledge', 'map', 'notes', 'capsule', 'ai', 'settings'].map((k) => `<a href="#${k}">${ic(k, 17)}${spaces[k]}</a>`).join('')}</div></div></nav>
 <div class="head-actions">${iconBtn('search', 'search', '搜索全部内容')}${iconBtn('theme', theme() === 'day' ? 'moon' : 'sun', theme() === 'day' ? '切换到月夜' : '切换到晨光')}<a href="#settings" class="avatar ${db.key ? 'owner' : ''}" title="个人设置" aria-label="个人设置"><img src="${art('portrait')}" alt=""></a></div>`;
  $('#mobile').innerHTML = mobile.map((k) => nav(k, true)).join('');
  $('#footer').innerHTML =
    `<span><img src="assets/mark.svg" alt="">浮光 <em>Fulgor</em></span><small>${esc(profile().content)}</small><a href="#settings">${ic('settings', 15)}${db.key ? '站主管理' : '设置'}</a>`;
}
function render() {
  document.title = (route === 'home' ? '' : spaces[route] + ' · ') + profile().title + ' · Fulgor';
  document.body.dataset.room = route;
  renderNav();
  const warning =
    ['failed', 'bundled'].includes(db.status) && route === 'settings'
      ? `<div class="warn wrap">${db.status === 'bundled' ? '云端连接失败，当前为内置公开版。' : '暂时无法连接云端，正在浏览上次的公开记录。'}${trigger('refresh', '重试', 'loop')}</div>`
      : '';
  if (db.status === 'loading')
    $main.innerHTML = `<div class="wrap pending">${ic('star', 32)}<p>正在翻开手记…</p></div>`;
  else
    $main.innerHTML =
      warning +
      (route === 'home'
        ? home()
        : `<div class="wrap room" id="content" tabindex="-1">${pages[route]()}</div>`);
  syncPlayer();
}
function go(k) {
  if (location.hash === '#' + k) {
    navigate();
  } else location.hash = k;
}
function navigate() {
  if (sheet.open) closeSheet(true);
  let hash = location.hash.slice(1);
  if (hash === 'content') {
    document.getElementById('content')?.focus();
    return;
  }
  const writing = hash.startsWith('publish-');
  if (writing) hash = hash.slice(8);
  route = Object.hasOwn(pages, hash) ? hash : 'home';
  filter = keyword = '';
  render();
  scrollTo(0, 0);
  if (writing) editor(types.includes(route) ? route : 'notes');
}
function openSheet(html, variant = '') {
  if (!sheet.open) focusBefore = document.activeElement;
  focusId = ['reader', 'item', 'lightbox'].includes(variant) ? focusId : '';
  sheet.className = variant;
  sheet.innerHTML = iconBtn('close', 'close', '关闭', '', 'sheet-close') + html;
  if (!sheet.open) sheet.showModal();
  document.documentElement.classList.add('modal');
  sheet.scrollTop = 0;
  sheet.querySelector('input[autofocus]')?.focus();
}
function closeSheet(force = false) {
  if (
    !force &&
    (db.busy || ($('#editor')?.dataset.dirty && !confirm('离开将丢失尚未保存的修改。确认离开吗？')))
  )
    return;
  sheet.close();
  sheet.replaceChildren();
  focusId = '';
  document.documentElement.classList.remove('modal');
  if (focusBefore?.isConnected) focusBefore.focus({ preventScroll: true });
}
function stepDetail(n) {
  const x = byId(focusId);
  if (!x) return;
  const a =
    ['gallery', 'diary'].includes(route) && route === x.type && filtered(x.type).includes(x)
      ? filtered(x.type)
      : list(x.type);
  showItem(a[(a.indexOf(x) + n + a.length) % a.length].id);
}
function searchBox() {
  openSheet(
    `<h2 id="dialog-title">搜索浮光</h2><label class="search-field">${ic('search')}<input id="search-all" type="search" placeholder="日记、照片、地点、歌手…" autofocus aria-label="搜索内容"></label><div id="hits"></div>`,
    'search-sheet',
  );
  searchAll('');
}
function searchAll(s) {
  const a = db.items.filter(
    (x) => x.type !== 'profile' && searchText(x).includes(s.trim().toLowerCase()),
  );
  $('#hits').innerHTML =
    `<p class="kicker">${a.length} 条记录</p>` +
    (a.length ? genericList(a) : empty('没有找到，换个词试试。', 'search'));
}
async function reload() {
  const activeInput = document.activeElement?.id === 'inline-find';
  try {
    await refresh();
  } finally {
    if (activeInput || document.activeElement?.id === 'inline-find') {
      const input = $('#inline-find');
      const pos = input?.selectionStart;
      render();
      const next = $('#inline-find');
      if (next) {
        next.focus({ preventScroll: true });
        if (pos !== undefined) next.setSelectionRange(pos, pos);
      }
    } else render();
  }
}
async function run(action, id, btn) {
  switch (action) {
    case 'close':
      closeSheet();
      break;
    case 'search':
      searchBox();
      break;
    case 'theme':
      applyTheme(id || (theme() === 'day' ? 'night' : 'day'));
      break;
    case 'random': {
      const a = list('diary');
      showItem(a[Math.floor(Math.random() * a.length)].id);
      break;
    }
    case 'write':
      editor(id);
      break;
    case 'edit':
      editor(byId(id).type, byId(id));
      break;
    case 'switch-editor':
      if (!$('#editor').dataset.dirty || confirm('切换类型将放弃正在编辑的内容，继续吗？')) editor(id);
      break;
    case 'before':
    case 'after':
      stepDetail(action === 'before' ? -1 : 1);
      break;
    case 'migrate-mood':
      await migrateMood();
      closeSheet(true);
      render();
      toast('已将旧站心情保存到云端。');
      break;
    case 'save-md': {
      const d = byId(focusId);
      download(
        `${d.date}-${d.title}.md`,
        `---\ntitle: ${d.title}\ndate: ${d.date}\nmood: ${d.mood || ''}\nlocation: ${d.place || ''}\ntags: [${(d.tags || []).join(', ')}]\n---\n\n${d.content}`,
      );
      break;
    }
    case 'save-draft':
      saveDraft();
      break;
    case 'delete':
    case 'discard':
      confirmDelete(id, action === 'discard');
      break;
    case 'drop':
      forgetDraft(id);
      draftsBox();
      break;
    case 'remove':
      await erase(byId(id));
      closeSheet(true);
      render();
      toast('已删除。');
      break;
    case 'drafts':
      draftsBox();
      break;
    case 'draft':
      editor(
        'diary',
        drafts().find((x) => x.id === id),
        true,
      );
      break;
    case 'old-files':
      legacyBox();
      break;
    case 'legacy-download':
      await getLegacy(id);
      break;
    case 'backup':
      download(
        '浮光-本机草稿-' + today() + '.json',
        JSON.stringify(drafts(), null, 2),
        'application/json',
      );
      break;
    case 'export': {
      const a = await api('/backup', { auth: true });
      download(
        '浮光-云端记录-含封存正文-' + today() + '.json',
        JSON.stringify(a, null, 2),
        'application/json',
      );
      toast('含封存正文，请私下保管。媒体文件另行备份。');
      break;
    }
    case 'import':
      toast(`已从原版导入 ${importOld()} 篇本机日记。`);
      draftsBox();
      break;
    case 'vault':
      vault();
      break;
    case 'login':
      loginBox();
      break;
    case 'logout':
      try {
        await logout();
      } finally {
        render();
      }
      break;
    case 'refresh':
      await reload();
      toast('云端记录已更新。');
      break;
    case 'play':
      toggleSong();
      break;
    case 'track':
      toggleSong(id);
      break;
    case 'playlist':
      playlist();
      break;
    case 'queue':
      go('music');
      break;
    case 'next':
    case 'prev':
      skip(action === 'next' ? 1 : -1);
      break;
    case 'mode':
      queueMode = queueMode === 'loop' ? 'shuffle' : 'loop';
      syncPlayer();
      toast(queueMode === 'loop' ? '列表循环' : '随机播放');
      break;
    case 'hide':
      manualHide = true;
      syncPlayer();
      break;
    case 'recall':
      $('#echo-output').textContent = recall(++recallIndex);
      break;
    case 'ai': {
      const result = await api('/echo', { method: 'POST', auth: true });
      if ($('#echo-output')) $('#echo-output').textContent = result.text;
      break;
    }
    case 'remember':
      editor('ai', { content: $('#echo-output').textContent });
      break;
  }
}
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,a');
  if (!t) return;
  if (t.tagName === 'A') {
    if (t.hash === '#content') {
      e.preventDefault();
      $('#content')?.focus();
      return;
    }
    if (t.hash && location.hash === t.hash) {
      e.preventDefault();
      navigate();
    }
    return;
  }
  if (t.dataset.filter !== undefined) {
    filter = t.dataset.filter;
    const offset = t.closest('.chips').scrollLeft;
    render();
    $('.chips').scrollLeft = offset;
    return;
  }
  if (t.dataset.open) {
    showItem(t.dataset.open);
    return;
  }
  if (t.dataset.do) {
    try {
      t.disabled = true;
      await run(t.dataset.do, t.dataset.id, t);
    } catch (err) {
      handle(err);
    } finally {
      t.disabled = false;
    }
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search-all') searchAll(e.target.value);
  if (e.target.id === 'inline-find') {
    keyword = e.target.value;
    $('#matches').innerHTML = results(route);
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'import-md') {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5000000) return toast('文件过大。');
    try {
      if (file.name.toLowerCase().endsWith('.json')) return await restoreDrafts(file);
      editor('diary', parseMd(await file.text()));
    } catch (err) {
      handle(err);
    }
  }
});
sheet.addEventListener('click', (e) => {
  if (e.target !== sheet) return;
  const b = sheet.getBoundingClientRect();
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    closeSheet();
});
sheet.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeSheet();
});
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (db.busy) return;
  const f = e.target;
  db.busy = true;
  const btn = e.submitter || $('button[type=submit]', f);
  const error = $('.error', f);
  error.textContent = '';
  const text = btn?.innerHTML;
  if (btn) {
    btn.disabled = true;
    btn.textContent = '处理中…';
  }
  try {
    if (f.id === 'login') {
      await login(f.elements.secret.value);
      closeSheet(true);
      await reload();
      toast('已进入站主管理。');
    }
    if (f.id === 'editor') await submitItem(f);
    if (f.id === 'vault') await cryptText(f, e.submitter?.name === 'enc');
  } catch (er) {
    if (error.isConnected) error.textContent = er.message;
    else handle(er);
  } finally {
    db.busy = false;
    if (btn) {
      btn.innerHTML = text;
      btn.disabled = false;
    }
  }
});
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea,select')) return;
  if (e.key === '/' && !sheet.open) {
    e.preventDefault();
    searchBox();
  }
  if (!sheet.open || !focusId) return;
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    stepDetail(e.key === 'ArrowLeft' ? -1 : 1);
  }
});
let swStart;
sheet.addEventListener(
  'touchstart',
  (e) => {
    swStart = e.touches.length === 1 && e.target.closest('.image-full') ? e.touches[0] : null;
  },
  { passive: true },
);
sheet.addEventListener(
  'touchend',
  (e) => {
    if (!swStart) return;
    const dx = e.changedTouches[0].clientX - swStart.clientX,
      dy = e.changedTouches[0].clientY - swStart.clientY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.6) stepDetail(dx > 0 ? -1 : 1);
    swStart = null;
  },
  { passive: true },
);
window.addEventListener('hashchange', navigate);
$('#twinkle').innerHTML = [
  [11, 32],
  [29, 16],
  [40, 29],
  [48, 44],
  [56, 23],
  [67, 13],
  [78, 40],
  [86, 26],
  [91, 56],
]
  .map(([x, y], i) => `<b style="left:${x}%;top:${y}%;animation-delay:${-i * 1.47}s"></b>`)
  .join('');
applyTheme(theme());
navigate();
if (API) reload().catch(() => {});
if ('serviceWorker' in navigator && ['http:', 'https:'].includes(location.protocol))
  navigator.serviceWorker.register('./service-worker.js').catch(() => console.info('离线服务不可用。'));
