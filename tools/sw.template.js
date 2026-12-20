// Pyroplan 27: hält die App ohne Netz verfügbar.
// Diese Datei wird von tools/build_sw.py erzeugt. Nicht von Hand ändern.
const VERSION = '__VERSION__';
const CACHE = 'pp27-' + VERSION, MEDIA = 'pp27-media-__MEDIA__';
const CORE = __CORE__;
const EXTRA = __EXTRA__;

const fresh = f => fetch(new Request(f, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(f); return r; });
const store = (c, f) => fresh(f).then(r => c.put(f, r));

// Erst der Kern (muss vollständig sein), dann die großen Dateien. Fehlt davon eine, wird sie beim ersten Gebrauch nachgeholt.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(CORE.map(f => store(c, f)))
      .then(() => Promise.all(EXTRA.map(f => store(c, f).catch(() => store(c, f)).catch(() => {})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== MEDIA).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Immer zuerst aus dem Speicher. Das Netz ist nur Ersatz, und was von dort kommt, wird behalten.
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match('index.html')).then(hit => hit || fetch(req)));
    return;
  }
  const media = url.pathname.includes('/media/');
  e.respondWith(caches.open(media ? MEDIA : CACHE).then(cache => cache.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.status === 200 && res.type === 'basic') cache.put(req, res.clone());
    return res;
  }))));
});

// Die App fragt, ob alles gespeichert ist.
self.addEventListener('message', e => {
  if (e.data !== 'status' || !e.ports[0]) return;
  e.waitUntil(caches.open(CACHE).then(c => c.keys()).then(keys => {
    const have = new Set(keys.map(k => new URL(k.url).pathname));
    const need = CORE.concat(EXTRA), base = new URL('./', location.href).pathname;
    e.ports[0].postMessage({ version: VERSION, need: need.length, have: need.filter(f => have.has(base + encodeURI(f))).length });
  }));
});
