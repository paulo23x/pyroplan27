// Pyroplan 27: hält die App ohne Netz verfügbar und bringt neue Versionen aufs Gerät.
// Diese Datei wird von tools/build_sw.py erzeugt. Nicht von Hand ändern.
const VERSION = '__VERSION__', APP = '__APP__';
const CACHE = 'pp27-' + VERSION, MEDIA = 'pp27-media-__MEDIA__';
// Jede Datei mit ihrer Prüfsumme (Anfang von SHA-256). Erst der Kern, dann die großen Dateien.
const CORE = __CORE__;
const EXTRA = __EXTRA__;
const SUM = { ...CORE, ...EXTRA };
const BASE = new URL('./', location.href).pathname;
// Dieselbe Startseite für App und Offline-Speicher, auch wenn der Webserver HTML beim Abruf verändert.
const SHELL = __SHELL__;

const wait = ms => new Promise(r => setTimeout(r, ms));
const sumOf = async buf => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('');
const pack = (buf, res) => new Response(buf, { headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' } });

/** Eine Datei genau in der Fassung dieser Version: aus einem Speicher auf dem Gerät, wenn sie dort gleich ist, sonst aus dem Netz.
    So lädt eine neue Version nur, was sich geändert hat. Die Prüfsumme verhindert außerdem, dass sich alte und neue Dateien mischen,
    solange der Server noch eine alte Kopie ausgibt. */
async function get(f, boxes, tries) {
  if (f === 'index.html') {
    const bytes = new TextEncoder().encode(SHELL);
    if (await sumOf(bytes) !== SUM[f]) throw new Error('Prüfsumme der Startseite stimmt nicht');
    return new Response(bytes, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
  for (const box of boxes) {
    const hit = await box.match(f);
    if (hit) { const buf = await hit.arrayBuffer(); if (await sumOf(buf) === SUM[f]) return pack(buf, hit); }
  }
  for (let i = 1; i <= tries; i++) {
    if (i > 1) await wait(1500 * (i - 1));
    try {
      const res = await fetch(`${f}?v=${SUM[f]}${i > 1 ? '-' + i : ''}`, { cache: 'reload' });
      if (res.ok) { const buf = await res.arrayBuffer(); if (await sumOf(buf) === SUM[f]) return pack(buf, res); }
    } catch (e) { /* nächster Versuch */ }
  }
  throw new Error('nicht geladen: ' + f);
}

// Der Kern muss vollständig sein, sonst bleibt die alte Version in Betrieb. Was schon geladen ist, bleibt für den nächsten Versuch liegen.
// Fehlt eine der großen Dateien, wird sie beim ersten Gebrauch nachgeholt.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const box = await caches.open(CACHE);
    const old = (await caches.keys()).filter(k => k.startsWith('pp27-') && !k.startsWith('pp27-media-') && k !== CACHE);
    const boxes = [box, ...await Promise.all(old.map(k => caches.open(k)))];
    const put = async f => box.put(f, await get(f, boxes, 3));
    await Promise.all(Object.keys(CORE).map(put));
    await Promise.all(Object.keys(EXTRA).map(f => put(f).catch(() => {})));
    stale = await unaware().catch(() => []);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('pp27-') && k !== CACHE && k !== MEDIA).map(k => caches.delete(k)));
    await self.clients.claim();
    for (const id of stale) { const c = await self.clients.get(id); if (c && c.navigate) c.navigate(BASE).catch(() => {}); }     // nicht abwarten: Das Laden braucht diesen Speicher fertig
  })());
});

let stale = [];
/** Seiten bis Version 2.7 können sich nicht selbst erneuern und zeigen ihren Hinweis nur kurz: Sie werden einmal neu geladen.
    Neuere Seiten antworten auf die Frage und wählen den Moment selbst. Ab dem 29.12. bleibt jede Seite in Ruhe, damit nichts in die Show platzt. */
async function unaware() {
  if (Date.now() > Date.UTC(2026, 11, 28, 23)) return [];
  const pages = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.visibilityState === 'visible');
  const knows = await Promise.all(pages.map(c => new Promise(res => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => res(true);
    setTimeout(() => res(false), 1500);
    c.postMessage('neu', [ch.port2]);
  })));
  return pages.filter((c, i) => !knows[i]).map(c => c.id);
}

/** Aus dem Speicher dieser Version. Fehlt die Datei dort, kommt sie aus dem Netz und wird behalten. */
async function mine(f) {
  const box = await caches.open(CACHE), hit = await box.match(f);
  if (hit) return hit;
  const res = await get(f, [], 1);
  await box.put(f, res.clone());
  return res;
}
async function media(req) {
  const box = await caches.open(MEDIA), hit = await box.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.status === 200 && res.type === 'basic') box.put(req, res.clone());
  return res;
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  const f = req.mode === 'navigate' ? 'index.html' : decodeURI(url.pathname.slice(BASE.length));
  if (SUM[f]) e.respondWith(mine(f).catch(() => fetch(req)));
  else if (f.startsWith('media/')) e.respondWith(media(req));
});

// Die App fragt, welche Version hier liegt und ob alles gespeichert ist.
self.addEventListener('message', e => {
  if (e.data !== 'status' || !e.ports[0]) return;
  e.waitUntil(caches.open(CACHE).then(c => c.keys()).then(keys => {
    const have = new Set(keys.map(k => new URL(k.url).pathname)), need = Object.keys(SUM);
    e.ports[0].postMessage({ version: VERSION, app: APP, need: need.length, have: need.filter(f => have.has(BASE + encodeURI(f))).length });
  }));
});
