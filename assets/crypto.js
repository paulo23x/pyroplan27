// Geschützte Inhalte: liegen verschlüsselt auf dem Server und werden erst auf dem Gerät mit dem Passwort geöffnet.
// Ohne Passwort ist dort nur Zeichensalat (AES-256-GCM, Schlüssel per PBKDF2 aus dem Passwort).
// Auf dem Gerät bleibt nach dem Öffnen nur der Schlüssel der Datei gespeichert, nie das Passwort.
import { store } from './lib.js';

const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const toB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const norm = pw => pw.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
let locks = null;

async function loadLocks() {
  if (!locks) {
    const r = await fetch('data/locks.json');
    if (!r.ok) throw new Error('fehlt');
    locks = await r.json();
  }
  return locks;
}

export const has = level => !!store.get('key.' + level, null);
export const lock = () => { store.del('key.kasse'); store.del('key.team'); };

/** Probiert das Passwort an allen Schlössern. Liefert die Bereiche, die jetzt offen sind. */
export async function unlock(password) {
  const L = await loadLocks(), opened = [], keks = new Map();
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm(password)), 'PBKDF2', false, ['deriveKey']);
  for (const k of L.keys) {
    // Das Ableiten ist absichtlich langsam. Schlösser mit demselben Salz teilen sich einen Durchgang.
    if (!keks.has(k.salt)) keks.set(k.salt, await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(k.salt), iterations: L.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']));
    for (const [level, g] of Object.entries(k.grants)) {
      if (opened.includes(level)) continue;
      try {
        const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(g.iv) }, keks.get(k.salt), b64(g.ct));
        store.set('key.' + level, toB64(raw));
        opened.push(level);
      } catch (e) { /* falsches Passwort für dieses Schloss */ }
    }
  }
  return opened;
}

/** Lädt eine verschlüsselte Datei und gibt den Klartext als ArrayBuffer zurück. */
export async function open(level, url) {
  const raw = store.get('key.' + level, null);
  if (!raw) throw new Error('gesperrt');
  const key = await crypto.subtle.importKey('raw', b64(raw), 'AES-GCM', false, ['decrypt']);
  const res = await fetch(url);
  if (!res.ok) throw new Error('fehlt');
  const buf = new Uint8Array(await res.arrayBuffer());
  try {
    return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  } catch (e) {
    store.del('key.' + level);     // Schlüssel passt nicht mehr (die Datei wurde neu verschlossen)
    throw new Error('gesperrt');
  }
}

export async function openJson(level, url) {
  return JSON.parse(new TextDecoder().decode(await open(level, url)));
}

/** Adresse einer geschützten Datei (steht im Schlossverzeichnis, damit sich Dateinamen ändern können). */
export async function fileOf(name) {
  const L = await loadLocks();
  if (!L.files || !L.files[name]) throw new Error('fehlt');
  return L.files[name];
}

export async function available() {
  try { const L = await loadLocks(); return L.keys.length > 0; } catch (e) { return false; }
}
