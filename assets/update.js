// Hält die App aktuell: sucht beim Öffnen und bei jeder Rückkehr in die App nach einer neuen Version und übernimmt sie in einem ruhigen Moment.
// Nie, solange die Show scharf ist oder läuft, nie mitten in einer Messung und nie, während jemand etwas eintippt.

const sw = 'serviceWorker' in navigator && location.protocol !== 'file:' ? navigator.serviceWorker : null;
const EVERY = 15 * 60e3, GAP = 30e3, RETRY = 60e3;

let reg = null;
let born = null;          // Version des Speichers, aus dem diese Seite kam
let had = false;          // Beim ersten Installieren gibt es nichts zu melden.
let ready = false;        // Eine neuere Version liegt bereit, diese Seite ist noch die alte.
let used = false;         // Seit dem Öffnen oder der Rückkehr wurde etwas angetippt.
let last = 0, app = null;
const holds = new Set();

/** Eine Ansicht hält das Erneuern auf, solange sonst etwas verloren ginge, zum Beispiel eine laufende Stoppuhr. */
export function hold(name, on) { if (on) holds.add(name); else holds.delete(name); }
const busy = () => app.live() || holds.size > 0 || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');

/** Fragt den Offline-Speicher nach seiner Version und ob alle Dateien da sind. */
export function offlineState() {
  if (!sw || !sw.controller) return Promise.resolve(null);
  return new Promise(res => {
    const ch = new MessageChannel(), t = setTimeout(() => res(null), 2000);
    ch.port1.onmessage = e => { clearTimeout(t); res(e.data); };
    sw.controller.postMessage('status', [ch.port2]);
  });
}

/** Neu laden: Danach läuft die neue Version, an derselben Stelle wie vorher. */
export function renew() {
  if (app.live()) return;
  app.leave();
  try { sessionStorage.setItem('pp27.renew', Date.now()); } catch (e) { /* egal */ }
  location.reload();
}
/** Gerade erst von selbst neu geladen? Dann nicht noch einmal, sondern fragen. */
const justNow = () => { try { return Date.now() - sessionStorage.getItem('pp27.renew') < 60e3; } catch (e) { return true; } };

/** Die neue Version liegt bereit. Wer gerade erst geöffnet und noch nichts angetippt hat, bekommt sie sofort, sonst erscheint der Hinweis. */
function settle() {
  if (busy()) { setTimeout(settle, 5000); return; }
  if (used || justNow()) app.offer(); else renew();
}
function arrived() { if (!ready) { ready = true; settle(); } }

/** Fragt den Server nach einer neuen Version. Ohne Empfang kommt nach einer Minute noch ein Versuch. */
async function look(again) {
  if (!reg || ready || busy() || document.visibilityState !== 'visible' || Date.now() - last < GAP) return;
  last = Date.now();
  try { await reg.update(); } catch (e) { if (!again) setTimeout(() => look(true), RETRY); }
}

/** Rückkehr in die App. Das iPhone holt sie dabei meist nur aus dem Hintergrund und lädt nichts neu, deshalb wird hier eigens gesucht. */
async function back() {
  used = false;
  if (ready) { if (!busy() && !justNow()) renew(); return; }
  const s = await offlineState();
  if (s && born && s.version !== born) arrived(); else look();
}

/** Von Hand suchen: 'neu', 'aktuell', 'netz' (kein Empfang), 'fehler' (Laden abgebrochen) oder 'ohne' (kein Offline-Speicher). */
export async function search() {
  if (ready) return 'neu';
  if (!reg) return 'ohne';
  try { await reg.update(); } catch (e) { return 'netz'; }
  const w = reg.installing || reg.waiting;
  if (!w) return ready ? 'neu' : 'aktuell';
  return new Promise(res => w.addEventListener('statechange', () => { if (w.state === 'activated') res('neu'); else if (w.state === 'redundant') res('fehler'); }));
}

/** opts: live() sagt, ob die Show scharf ist oder läuft; offer() zeigt den Hinweis; leave() merkt sich die Stelle vor dem Neuladen. */
export async function startUpdates(opts) {
  app = opts;
  if (!sw) return;
  had = !!sw.controller;
  for (const ev of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(ev, () => { used = true; }, { passive: true, capture: true });
  sw.addEventListener('message', e => { if (e.data === 'neu' && e.ports[0]) e.ports[0].postMessage('weiß ich'); });
  sw.addEventListener('controllerchange', () => {
    if (had) { arrived(); return; }
    had = true; offlineState().then(s => { born = s && s.version; });
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') back(); });
  window.addEventListener('pageshow', e => { if (e.persisted) back(); });
  window.addEventListener('online', () => look());
  setInterval(look, EVERY);
  offlineState().then(s => { if (s && !ready) born = s.version; });
  const watch = () => {
    const w = reg.installing; if (!w || !had) return;
    w.addEventListener('statechange', () => {
      if (w.state === 'activated') arrived();
      else if (w.state === 'redundant' && !ready) setTimeout(look, RETRY);      // Laden abgebrochen, zum Beispiel ohne Empfang
    });
  };
  try {
    reg = await sw.register('sw.js');
    reg.addEventListener('updatefound', watch);
    watch();                                    // Der Browser sucht beim Öffnen auch selbst und kann schon dabei sein.
    look();
  } catch (e) { /* ohne Offline-Speicher weiter */ }
}
