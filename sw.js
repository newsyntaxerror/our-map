/* 우리끼리 서비스 워커 — 앱 껍데기만 캐시해서 홈 화면 앱처럼 빠르게 뜨게 합니다.
   지도 벡터 타일(OpenFreeMap)·글꼴·Supabase 요청은 캐시하지 않고 그대로 네트워크로 보냅니다. */
const CACHE = 'urikkiri-v26a';
const SHELL = [
  './',
  './index.html',
  './styles.css?v=26a',
  './app.js?v=26a',
  './config.js?v=26a',
  './manifest.json',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/leaflet.js',
  './vendor/maplibre/maplibre-gl.css',
  './vendor/maplibre/maplibre-gl.js',
  './vendor/maplibre-gl-leaflet/leaflet-maplibre-gl.js',
  './styles/positron.json',
  './styles/liberty.json',
  './styles/bright.json',
  './styles/dark.json',
  './subway-lines.geojson?v=26a',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;   // 지도 타일·서버 API는 건드리지 않음

  // 화면(HTML)·설정 파일·코드(js/css): 네트워크 우선, 실패하면 캐시
  //  · v24: 브라우저 HTTP 캐시(max-age 10분)에 옛 스크립트가 남아 "두 번 열어야 바뀌는" 문제를 없앱니다.
  //    cache: 'no-store' 로 받아 항상 최신 코드를 쓰고, 오프라인일 때만 캐시로 대신합니다.
  const isCode = req.mode === 'navigate'
    || /\.(?:js|css|html|json|webmanifest)$/i.test(url.pathname)
    || url.pathname.endsWith('/');

  if (isCode) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // 그 밖의 정적 파일(이미지·폰트·벤더): 캐시 먼저 주고, 뒤에서 조용히 새 버전으로 갱신
  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
