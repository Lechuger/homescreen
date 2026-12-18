/* Offline cache: after one visit, the game runs with no signal. Bump VERSION after edits. */
const VERSION = 'dino-v1';
const FILES = ['./', 'index.html', 'runner.js', 'runner.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'assets/default_100_percent/100-offline-sprite.png', 'assets/default_200_percent/200-offline-sprite.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => { e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
