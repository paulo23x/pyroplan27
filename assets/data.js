// Plandaten laden, verknüpfen und alles ableiten, was die Ansichten brauchen.
import { store, de, lenT } from './lib.js';

export const P = { ready: false };

/** Farbe je Taste: gedeckt, auf hell und dunkel lesbar. Text darauf: [Farbe, Schrift]. */
export const KEYCOL = {
  A: ['#d9534a', '#fff'], B: ['#dd8a2f', '#1b1208'], C: ['#d2ae2c', '#1b1608'], D: ['#7fa53a', '#10180a'],
  E: ['#2fa596', '#06201c'], F: ['#3b82c4', '#fff'], G: ['#7c6bd3', '#fff'], H: ['#c45b9c', '#fff'],
};

export const KIND = {
  box: 'Batterie', tube: 'Einzelschuss im Rohr', fan: 'Fächer aus 5 Einzelschüssen', rfan: 'Fächer aus 6 Römischen Lichtern',
  bengal: 'Bengalfeuer', strobe: 'Strobe-Topf', cone: 'Fontäne', bell: 'Bombenrohr', kan: 'Kanonenschlag', kette: 'Knallkette',
};

const SIDE = {
  A: 'Mitte vorn', B: 'links vorn', C: 'rechts vorn', G: 'links hinten', H: 'Mitte hinten', D: 'rechts hinten',
  E: 'vorn auf dem Hauptplatz', F: '1,5 m hinter Reihe E',
};

const fix = v => (Math.abs(v * 10 - Math.round(v * 10)) < 0.01 ? 1 : 2);
export const xTxt = x => (Math.abs(x) < 0.005 ? 'Platzmitte' : de(Math.abs(x), fix(x)) + ' m ' + (x < 0 ? 'links' : 'rechts'));
export const zTxt = z => (Math.abs(z) < 0.005 ? 'auf der Linie' : de(Math.abs(z), fix(z)) + ' m ' + (z < 0 ? 'hinter der Linie' : 'vor der Linie'));

export async function loadPlan() {
  if (P.ready) return P;
  const d = await (await fetch('data/plan.json')).json();
  Object.assign(P, d);
  P.KEY = {}; P.ITEM = {}; P.FUSE = {}; P.ZONE = {}; P.NODE = {}; P.MOD = {}; P.KIDS = {};
  d.items.forEach(i => (P.ITEM[i.id] = i));
  d.fuses.forEach(f => { P.FUSE[f.id] = f; if (f.par) (P.KIDS[f.par] = P.KIDS[f.par] || []).push(f.id); });
  d.zones.forEach(z => (P.ZONE[z.id] = z));
  d.nodes.forEach(n => (P.NODE[n.id] = n));
  d.modules.forEach(m => (P.MOD[m.id] = m));
  d.keys.forEach(k => {
    P.KEY[k.id] = k;
    k.row = k.typ === 'row';
    k.title = (k.row ? 'Bodenreihe ' : 'Palette ') + k.id;
    k.side = SIDE[k.id] || '';
    k.col = KEYCOL[k.id][0];
    k.ink = KEYCOL[k.id][1];
    k.items = d.items.filter(i => i.ch === k.id);
    k.fuses = d.fuses.filter(f => f.ch === k.id).sort((a, b) => (a.r0 || 0) - (b.r0 || 0));
    k.leadF = P.FUSE[k.id + '-lead'];
    k.tmF = k.fuses.filter(f => f.kind === 'tm');
    k.tm = k.tmF.reduce((s, f) => s + f.len, 0);
    k.vi = k.fuses.filter(f => f.kind === 'vi');
    k.zs = k.zones.map(id => P.ZONE[id]);
    k.rackLen = (k.racks || []).reduce((s, r) => s + (r.x1 - r.x0), 0);
    k.pos = k.row
      ? 'Strang ' + zTxt(k.z) + ', 5 Stationen von 2,5 m links bis 2,5 m rechts'
      : 'Mitte ' + xTxt(k.x) + (Math.abs(k.x) < 0.005 ? '' : ' der Platzmitte') + ', ' + zTxt(k.z);
  });
  d.zones.forEach(z => {
    z.its = z.items.map(id => P.ITEM[id]);
    z.fuses = d.fuses.filter(f => f.zone === z.id);
    z.vi = z.fuses.filter(f => f.kind === 'vi').sort((a, b) => a.k - b.k);
  });
  P.ready = true;
  return P;
}

/* ---------- Visco: Brenndauer und Längen ---------- */
export const ZUGABE = 4;       // cm je Stück zum Überlappen (2 cm vorn, 2 cm hinten)
export const PROBE_CM = 30;    // Länge des Probestücks
export const ANZ_CM = 5;       // Anzündstück unter dem Talon

/** Sekunden je Zentimeter: gemessen oder Planwert. */
export const rate = () => { const r = store.get('rate', null); return r && r.v > 0 ? r.v : P.show.vs; };
export const rateIsMeasured = () => { const r = store.get('rate', null); return !!(r && r.v > 0); };

/** Brennstrecke in cm für eine Verzögerung in Sekunden. Kurze Stücke auf halbe Zentimeter. */
export function burnCm(dsec, r = rate()) {
  const b = dsec / r;
  return b < 6 ? Math.max(0.5, Math.round(b * 2) / 2) : Math.round(b);
}
/** Schnittlänge eines Visco-Stücks in cm (Brennstrecke + Zugabe). */
export const viCm = (f, r = rate()) => burnCm(f.dsec, r) + ZUGABE;
export const viBurn = (f, r = rate()) => burnCm(f.dsec, r);
export const cmT = v => de(v, v % 1 ? 1 : 0) + ' cm';

export function viscoTotals(r = rate()) {
  let cm = 0, extraTm = 0, short = 0;
  const perKey = {};
  for (const f of P.fuses) {
    if (f.kind !== 'vi') continue;
    const c = viCm(f, r);
    cm += c; perKey[f.ch] = (perKey[f.ch] || 0) + c;
    if (c < f.cm) extraTm += (f.cm - c) / 100;   // kürzeres Visco: das Tapematch davor überbrückt den Rest
    if (burnCm(f.dsec, r) <= 3) short++;
  }
  const anz = P.mat.anz * ANZ_CM;
  return { cm, pieces: P.mat.vi_pieces, anz, probe: PROBE_CM, total: cm + anz + PROBE_CM, extraTm, short, perKey };
}

/* ---------- Zündweg ---------- */
const virtPar = f => f.role === 'main' && /-P$/.test(f.zone || '');
/** Leitungen vom Talon bis zu dieser Leitung. */
export function ancestors(fid) {
  const out = [];
  let f = P.FUSE[fid];
  while (f) { out.unshift(f); if (!f.par || virtPar(f)) break; f = P.FUSE[f.par]; }
  return out;
}
export const feedOf = it => it.fz || (it.host && P.ITEM[it.host].fz) || null;
export const viOf = it => (it.node && P.NODE[it.node] ? P.FUSE[P.NODE[it.node].vi] : null);

export function fuseName(f) {
  if (f.kind === 'lead') return 'Talon-Zünder ' + f.ch;
  if (f.kind === 'vi') return 'Visco ' + f.lab;
  if (f.role === 'main') {
    const z = f.zone || '';
    if (/-S$/.test(z)) return 'Strang ' + (/L$/.test(f.id) ? 'nach links' : 'nach rechts');
    if (/-R$/.test(z)) return 'Strang zum Rohrbrett';
    if (/-P$/.test(z)) return 'Strang auf der Palette';
    return 'Stichstück ' + (P.ZONE[z] ? P.ZONE[z].name.replace('Station ', '') : '');
  }
  if (f.role === 'fan') return 'Querband am Fächer';
  const par = P.FUSE[f.par];
  return 'Sammler nach ' + (par && par.lab ? par.lab : 'Visco');
}

/** Gleiche Teile zusammenfassen: "2× Orcs, Terremoto". */
export function namesOf(items, max) {
  const cnt = new Map();
  items.forEach(it => cnt.set(it.short, (cnt.get(it.short) || 0) + 1));
  const arr = Array.from(cnt, ([n, c]) => (c > 1 ? c + '× ' : '') + n);
  return max && arr.length > max ? arr.slice(0, max).join(', ') + ' und ' + (arr.length - max) + ' weitere' : arr.join(', ');
}

/** Dateiname des Bildes zu einem Teil. */
export const slug = it => (it.short || it.name).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ó/g, 'o').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const thumb = it => 'img/teile/' + slug(it) + '.webp';

export { lenT };
