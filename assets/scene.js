// 3D-Bild einer Station: Palette oder Bodenreihe mit allen Teilen und Zündschnüren, maßstäblich.
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { P } from './data.js';

/* ---------- Zufall mit festem Startwert, damit jedes Gerät dasselbe Bild zeigt ---------- */
let _s = 1;
const seed = s => { _s = s; };
const rnd = () => { _s = (_s * 16807) % 2147483647; return (_s - 1) / 2147483646; };
const hash = str => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 2147483647; return h; };

/* ---------- Texturen ---------- */
const TEX = {};
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ctex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const FONT = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';

function woodCanvas(s, rgb) {
  seed(s);
  const c = cv(512, 128), x = c.getContext('2d');
  x.fillStyle = `rgb(${rgb})`; x.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 300; i++) {
    const a = 0.03 + rnd() * 0.11;
    x.strokeStyle = rnd() < 0.66 ? `rgba(96,62,28,${a})` : `rgba(255,242,214,${a})`;
    x.lineWidth = 0.5 + rnd() * 1.7;
    let y = rnd() * 128;
    x.beginPath(); x.moveTo(0, y);
    for (let px = 32; px <= 512; px += 32) { y += (rnd() - 0.5) * 3.2; x.lineTo(px, y); }
    x.stroke();
  }
  for (let k = 0; k < 2; k++) {
    const kx = 40 + rnd() * 430, ky = 22 + rnd() * 84, r = 3 + rnd() * 6;
    const g = x.createRadialGradient(kx, ky, 1, kx, ky, r * 2.4);
    g.addColorStop(0, 'rgba(66,40,18,.8)'); g.addColorStop(0.45, 'rgba(104,68,32,.32)'); g.addColorStop(1, 'rgba(104,68,32,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(kx, ky, r * 2.6, r * 1.3, 0, 0, 6.3); x.fill();
  }
  return c;
}

function grassCanvas() {
  seed(77);
  const c = cv(512, 512), x = c.getContext('2d');
  x.fillStyle = '#5a6e42'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const px = rnd() * 512, py = rnd() * 512, l = 3 + rnd() * 7, a = (rnd() - 0.5) * 1.1;
    const t = rnd();
    x.strokeStyle = t < 0.42 ? `rgba(52,70,36,${0.25 + rnd() * 0.3})` : t < 0.84 ? `rgba(120,138,82,${0.2 + rnd() * 0.3})` : `rgba(170,160,110,${0.14 + rnd() * 0.22})`;
    x.lineWidth = 0.8 + rnd() * 0.9;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * l, py - Math.cos(a) * l); x.stroke();
  }
  return c;
}

function fadeCanvas() {
  const c = cv(256, 256), x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 52, 128, 128, 127);
  g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#d0d0d0'); g.addColorStop(0.82, '#303030'); g.addColorStop(1, '#000');
  x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return c;
}

/* Druckbild der Kartons: frei gestaltet in den Farben der Packung, Name groß. */
const PACK = {
  'Terremoto': ['#b3141b', '#4a0d10', '#ffd84a'], 'Orcs': ['#2f5a26', '#10200d', '#c4f26a'], 'Corolla Blue': ['#1450b8', '#082050', '#bfe8ff'],
  'Dum Bum': ['#3c3c42', '#17171a', '#ff9040'], 'Uranium': ['#b9d400', '#56630c', '#14160a'], 'Matrix': ['#103a1c', '#04130a', '#63f08c'],
  'Sharp': ['#16232b', '#0a4a52', '#6feaff'], 'Acryl': ['#7a1fa0', '#34104a', '#ffd6ff'], 'Eisblume': ['#bfe6f5', '#6aaecd', '#0d2a3a'],
  'Demonio': ['#8f1114', '#32070a', '#ffbd55'], 'Snowblind Z-1': ['#e6eef3', '#a4bac8', '#12324a'], 'Blitz Rums': ['#f5cc00', '#d49a00', '#17140a'],
  'Funken-Finale': ['#b0121b', '#560910', '#ffd25a'], 'Potok': ['#1a4f9a', '#0c2550', '#ffffff'], 'Discovery': ['#14306a', '#081530', '#ffd24a'],
  'Kameleon': ['#1f7f40', '#0c3a1c', '#ffb878'], 'Wzór': ['#efeee9', '#cbc6b6', '#b3101f'], 'Godny': ['#c8102e', '#650818', '#ffffff'],
  'Fermata 100A': ['#12606a', '#062a2e', '#f0d27a'], 'El Titanio': ['#5a6b32', '#232a14', '#eef2dc'], 'Lametta Luder': ['#c9a227', '#73560c', '#1a1408'],
  'Flashback': ['#5a1a7a', '#230a32', '#ffe14a'], 'Yang': ['#f0f0ee', '#bcbcb8', '#141414'], 'Yin': ['#1c1c1e', '#050506', '#f2f2f2'], 'Mosaik': ['#1d6fb8', '#0a2744', '#ffd84a'], 'Big Bang': ['#d4581a', '#63230a', '#fff2c0'],
  'Gatlinga 570': ['#c9a227', '#6b4f0a', '#1a1408'], 'Wilk': ['#27364a', '#0c141f', '#cfe3ff'], 'Lemon Crossette': ['#e6d21f', '#8f7f0a', '#1b1a08'],
  'Red Crossette': ['#c2201d', '#5c0c0b', '#ffe9c0'], 'Akira': ['#b01646', '#4a0a1e', '#ffd9e6'], 'Kanji': ['#1b1b1f', '#7a0f14', '#f2e6c8'],
  'Scorpio': ['#3b2a6e', '#16102e', '#f2c14a'], 'Flash': ['#f0f0f2', '#b9bcc4', '#15171c'], 'Kilo One': ['#2b2d31', '#0e0f11', '#ff7a1a'],
  'Solar Flare': ['#e8791a', '#7a2f08', '#fff3c8'], 'Untamed Warrior': ['#5b1f1a', '#210b09', '#f0c36a'], 'Nebula': ['#3a2a8c', '#120c3a', '#bfe6ff'],
  'Brokat-Pastell': ['#e7b8c8', '#a8798c', '#3a1f2a'], 'Fingerspitzengefühl': ['#1f6f6a', '#0a2c2a', '#eaf7d0'],
  'Pyroshow 2000': ['#16222c', '#05090d', '#5fd4f2'], 'Screaming Gold 100': ['#c99a1e', '#4a3206', '#fff6d6'], 'Dumbum 50 mm': ['#d8201c', '#3a0606', '#ffffff'],
};
const packOf = it => PACK[it.short] || ['#6f6250', '#3b3328', '#ffffff'];

function fitFont(x, text, maxW, size, weight) {
  let fs = size;
  x.font = `${weight} ${fs}px ${FONT}`;
  while (fs > 9 && x.measureText(text).width > maxW) { fs -= 1; x.font = `${weight} ${fs}px ${FONT}`; }
  return fs;
}

function drawPack(x, W, H, it) {
  const [c1, c2, fg] = packOf(it), h = hash(it.short);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); x.globalAlpha = 0.16; x.strokeStyle = fg; x.fillStyle = fg;
  if (h % 3 === 0) {             // Strahlenkranz
    const cx = W * (0.2 + (h % 7) / 10), cy = H * 0.42, R = Math.hypot(W, H);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.lineTo(cx + Math.cos(a + 0.09) * R, cy + Math.sin(a + 0.09) * R); x.fill(); }
  } else if (h % 3 === 1) {      // schräge Streifen
    x.lineWidth = W * 0.05;
    for (let i = -H; i < W + H; i += W * 0.14) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + H * 0.8, 0); x.stroke(); }
  } else {                       // Sterne
    seed(h);
    for (let i = 0; i < 40; i++) { const px = rnd() * W, py = rnd() * H, r = 2 + rnd() * W * 0.02; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill(); }
  }
  x.restore();
  // Rahmen und Fußleiste
  x.strokeStyle = fg; x.globalAlpha = 0.5; x.lineWidth = Math.max(2, W / 170); x.strokeRect(W * 0.04, H * 0.06, W * 0.92, H * 0.88); x.globalAlpha = 1;
  x.fillStyle = 'rgba(0,0,0,.32)'; x.fillRect(0, H * 0.8, W, H * 0.2);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg;
  if (it.brand) { const fs = fitFont(x, it.brand.toUpperCase(), W * 0.7, Math.min(H * 0.12, W * 0.09), 600); x.globalAlpha = 0.9; x.fillText(it.brand.toUpperCase(), W / 2, H * 0.17 + fs * 0.05); x.globalAlpha = 1; }
  const words = it.short.toUpperCase().split(' ');
  const lines = words.length > 1 && it.short.length > 9 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [it.short.toUpperCase()];
  const size = Math.min(H * (lines.length > 1 ? 0.23 : 0.34), W * 0.3);
  let fs = size; lines.forEach(l => { fs = Math.min(fs, fitFont(x, l, W * 0.84, size, 600)); });
  x.font = `600 ${fs}px ${FONT}`;
  x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = Math.max(2, fs * 0.09);
  const y0 = H * 0.5 - (lines.length - 1) * fs * 0.5;
  lines.forEach((l, i) => { x.strokeText(l, W / 2, y0 + i * fs); x.fillText(l, W / 2, y0 + i * fs); });
  const sub = it.shots ? it.shots + ' SCHUSS' : it.grid ? 'BATTERIE' : '';
  if (sub) { x.fillStyle = 'rgba(255,255,255,.92)'; fitFont(x, sub, W * 0.8, Math.min(H * 0.1, W * 0.08), 500); x.fillText(sub, W / 2, H * 0.905); }
}

function drawTop(it, fi) {
  const S = it.w >= 0.24 ? 512 : 256, W = S, H = Math.max(64, Math.round(S * it.d / it.w));
  const c = cv(W, H), x = c.getContext('2d'), [c1, c2] = packOf(it);
  const base = new THREE.Color(c2).lerp(new THREE.Color('#1a1a1a'), 0.25);
  x.fillStyle = '#' + base.getHexString(); x.fillRect(0, 0, W, H);
  const [nc, nr] = it.grid || [4, 4], cw = W / nc, ch = H / nr, r = Math.min(cw, ch) * 0.39;
  const disc = new THREE.Color(c1).lerp(new THREE.Color('#e9dfcc'), 0.72);
  for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) {
    const px = (i + 0.5) * cw, py = (j + 0.5) * ch;
    x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(px + r * 0.06, py + r * 0.09, r * 1.06, 0, 6.3); x.fill();
    x.fillStyle = '#' + disc.getHexString(); x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = Math.max(1, r * 0.08); x.beginPath(); x.arc(px, py, r * 0.72, 0, 6.3); x.stroke();
  }
  // Markierung an der Seite, an der die Zündschnur herauskommt
  const m = Math.min(W, H) * 0.2, t = Math.min(W, H) * 0.11;
  x.fillStyle = '#f08a24';
  if (fi === 4) x.fillRect(W / 2 - m, H - t, m * 2, t);
  else if (fi === 5) x.fillRect(W / 2 - m, 0, m * 2, t);
  else if (fi === 0) x.fillRect(W - t, H / 2 - m, t, m * 2);
  else x.fillRect(0, H / 2 - m, t, m * 2);
  return c;
}

function tubeLabel(title, sub, c1, c2, fg) {
  const c = cv(512, 256), x = c.getContext('2d');
  x.fillStyle = c1; x.fillRect(0, 0, 512, 256);
  x.fillStyle = c2; x.fillRect(0, 0, 512, 34); x.fillRect(0, 222, 512, 34);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const cx of [128, 384]) {
    x.font = `600 62px ${FONT}`; x.fillText(title, cx, 112);
    x.font = `500 34px ${FONT}`; x.globalAlpha = 0.85; x.fillText(sub, cx, 168); x.globalAlpha = 1;
  }
  return c;
}

function mouthCanvas(rim) {
  const c = cv(128, 128), x = c.getContext('2d');
  x.fillStyle = rim; x.beginPath(); x.arc(64, 64, 64, 0, 6.3); x.fill();
  const g = x.createRadialGradient(64, 70, 6, 64, 64, 52);
  g.addColorStop(0, '#050505'); g.addColorStop(0.8, '#1a1714'); g.addColorStop(1, '#2a2521');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 52, 0, 6.3); x.fill();
  return c;
}

function stripeCanvas(base, line, n) {
  const c = cv(64, 16), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 64, 16);
  x.strokeStyle = line; x.lineWidth = 3;
  for (let i = -1; i < n + 1; i++) { const px = i * 64 / n; x.beginPath(); x.moveTo(px, 16); x.lineTo(px + 64 / n * 0.7, 0); x.stroke(); }
  return c;
}

function tex(name, make) { return TEX[name] || (TEX[name] = make()); }

/* ---------- Material ---------- */
const MAT = {};
const std = (name, opts) => MAT[name] || (MAT[name] = new THREE.MeshStandardMaterial(opts));

function woodMat(i) {
  const tones = ['208,172,122', '196,158,108', '216,184,138'];
  return std('wood' + i, { map: tex('wood' + i, () => ctex(woodCanvas(11 + i * 17, tones[i % 3]))), roughness: 0.82, metalness: 0 });
}
const blockMat = () => std('block', { map: tex('block', () => ctex(woodCanvas(5, '178,146,104'))), roughness: 0.9 });
/** Holzkeil: dunkler als die Palette, damit man ihn unter der Batterie sieht. */
const wedgeMat = () => std('wedge', { map: tex('wedge', () => ctex(woodCanvas(29, '150,104,62'))), roughness: 0.88, side: THREE.DoubleSide });

function boxMats(it, fi) {
  const key = it.short + '|' + fi;
  if (MAT[key]) return MAT[key];
  const S = it.w >= 0.24 ? 512 : 256;
  const mk = (w, h) => { const c = cv(S, Math.max(64, Math.min(1024, Math.round(S * h / w)))); drawPack(c.getContext('2d'), c.width, c.height, it); return ctex(c); };
  const f = tex('pf:' + it.short, () => mk(it.w, it.h)), s = tex('ps:' + it.short, () => mk(it.d, it.h));
  const side = t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0 });
  const mf = side(f), ms = side(s);
  const top = new THREE.MeshStandardMaterial({ map: ctex(drawTop(it, fi)), roughness: 0.7 });
  const bottom = std('boxBottom', { color: 0x7a6a52, roughness: 0.9 });
  return (MAT[key] = [ms, ms, top, bottom, mf, mf]);
}

const TUBE = {
  Crackling: ['#c99a1c', '#3a2c08', '#1a1408', 'CRACKLING'], Plum: ['#6a2c8c', '#2a1038', '#f4e6ff', 'PLUM'], Strobe: ['#e8e6de', '#8f8d86', '#17171a', 'STROBE'],
};
/* Oft gebrauchte Materialien: immer mit ihren Werten anlegen, egal welches Teil zuerst gebaut wird. */
const darkMat = () => std('dark', { color: 0x1c1a18, roughness: 0.8 });
const mouthMat = () => std('mouth', { map: tex('mouth', () => ctex(mouthCanvas('#b9a27c'))), roughness: 0.9 });
const paperMat = () => std('paper', { color: 0xe6dfcf, roughness: 0.9 });
function tubeMats(tint) {
  const k = 'tube:' + tint;
  if (MAT[k]) return MAT[k];
  const [c1, c2, fg, sub] = TUBE[tint] || TUBE.Strobe;
  const side = new THREE.MeshStandardMaterial({ map: ctex(tubeLabel('BUJNY', sub, c1, c2, fg)), roughness: 0.6 });
  return (MAT[k] = [side, mouthMat(), darkMat()]);
}
const FAN = { tk: ['#c5c9cf', 0.35], kk: ['#b3261c', 0], ss: ['#e3b52a', 0], rl: ['#2f5fb3', 0] };
function fanMats(tint) {
  const [col, metal] = FAN[tint] || FAN.ss;
  return [std('fan:' + tint, { color: new THREE.Color(col), roughness: 0.5, metalness: metal }), mouthMat(), darkMat()];
}
/* Farben der Kleinteile am Boden, nach dem Ton aus den Plandaten */
const BENGAL = { rot: '#c8322d', blau: '#2d57c8', lila: '#7b3fb5' };
const STROBE = { weiss: '#e9e7df', rot: '#c9342e', gruen: '#2f9a4c', gelb: '#e3c32f', gnome: '#e07b1f' };
const CONE = { gold: [0xc9962a, 0.7, 0.32], silber: [0xc7cbd1, 0.75, 0.3], neon: [0xa6e22e, 0.05, 0.5] };
const KAN = { gold: '#c9962a', gruen: '#2f9a4c' };

/* ---------- Geometrie ---------- */
const UP = new THREE.Vector3(0, 1, 0);
/** Zieht ein Profil an einer Linie entlang (Zündschnur als Rohr, Tapematch als Band). */
function sweep(pts, prof, uvScale) {
  const n = pts.length, m = prof.length, pos = [], uv = [], idx = [];
  const V = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
  let side = new THREE.Vector3(1, 0, 0), dist = 0;
  for (let i = 0; i < n; i++) {
    const a = V[Math.max(i - 1, 0)], b = V[i], c = V[Math.min(i + 1, n - 1)];
    const d1 = b.clone().sub(a), d2 = c.clone().sub(b);
    if (d1.lengthSq() < 1e-12) d1.copy(d2);
    if (d2.lengthSq() < 1e-12) d2.copy(d1);
    d1.normalize(); d2.normalize();
    const t = d1.clone().add(d2); if (t.lengthSq() < 1e-9) t.copy(d2); t.normalize();
    const s = new THREE.Vector3().crossVectors(t, UP);
    if (s.lengthSq() < 1e-4) s.copy(side); else { s.normalize(); if (i > 0 && s.dot(side) < -0.2) s.negate(); side = s.clone(); }
    const nrm = new THREE.Vector3().crossVectors(s, t).normalize();
    if (nrm.y < 0 && Math.abs(t.y) < 0.9) nrm.negate();
    const miter = Math.min(1.6, 1 / Math.sqrt(Math.max(0.3, (1 + d1.dot(d2)) / 2)));
    if (i > 0) dist += b.distanceTo(a);
    for (let j = 0; j < m; j++) {
      const u = prof[j][0] * miter, v = prof[j][1];
      pos.push(b.x + s.x * u + nrm.x * v, b.y + s.y * u + nrm.y * v, b.z + s.z * u + nrm.z * v);
      uv.push(dist * uvScale, j / m);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const circle = (r, n = 8) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r + r]);
const band = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];

/** Eckige Linien leicht abrunden, damit Schnüre natürlich liegen. */
function soften(pts) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const la = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), lc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    const r = Math.min(0.025, la * 0.35, lc * 0.35);
    if (r < 0.004) { out.push(b); continue; }
    const p1 = b.map((v, k) => v + (a[k] - v) * r / la), p2 = b.map((v, k) => v + (c[k] - v) * r / lc);
    out.push(p1, b.map((v, k) => (p1[k] + p2[k] + v * 2) / 4), p2);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/* Visco ist klar rot und dicker als in echt: Jede Verzögerung soll man sofort sehen. Tapematch bleibt ocker. */
const FUSE_MAT = {
  vi: () => std('f:vi', { map: tex('f:vi', () => ctex(stripeCanvas('#e0262b', '#a3151a', 4), [1, 1])), roughness: 0.7, emissive: 0x4a0608, side: THREE.DoubleSide }),
  tm: () => std('f:tm', { map: tex('f:tm', () => ctex(stripeCanvas('#c59a5c', '#b08748', 2), [1, 1])), roughness: 0.6, side: THREE.DoubleSide }),
  lead: () => std('f:lead', { color: 0xe8d66a, roughness: 0.5, side: THREE.DoubleSide }),
};
/** Leitungen am Boden liegen auf den Nestbrettern auf, nicht darin: fein teilen und über einem Brett anheben. */
function drape(pts, boards) {
  if (!boards || !boards.length || !pts.some(p => p[1] < 0.03)) return pts;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    if (i) {
      const b = pts[i - 1], L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), n = Math.min(400, Math.floor(L / 0.02));
      for (let j = 1; j < n; j++) { const u = j / n; out.push([b[0] + (a[0] - b[0]) * u, b[1] + (a[1] - b[1]) * u, b[2] + (a[2] - b[2]) * u]); }
    }
    out.push(a.slice());
  }
  for (const p of out) {
    if (p[1] > 0.03) continue;
    for (const b of boards) if (p[0] > b.x0 - 0.006 && p[0] < b.x1 + 0.006 && p[2] > b.z0 - 0.006 && p[2] < b.z1 + 0.006) { p[1] = Math.max(p[1], b.h + 0.0025); break; }
  }
  return out;
}
/** Breite in echt (m) und Mindestbreite im Bild (px). Aus der Ferne werden die Leitungen dicker gezeichnet, damit man sie noch sieht. */
const FUSE_W = { tm: [0.022, 3], vi: [0.013, 3.4], lead: [0.0048, 2] };
const FUSE_LV = [1, 1.5, 2, 3, 4, 6, 8, 12];
function fuseGeo(f, boards, s = 1) {
  const pts = f.kind === 'lead' ? soften(f.pts) : drape(soften(f.pts), boards);
  if (f.kind === 'tm') return sweep(pts, band(0.022 * s, 0.005 * Math.min(s, 3)), 45);
  if (f.kind === 'vi') return sweep(pts, circle(0.0065 * s, 10), 70);
  return sweep(pts, circle(0.0024 * s, 6), 1);
}

/* ---------- Teile bauen ---------- */
const GEO = {};
const geo = (k, make) => GEO[k] || (GEO[k] = make());

const rad = d => d * Math.PI / 180;

/** Holzkeil unter einer gekippten Batterie: Dreieck von der tiefen zur hohen Unterkante. */
function wedgeGeo(w, h, d, tilt) {
  const a = Math.abs(tilt), sg = Math.sign(tilt), lift = w * Math.sin(a);
  const lo = sg * (w / 2 * Math.cos(a) - h / 2 * Math.sin(a)), hi = -sg * (w / 2 * Math.cos(a) + h / 2 * Math.sin(a));
  const s = new THREE.Shape();
  s.moveTo(lo, 0); s.lineTo(hi, lift); s.lineTo(hi, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d * 0.92, bevelEnabled: false });
  g.translate(0, 0, -d * 0.46);
  return g;
}

function buildItem(it) {
  const [x, y, z] = it.pos, g = new THREE.Group();
  g.position.set(x, y, z);
  const add = (mesh, cast = true) => { mesh.castShadow = cast; mesh.receiveShadow = true; g.add(mesh); return mesh; };
  const tilt = it.tilt ? rad(it.tilt) : 0;      // plus = nach rechts (+X), Drehung um die Tiefenachse
  let top = it.h;
  if (it.kind === 'box') {
    const dx = it.fp[0] - x, dz = it.fp[2] - z, fi = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : (dz > 0 ? 4 : 5);
    const m = add(new THREE.Mesh(new RoundedBoxGeometry(it.w, it.h, it.d, 2, Math.min(0.006, it.w * 0.05)), boxMats(it, fi)));
    if (tilt) {
      const a = Math.abs(tilt);
      top = it.w * Math.sin(a) + it.h * Math.cos(a);
      m.rotation.z = -tilt; m.position.y = top / 2;      // die tiefe Unterkante steht auf, die hohe liegt auf dem Keil
      const wd = add(new THREE.Mesh(wedgeGeo(it.w, it.h, it.d, tilt), wedgeMat()));
      wd.userData.wedge = true;
    } else m.position.y = it.h / 2;
  } else if (it.kind === 'tube') {
    const m = add(new THREE.Mesh(geo('tube', () => new THREE.CylinderGeometry(0.0325, 0.0325, 0.25, 28)), tubeMats(it.tint)));
    m.position.y = 0.125; m.rotation.y = -Math.PI / 2;
    const foot = add(new THREE.Mesh(geo('foot', () => new THREE.BoxGeometry(0.085, 0.01, 0.085)), darkMat()));
    foot.position.y = 0.005;
  } else if (it.kind === 'fan' || it.kind === 'rfan') {
    const isR = it.kind === 'rfan', n = it.n, step = isR ? 6 : 8, pitch = isR ? 0.04 : 0.034, bh = 0.018, mats = fanMats(it.tint);
    const board = add(new THREE.Mesh(new THREE.BoxGeometry(it.w, bh, it.d), woodMat(1))); board.position.y = bh / 2;
    const tg = geo('fan:' + it.tint, () => new THREE.CylinderGeometry(it.td / 2, it.td / 2, it.h, 14));
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2, a = -k * step * Math.PI / 180;
      const t = add(new THREE.Mesh(tg, mats));
      t.rotation.z = a; t.position.set(k * pitch - Math.sin(a) * it.h / 2, bh + Math.cos(a) * it.h / 2 - 0.003, 0);
    }
    top = it.h + bh;
  } else if (it.kind === 'bengal') {
    const m = add(new THREE.Mesh(geo('bengal:' + it.w + ':' + it.h, () => new THREE.CylinderGeometry(it.w / 2, it.w / 2, it.h, 18)), [std('bengal:' + it.tint, { color: new THREE.Color(BENGAL[it.tint] || BENGAL.rot), roughness: 0.6 }), paperMat(), darkMat()]));
    m.position.y = it.h / 2;
  } else if (it.kind === 'strobe') {
    const m = add(new THREE.Mesh(geo('strobe:' + it.w + ':' + it.h, () => new THREE.CylinderGeometry(it.w / 2 * 0.92, it.w / 2, it.h, 20)), [std('strobe:' + it.tint, { color: new THREE.Color(STROBE[it.tint] || STROBE.weiss), roughness: 0.55 }), paperMat(), darkMat()]));
    m.position.y = it.h / 2;
  } else if (it.kind === 'cone') {
    const [col, metal, rough] = CONE[it.tint] || CONE.gold, bh = Math.min(0.012, it.h * 0.08);
    const m = add(new THREE.Mesh(geo('cone:' + it.w + ':' + it.h, () => new THREE.CylinderGeometry(Math.max(0.006, it.w * 0.11), it.w / 2, it.h - bh, 32)), std('cone:' + it.tint, { color: col, roughness: rough, metalness: metal })));
    m.position.y = bh + (it.h - bh) / 2;
    const b = add(new THREE.Mesh(geo('coneBase:' + it.w, () => new THREE.CylinderGeometry(it.w / 2 + 0.004, it.w / 2 + 0.004, bh, 32)), darkMat())); b.position.y = bh / 2;
    if (tilt) {      // kleine Fontäne im Strauß: um den Fuß zur Seite geneigt
      const a = Math.abs(tilt), r = it.w / 2 + 0.004;
      for (const o of [m, b]) { const py = o.position.y; o.rotation.z = -tilt; o.position.set(Math.sin(tilt) * py, Math.cos(a) * py + Math.sin(a) * r, 0); }
      top = Math.cos(a) * it.h + Math.sin(a) * r;
    }
  } else if (it.kind === 'bell') {
    const m = add(new THREE.Mesh(geo('bell', () => new THREE.CylinderGeometry(0.04, 0.04, 0.16, 22)), [std('bell', { color: 0x7d4fb0, roughness: 0.55 }), mouthMat(), darkMat()]));
    m.position.y = 0.08;
    const foot = add(new THREE.Mesh(geo('foot', () => new THREE.BoxGeometry(0.085, 0.01, 0.085)), darkMat())); foot.position.y = 0.005;
  } else if (it.kind === 'kan') {
    // kleiner Würfel, steht auf dem Brett
    const m = add(new THREE.Mesh(geo('kan:' + it.w, () => new RoundedBoxGeometry(it.w, it.h, it.d, 2, 0.004)), std('kan:' + (it.tint || ''), { color: new THREE.Color(KAN[it.tint] || '#8d2c1f'), roughness: 0.7 })));
    m.position.y = it.h / 2;
    const cap = add(new THREE.Mesh(geo('kanCap:' + it.w, () => new THREE.BoxGeometry(it.w * 0.5, 0.003, it.d * 0.5)), darkMat()), false); cap.position.y = it.h + 0.0015;
  } else if (it.kind === 'kette') {
    const n = Math.round(it.h / 0.016), inst = new THREE.InstancedMesh(geo('cracker', () => new THREE.CylinderGeometry(0.0045, 0.0045, 0.04, 8)), std('cracker', { color: 0xc2302a, roughness: 0.6 }), n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) { const l = i % 2 ? 1 : -1; e.set(0, 0, l * 1.05); q.setFromEuler(e); M.compose(new THREE.Vector3(l * 0.017, (i + 0.5) * it.h / n, 0), q, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(i, M); }
    add(inst);
    const braid = add(new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, it.h, 6), std('string', { color: 0x8a7a62, roughness: 1 })), false); braid.position.y = it.h / 2;
  }
  g.traverse(o => { if (o.isMesh) { o.userData.sel = 'b:' + it.id; o.userData.layer = 'teile'; } });
  g.userData.sel = 'b:' + it.id;
  g.userData.top = y + top;
  return g;
}

/** Kurze eigene Zündschnur vom Teil bis zur Leitung. */
function stubGeo(it) {
  if (it.kind === 'kette') return null;
  const [x, y, z] = it.pos, dx = it.fp[0] - x, dz = it.fp[2] - z, L = Math.hypot(dx, dz);
  if (L < 0.012) return null;
  const ux = dx / L, uz = dz / L, r = it.kind === 'box' ? (Math.abs(ux) > Math.abs(uz) ? it.w / 2 : it.d / 2) : (it.kind === 'fan' || it.kind === 'rfan') ? it.d / 2 : it.w / 2;
  if (L - r < 0.004) return null;
  const y0 = y + Math.min(0.022, it.h * 0.5), y1 = Math.max(it.fp[1], y + 0.004);      // am Boden endet sie auf dem Brett, nicht darin
  return sweep([[x + ux * r, y0, z + uz * r], [x + ux * (r + (L - r) * 0.5), Math.max(y1, y + 0.012), z + uz * (r + (L - r) * 0.5)], [it.fp[0], y1, it.fp[2]]], circle(0.003, 6), 90);
}

function buildPallet(k) {
  const g = new THREE.Group(); g.position.set(k.x, 0, k.z);
  const TOP = [[-0.3275, 0.145], [-0.1625, 0.10], [0, 0.145], [0.1625, 0.10], [0.3275, 0.145]], BOT = [[-0.35, 0.10], [0, 0.145], [0.35, 0.10]], BX = [-0.5275, 0, 0.5275];
  let i = 0;
  const part = (w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.userData.sel = 'p'; m.userData.layer = 'bau'; g.add(m); };
  for (const [z, w] of BOT) part(1.2, 0.022, w, 0, 0.011, z, woodMat(i++ % 3));
  for (const x of BX) for (const [z, w] of BOT) part(0.145, 0.078, w, x, 0.061, z, blockMat());
  for (const x of BX) part(0.145, 0.022, 0.8, x, 0.111, 0, woodMat(i++ % 3));
  for (const [z, w] of TOP) part(1.2, 0.022, w, 0, 0.133, z, woodMat(i++ % 3));
  return g;
}

function buildRack(r) {
  const g = new THREE.Group(), L = r.x1 - r.x0, cx = (r.x0 + r.x1) / 2;
  const a = new THREE.Mesh(new THREE.BoxGeometry(L, r.h, r.d), woodMat(2)); a.position.set(cx, r.h / 2, r.z);
  const b = new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, 0.018), woodMat(0)); b.position.set(cx, r.h + 0.03, r.z + r.d / 2 - 0.009);
  for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; m.userData.sel = 'r'; m.userData.layer = 'bau'; g.add(m); }
  return g;
}

/** Brett eines Bodennests: flach, alle Teile des Nests stehen darauf. */
function buildBoard(b) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0, b.h, b.z1 - b.z0), woodMat(b.n % 3));
  m.position.set((b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2);
  m.castShadow = m.receiveShadow = true; m.userData.sel = 'n:' + b.n; m.userData.layer = 'bau';
  return m;
}

function buildModule(mo) {
  const g = new THREE.Group(); g.position.set(mo.pos[0], 0, mo.pos[2]);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.14), woodMat(1)); base.position.y = 0.01;
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.093, 0.024, 0.07, 2, 0.004), std('modul', { color: 0x1d2024, roughness: 0.45 })); box.position.y = 0.032;
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.14, 6), darkMat()); ant.position.set(0.035, 0.11, 0.02);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), std('led', { color: 0xd22d2d, emissive: 0x551010 })); led.position.set(-0.03, 0.045, 0.02);
  for (const m of [base, box, ant, led]) { m.castShadow = true; m.receiveShadow = true; m.userData.sel = 'm:' + mo.id; m.userData.layer = 'z'; g.add(m); }
  return g;
}

function buildTalon(k) {
  const lp = k.leadF.pts, e = lp[lp.length - 1], dx = e[0] - k.V[0], dz = e[2] - k.V[2], L = Math.hypot(dx, dz) || 1, g = new THREE.Group();
  g.position.set(k.V[0], k.V[1], k.V[2]); g.rotation.y = -Math.atan2(dz / L, dx / L);
  const an = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.05, 8), FUSE_MAT.vi()); an.rotation.z = Math.PI / 2; an.position.set(0.012, 0.004, 0);
  const cl = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.011, 0.013, 2, 0.002), std('talon', { color: 0xf3f1ea, roughness: 0.4 })); cl.position.set(0.038, 0.006, 0);
  const dt = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.003, 0.009), std('talonRed', { color: 0xc8262b, roughness: 0.4 })); dt.position.set(0.038, 0.0125, 0);
  for (const m of [an, cl, dt]) { m.castShadow = true; m.userData.sel = 't'; m.userData.layer = 'z'; g.add(m); }
  return g;
}

/* ---------- Bühne ---------- */
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function lights(scene, center, radius) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6f7a5c, 0.45));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.7);
  sun.position.set(center.x - radius * 0.9, radius * 1.9, center.z + radius * 1.2);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const c = sun.shadow.camera; c.left = -radius; c.right = radius; c.top = radius; c.bottom = -radius; c.near = 0.1; c.far = radius * 6;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  return sun;
}

let envTex = null;
function environment(renderer) {
  if (envTex && envTex.renderer === renderer) return envTex.tex;
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  envTex = { renderer, tex: t };
  return t;
}

/**
 * Baut das 3D-Bild einer Einheit (Palette mit Rohrbrett und Bodenreihe) in den Container.
 * Liefert Funktionen für Hervorhebung, Ansicht und Beschriftung.
 */
export async function createStage(container, keyId, opts = {}) {
  if (document.fonts && document.fonts.load) { try { await document.fonts.load('600 40px "Barlow Condensed"'); } catch (e) { /* Ersatzschrift */ } }
  const k = P.KEY[keyId];
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas';
  const tagLayer = document.createElement('div');
  tagLayer.className = 'stage-tags';
  container.append(canvas, tagLayer);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.environment = environment(renderer);
  scene.environmentIntensity = 0.45;
  const bg = new THREE.Color(cssVar('--stage') || '#e9ebe7');
  scene.background = bg;

  /* Inhalt */
  const objs = {};        // sel -> Object3D
  const pick = [];
  const reg = (o, sel) => { objs[sel] = o; scene.add(o); o.traverse(m => { if (m.isMesh) pick.push(m); }); };
  const bounds = new THREE.Box3();
  /* Jedes Teil gehört zu einer von fünf Ebenen (userData.layer), die sich einzeln ausblenden lassen:
     bau = Palette, Rohrbrett, Nestbretter · teile = Batterien und alle Effekte · tm = Tapematch · vi = Visco · z = Talon, Leitung, Modul */
  reg(buildPallet(k), 'p');
  const rg = new THREE.Group(); (k.racks || []).forEach(r => rg.add(buildRack(r))); reg(rg, 'r');
  bounds.expandByObject(objs.p); if (rg.children.length) bounds.expandByObject(rg);
  for (const b of k.boards || []) { const o = buildBoard(b); reg(o, 'n:' + b.n); bounds.expandByObject(o); }
  const stubs = [];
  for (const it of k.items) {
    const o = buildItem(it); reg(o, 'b:' + it.id); bounds.expandByObject(o);
    const sg = stubGeo(it); if (sg) { const m = new THREE.Mesh(sg, std('stub', { color: 0x6f8f5a, roughness: 0.9, side: THREE.DoubleSide })); m.userData.sel = 'b:' + it.id; m.userData.stub = true; m.userData.layer = 'teile'; scene.add(m); stubs.push([it.id, m]); }
  }
  const fuseM = [];       // Leitungen mit ihren Geometrien je Dicke-Stufe
  for (const f of k.fuses) {
    const g1 = fuseGeo(f, k.boards), m = new THREE.Mesh(g1, FUSE_MAT[f.kind]());
    m.castShadow = f.kind !== 'lead'; m.receiveShadow = true; m.userData.sel = 'f:' + f.id; m.userData.layer = f.kind === 'lead' ? 'z' : f.kind;
    reg(m, 'f:' + f.id);
    fuseM.push({ m, f, lv: 1, geos: { 1: g1 } });
    if (f.kind !== 'lead') bounds.expandByObject(m);
  }
  reg(buildTalon(k), 't');
  const mod = P.MOD[k.mod];
  reg(buildModule(mod), 'm:' + mod.id);

  /* Boden: Rasenstück, das zum Rand hin im Hintergrund aufgeht */
  const center = bounds.getCenter(new THREE.Vector3()); center.y = 0;
  const size = bounds.getSize(new THREE.Vector3());
  const R = Math.max(size.x, size.z) * 0.5 + Math.max(2.2, k.lead + 0.6);
  const gt = tex('grass', () => ctex(grassCanvas(), [1, 1])).clone(); gt.needsUpdate = true; gt.repeat.set(R * 1.6, R * 1.6);
  const am = new THREE.CanvasTexture(fadeCanvas());
  const ground = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshStandardMaterial({ map: gt, alphaMap: am, transparent: true, roughness: 1, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(center.x, -0.002, center.z); ground.receiveShadow = true; ground.renderOrder = -1;
  scene.add(ground);
  const sun = lights(scene, center, Math.max(size.x, size.z) * 0.75 + 1.2);

  /* Kamera */
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.12;
  controls.minDistance = 0.35; controls.maxDistance = R * 3.2;
  controls.maxPolarAngle = Math.PI * 0.495; controls.minPolarAngle = 0.02;
  controls.zoomToCursor = true;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

  const DIRS = {
    iso: new THREE.Vector3(-0.42, 0.62, 1).normalize(),
    top: new THREE.Vector3(0, 1, 0.0015).normalize(),
    front: new THREE.Vector3(0, 0.22, 1).normalize(),
  };
  let frames = 0, anim = null, disposed = false, raf = 0, curDir = 'iso';
  const invalidate = (n = 2) => { frames = Math.max(frames, n); if (!raf && !disposed) raf = requestAnimationFrame(loop); };

  function boxOf(sels) {
    const b = new THREE.Box3();
    (sels || []).forEach(s => { const o = objs[s]; if (o) b.expandByObject(o); });
    return b.isEmpty() ? bounds.clone() : b;
  }
  const fr = new THREE.Vector3(), fu = new THREE.Vector3(), fv = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /** Stellt die Kamera so, dass der Kasten das Bild füllt. pad = halbe Mindestbreite in Metern. */
  function frame(box, dirName, instant, pad) {
    curDir = dirName || curDir;
    const dir = DIRS[curDir], b = box.clone(), sz = b.getSize(new THREE.Vector3()), min = pad || 0.2;
    b.expandByVector(new THREE.Vector3(Math.max(0, min - sz.x / 2), 0, Math.max(0, min - sz.z / 2)));
    const c = b.getCenter(new THREE.Vector3());
    fr.crossVectors(UP, dir).normalize(); fu.crossVectors(dir, fr).normalize();
    const tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect;
    /* Oben liegt die Filterleiste (opts.tagTop Pixel): das Motiv passt in die Fläche darunter und rückt um die halbe Leiste nach unten. */
    /* In der Draufsicht liegen unten links und rechts Knöpfe genau über den Ecken der Palette: das Motiv bleibt ein Stück darüber. */
    const hC = canvas.clientHeight || 1, topPx = Math.min(opts.tagTop || 0, hC * 0.4), botPx = opts.uiBottom && curDir === 'top' ? 28 : 0, vfit = 1.24 * hC / (hC - topPx - botPx);
    let dist = 0.5;
    for (let i = 0; i < 8; i++) {
      fv.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(c);
      const z = fv.dot(dir);
      dist = Math.max(dist, z + Math.abs(fv.dot(fr)) / th * 1.1, z + Math.abs(fv.dot(fu)) / tv * vfit);
    }
    c.addScaledVector(fu, (topPx - botPx) / hC * tv * dist);
    const pos = c.clone().addScaledVector(dir, dist);
    if (instant || opts.still) { camera.position.copy(pos); controls.target.copy(c); controls.update(); invalidate(); return; }
    anim = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: pos, q1: c, dur: 520 };
    invalidate(60);
  }

  /* Hervorheben: alles andere tritt zurück */
  const ghost = new THREE.MeshStandardMaterial({ color: bg.clone().lerp(new THREE.Color(0x808080), 0.35), roughness: 1, transparent: true, opacity: 0.32, depthWrite: false });
  let focusSet = null;
  function setFocus(sels) {
    focusSet = sels && sels.length ? new Set(sels) : null;
    scene.traverse(o => {
      if (!o.isMesh || !o.userData.sel) return;
      if (!o.userData.mat0) o.userData.mat0 = o.material;
      const sel = o.userData.sel;
      const keep = !focusSet || focusSet.has(sel) || sel === 'p' && focusSet.has('p*') || sel === 'r' && focusSet.has('r*') || sel.startsWith('n:') && focusSet.has('n*');
      o.material = keep ? o.userData.mat0 : ghost;
      o.castShadow = keep && sel !== 'f:' + k.id + '-lead';
      o.renderOrder = keep ? 0 : 1;
    });
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  }

  /* Ebenen ein- und ausblenden (Filter im Bild). Fehlt eine Ebene in der Angabe, bleibt sie sichtbar. */
  const LAYERS = ['tm', 'vi', 'z', 'teile', 'bau'];
  let layerVis = { tm: true, vi: true, z: true, teile: true, bau: true };
  function setLayers(v) {
    LAYERS.forEach(l => { layerVis[l] = !v || v[l] !== false; });
    scene.traverse(o => { if (o.isMesh && o.userData.layer) o.visible = layerVis[o.userData.layer]; });
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  }

  /* Beschriftung als HTML über dem Bild: immer scharf, immer gleich groß */
  let tags = [];
  const v3 = new THREE.Vector3();
  function setTags(list) {
    tagLayer.textContent = '';
    tags = (list || []).map(t => {
      const el = document.createElement('div');
      el.className = 'tag ' + (t.cls || '');
      el.textContent = t.text;
      tagLayer.append(el);
      return { el, at: new THREE.Vector3(t.at[0], t.at[1], t.at[2]), w: 0, h: 0, first: t.cls === 'vi' && !t.late };      // late: rotes Schild, das den Stücken der Kette den Vortritt lässt
    });
    tags.forEach(t => { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; });
    invalidate();
  }
  function placeTags() {
    const w = canvas.clientWidth, h = canvas.clientHeight, placed = [], lines = [];
    const list = tags.map(t => { v3.copy(t.at).project(camera); return { t, x: (v3.x * 0.5 + 0.5) * w, y: (-v3.y * 0.5 + 0.5) * h, z: v3.z }; }).sort((a, b) => (b.t.first - a.t.first) || a.y - b.y);      // Visco-Schilder zuerst: sie bekommen den besten Platz
    /* Die Knöpfe unten links und rechts gelten als belegt, dort steht kein Schild. */
    if (opts.uiBottom) placed.push({ x: 4, y: h - 56, w: 144, h: 52 }, { x: w - 56, y: h - 56, w: 52, h: 52 });
    const top = opts.tagTop || 2;       // oben frei lassen, dort liegt die Filterleiste
    for (const p of list) {
      const t = p.t;
      if (p.z > 1 || p.x < -20 || p.x > w + 20 || p.y < -10 || p.y > h + 30) { t.el.style.visibility = 'hidden'; continue; }
      const xc = clampN(p.x - t.w / 2, 4, w - t.w - 4), y0 = p.y - t.h - 9;
      /* Hinweislinie eines Schilds über oder unter seinem Punkt. Schilder daneben haben nur einen kurzen Strich. */
      const lineOf = (x, y, mode) => (mode === 'right' || mode === 'left' ? null : { x: x + clampN(p.x - x, 6, t.w - 6), y0: mode === 'below' ? p.y : y + t.h, y1: mode === 'below' ? y : p.y });
      /* Frei ist ein Platz nur, wenn das Schild kein anderes Schild und keine fremde Hinweislinie berührt und die eigene Linie kein Schild kreuzt.
         So ist jedes gezeigte Schild ganz lesbar. Findet sich kein freier Platz, bleibt das Schild weg, statt halb verdeckt zu stehen
         (aus "49 cm" würde sonst "9 cm"). Beim Heranzoomen erscheint es. */
      const free = (x, y, mode) => {
        if (x < 4 || x + t.w > w - 4 || y < top || y + t.h > h - 2) return false;
        if (placed.some(q => x < q.x + q.w + 3 && x + t.w + 3 > q.x && y < q.y + q.h + 2 && y + t.h + 2 > q.y)) return false;
        if (lines.some(l => l.x > x - 3 && l.x < x + t.w + 3 && l.y1 > y - 1 && l.y0 < y + t.h + 1)) return false;
        const l = lineOf(x, y, mode);
        return !(l && placed.some(q => l.x > q.x - 2 && l.x < q.x + q.w + 2 && l.y1 > q.y && l.y0 < q.y + q.h));
      };
      /* Reihenfolge der Versuche: über dem Punkt, rechts daneben, links daneben, weiter oben, darunter. */
      const xs = [xc, clampN(p.x - 10, 4, w - t.w - 4), clampN(p.x - t.w + 10, 4, w - t.w - 4)];      // mittig, nach rechts versetzt, nach links versetzt
      const tries = [[xc, y0, ''], [p.x + 9, p.y - t.h / 2, 'right'], [p.x - t.w - 9, p.y - t.h / 2, 'left'], [xs[1], y0, ''], [xs[2], y0, '']];
      for (let i = 1; i <= 7; i++) for (const x of xs) tries.push([x, y0 - i * (t.h + 3), '']);
      for (let i = 0; i <= 7; i++) for (const x of xs) tries.push([x, p.y + 10 + i * (t.h + 3), 'below']);
      /* Letzter Ausweg: schräg daneben, eine oder zwei Zeilen tiefer oder höher. Das Schild steht dann noch direkt am Stück. */
      for (const dy of [t.h + 3, -(t.h + 3), 2 * (t.h + 3), -2 * (t.h + 3)]) tries.push([p.x + 9, p.y - t.h / 2 + dy, 'right'], [p.x - t.w - 9, p.y - t.h / 2 + dy, 'left']);
      const c = tries.find(c => free(c[0], c[1], c[2]));
      if (!c) { t.el.style.visibility = 'hidden'; continue; }
      const [x, y, mode] = c, l = lineOf(x, y, mode);
      placed.push({ x, y, w: t.w, h: t.h }); if (l) lines.push(l);
      for (const m of ['below', 'right', 'left']) t.el.classList.toggle(m, mode === m);
      t.el.style.visibility = 'visible';
      t.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      t.el.style.setProperty('--px', Math.round(clampN(p.x - x, 6, t.w - 6)) + 'px');
      t.el.style.setProperty('--drop', Math.round(Math.max(0, mode === 'below' ? y - p.y : p.y - y - t.h)) + 'px');
    }
  }
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    invalidate();
  }
  /** Leitungen bleiben auch aus der Ferne sichtbar: unter der Mindestbreite im Bild wird die nächste Dicke-Stufe gezeichnet. Nah dran stimmt die Dicke wieder. */
  function fatten() {
    const h = canvas.clientHeight; if (!h) return;
    const pxm = h / (2 * Math.tan(camera.fov * Math.PI / 360) * Math.max(0.05, camera.position.distanceTo(controls.target)));
    let changed = false;
    for (const e of fuseM) {
      const [w, px] = FUSE_W[e.f.kind], want = px / (w * pxm), lv = FUSE_LV.find(l => l >= want) || FUSE_LV[FUSE_LV.length - 1];
      if (lv === e.lv) continue;
      e.lv = lv; e.m.geometry = e.geos[lv] || (e.geos[lv] = fuseGeo(e.f, k.boards, lv)); changed = true;
    }
    if (changed) renderer.shadowMap.needsUpdate = true;
  }
  function loop(now) {
    raf = 0;
    if (disposed) return;
    if (anim) {
      const u = clampN((now - anim.t0) / anim.dur, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      camera.position.lerpVectors(anim.p0, anim.p1, e); controls.target.lerpVectors(anim.q0, anim.q1, e);
      if (u >= 1) anim = null; else frames = Math.max(frames, 2);
    }
    controls.update();
    fatten();
    renderer.render(scene, camera);
    placeTags();
    if (--frames > 0) raf = requestAnimationFrame(loop);
  }
  controls.addEventListener('change', () => invalidate(2));
  controls.addEventListener('start', () => { anim = null; invalidate(30); });
  controls.addEventListener('end', () => invalidate(40));

  /* Antippen */
  let down = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => {
    if (!down || !opts.onPick) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved > 8 || dt > 500) return;
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); ray.params.Line = { threshold: 0.02 };
    const hits = ray.intersectObjects(pick, false).filter(h => h.object.visible && (h.object.material !== ghost || !focusSet));
    const hit = hits.find(h => /^[bf]:|^t$/.test(h.object.userData.sel)) || hits[0];      // Teile, Schnüre und der Talon gehen vor Palette und Brett
    opts.onPick(hit ? hit.object.userData.sel : null);
  });

  const ro = new ResizeObserver(resize); ro.observe(container);
  resize();
  renderer.shadowMap.needsUpdate = true;
  frame(bounds, 'iso', true);

  return {
    k, objs, bounds, canvas,
    setFocus, setTags, setLayers,
    layers: () => Object.assign({}, layerVis),
    view: (name, sels, instant, pad) => frame(boxOf(sels), name, instant, pad),
    posOf(sel) { const o = objs[sel]; if (!o) return null; const b = new THREE.Box3().setFromObject(o); const c = b.getCenter(new THREE.Vector3()); return [c.x, b.max.y, c.z]; },
    renderNow() { controls.update(); fatten(); renderer.render(scene, camera); placeTags(); },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      scene.traverse(o => { if (o.isMesh && o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); });
      fuseM.forEach(e => Object.values(e.geos).forEach(g => g.dispose()));
      ground.material.dispose(); gt.dispose(); am.dispose(); ghost.dispose();
      renderer.dispose(); renderer.forceContextLoss();
      canvas.remove(); tagLayer.remove();
      if (envTex && envTex.renderer === renderer) envTex = null;
    },
  };
}

/** Einzelbild eines Teils mit durchsichtigem Hintergrund (für die Teilebilder beim Bauen der App). */
export async function renderPart(it, px = 480) {
  if (document.fonts && document.fonts.load) { try { await document.fonts.load('600 40px "Barlow Condensed"'); } catch (e) { /* egal */ } }
  const canvas = cv(px, px);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(px, px, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = environment(renderer); scene.environmentIntensity = 0.6;
  const o = buildItem(Object.assign({}, it, { pos: [0, 0, 0], fp: [0, 0, it.d / 2 + 0.05], host: 1, tilt: 0 }));      // Teilebild immer gerade stehend
  scene.add(o);
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const r = Math.max(0.06, s.length() / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(r * 8, r * 8), new THREE.ShadowMaterial({ opacity: 0.28 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a80, 0.6));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2); sun.position.set(-r * 2, r * 4.2, r * 3); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -r * 2; sc.right = sc.top = r * 2; sc.near = 0.01; sc.far = r * 12; sun.shadow.radius = 6; sun.shadow.normalBias = 0.004;
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.01, 50);
  const dist = r * 1.08 / Math.sin(12 * Math.PI / 180);
  camera.position.copy(c).addScaledVector(new THREE.Vector3(-0.55, 0.5, 1).normalize(), dist); camera.lookAt(c);
  renderer.render(scene, camera);
  const url = canvas.toDataURL('image/png');
  renderer.dispose(); renderer.forceContextLoss();
  if (envTex && envTex.renderer === renderer) envTex = null;
  return url;
}
