// Kleine Helfer: DOM, Zahlenformate, Speicher auf dem Gerät.

export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Zahl mit deutschem Komma. */
export const de = (v, n = 1) => Number(v).toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });

/** Länge in Metern als Text: unter 1 m in cm, sonst in m. */
export const lenT = m => (m < 0.995 ? Math.round(m * 100) + ' cm' : de(m, 2) + ' m');

/** Zeit als m:ss oder m:ss,d */
export function mmss(t, dec = 0) {
  const f = Math.pow(10, dec), v = Math.round(Math.abs(t) * f) / f, m = Math.floor(v / 60), s = v - m * 60;
  let ss = s.toFixed(dec);
  if (s < 10) ss = '0' + ss;
  return (t < 0 ? '−' : '') + m + ':' + ss.replace('.', ',');
}

export const sec = (v, n = 1) => de(v, n) + ' s';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

/* ---------- Speicher (bleibt auf diesem Gerät) ---------- */
const PREFIX = 'pp27.';
export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(PREFIX + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* Speicher voll oder gesperrt */ }
    listeners.forEach(fn => fn(key, value));
  },
  del(key) {
    try { localStorage.removeItem(PREFIX + key); } catch (e) { /* egal */ }
    listeners.forEach(fn => fn(key, undefined));
  },
  keys(prefix) {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith(PREFIX + prefix)) out.push(k.slice(PREFIX.length));
      }
    } catch (e) { /* egal */ }
    return out;
  },
};
const listeners = new Set();
export const onStore = fn => { listeners.add(fn); return () => listeners.delete(fn); };

/* ---------- Abhaken ---------- */
export const done = {
  all: () => store.get('done', {}),
  has: id => !!store.get('done', {})[id],
  set(id, on) {
    const d = store.get('done', {});
    if (on) d[id] = 1; else delete d[id];
    store.set('done', d);
  },
  count: ids => { const d = store.get('done', {}); return ids.filter(i => d[i]).length; },
};

/* ---------- HTML-Bausteine ---------- */
export const html = (strings, ...vals) => strings.reduce((out, s, i) => out + s + (i < vals.length ? (Array.isArray(vals[i]) ? vals[i].join('') : vals[i] == null || vals[i] === false ? '' : vals[i]) : ''), '');

/** Führt fn aus, sobald der Browser Zeit hat (nach dem Zeichnen). */
export const afterPaint = fn => requestAnimationFrame(() => setTimeout(fn, 0));

export const reducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
