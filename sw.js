// sw.js — 말하는 그림일기장 v1.1.0 서비스 워커
//
// 캐시 구조
//   1) APP_SHELL_CACHE  (drawing-diary-shell-v1.1.0)
//        index.html, styles.css, squiggles.js, app.js, manifest.json, 아이콘,
//        audio/*.mp3 32개, templates/catalog.json
//        → install 단계에서 미리 받아 오프라인에서도 모든 놀이와 소리가 열린다.
//   2) TEMPLATE_CACHE   (drawing-diary-templates-v1.1.0)
//        templates/img/*, templates/thumb/* (색칠공부 도안 100장 이미지)
//        → 처음부터 다 받지 않고, 사용자가 도안을 열어 볼 때마다(runtime) 캐시에 담아
//          한 번 본 도안은 오프라인에서도 다시 열린다. (첫 로딩 속도 유지)
// 정책
//   · install  — APP_SHELL 만 미리 캐시
//   · activate — 이전 버전 캐시 정리 + clients.claim
//   · fetch    — 페이지 이동은 네트워크 우선(실패 시 캐시된 index.html)
//                정적 파일은 캐시 우선 + 뒤에서 갱신(stale-while-revalidate)
// 상대 경로 './' 로 저장하므로 저장소가 어느 하위 주소에 올라가도 동작한다.

const CACHE_VERSION = 'v1.1.0';
const CACHE_NAME = `drawing-diary-shell-${CACHE_VERSION}`;
const TEMPLATE_CACHE = `drawing-diary-templates-${CACHE_VERSION}`;
const SCOPE_URL = new URL('./', self.location.href);

const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './squiggles.js',
  './app.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './templates/catalog.json',
  './audio/guide_01.mp3',
  './audio/guide_02.mp3',
  './audio/guide_03.mp3',
  './audio/guide_04.mp3',
  './audio/guide_05.mp3',
  './audio/guide_06.mp3',
  './audio/guide_07.mp3',
  './audio/guide_08.mp3',
  './audio/guide_09.mp3',
  './audio/guide_10.mp3',
  './audio/guide_11.mp3',
  './audio/guide_12.mp3',
  './audio/topic_01.mp3',
  './audio/topic_02.mp3',
  './audio/topic_03.mp3',
  './audio/topic_04.mp3',
  './audio/topic_05.mp3',
  './audio/topic_06.mp3',
  './audio/topic_07.mp3',
  './audio/topic_08.mp3',
  './audio/topic_09.mp3',
  './audio/topic_10.mp3',
  './audio/topic_11.mp3',
  './audio/topic_12.mp3',
  './audio/topic_13.mp3',
  './audio/topic_14.mp3',
  './audio/topic_15.mp3',
  './audio/topic_16.mp3',
  './audio/topic_17.mp3',
  './audio/topic_18.mp3',
  './audio/topic_19.mp3',
  './audio/topic_20.mp3'
];

// 이 앱 셸 목록에 있는 URL 만 셸 캐시에 쓴다
const SHELL_URLS = new Set(APP_SHELL.map((p) => new URL(p, self.location.href).href));
const isShellUrl = (u) => SHELL_URLS.has(u.origin + u.pathname);
// 도안 이미지(런타임 캐시 대상): scope 아래 templates/ 중 catalog.json 을 제외한 파일
const isTemplateUrl = (u) => {
  const base = SCOPE_URL.pathname + 'templates/';
  return u.pathname.indexOf(base) === 0 && u.pathname.indexOf('catalog.json') === -1;
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== TEMPLATE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  // 1) 다른 출처·이 앱 범위 밖은 서비스 워커가 관여하지 않는다
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE_URL.pathname) !== 0) return;

  // 2) 페이지 이동(navigation): 네트워크 우선, 오프라인이면 캐시된 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((cached) => cached || caches.match('./')))
    );
    return;
  }

  // 3) 정적 파일: 캐시 우선 + 백그라운드 갱신
  //    · APP_SHELL URL  → CACHE_NAME 에 저장
  //    · templates/ 이미지 → TEMPLATE_CACHE 에 저장 (런타임 캐시)
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            if (isShellUrl(url)) {
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            } else if (isTemplateUrl(url)) {
              caches.open(TEMPLATE_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
            }
          }
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    })
  );
});
