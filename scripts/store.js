'use strict';
const $ = (q, root = document) => root.querySelector(q),
  $$ = (q, root = document) => [...root.querySelectorAll(q)];
const esc = (x) =>
  String(x ?? '').replace(
    /[&<>'"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c],
  );
const pad = (v) => String(v).padStart(2, '0'),
  today = () => {
    const d = new Date();
    return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  };
const uuid = () =>
  crypto.randomUUID?.() ||
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16)).join('-');
const art = (name) =>
  `assets/art/${['rain', 'dusk', 'window', 'drops', 'lake', 'song', 'portrait', 'alpine'].includes(name) ? name : 'alpine'}.webp`;
const API = (window.FULGOR_API || '').trim().replace(/\/+$/, '');
const spaces = {
  home: '首页',
  diary: '日记',
  gallery: '相册',
  mood: '心情',
  timeline: '时光轴',
  music: '音乐',
  knowledge: '思想星图',
  map: '记忆地图',
  notes: '便签',
  capsule: '时间胶囊',
  ai: '记忆回声',
  settings: '设置',
  profile: '个人资料',
  more: '更多',
};
const types = [
  'diary',
  'gallery',
  'mood',
  'timeline',
  'music',
  'knowledge',
  'map',
  'notes',
  'capsule',
  'ai',
];
const actions = {
  diary: '写日记',
  gallery: '上传照片',
  music: '上传音乐',
  mood: '记录心情',
  timeline: '添加时刻',
  knowledge: '添加节点',
  map: '标记地点',
  notes: '写便签',
  capsule: '寄一封信',
  ai: '收藏回声',
  profile: '修改资料',
};
const moods = { 平静: 'moon', 温柔: 'heart', 明亮: 'sun', 低落: 'rain', 专注: 'star', 想念: 'cloud' };
const visibleItems = (items) =>
  window.FULGOR_BUNDLED_AUDIO !== false
    ? items
    : items.filter((x) => x.type !== 'music' || !x.src?.startsWith('assets/audio/'));
// A record published on the previous site after the original archive was exported.
// Never write to D1 without an explicit click by the owner.
const legacyMood = FULGOR_SEED.find((x) => x.legacyOnly);
const legacyStamp = 'fulgor.mood.migrated.' + API;
const legacyMatch = (x) =>
  legacyMood &&
  x.type === 'mood' &&
  (x.id === legacyMood.id || (x.date === legacyMood.date && x.time === legacyMood.time));
function includeLegacy(items) {
  if (!legacyMood) return items;
  if (items.some(legacyMatch) || items.some((x) => x.id === legacyMoodTarget)) {
    try {
      saveStore(legacyStamp, true);
    } catch {}
    return items;
  }
  if (readStore(legacyStamp, false)) return items;
  return [...items, legacyMood];
}
const legacyMoodTarget = 'fc4474a6-99c5-44ba-9f32-37e574fccae1';
const db = {
  items: API ? [] : visibleItems([...FULGOR_SEED]),
  key: '',
  status: API ? 'loading' : 'static',
  ai: false,
  storage: '',
  busy: false,
};
const scope = 'fulgor.' + location.pathname.replace(/index\.html$/, '') + '.';
const byId = (id) => db.items.find((x) => x.id === id),
  list = (type) =>
    db.items
      .filter((x) => x.type === type)
      .sort(
        (a, b) =>
          (b.date || '').localeCompare(a.date || '') ||
          (b.time || '').localeCompare(a.time || '') ||
          (b.updated || 0) - (a.updated || 0),
      );
const profile = () =>
  byId('profile') || {
    title: '浮光',
    nickname: '阿光',
    content: '把日子过成可以被回看的光。',
    place: '甘肃 · 岷县',
    since: '2019-02-17',
  };
const url = (src) =>
  /^assets\/[\w-]+\/[\w.-]+$/.test(src)
    ? src
    : API && /^\/media\/[a-zA-Z0-9-]+\.[a-z0-9]{2,5}$/.test(src)
      ? API + src
      : '';
const safeNum = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Number(n) || 0));
const fileLimit = () => (db.storage === 'R2' ? 80 : 24);
function readStore(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k) ?? 'null') ?? d;
  } catch {
    return d;
  }
}
function saveStore(k, d) {
  try {
    localStorage.setItem(k, JSON.stringify(d));
  } catch {
    throw Error('本机空间不足或禁止存储。请先复制文本。');
  }
}
const drafts = () => readStore(scope + 'drafts', []);
function keepDraft(item) {
  saveStore(scope + 'drafts', [item, ...drafts().filter((x) => x.id !== item.id)]);
}
function forgetDraft(id) {
  saveStore(
    scope + 'drafts',
    drafts().filter((x) => x.id !== id),
  );
}
function importOld() {
  const a = readStore('fuguang.drafts', []);
  let n = 0;
  for (const d of a) {
    if (!d.title || byId(d.id) || drafts().some((x) => x.id === d.id || (d.id && x.legacyId === d.id)))
      continue;
    keepDraft({
      type: 'diary',
      id: uuid(),
      legacyId: d.id,
      title: d.title,
      content: d.content || '',
      mood: d.mood?.split(' ').pop() || '平静',
      date: d.date || today(),
      place: d.location || '',
      tags: d.tags || [],
    });
    n++;
  }
  return n;
}
function parseMd(text) {
  const m = text.replaceAll('\r', '').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { content: text };
  const props = Object.fromEntries(
    m[1].split('\n').map((x) => [x.split(':')[0], x.slice(x.indexOf(':') + 1).trim()]),
  );
  return {
    title: props.title || '',
    content: m[2].trim(),
    mood: props.mood?.split(' ').pop(),
    place: props.location,
    date: props.date || today(),
    tags: props.tags
      ?.replace(/[\[\]]/g, '')
      .split(/[,，]/)
      .map((x) => x.trim()),
  };
}
function download(name, text, mime = 'text/plain') {
  const u = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' })),
    a = document.createElement('a');
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 20000);
}
async function api(path, { method = 'GET', data, file, auth = false } = {}) {
  if (!API) throw Error('当前是静态版，请先在 config.js 连接 Cloudflare。');
  if (
    !/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(API) &&
    !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(API)
  )
    throw Error('后台地址格式不正确');
  const headers = {};
  if (auth) headers.Authorization = 'Bearer ' + db.key;
  if (data) headers['Content-Type'] = 'application/json';
  const ctrl = new AbortController(),
    timer = setTimeout(
      () => ctrl.abort(),
      file ? 180000 : path === '/echo' ? 60000 : path === '/library' ? 7500 : 18000,
    );
  let res, json;
  try {
    res = await fetch(API + path, {
      method,
      body: file || (data && JSON.stringify(data)),
      headers,
      credentials: 'omit',
      signal: ctrl.signal,
      cache: 'no-store',
      redirect: 'error',
    });
    json = await res.json();
  } catch (e) {
    throw Error(
      e.name === 'AbortError'
        ? '连接超时，请刷新核对保存结果。'
        : '无法连接云端，请检查网络、Worker 地址和允许来源。',
    );
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401 && auth) {
    db.key = '';
    renderNav();
  }
  if (!res.ok) throw Error(json.error || `请求失败 (${res.status})`);
  return json;
}
async function refresh() {
  if (!API) return;
  try {
    const r = await api('/library');
    if (!Array.isArray(r.items)) throw Error('不是浮光的接口');
    db.items = visibleItems(includeLegacy(r.items));
    db.ai = r.ai;
    db.storage = r.storage;
    db.status = 'online';
    try {
      saveStore(scope + 'snapshot:' + API, r.items);
    } catch {}
  } catch (e) {
    db.status = 'failed';
    const last = readStore(scope + 'snapshot:' + API, null);
    if (Array.isArray(last)) db.items = visibleItems(includeLegacy(last));
    else if (!db.items.length) {
      db.items = visibleItems([...FULGOR_SEED]);
      db.status = 'bundled';
    }
    throw e;
  }
}
async function migrateMood() {
  if (!db.key || !legacyMood || db.status !== 'online') throw Error('请先连接云端并登录。');
  const { legacyOnly, ...fields } = legacyMood;
  await publish({ ...fields, id: legacyMoodTarget, rev: 0 });
  db.items = db.items.filter((x) => !x.legacyOnly);
  try {
    saveStore(legacyStamp, true);
  } catch {}
  try {
    saveStore(scope + 'snapshot:' + API, db.items);
  } catch {}
}
async function login(secret) {
  const r = await api('/login', { method: 'POST', data: { secret } });
  db.key = r.token;
}
async function logout() {
  try {
    await api('/logout', { method: 'POST', auth: true });
  } finally {
    db.key = '';
  }
}
async function publish(item) {
  const r = await api('/items', { method: 'PUT', data: item, auth: true });
  db.items = [r.item, ...db.items.filter((x) => x.id !== r.item.id)];
  try {
    saveStore(scope + 'snapshot:' + API, db.items);
  } catch {}
  return r.item;
}
async function erase(item) {
  await api('/items', { method: 'DELETE', data: { id: item.id, rev: item.rev }, auth: true });
  db.items = db.items.filter((x) => x.id !== item.id);
  try {
    saveStore(scope + 'snapshot:' + API, db.items);
  } catch {}
}
async function sendFile(file) {
  if (!file?.size) throw Error('请选择非空文件');
  if (file.size > fileLimit() * 1048576) throw Error(`单个文件最多 ${fileLimit()} MB`);
  const ext = file.name.split('.').pop().toLowerCase();
  return (await api('/media?ext=' + encodeURIComponent(ext), { method: 'POST', file, auth: true })).src;
}
async function makeThumb(file) {
  const u = URL.createObjectURL(file),
    image = new Image();
  try {
    image.src = u;
    await image.decode();
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.84));
    if (!blob) throw Error();
    return new File([blob], blob.type === 'image/webp' ? 'preview.webp' : 'preview.png', {
      type: blob.type,
    });
  } catch {
    throw Error('无法读取图片，请改用 JPG 或 PNG。');
  } finally {
    URL.revokeObjectURL(u);
  }
}
