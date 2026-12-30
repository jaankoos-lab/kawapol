/* Praca bez internetu: pliki z pamięci, a nowa wersja pobiera się w tle i działa od następnego otwarcia. */
const V = 'kawapol-039146c87ca0';
const FILES = ["./", "app.js", "corben-latin-400-normal.woff2", "corben-latin-ext-400-normal.woff2", "data.js", "data2.js", "data3.js", "extra.js", "figtree-latin-ext-wght-normal.woff2", "figtree-latin-wght-normal.woff2", "ikona-180.png", "ikona-192.png", "ikona-512.png", "ikona-maska-512.png", "manifest.webmanifest", "more.js", "net.js", "plus.js", "scenes.js", "style.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('kawapol-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.respondWith(caches.match('./', {ignoreSearch:true}).then(r => r || fetch(e.request)));
  else e.respondWith(caches.match(e.request, {ignoreSearch:true}).then(r => r || fetch(e.request)));
});
