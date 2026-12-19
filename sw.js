const CACHE_NAME = 'kids-tasks-v1.1';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './README.md',
  './css/tokens.css',
  './css/styles.css',
  './js/version.js',
  './js/firebase-config.js',
  './js/sample-data.js',
  './js/db.js',
  './js/fireworks.js',
  './js/guide.js',
  './js/admin.js',
  './js/app.js',
  './assets/icons/icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/tasks/pick-up-toys.jpg',
  './assets/tasks/go-potty.jpg',
  './assets/tasks/put-on-pajamas.jpg',
  './assets/tasks/take-medicine.jpg',
  './assets/tasks/floss-teeth.jpg',
  './assets/tasks/brush-teeth.jpg',
  './assets/tasks/nose-spray.jpg',
  './assets/tasks/tongue-workout.jpg',
  './assets/tasks/pick-a-book.jpg',
  './assets/tasks/sweep.jpg',
  './assets/tasks/mop.jpg',
  './assets/tasks/wipe-baseboards.jpg',
  './assets/tasks/fold-clothes.jpg',
  './assets/tasks/dishes.jpg',
  './assets/tasks/pick-up-bedroom.jpg',
  './assets/tasks/pick-up-living-room.jpg',
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        APP_SHELL.map(function (url) {
          return fetch(new Request(url, { cache: 'no-cache' }))
            .then(function (res) {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(new Request(event.request, { cache: 'no-cache' }))
      .then(function (networkRes) {
        if (networkRes && networkRes.ok) {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return networkRes;
      })
      .catch(function () {
        return caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
  );
});
