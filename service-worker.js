const ROOT = self.registration.scope,
  PREFIX = 'fulgor-2:' + ROOT + ':',
  CACHE = PREFIX + '2';
const SHELL = [
  './',
  './index.html',
  './config.js',
  './manifest.json',
  './assets/mark.svg',
  './assets/art/portrait.webp',
  './assets/art/song.webp',
  './assets/art/grain.webp',
  ...['base', 'journal', 'rooms', 'phone'].map((f) => './styles/' + f + '.css'),
  ...['store', 'seed', 'pages', 'app', 'audio', 'edit', 'icons'].map((f) => './scripts/' + f + '.js'),
  ...['song', 'song-bold', 'ink', 'script'].map((f) => './assets/type/' + f + '.woff2'),
];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => (k.startsWith(PREFIX) && k !== CACHE) || k === 'fuguang-liquid-glass-v20')
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (
    !r.url.startsWith(ROOT) ||
    r.method !== 'GET' ||
    r.headers.has('range') ||
    r.url.includes('/assets/audio/') ||
    r.url.endsWith('.jpg')
  )
    return;
  const path = r.url.slice(ROOT.length);
  if (!/^(?:assets\/|styles\/|scripts\/|(?:config.js|index.html|manifest.json)?(?:\?.*)?$)/.test(path))
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(CACHE);
      try {
        const response = await fetch(r);
        if (response.ok && response.status === 200 && !response.redirected)
          await c.put(r, response.clone()).catch(() => {});
        return response;
      } catch {
        return (
          (await c.match(r)) ||
          (r.mode === 'navigate' && (await c.match('./index.html'))) ||
          Response.error()
        );
      }
    })(),
  );
});
