'use strict';
const audio = $('#sound');
let current = '',
  started = false,
  manualHide = false;
const song = () => list('music').find((x) => x.id === current) || list('music')[0];
const albumArt = (t) =>
  t?.src?.endsWith('longing.flac')
    ? art('dusk')
    : t?.src?.endsWith('wish.mp3')
      ? art('song')
      : art('alpine');
const duration = (t) =>
  isFinite(t) && t >= 0 ? `${Math.floor(t / 60)}:${pad(Math.floor(t % 60))}` : '0:00';
function playerBox() {
  const s = song();
  if (!s) return empty('歌单还是空的', 'music');
  const playing = !audio.paused;
  return `<div class="player surface" style="--album:url(${esc(new URL(albumArt(s), document.baseURI).href)})"><div class="player-meta"><button type="button" data-do="playlist" class="disc ${playing ? 'spinning' : ''}" aria-label="打开歌单"><span></span></button><div class="song-id"><strong>${esc(s.title)}</strong><small>${esc(s.artist || '未知歌手')}</small></div>${iconBtn('playlist', 'list', '打开歌单')}</div>
 <div class="progress"><input aria-label="播放进度" type="range" value="0" min="0" max="1000" class="seek"><span data-elapsed>0:00</span><span data-total>${esc(s.duration || '0:00')}</span></div><div class="controls">${iconBtn('mode', queueMode, queueMode === 'loop' ? '列表循环' : '随机播放')}${iconBtn('prev', 'prev', '上一首')}${iconBtn('play', playing ? 'pause' : 'play', playing ? '暂停' : '播放', '', 'primary-play')}${iconBtn('next', 'next', '下一首')}${iconBtn('queue', 'headset', '全部歌曲')}</div></div>`;
}
function songRows() {
  return list('music')
    .map(
      (x, i) =>
        `<div class="song-row ${x.id === song()?.id ? 'chosen' : ''}"><button type="button" data-do="track" data-id="${esc(x.id)}"><span>${x.id === song()?.id ? ic(audio.paused ? 'music' : 'wave', 19) : pad(i + 1)}</span><img alt="" src="${albumArt(x)}"><span><strong>${esc(x.title)}</strong><small>${esc(x.artist || '未知歌手')} · ${esc(x.format || '音频')}</small></span><small>${esc(x.duration)}</small>${ic(x.id === song()?.id && !audio.paused ? 'pause' : 'play', 15)}</button>${db.key ? iconBtn('edit', 'edit', '编辑歌曲', `data-id="${esc(x.id)}"`) + iconBtn('delete', 'trash', '删除歌曲', `data-id="${esc(x.id)}"`) : ''}</div>`,
    )
    .join('');
}
function musicPage() {
  return (
    roomTitle('music', 'Music room') +
    `<div class="music-layout"><section data-player="room">${playerBox()}</section><section class="surface all-songs"><div class="song-head">播放列表</div><div data-queue>${songRows()}</div></section></div>`
  );
}
function syncPlayer() {
  if (current && !byId(current)) {
    current = '';
    started = false;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  $$('[data-player]').forEach((el) => (el.innerHTML = playerBox()));
  $$('[data-queue]').forEach((el) => (el.innerHTML = songRows()));
  const s = song();
  $('#mini').innerHTML =
    s && started && !manualHide && !['home', 'music'].includes(route)
      ? `<div class="floating surface"><button data-do="playlist"><img src="${albumArt(s)}" alt=""><span>${esc(s.title)}</span></button>${iconBtn('play', audio.paused ? 'play' : 'pause', audio.paused ? '播放' : '暂停')}${iconBtn('next', 'next', '下一首')}${iconBtn('hide', 'close', '收起播放器')}</div>`
      : '';
  progress();
}
function progress() {
  const v = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  $$('.seek').forEach((el) => {
    if (el !== document.activeElement || !el.matches(':active')) el.value = Math.round(v * 10);
    el.style.setProperty('--pos', v + '%');
  });
  $$('[data-elapsed]').forEach((el) => (el.textContent = duration(audio.currentTime)));
  if (Number.isFinite(audio.duration))
    $$('[data-total]').forEach((el) => (el.textContent = duration(audio.duration)));
}
async function playSong(id) {
  const s = list('music').find((x) => x.id === id);
  if (!s) return;
  if (current !== id) {
    current = id;
    audio.src = url(s.src);
  }
  started = true;
  manualHide = false;
  try {
    await audio.play();
  } catch (e) {
    if (e.name !== 'AbortError') toast('未能播放，请检查网络或浏览器是否支持该格式。');
  }
  syncPlayer();
}
function toggleSong(id = song()?.id) {
  if (!audio.paused && id === current) audio.pause();
  else playSong(id);
}
function skip(step) {
  const a = list('music');
  if (!a.length) return;
  const i = a.indexOf(song());
  if (queueMode === 'shuffle' && a.length > 1) step = 1 + Math.floor(Math.random() * (a.length - 1));
  playSong(a[(i + step + a.length) % a.length].id);
}
function playlist() {
  openSheet(
    `<h2 id="dialog-title">播放列表</h2><div data-queue>${songRows() || empty('歌单还是空的', 'music')}</div><a href="#music" class="soft">音乐室 ${ic('arrow', 16)}</a>`,
    'queue',
  );
}
audio.addEventListener('ended', () => skip(1));
['play', 'pause'].forEach((e) => audio.addEventListener(e, syncPlayer));
['timeupdate', 'loadedmetadata'].forEach((e) => audio.addEventListener(e, progress));
document.addEventListener('input', (e) => {
  if (e.target.matches('.seek') && audio.duration) {
    audio.currentTime = (audio.duration * e.target.value) / 1000;
    progress();
  }
});
