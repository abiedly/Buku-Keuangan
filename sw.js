// Buku Keuangan — service worker: simpan tampilan agar cepat dibuka.
// Setiap rilis: naikkan VERSION (samakan dengan APP_VERSION di index.html).
const VERSION = '14';
const CACHE = 'bk-v' + VERSION;
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon.svg', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  // ambil langsung dari server (lewati cache HTTP) supaya isi cache baru benar-benar versi terbaru
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); });

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const host = new URL(r.url).hostname;
  if (host.endsWith('script.google.com') || host.endsWith('googleusercontent.com')) return; // data selalu dari jaringan
  if (r.mode === 'navigate') { // halaman: selalu versi terbaru dari server (tanpa cache HTTP), cadangan dari cache bila offline
    e.respondWith(fetch(r, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match('./index.html').then((h) => h || caches.match('./'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(r).then((hit) => {
    const net = fetch(r).then((res) => { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
