// オフラインでもアプリ本体を開けるようにする。天気など外部の通信はキャッシュしない。
const CACHE = 'garden-note-v1';
const FILES = ['./', './index.html', './manifest.json', './nouyaku.json', './icon-192.png', './icon-512.png',
  // 立体の菜園の部品
  ...['three.min','kit','fruit','herb','leafy','root','sample','vine','garden3d'].map(f => `./garden3d/${f}.js`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// 自分のファイルは「まずネット、だめならキャッシュ」。更新がすぐ反映され、圏外でも開ける。
// 公開ページはブラウザに10分ほど覚えられるので、毎回「新しくなっていないか」を確かめに行く（no-cache）
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
