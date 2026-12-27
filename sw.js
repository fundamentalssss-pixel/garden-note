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
// 電波が弱くて3秒たっても届かない時も、覚えてあるもので開く（届いた新しいものは、次に開いた時に使う）
// 公開ページはブラウザに10分ほど覚えられるので、毎回「新しくなっていないか」を確かめに行く（no-cache）
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin) return;
  // 覚えるのは正しく届いたものだけ（サーバーのエラー画面は覚えない）
  const net = fetch(q, { cache: 'no-cache' }).then(async r => { if (r.ok) { const copy = r.clone(); await caches.open(CACHE).then(c => c.put(q, copy)).catch(() => {}); } return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const hit = await caches.match(q) || (q.mode === 'navigate' && await caches.match('./index.html'));
    if (!hit) return net;
    return Promise.race([net.then(r => r.ok ? r : hit, () => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]);
  })());
});
