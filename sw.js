'use strict';

// Le générateur remplace ces deux valeurs à chaque assemblage.
const files = {
  "./index.html": "sha256-lwPZA0ykV2V8OKLrzFooTzYzdX8SMd9ZLPktOKHRVyA=",
  "./manifest.webmanifest": "sha256-TO8N3jFnaTGS+XZPQo7ppuQzdPN56wBUDbDHVe4NU/o=",
  "./icon-192.png": "sha256-A8amq9kuJwhKguDIY7pTpSPo5It0ER55NPbvB3eVZSE=",
  "./icon-512.png": "sha256-uFn2bKwa0AP98J0XGCtpUOWR4q2myzS2/T/a1UQZjjU=",
  "./icon-maskable.png": "sha256-dr+hGJsgue/HADEEXXLjQjM5IV0yVRTYb5hN3wof75M="
};
const version = 'e64ee96e8c2211ba081f';
const scope = self.registration.scope;
const prefix = 'famiglia-offline:' + scope + '|';
const bucket = prefix + version;
const assets = new Map(Object.entries(files).map(([file, hash]) => [new URL(file, scope).href, hash]));
const home = new URL('./index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(bucket);
    // Seules des ressources statiques vérifiées, sans cookies ni redirections.
    const requests = Array.from(assets, ([url, integrity]) => new Request(url, {
      integrity, credentials:'omit', mode:'same-origin', redirect:'error', cache:'reload'
    }));
    await cache.addAll(requests);
    // La page autonome reste ouverte telle quelle jusqu'au prochain chargement.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== bucket);
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('authorization') || req.headers.has('range')) return;
  // Les écrans du jeu sont des fragments du même document (#map, #ranks…).
  const url = req.url.split('#', 1)[0];
  const key = url === scope ? home : url;
  if (!assets.has(key) || (key === home && req.mode !== 'navigate')) return;
  event.respondWith((async () => {
    const cached = await caches.match(key, {cacheName:bucket});
    return cached || fetch(req);
  })());
});
