// Rahmen der App: Bereiche unten, Kopfzeile, Wechsel zwischen den Ansichten.
import { $, esc, store, html } from './lib.js';
import { icon } from './icons.js';
import { loadPlan } from './data.js';
import { offlineState, renew, search, startUpdates } from './update.js';

const TABS = [
  ['plan', 'Aufbau', 'plan'],
  ['material', 'Material', 'material'],
  ['show', 'Show', 'show'],
  ['wissen', 'Wissen', 'wissen'],
  ['kasse', 'Kasse', 'kasse'],
];
const VIEWS = {
  plan: () => import('./views/plan.js'),
  station: () => import('./views/station.js'),
  material: () => import('./views/material.js'),
  show: () => import('./views/show.js'),
  wissen: () => import('./views/wissen.js'),
  kasse: () => import('./views/kasse.js'),
};
export const VERSION = '3.9';
/* Zuletzt gelaufene Version auf diesem Gerät. Bis 2.7 wurde sie nicht gemerkt, dann verrät nur der gemerkte Planstand, dass die App schon lief. */
const wasVersion = store.get('version', store.get('planrev') ? 'älter' : null);
store.set('version', VERSION);

/* Haken aus einem älteren Plan passen nicht zu den neuen Teilen und Längen: beim ersten Start mit diesem Plan einmal leeren. */
const PLAN_REV = 'finale-1';
if (store.get('planrev') !== PLAN_REV) {
  if (Object.keys(store.get('done', {})).length) store.set('done', {});
  store.set('planrev', PLAN_REV);
}
/* Version 2.1: Auf der Palette G stehen andere Teile mit anderen Längen. Nur deren Haken einmal leeren, alle anderen bleiben stehen. */
const PLAN_REV_G = 'g-2';
if (store.get('planrev.g') !== PLAN_REV_G) {
  const d = store.get('done', {}), weg = Object.keys(d).filter(id => id.startsWith('G:') || id.startsWith('cut:G-P-'));
  if (weg.length) { weg.forEach(id => delete d[id]); store.set('done', d); }
  store.set('planrev.g', PLAN_REV_G);
}
/* Version 2.2: Auf den Rohrbrettern von C, G und D stehen sieben Bujny weniger (30 statt 37 in der Show). Nur die Haken dieser Rohrbretter
   und ihrer Stränge zur Bodenreihe einmal leeren, alles andere bleibt stehen. */
const PLAN_REV_R = 'r-1';
if (store.get('planrev.r') !== PLAN_REV_R) {
  const d = store.get('done', {}), keys = ['C', 'D', 'G'], steps = ['rack', 'fz-R', 'cross', 'cover'];
  const weg = Object.keys(d).filter(id => keys.some(k => steps.some(s => id === k + ':' + s) || id.startsWith('cut:' + k + '-R-') || id.startsWith('cut:' + k + '-N-m')));
  if (weg.length) { weg.forEach(id => delete d[id]); store.set('done', d); }
  store.set('planrev.r', PLAN_REV_R);
}
/* Version 3.2: Zwei Godny auf Palette C, Sharp auf Palette G. Nur die Haken dieser beiden Paletten einmal leeren. */
const PLAN_REV_CG = 'cg-1';
if (store.get('planrev.cg') !== PLAN_REV_CG) {
  const d = store.get('done', {}), steps = ['boxes', 'fz-P', 'cover'];
  const weg = Object.keys(d).filter(id => ['C', 'G'].some(k => steps.some(s => id === k + ':f.' + s) || id.startsWith('cut:' + k + '-P-')));
  if (weg.length) { weg.forEach(id => delete d[id]); store.set('done', d); }
  store.set('planrev.cg', PLAN_REV_CG);
}
/* Version 3.3: Stärkeres Finale. Die Paletten D und E sind neu bestückt, auf Palette G und am Rohrbrett D haben Visco-Stücke
   neue Längen. Nur die Haken dieser Schritte und Stücke einmal leeren. */
const PLAN_REV_DE = 'de-1';
if (store.get('planrev.de') !== PLAN_REV_DE) {
  const d = store.get('done', {}), steps = { D: ['boxes', 'fz-P', 'fz-R', 'cover'], E: ['boxes', 'fz-P', 'cover'], G: ['fz-P', 'cover'] };
  const cuts = ['cut:D-R-v2', 'cut:D-R-v5', 'cut:G-P-v1', 'cut:G-P-c1', 'cut:G-P-v2'];
  const weg = Object.keys(d).filter(id => Object.entries(steps).some(([k, ss]) => ss.some(s => id === k + ':f.' + s))
    || ['D', 'E'].some(k => id.startsWith('cut:' + k + '-P-')) || cuts.includes(id));
  if (weg.length) { weg.forEach(id => delete d[id]); store.set('done', d); }
  store.set('planrev.de', PLAN_REV_DE);
}
/* Version 3.7: Ersatz nach dem Einkauf. Screaming Gold 100 auf Palette C, Dumbum 50 mm auf Palette F, dort rückt die mittlere Reihe
   nach hinten. Nur die Haken dieser Schritte und der zwei Stücke Tapematch mit neuer Länge einmal leeren. */
const PLAN_REV_CF = 'cf-1';
if (store.get('planrev.cf') !== PLAN_REV_CF) {
  const d = store.get('done', {}), ids = ['C:f.boxes', 'C:f.cover', 'F:f.boxes', 'F:f.fz-P', 'F:f.cover', 'cut:F-P-c2', 'cut:F-P-c4'];
  const weg = ids.filter(id => id in d);
  if (weg.length) { weg.forEach(id => delete d[id]); store.set('done', d); }
  store.set('planrev.cf', PLAN_REV_CF);
}
/* Version 3.8: Yin, Yang und Silber-Fontänen statt der XXL-Vulkane auf B und F. Nur die Haken der Bodennester dieser Paletten einmal leeren. */
const PLAN_REV_BF = 'bf-1';
if (store.get('planrev.bf') !== PLAN_REV_BF) {
  const d = store.get('done', {}), weg = ['B:f.nests', 'F:f.nests'].filter(id => id in d);
  if (weg.length) { weg.forEach(id => delete d[id]); store.set('done', d); }
  store.set('planrev.bf', PLAN_REV_BF);
}
/* Version 3.9: Fünf Mosaik zwischen den Reihen von Palette C, mit eigenem Visco-Stück. Nur die Haken dieser Schritte einmal leeren. */
const PLAN_REV_C = 'c-1';
if (store.get('planrev.c') !== PLAN_REV_C) {
  const d = store.get('done', {}), weg = ['C:f.boxes', 'C:f.fz-P', 'C:f.cover'].filter(id => id in d);
  if (weg.length) { weg.forEach(id => delete d[id]); store.set('done', d); }
  store.set('planrev.c', PLAN_REV_C);
}
/* Version 3.0: Das Rohrbrett von B steht wieder wie bis 2.8, so ist es gebaut (für den Abstand zum Garten rückt das Team das Brett nach innen).
   Die Umstellung aus 2.9 ist zurückgenommen, dabei wird kein Haken geleert. Geräte, die 2.9 nie geöffnet haben, behalten alle Haken. */

const top = $('#top'), view = $('#view'), tabs = $('#tabs');
let cleanup = null, token = 0;
/* Sichtbare Höhe der Ansicht als Maß für den Stil: Am großen Bildschirm bleibt die Karte im Aufbau links in voller Höhe stehen. */
if (window.ResizeObserver) new ResizeObserver(() => view.style.setProperty('--vh', view.clientHeight + 'px')).observe(view);

/* ---------- Kopfzeile ---------- */
export function setTop({ title, sub, back, big, right } = {}) {
  top.className = big ? 'big' : '';
  top.innerHTML = html`
    ${back ? `<a class="iconbtn back" href="${back}" aria-label="Zurück">${icon('back')}</a>` : ''}
    <h1>${title || ''}${sub ? `<span class="sub">${sub}</span>` : ''}</h1>
    ${right || ''}`;
}

/* ---------- Blatt von unten ---------- */
export function openSheet({ title, body, onMount }) {
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const sheet = document.createElement('div'); sheet.className = 'sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
  sheet.innerHTML = html`<div class="sheet-grip"></div>
    <div class="sheet-head"><h2>${title}</h2><button class="iconbtn" data-close aria-label="Schließen">${icon('close')}</button></div>
    <div class="sheet-body">${body}</div>`;
  document.body.append(scrim, sheet);
  const close = () => {
    scrim.classList.remove('in'); sheet.classList.remove('in');
    setTimeout(() => { scrim.remove(); sheet.remove(); }, 260);
    window.removeEventListener('hashchange', close);
  };
  scrim.addEventListener('click', close);
  sheet.querySelector('[data-close]').addEventListener('click', close);
  window.addEventListener('hashchange', close);
  requestAnimationFrame(() => { scrim.classList.add('in'); sheet.classList.add('in'); });
  if (onMount) onMount(sheet, close);
  return close;
}

export function toast(text, action, fn, ms = 4200, keep = false) {
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status');
  if (keep) el.dataset.keep = '1';                 // bleibt auch beim Wechsel der Ansicht stehen
  el.textContent = text;
  if (action) { const b = document.createElement('button'); b.textContent = action; b.addEventListener('click', () => { fn(); el.remove(); }); el.append(b); }
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  if (ms) setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); }, ms);
  return el;
}

/* ---------- Darstellung ---------- */
export function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  const m = document.querySelector('meta[name="theme-color"]'); if (m && bg) m.content = bg;
}

export function openSettings() {
  const cur = store.get('theme', 'auto');
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  openSheet({
    title: 'Einstellungen',
    body: html`
      <p class="small muted">Darstellung</p>
      <div class="choice" id="set-theme">${[['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>
      <p class="small muted" style="margin:6px 0 18px">Hell für draußen bei Tageslicht, dunkel für den Abend.</p>
      ${standalone ? '' : `<div class="note"><b>Als App aufs Handy:</b> in Safari auf Teilen tippen, dann „Zum Home-Bildschirm“. Danach läuft alles auch ohne Netz.</div>`}
      <button class="opt" id="set-new" type="button"><span class="opt-main">Nach neuer Version suchen<small role="status">Auf diesem Gerät läuft Version ${VERSION}. Neue Versionen holt sich die App von selbst, sobald du sie öffnest und Netz hast.</small></span>${icon('load')}</button>
      <button class="opt" id="set-reset" type="button"><span class="opt-main">Abgehakte Schritte zurücksetzen<small>Haken bei Schritten und Zuschnitt auf diesem Gerät löschen</small></span>${icon('reset')}</button>
      <p class="small muted" style="margin-top:16px" id="set-off"></p>
      <p class="small muted" style="margin-top:6px">Haken, Messwerte und geöffnete Schlösser bleiben nur auf diesem Gerät, auch wenn sich die App erneuert.</p>`,
    onMount(sheet, close) {
      offlineState().then(s => {
        const el = sheet.querySelector('#set-off'); if (!el) return;
        el.textContent = !s ? 'Ohne Netz: Der Speicher ist noch nicht bereit. Die App einmal mit Netz schließen und wieder öffnen.'
          : s.have >= s.need ? 'Ohne Netz nutzbar: Alles ist auf diesem Gerät gespeichert.'
          : `Ohne Netz: Es fehlen noch ${s.need - s.have} von ${s.need} Dateien. Mit Netz kurz geöffnet lassen.`;
      });
      sheet.querySelector('#set-theme').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        store.set('theme', b.dataset.v); applyTheme(b.dataset.v);
        sheet.querySelectorAll('#set-theme button').forEach(x => x.setAttribute('aria-pressed', x === b));
        route(true);
      });
      const neu = sheet.querySelector('#set-new'), txt = neu.querySelector('small');
      neu.addEventListener('click', async () => {
        if (neu.disabled) return;
        neu.disabled = true; txt.textContent = 'Suche läuft. Gibt es etwas Neues, wird es gleich geladen.';
        const r = await search();
        txt.textContent = {
          neu: 'Neue Version geladen, die App startet neu.',
          aktuell: `Version ${VERSION} ist die neueste.`,
          netz: 'Kein Netz. Bitte später noch einmal versuchen.',
          fehler: 'Das Laden ist abgebrochen. Bitte mit gutem Netz noch einmal versuchen.',
          ohne: 'In diesem Browser gibt es keinen Speicher für die App. Die Seite einfach neu laden.',
        }[r];
        neu.disabled = false;
        if (r === 'neu') setTimeout(renew, 500);
      });
      sheet.querySelector('#set-reset').addEventListener('click', () => {
        const old = store.get('done', {});
        store.set('done', {});
        close(); route(true);
        toast('Alle Haken gelöscht.', 'Rückgängig', () => { store.set('done', old); route(true); }, 6000);
      });
    },
  });
}

/* ---------- Wechsel der Ansicht ---------- */
function parse() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  return parts.length ? parts : ['plan'];
}

async function route(force) {
  const parts = parse(), tab = TABS.some(t => t[0] === parts[0]) ? parts[0] : 'plan';
  const name = tab === 'plan' && parts[1] ? 'station' : tab;
  const my = ++token;
  tabs.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', false));
  const cur = tabs.querySelector(`a[data-tab="${tab}"]`); if (cur) cur.setAttribute('aria-current', 'page');
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  document.querySelectorAll('.toast:not([data-keep])').forEach(t => t.remove());
  view.className = ''; view.scrollTop = 0;
  try {
    const [mod] = await Promise.all([VIEWS[name](), loadPlan()]);
    if (my !== token) return;
    view.innerHTML = '';
    cleanup = (await mod.mount({ view, params: parts.slice(1), setTop, force })) || null;
    if (my !== token && cleanup) { cleanup(); cleanup = null; }
  } catch (e) {
    console.error(e);
    setTop({ title: 'Pyroplan 27' });
    view.innerHTML = `<p class="note warn" style="margin-top:24px"><b>Das hat nicht geklappt.</b> ${esc(navigator.onLine ? 'Bitte die App neu öffnen.' : 'Für das erste Laden braucht die App einmal Netz.')}</p>`;
  }
}

/** Aktuelle Ansicht neu aufbauen (z. B. nach dem Entsperren). */
export const refresh = () => route(true);

tabs.innerHTML = TABS.map(([id, label, ic]) => `<a href="#/${id}" data-tab="${id}">${icon(ic)}<span>${label}</span></a>`).join('');
window.addEventListener('hashchange', () => route());
applyTheme(store.get('theme', 'auto'));
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyTheme(store.get('theme', 'auto')); route(true); });
route().then(() => {
  // Hat sich die App eben erneuert, steht sie wieder an derselben Stelle der Liste.
  try {
    const [hash, y, at] = JSON.parse(sessionStorage.getItem('pp27.ort') || '[]'); sessionStorage.removeItem('pp27.ort');
    if (hash === location.hash && Date.now() - at < 30e3) view.scrollTop = y;
  } catch (e) { /* egal */ }
});

// Alle Bereiche kurz nach dem Start vorladen: Danach braucht kein Wechsel mehr das Netz,
// und eine neue Version kann sich nicht mitten in der Nutzung mit der alten mischen.
setTimeout(() => { for (const load of Object.values(VIEWS)) load().catch(() => {}); }, 1500);

/* ---------- Ohne Netz nutzbar, neue Versionen von selbst ---------- */
let offered = null;
startUpdates({
  live: () => $('#app').classList.contains('live'),
  offer() { if (!offered || !offered.isConnected) offered = toast('Neue Version ist da.', 'Neu laden', renew, 0, true); },     // bleibt stehen, in der Show unsichtbar
  leave() { try { sessionStorage.setItem('pp27.ort', JSON.stringify([location.hash, view.scrollTop, Date.now()])); } catch (e) { /* egal */ } },
});
if (wasVersion && wasVersion !== VERSION) setTimeout(() => toast(`Die App ist erneuert: Version ${VERSION}.`, null, null, 5000, true), 700);
