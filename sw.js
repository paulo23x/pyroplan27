// Pyroplan 27: hält die App ohne Netz verfügbar und bringt neue Versionen aufs Gerät.
// Diese Datei wird von tools/build_sw.py erzeugt. Nicht von Hand ändern.
const VERSION = '586d979760', APP = '3.9';
const CACHE = 'pp27-' + VERSION, MEDIA = 'pp27-media-22d45bf4';
// Jede Datei mit ihrer Prüfsumme (Anfang von SHA-256). Erst der Kern, dann die großen Dateien.
const CORE = {
 "assets/app.css": "31001ee5b97d004a",
 "assets/app.js": "b80d0aba1188af55",
 "assets/crypto.js": "4d1640cde7b98dfb",
 "assets/data.js": "f06d1bf68899849b",
 "assets/fonts/barlow-condensed-latin-500-normal.woff2": "460f141ec8f6c9a1",
 "assets/fonts/barlow-condensed-latin-600-normal.woff2": "215a93c696f44203",
 "assets/fonts/barlow-latin-400-normal.woff2": "b0a8ad37ac45f5fb",
 "assets/fonts/barlow-latin-500-normal.woff2": "cd759df8ef9efc98",
 "assets/fonts/barlow-latin-600-normal.woff2": "4b52ddd4836b592d",
 "assets/fonts/barlow-semi-condensed-latin-600-normal.woff2": "f158417e9207b536",
 "assets/icons.js": "f837bb3c88f38cb0",
 "assets/lib.js": "71b2c9eb7e7ef731",
 "assets/scene.js": "c2a36fb525971751",
 "assets/steps.js": "5a9f516432043719",
 "assets/update.js": "4229bbe03678f8d5",
 "assets/views/kasse.js": "8c2c62ecc0551408",
 "assets/views/material.js": "e0ab7be6b086b972",
 "assets/views/plan.js": "fe56b85b005b14a5",
 "assets/views/show.js": "fe592f75de6ccfc8",
 "assets/views/station.js": "7b5e3521463cbae5",
 "assets/views/wissen.js": "73f34f63b0ce08af",
 "data/kasse.bin": "4d858650f335cc94",
 "data/locks.json": "06d78ff077cd4625",
 "data/plan.json": "ec2cf725a6dd9134",
 "icons/apple-touch-icon.png": "69b782074bb1d16b",
 "icons/icon-192.png": "18d69f21e396ad92",
 "icons/icon-512.png": "757d36975de05d18",
 "index.html": "6a3405478767fe18",
 "manifest.webmanifest": "58d147ce245ff0b1"
};
const EXTRA = {
 "assets/vendor/OrbitControls.js": "e9c4f26866d39a36",
 "assets/vendor/RoomEnvironment.js": "625d0d8ac8690a73",
 "assets/vendor/RoundedBoxGeometry.js": "f0cb82abfa308703",
 "assets/vendor/three.module.min.js": "08fd7545d13d2c7f",
 "audio/regie_ansagen.mp3": "3a2db06edddb08a3",
 "audio/regie_ansagen_1.mp3": "8992f9ac18fa9207",
 "audio/regie_ansagen_2.mp3": "74980ddded238c47",
 "data/bilder.bin": "cd26398a4cdc5a48",
 "img/teile/bengalfeuer-rot.webp": "310f22937d1ddd82",
 "img/teile/bengalfeuer-violett.webp": "f8effe7c00300601",
 "img/teile/big-bang.webp": "88d867ae843cf2f7",
 "img/teile/big-color-orc-gold.webp": "9451db438b574a9f",
 "img/teile/big-color-orc-gruen.webp": "19dbd3f72b4a6c78",
 "img/teile/blitz-rums.webp": "335cccf69b47a062",
 "img/teile/brokat-pastell.webp": "d45bb1e90888980c",
 "img/teile/bujny-crackling.webp": "e251286e433631df",
 "img/teile/bujny-plum.webp": "50d6ededcefa82d9",
 "img/teile/bujny-strobe.webp": "bb2267d2db7032d7",
 "img/teile/corolla-blue.webp": "8a48998aa2411c8e",
 "img/teile/dumbum-50-mm.webp": "29170ee8e673fc34",
 "img/teile/el-titanio.webp": "f127f24ab6ec7979",
 "img/teile/faecher-roemische-lichter.webp": "df8ab10fe7bd34e8",
 "img/teile/faecher-single-shot.webp": "f475ad0a0a9da832",
 "img/teile/faecher-thunder-kong.webp": "ae2e5016cda8b038",
 "img/teile/faecher-thunderking.webp": "ba4130d811adfd12",
 "img/teile/fermata-100a.webp": "c6ba21c5cea0ebf2",
 "img/teile/fingerspitzengefuehl.webp": "8859cb7fb17fd0bf",
 "img/teile/flash.webp": "7264c7d03c327340",
 "img/teile/flashback.webp": "13e3fdf8f936e242",
 "img/teile/funken-finale.webp": "ff9ac3c6dfdab38f",
 "img/teile/gatlinga-570.webp": "db669d62f7786271",
 "img/teile/godny.webp": "492ba26954408ed1",
 "img/teile/kameleon.webp": "de82078b722c23fb",
 "img/teile/kilo-one.webp": "b15329384aeecba5",
 "img/teile/lemon-crossette.webp": "ed9ca777d7f34d71",
 "img/teile/mosaik.webp": "299b91ec818bdb68",
 "img/teile/nebula.webp": "4dea6e895b0dfa7e",
 "img/teile/neon-zwerg.webp": "5506cda797dd1557",
 "img/teile/pyroshow-2000.webp": "474b1a162582c4a2",
 "img/teile/red-crossette.webp": "380f57321a100118",
 "img/teile/screaming-gold-100.webp": "d3a5ef91eaf7c8b2",
 "img/teile/sharp.webp": "db6bcfbdc9b40007",
 "img/teile/silber-fontaene.webp": "3c40c8d92c5717d6",
 "img/teile/snowblind-z-1.webp": "a263413bbe0ad595",
 "img/teile/solar-flare.webp": "04b33ae0e46f7c96",
 "img/teile/strobe-iskierka.webp": "4e9a8c4d6a2bf60d",
 "img/teile/strobo-gnome.webp": "e95821c806d0e426",
 "img/teile/stroboskop-gelb.webp": "b1254b819e3f3c3d",
 "img/teile/stroboskop-gruen.webp": "651ac543c024ce3e",
 "img/teile/stroboskop-rot.webp": "215f034bdd7fead9",
 "img/teile/terremoto.webp": "9425f9f586a48836",
 "img/teile/untamed-warrior.webp": "e658e85a16059778",
 "img/teile/wilk.webp": "73245e8c267338e0",
 "img/teile/wzor.webp": "b725a7ba4d70cb26",
 "img/teile/xxl-vulkan-gold.webp": "16a6850adbd994ee",
 "img/teile/xxl-vulkan-silber.webp": "3a7060c932d36aba",
 "img/teile/yang.webp": "230d3d8879e1b345",
 "img/teile/yin.webp": "8f0e8b53f79d6d23"
};
const SUM = { ...CORE, ...EXTRA };
const BASE = new URL('./', location.href).pathname;
// Dieselbe Startseite für App und Offline-Speicher, auch wenn der Webserver HTML beim Abruf verändert.
const SHELL = "<!doctype html>\n<html lang=\"de\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex, nofollow\">\n<title>Pyroplan 27</title>\n<meta name=\"description\" content=\"Aufbauplan fürs Feuerwerk: Stationen, Zündschnur-Längen, Visco-Rechner und Countdown.\">\n<meta name=\"theme-color\" content=\"#f1f2ef\">\n<meta name=\"mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-title\" content=\"Pyroplan 27\">\n<meta name=\"apple-mobile-web-app-status-bar-style\" content=\"default\">\n<meta name=\"format-detection\" content=\"telephone=no\">\n<link rel=\"manifest\" href=\"manifest.webmanifest\">\n<link rel=\"icon\" href=\"icons/icon-192.png\">\n<link rel=\"apple-touch-icon\" href=\"icons/apple-touch-icon.png\">\n<link rel=\"preload\" href=\"assets/fonts/barlow-latin-400-normal.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"preload\" href=\"assets/fonts/barlow-latin-600-normal.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<script>\n  // Darstellung vor dem ersten Zeichnen setzen, damit nichts aufblitzt.\n  try { var t = JSON.parse(localStorage.getItem('pp27.theme') || 'null'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) {}\n  if (navigator.standalone) document.documentElement.classList.add('homescreen');      // iPhone oder iPad, vom Home-Bildschirm geöffnet\n</script>\n<link rel=\"stylesheet\" href=\"assets/app.css\">\n</head>\n<body>\n<div id=\"app\">\n  <header id=\"top\"></header>\n  <main id=\"view\" tabindex=\"-1\"></main>\n  <nav id=\"tabs\" aria-label=\"Bereiche\"></nav>\n</div>\n<noscript><p style=\"padding:24px\">Pyroplan 27 braucht JavaScript.</p></noscript>\n<script type=\"module\" src=\"assets/app.js\"></script>\n</body>\n</html>\n";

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
