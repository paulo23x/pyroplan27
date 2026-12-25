// Pyroplan 27: hält die App ohne Netz verfügbar.
// Diese Datei wird von tools/build_sw.py erzeugt. Nicht von Hand ändern.
const VERSION = '0f744c9c49';
const CACHE = 'pp27-' + VERSION, MEDIA = 'pp27-media-22d45bf4';
const CORE = ["assets/app.css", "assets/app.js", "assets/crypto.js", "assets/data.js", "assets/fonts/barlow-condensed-latin-500-normal.woff2", "assets/fonts/barlow-condensed-latin-600-normal.woff2", "assets/fonts/barlow-latin-400-normal.woff2", "assets/fonts/barlow-latin-500-normal.woff2", "assets/fonts/barlow-latin-600-normal.woff2", "assets/fonts/barlow-semi-condensed-latin-600-normal.woff2", "assets/icons.js", "assets/lib.js", "assets/scene.js", "assets/steps.js", "assets/views/kasse.js", "assets/views/material.js", "assets/views/plan.js", "assets/views/show.js", "assets/views/station.js", "assets/views/wissen.js", "data/kasse.bin", "data/locks.json", "data/plan.json", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "index.html", "manifest.webmanifest"];
const EXTRA = ["assets/vendor/OrbitControls.js", "assets/vendor/RoomEnvironment.js", "assets/vendor/RoundedBoxGeometry.js", "assets/vendor/three.module.min.js", "audio/regie_ansagen.mp3", "audio/regie_ansagen_1.mp3", "audio/regie_ansagen_2.mp3", "data/bilder.bin", "img/teile/bengalfeuer-rot.webp", "img/teile/bengalfeuer-violett.webp", "img/teile/big-bang.webp", "img/teile/big-color-orc-gold.webp", "img/teile/big-color-orc-gruen.webp", "img/teile/blitz-rums.webp", "img/teile/brokat-pastell.webp", "img/teile/bujny-crackling.webp", "img/teile/bujny-plum.webp", "img/teile/bujny-strobe.webp", "img/teile/corolla-blue.webp", "img/teile/el-titanio.webp", "img/teile/faecher-roemische-lichter.webp", "img/teile/faecher-single-shot.webp", "img/teile/faecher-thunder-kong.webp", "img/teile/faecher-thunderking.webp", "img/teile/fermata-100a.webp", "img/teile/fingerspitzengefuehl.webp", "img/teile/flash.webp", "img/teile/flashback.webp", "img/teile/funken-finale.webp", "img/teile/gatlinga-570.webp", "img/teile/kameleon.webp", "img/teile/kilo-one.webp", "img/teile/lemon-crossette.webp", "img/teile/nebula.webp", "img/teile/neon-zwerg.webp", "img/teile/pyroshow-2000.webp", "img/teile/red-crossette.webp", "img/teile/silber-fontaene.webp", "img/teile/snowblind-z-1.webp", "img/teile/solar-flare.webp", "img/teile/strobe-iskierka.webp", "img/teile/strobo-gnome.webp", "img/teile/stroboskop-gelb.webp", "img/teile/stroboskop-gruen.webp", "img/teile/stroboskop-rot.webp", "img/teile/terremoto.webp", "img/teile/untamed-warrior.webp", "img/teile/wilk.webp", "img/teile/wzor.webp", "img/teile/xxl-vulkan-gold.webp", "img/teile/xxl-vulkan-silber.webp"];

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
