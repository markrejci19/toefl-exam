const CACHE_NAME = 'linguaspark-toefl-v1';
const APP_ROOT = new URL('./', self.location.href);
const APP_FILES = [
  APP_ROOT.href,
  new URL('exam_vocabulary_examples.js', APP_ROOT).href,
  new URL('manifest.webmanifest', APP_ROOT).href,
  new URL('icon.svg', APP_ROOT).href
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('linguaspark-toefl-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isAppFile = url.origin === self.location.origin;
  const isExternalAsset = ['script', 'style', 'font'].includes(request.destination);
  if (!isAppFile && !isExternalAsset) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);

    if (cached && !isAppFile) return cached;

    try {
      const response = await fetch(request);
      if (response.ok || response.type === 'opaque') {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      console.warn('LinguaSpark offline cache fallback:', error);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const offlinePage = await caches.match(APP_ROOT.href);
        if (offlinePage) return offlinePage;
      }
      return new Response('Bạn đang ngoại tuyến và tài nguyên này chưa được lưu trên thiết bị.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
