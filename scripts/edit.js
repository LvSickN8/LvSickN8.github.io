'use strict';
let editing = null;
function loginBox() {
  openSheet(
    `<p class="kicker">${ic('lock', 17)} OWNER ONLY</p><h2 id="dialog-title">站主登录</h2><p class="muted">使用在 Cloudflare 设置的管理密钥。无需 GitHub Token。</p><form id="login"><label>管理密钥<input type="password" name="secret" placeholder="ADMIN_SECRET" required autocomplete="current-password"></label><p class="error" role="alert"></p><button class="cta">登录</button></form>`,
  );
}
function draftsBox() {
  const rows = drafts();
  openSheet(
    `<p class="kicker">ON THIS DEVICE</p><h2 id="dialog-title">本机草稿</h2><p class="muted">仅保存在当前浏览器，清除网站数据后将丢失。登录站主账号后才能公开发布。</p><div class="inline">${trigger('write', '写日记', 'feather', 'cta', 'data-id="diary"')}<label class="soft">${ic('notes', 17)}导入手记 / 备份<input id="import-md" type="file" accept=".md,.txt,.json" hidden></label></div><div class="draft-list">${rows.map((x) => `<div><button data-do="draft" data-id="${esc(x.id)}"><strong>${esc(x.title || '未命名')}</strong><small>${esc(x.date)}</small></button>${iconBtn('discard', 'trash', '删除本机草稿', `data-id="${esc(x.id)}"`)}</div>`).join('') || empty('还没有草稿', 'notes')}</div>`,
  );
}
function editor(kind, x = {}, draft = false) {
  if (!db.key && kind !== 'diary') return API ? loginBox() : toast('请先配置 Cloudflare 后台。');
  const old = !!x.rev && !draft,
    diary = kind === 'diary';
  if (!Object.hasOwn(actions, kind)) return;
  editing = { ...x, type: kind, id: x.id || uuid(), rev: old ? x.rev : 0 };
  activeDraft = draft ? x.id : null;
  const input = (key, label, placeholder = '', type = 'text', required = false, init = '', attrs = '') =>
    `<label>${label}<input name="${key}" type="${type}" value="${esc(x[key] ?? init)}" placeholder="${placeholder}" ${required ? 'required' : ''} ${attrs || 'maxlength="160"'}></label>`;
  const select = (key, label, data, init = '') =>
    `<label>${label}<select name="${key}">${Object.entries(data)
      .map(
        ([v, n]) =>
          `<option value="${esc(v)}" ${(x[key] ?? init) === v ? 'selected' : ''}>${esc(n)}</option>`,
      )
      .join('')}</select></label>`;
  const area = (title, ph = '', req = false, rows = 5) =>
    `<label>${title}<textarea name="content" rows="${rows}" maxlength="32000" placeholder="${ph}" ${req ? 'required' : ''}>${esc(x.content)}</textarea></label>`;
  const pair = (x, y) => `<div class="pair">${x}${y}</div>`;
  const date = input('date', '日期', '', 'date', true, today()),
    place = input('place', '地点', '岷县'),
    title = input(
      'title',
      { gallery: '照片名', knowledge: '节点名', map: '地点名', music: '曲名', profile: '站点名' }[
        kind
      ] || '标题',
      '',
      'text',
      true,
    ),
    keywords = input('tags', kind === 'profile' ? '兴趣，用逗号分隔' : '标签，用逗号分隔', ''),
    mood = select(
      kind === 'mood' ? 'title' : 'mood',
      '心情',
      Object.fromEntries(Object.keys(moods).map((k) => [k, k])),
    );
  const num = (key, title, d = 50) => input(key, title, '', 'number', true, d, 'min="10" max="90"');
  const file = (photo) =>
    old
      ? ''
      : `<label>${photo ? '照片' : '音频'} · 最大 ${fileLimit()} MB<input type="file" accept="${photo ? '.png,.jpg,.jpeg,.webp,.gif' : '.mp3,.flac,.m4a,.aac,.ogg,.wav,.opus,.webm'}" name="file" required></label>`;
  let fields = {
    diary: () =>
      title +
      area('正文', '此刻，想记住什么？', true, 7) +
      pair(date, mood) +
      pair(place, keywords) +
      pair(
        select(
          'art',
          '封面',
          { rain: '雨街', dusk: '晚霞', window: '月色', drops: '雨窗', alpine: '雪山' },
          'alpine',
        ),
        input('music', '背景曲名', '可选'),
      ),
    gallery: () => file(true) + title + area('照片说明', '', false, 3) + pair(date, place),
    music: () => file(false) + title + input('artist', '歌手') + date,
    mood: () =>
      pair(mood, input('value', '心情数值（0–100）', '', 'number', true, 72, 'min="0" max="100"')) +
      pair(date, input('time', '时间', '', 'time', true, new Date().toTimeString().slice(0, 5))) +
      pair(input('weather', '天气'), place) +
      area('随记', '', false, 2),
    notes: () => title + date + area('便签'),
    timeline: () => title + pair(date, input('kind', '类型', '旅行 / 大事记')) + area('摘要'),
    knowledge: () =>
      title +
      area('想法', '', false, 3) +
      pair(num('x', '横向位置 %'), num('y', '纵向位置 %')) +
      `<label>关联节点</label><div class="chips links">${list('knowledge')
        .filter((y) => y.id !== x.id)
        .map(
          (y) =>
            `<label><input type="checkbox" name="links" value="${esc(y.id)}" ${(x.links || []).includes(y.id) ? 'checked' : ''}>${esc(y.title)}</label>`,
        )
        .join('')}</div>`,
    map: () => title + pair(num('left', '横向位置 %'), num('top', '纵向位置 %')) + area('关于这里'),
    capsule: () =>
      title +
      input('preview', '公开预览') +
      (x.sealed
        ? `<p class="muted">原正文已封存，开启之前仅可修改标题和预览。</p>`
        : input('unlock', '公开日期（北京时间）', '', 'date', true, today()) +
          area('信件正文', '到达日期后，所有访客都能看到。', true)),
    ai: () => title + date + area('回声', '', true),
    profile: () =>
      pair(title, input('nickname', '昵称', '', 'text', true)) +
      area('首页签名', '', true, 2) +
      pair(place, input('since', '起始日期', '', 'date', true)) +
      keywords,
  }[kind]();
  openSheet(
    `<p class="kicker">${ic(kind, 17)} ${old ? 'EDIT' : 'NEW ENTRY'}</p><h2 id="dialog-title">${old ? '编辑' + spaces[kind] : actions[kind]}</h2>
 ${!old && db.key ? `<div class="chips small">${types.map((k) => `<button type="button" data-do="switch-editor" data-id="${k}" class="chip ${k === kind ? 'on' : ''}">${spaces[k]}</button>`).join('')}</div>` : ''}
 <form id="editor">${fields}<p class="muted">${!db.key ? '访客可以在本机保存草稿，不会上传。' : kind === 'capsule' ? '标题和预览立即公开。时间胶囊不是保险箱，请勿存放敏感信息。' : '发布后将对所有访客可见。'}</p><p class="error" role="alert"></p><div class="submit-line">${diary && !old ? trigger('save-draft', '存入本机草稿', 'notes', 'soft') : ''}${db.key ? `<button class="cta" type="submit">${ic('check', 17)}${old ? '保存修改' : kind === 'capsule' ? '封存信件' : '公开发布'}</button>` : ''}</div></form>`,
    'editor',
  );
  const f = $('#editor');
  f.oninput = () => (f.dataset.dirty = '1');
  if (f.elements.file)
    f.elements.file.onchange = (e) => {
      const file = e.target.files[0];
      if (file && !f.elements.title.value)
        f.elements.title.value = file.name.replace(/\.[^.]+$/, '').slice(0, 150);
    };
}
function getValues(form) {
  const data = new FormData(form),
    item = { ...editing };
  for (const [k, v] of data) {
    if (k === 'file' || k === 'links') continue;
    item[k] = v.trim();
    if (['value', 'left', 'top', 'x', 'y'].includes(k)) item[k] = Number(v);
    if (k === 'tags')
      item[k] = v
        .split(/[,，、]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 24);
  }
  if (item.type === 'knowledge') item.links = data.getAll('links');
  return item;
}
function saveDraft() {
  const item = getValues($('#editor'));
  if (!item.content && !item.title) return toast('先写点什么吧。');
  keepDraft(item);
  closeSheet(true);
  toast('已保存到本机草稿。');
}
async function submitItem(f) {
  const item = getValues(f);
  if (!db.key) return saveDraft();
  if (!item.title) throw Error('请填写标题');
  const file = f.elements.file?.files[0];
  if (file) {
    const preview = item.type === 'gallery' ? await makeThumb(file) : null;
    item.src = await sendFile(file);
    if (preview) {
      item.thumb = await sendFile(preview);
      item.large = item.src;
    } else {
      item.format = file.name.split('.').pop().toUpperCase();
      const objectURL = URL.createObjectURL(file);
      try {
        const length = await new Promise((resolve) => {
          const probe = new Audio();
          probe.onloadedmetadata = () => resolve(probe.duration);
          probe.onerror = () => resolve(0);
          setTimeout(() => resolve(0), 3500);
          probe.src = objectURL;
        });
        item.duration = length ? duration(length) : '';
      } finally {
        URL.revokeObjectURL(objectURL);
      }
    }
  }
  const result = await publish(item);
  if (activeDraft)
    try {
      forgetDraft(activeDraft);
    } catch {}
  closeSheet(true);
  render();
  go(result.type === 'profile' ? 'home' : result.type);
  toast('已保存到 Cloudflare。');
}
function confirmDelete(id, local = false) {
  const x = local ? drafts().find((d) => d.id === id) : byId(id);
  if (!x) return;
  openSheet(
    `<p class="kicker">${ic('trash')} REMOVE</p><h2 id="dialog-title">确认删除？</h2><p class="intro">${local ? '仅删除本机草稿' : '从云端删除'}《${esc(x.title)}》。此操作无法撤销。</p><div class="inline">${trigger('close', '取消', '', 'soft')}${trigger(local ? 'drop' : 'remove', '确认删除', 'trash', 'cta delete', `data-id="${esc(id)}"`)}</div>`,
  );
}
function vault() {
  openSheet(
    `<h2 id="dialog-title">本地加密工具</h2><p class="muted">密文请另行保存，忘记密码无法恢复。</p><form id="vault"><label>明文或密文<textarea name="text" rows="5" required></textarea></label><label>密码<input name="pass" type="password" autocomplete="off" required></label><div class="inline"><button name="enc" class="cta">加密</button><button name="dec" class="soft">解密</button></div><p class="error"></p><label>结果<textarea name="result" rows="6" readonly></textarea></label></form>`,
  );
}
async function cryptText(f, en) {
  const enc = new TextEncoder(),
    dec = new TextDecoder(),
    b64 = (b) => btoa(Array.from(new Uint8Array(b), (v) => String.fromCharCode(v)).join('')),
    raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  if (!crypto.subtle) throw Error('请通过 HTTPS 或 localhost 使用此工具。');
  try {
    const p = en ? null : JSON.parse(f.elements.text.value);
    const salt = en ? crypto.getRandomValues(new Uint8Array(16)) : raw(p.salt),
      iv = en ? crypto.getRandomValues(new Uint8Array(12)) : raw(p.iv);
    const base = await crypto.subtle.importKey(
      'raw',
      enc.encode(f.elements.pass.value),
      'PBKDF2',
      false,
      ['deriveKey'],
    );
    const iterations = en || p?.v === 2 ? 600000 : 120000;
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );
    const config = { name: 'AES-GCM', iv };
    f.elements.result.value = en
      ? JSON.stringify({
          alg: 'AES-GCM-256',
          v: 2,
          salt: b64(salt),
          iv: b64(iv),
          data: b64(await crypto.subtle.encrypt(config, key, enc.encode(f.elements.text.value))),
        })
      : dec.decode(await crypto.subtle.decrypt(config, key, raw(p.data)));
  } catch {
    throw Error('处理失败，请检查密码和密文格式。');
  }
}
// Read only explicitly selected legacy local records. No GitHub credentials are used.
function legacyRows() {
  const read = (key, kind, test) => {
    const a = readStore(key, []);
    return Array.isArray(a) ? a.filter(test).map((x) => ({ ...x, legacyKind: kind })) : [];
  };
  return [
    ...read('fuguang.local.gallery', 'gallery', (x) => x.local && x.id),
    ...read('fuguang.tracks', 'music', (x) => x.local && x.id),
    ...read('fuguang.files', 'files', (x) => x.path),
  ];
}
function legacyBox() {
  const rows = legacyRows();
  openSheet(
    `<p class="kicker">THIS DEVICE</p><h2 id="dialog-title">旧版本机文件</h2><p class="muted">仅查看同一浏览器、同一域名保存的附件，不会自动上传。请先下载，再按需要发布。</p><div class="draft-list">${rows.map((x, i) => `<div><button data-do="legacy-download" data-id="${i}"><strong>${esc(x.title || x.name || x.fileName || '附件')}</strong><small>${spaces[x.legacyKind] || '文件'}　·　下载到本机</small></button>${ic('download')}</div>`).join('') || empty('未找到旧版本机文件。', 'download')}</div>`,
  );
}
async function getLegacy(i) {
  const x = legacyRows()[i];
  if (!x) return;
  const [dbName, store] = {
    gallery: ['fuguang-photos', 'photos'],
    music: ['fuguang-audio', 'tracks'],
    files: ['fuguang-attachments', 'files'],
  }[x.legacyKind];
  const blob = await new Promise((resolve, reject) => {
    let request = indexedDB.open(dbName);
    request.onupgradeneeded = () => request.transaction.abort();
    request.onerror = () => reject(Error('未找到文件库。'));
    request.onsuccess = () => {
      const conn = request.result;
      if (!conn.objectStoreNames.contains(store)) {
        conn.close();
        return resolve(null);
      }
      const tx = conn.transaction(store, 'readonly');
      const r = tx.objectStore(store).get(x.legacyKind === 'files' ? x.path : x.id);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(Error('读取失败。'));
      tx.oncomplete = () => conn.close();
    };
  });
  if (!(blob instanceof Blob)) throw Error('旧文件已不存在或被浏览器清理。');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = x.fileName || x.name || x.path?.split('/').pop() || x.title || 'file';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function restoreDrafts(file) {
  const a = JSON.parse(await file.text());
  if (!Array.isArray(a) || a.length > 1000) throw Error('请使用本机导出的草稿 JSON。');
  const existing = drafts();
  const rows = a
    .filter(
      (x) =>
        x &&
        x.type === 'diary' &&
        typeof x.title === 'string' &&
        typeof x.content === 'string' &&
        !existing.some((d) => d.id === x.id),
    )
    .map((x) => ({
      id: typeof x.id === 'string' && /^[a-zA-Z0-9-]{16,80}$/.test(x.id) ? x.id : uuid(),
      type: 'diary',
      title: x.title,
      content: x.content,
      place: String(x.place || ''),
      date: String(x.date || today()),
      mood: String(x.mood || '平静'),
      music: String(x.music || ''),
      tags: Array.isArray(x.tags) ? x.tags.map(String) : [],
      art: x.art,
    }));
  saveStore(scope + 'drafts', [...rows, ...existing]);
  draftsBox();
  toast('已导入 ' + rows.length + ' 篇草稿。');
}
