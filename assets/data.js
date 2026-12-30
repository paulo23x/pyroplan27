// Plandaten laden, verknüpfen und alles ableiten, was die Ansichten brauchen.
import { store, de, lenT, esc, mmss, sec } from './lib.js';

export const P = { ready: false };

/** Farbe je Palette (A bis H): gedeckt, auf hell und dunkel lesbar. Text darauf: [Farbe, Schrift]. */
export const KEYCOL = {
  A: ['#d9534a', '#fff'], B: ['#dd8a2f', '#1b1208'], C: ['#d2ae2c', '#1b1608'], D: ['#7fa53a', '#10180a'],
  E: ['#2fa596', '#06201c'], F: ['#3b82c4', '#fff'], G: ['#7c6bd3', '#fff'], H: ['#c45b9c', '#fff'],
};

export const KIND = {
  box: 'Batterie', tube: 'Einzelschuss im Rohr', fan: 'Fächer aus 5 Einzelschüssen', rfan: 'Fächer aus 6 Römischen Lichtern',
  bengal: 'Bengalfeuer', strobe: 'Stroboskop', cone: 'Fontäne', bell: 'Bombenrohr', kan: 'Knisterwürfel', kette: 'Knallkette',
};

const fix = v => (Math.abs(v * 10 - Math.round(v * 10)) < 0.01 ? 1 : 2);
/** Lage quer: Abstand von der Mitte der Reihe, links und rechts vom Publikum aus gesehen. */
export const xTxt = x => (Math.abs(x) < 0.005 ? 'Mitte der Reihe' : de(Math.abs(x), fix(x)) + ' m ' + (x < 0 ? 'links' : 'rechts'));
/** Lage längs: Abstand von der Mittellinie des Platzes. Die Reihe steht auf der Hälfte, die vom Publikum weg liegt. */
export const zTxt = z => (Math.abs(z) < 0.005 ? 'auf der Mittellinie' : de(Math.abs(z), fix(z)) + ' m ' + (z < 0 ? 'hinter der Mittellinie' : 'vor der Mittellinie'));
/** Beide Angaben als Satzteil: "7,2 m links von der Mitte der Reihe, 25,5 m hinter der Mittellinie". */
export const posTxt = (x, z) => (Math.abs(x) < 0.005 ? 'in der Mitte der Reihe' : xTxt(x) + ' von der Mitte der Reihe') + ', ' + zTxt(z);
/** Zeit ab 0 Uhr: "6,1 s vor 0 Uhr" oder "1:15,4 nach 0 Uhr". */
export function t0Txt(t) {
  const a = Math.abs(t), m = Math.floor(a / 60), s = a - 60 * m;
  const v = m ? m + ':' + (s < 10 ? '0' : '') + de(s, 1) : de(s, 1) + ' s';
  return v + (t < 0 ? ' vor 0 Uhr' : ' nach 0 Uhr');
}
/** Kippwinkel einer Batterie als Text, leer wenn sie gerade steht. Plus heißt nach rechts, vom Publikum aus gesehen. */
export const tiltTxt = it => (it.tilt ? Math.abs(Math.round(it.tilt)) + '° nach ' + (it.tilt > 0 ? 'rechts' : 'links') : '');

export async function loadPlan() {
  if (P.ready) return P;
  const d = await (await fetch('data/plan.json')).json();
  Object.assign(P, d);
  P.KEY = {}; P.ITEM = {}; P.FUSE = {}; P.ZONE = {}; P.NODE = {}; P.MOD = {}; P.KIDS = {};
  d.items.forEach(i => (P.ITEM[i.id] = i));
  d.fuses.forEach(f => { P.FUSE[f.id] = f; if (f.par) (P.KIDS[f.par] = P.KIDS[f.par] || []).push(f.id); });
  d.zones.forEach(z => (P.ZONE[z.id] = z));
  d.nodes.forEach(n => (P.NODE[n.id] = n));
  d.modules.forEach(m => { P.MOD[m.id] = m; m.name = m.name || String(m.id); });      // 1a, 1b, 2a, 2b: Ziffer = Sender, a = Knöpfe A und B, b = Knöpfe C und D
  d.keys.forEach(k => {
    P.KEY[k.id] = k;
    k.row = false;                       // in dieser Fassung ist jede Einheit eine Palette mit Rohrbrett und Bodenreihe
    k.title = 'Palette ' + k.id;
    k.side = k.pname || '';
    k.col = KEYCOL[k.id][0];
    k.ink = KEYCOL[k.id][1];
    k.items = d.items.filter(i => i.ch === k.id);
    k.fuses = d.fuses.filter(f => f.ch === k.id).sort((a, b) => (a.r0 || 0) - (b.r0 || 0));
    k.leadF = P.FUSE[k.id + '-lead'];
    k.tmF = k.fuses.filter(f => f.kind === 'tm');
    k.tm = k.tmF.reduce((s, f) => s + f.len, 0);
    k.vi = k.fuses.filter(f => f.kind === 'vi');
    k.zs = k.zones.map(id => P.ZONE[id]);
    k.zP = P.ZONE[k.id + '-P'];                                      // Palette
    k.zR = P.ZONE[k.id + '-R'] || null;                              // Rohrbrett
    k.zN = P.ZONE[k.id + '-N'] || null;                              // Bodenreihe: Zuleitung und Querstrang, bei Art B auch die Kette
    k.zNests = k.zs.filter(z => z.typ === 'N1');                     // Art A: je Nest eine eigene Kette
    k.ground = k.items.filter(i => /-N\d*$/.test(i.zone));           // alles, was am Boden steht
    k.rackLen = (k.racks || []).reduce((s, r) => s + (r.x1 - r.x0), 0);
    k.pos = posTxt(k.x, k.z);
  });
  // Die Knöpfe heißen auf beiden Sendern A bis D (Knopf 1 bis 4 in den Daten). E bis H gibt es nur als Paletten, nie als Knopf.
  d.keys.forEach(k => { k.kn = 'ABCD'[k.knopf - 1] || String(k.knopf); k.wie = wie(k.kn); k.modn = P.MOD[k.mod].name; });
  d.zones.forEach(z => {
    z.its = z.items.map(id => P.ITEM[id]);
    z.fuses = d.fuses.filter(f => f.zone === z.id);
    z.vi = z.fuses.filter(f => f.kind === 'vi').sort((a, b) => a.k - b.k);
    z.tm = z.fuses.filter(f => f.kind === 'tm');
  });
  P.ready = true;
  return P;
}

/* ---------- Knöpfe ---------- */
/** Das Wort zu einem Knopf, so wie es die Stimme sagt: „Charlie“. Die Wörter stehen im Plan (regie.wie, aus tools/regie/ansagen.py). */
export const wieWort = kn => ((P.regie && P.regie.wie) || {})[kn] || '';
/** „C wie Charlie“. */
export const wie = kn => (wieWort(kn) ? kn + ' wie ' + wieWort(kn) : kn);
/** Alle Knöpfe eines Senders der Reihe nach: „A wie Alpha, B wie Bravo, C wie Charlie, D wie Dora“. */
export const wieAlle = () => [...new Set(P.keys.map(k => k.kn))].sort().map(wie).join(', ');
/** Die Momente, in denen beide zugleich drücken, als Satzteil: „Knopf B und später Knopf A“. Leer, wenn es keinen gibt. */
export const jointKnopfTxt = () => [...new Set(P.keys.map(k => k.press))].sort((x, y) => x - y)
  .map(t => P.keys.filter(k => k.press === t)).filter(ks => ks.length > 1)
  .map(ks => (new Set(ks.map(k => k.kn)).size === 1 ? 'Knopf ' + ks[0].kn : ks.map(k => `${k.who} Knopf ${k.kn}`).join(' mit ')))
  .join(' und später ');

/* ---------- Reihenfolge der Knöpfe je Sender ---------- */
/** Je Sender: wer ihn hält und seine Knöpfe in der Reihenfolge des Drückens (je Knopf die Palette, die er zündet). `mit`: Der andere Sender drückt im selben Moment. */
export const senderOrder = () => [...new Set(P.keys.map(k => k.sender))].sort().map(s => {
  const ks = P.keys.filter(k => k.sender === s).sort((x, y) => x.press - y.press);
  return { sender: s, who: (ks[0] || {}).who || '', keys: ks.map(k => ({ k, mit: P.keys.some(o => o.sender !== s && o.press === k.press) })) };
});
/** Paletten, die im selben Moment zünden, in der Reihenfolge der Show: [['B', 'F'], ['A', 'E']]. */
export const jointPairs = () => [...new Set(P.keys.map(k => k.press))].sort((x, y) => x - y)
  .map(t => P.keys.filter(k => k.press === t).map(k => k.id).sort()).filter(ids => ids.length > 1);
/** Zeit eines Einsatzes ab 0 Uhr, kurz: „0 Uhr“ für den Einsatz zum Knall, sonst Minuten und Sekunden. */
export const t0Short = k => (Math.abs(k.acc0) < 0.05 ? '0 Uhr' : mmss(k.press0));
/** Tabelle: eine Zeile je Sender, die Knöpfe von links nach rechts in der Reihenfolge des Drückens. Gefüllt = beide drücken zusammen. */
export const orderTable = () => `<div class="ordtab">${senderOrder().map(r =>
  `<span class="nw">${esc(r.who || 'Sender ' + r.sender)}<small>Sender ${r.sender}</small></span>${r.keys.map(({ k, mit }) =>
    `<span class="ob${mit ? ' mit' : ''}" title="Knopf ${esc(k.wie)}, zündet Palette ${k.id}"><b>${k.kn}</b><small>${t0Short(k)}</small></span>`).join('')}`).join('')}</div>`;

/* ---------- Visco: Brenndauer und Längen ---------- */
export const ZUGABE = 4;       // cm je Stück zum Überlappen (2 cm vorn, 2 cm hinten)
export const PROBE_CM = 30;    // Länge des Probestücks
export const ANZ_CM = 5;       // Anzündstück unter dem Talon: Schnittlänge, hier kommt keine Zugabe dazu
export const ANZ_IN = 2;       // davon liegen so viele cm unter dem Anfang des Strangs
export const ANZ_FREI = 1;     // so viele cm Visco bleiben zwischen Talon und Strang frei. Ihre Brennzeit ist show.vorlauf_anz

/** Sekunden je Zentimeter: gemessen oder Planwert. */
export const rate = () => { const r = store.get('rate', null); return r && r.v > 0 ? r.v : P.show.vs; };
export const rateIsMeasured = () => { const r = store.get('rate', null); return !!(r && r.v > 0); };

/** Brennstrecke in cm für eine Verzögerung in Sekunden (ungerundet). */
export const burnCm = (dsec, r = rate()) => dsec / r;
/** Schnittlänge eines Visco-Stücks in ganzen cm: Brennstrecke + Zugabe, zusammen gerundet. So steht es auch im Schnurplan (Lies_mich). */
export const viCm = (f, r = rate()) => Math.max(ZUGABE + 1, Math.round(f.dsec / r + ZUGABE));
/** Strecke, die wirklich brennt, auf halbe cm. */
export const viBurn = (f, r = rate()) => Math.max(0.5, Math.round((f.dsec / r) * 2) / 2);
export const cmT = v => de(v, v % 1 ? 1 : 0) + ' cm';

export function viscoTotals(r = rate()) {
  let cm = 0, extraTm = 0, short = 0;
  const perKey = {};
  for (const f of P.fuses) {
    if (f.kind !== 'vi') continue;
    const c = viCm(f, r);
    cm += c; perKey[f.ch] = (perKey[f.ch] || 0) + c;
    if (c < f.cm) extraTm += (f.cm - c) / 100;   // kürzeres Visco: das Tapematch davor überbrückt den Rest
    if (viBurn(f, r) <= 3) short++;
  }
  const anz = P.mat.anz * ANZ_CM;
  return { cm, pieces: P.mat.vi_pieces, anz, probe: PROBE_CM, total: cm + anz + PROBE_CM, extraTm, short, perKey };
}

/* ---------- Talon und Anzündstück: derselbe Wortlaut und dieselbe Zeichnung an jeder Stelle ---------- */
/** Lage als Satzteil: „2 cm unter dem Anfang des Strangs, 1 cm frei bis zum Talon“. */
export const anzLage = () => `${ANZ_IN} cm unter dem Anfang des Strangs, ${ANZ_FREI} cm frei bis zum Talon`;
/** Brennzeit des freien Stücks als Satzteil: „brennt 0,9 s, im Vorlauf von 6,7 s schon eingerechnet“. */
export const anzZeit = () => `brennt ${sec(P.show.vorlauf_anz)}, im Vorlauf von ${sec(P.show.vorlauf)} schon eingerechnet`;
/** Der Hinweis in ganzen Sätzen: Das freie Stück verzögert, und niemand muss das ausgleichen. */
export const anzNote = () => `<b>Der freie Zentimeter ist auch eine Verzögerung:</b> Er brennt ${sec(P.show.vorlauf_anz)}. Diese Zeit steckt schon im Vorlauf von ${sec(P.show.vorlauf)} vom Knopfdruck bis zum ersten Schuss, und die Drückzeiten sind um den Vorlauf vorgezogen. Also nichts ausgleichen, nur bei allen acht Paletten gleich setzen.`;
/** Die eigene Zündschnur der Teile: So lang ist sie im Plan bis zum Effekt gerechnet. */
export const einheitNote = () => `<b>ZÜNDSCHNUR BIS ZUM EFFEKT: ${P.show.einheit_cm} CM!</b> Mit so viel eigener Zündschnur rechnet der Plan bei jedem Teil, das sind ${sec(P.show.vorlauf_einheit)}. Jeder Zentimeter mehr bringt das Teil ${sec(P.show.vs)} später. Nie kürzen.`;
/** Zeichnung mit Maßen: Talon, freies Stück, Anfang des Strangs. */
export const anzFig = () => `<figure class="fig"><svg viewBox="0 0 300 138" role="img" aria-label="Das Anzündstück ist ${ANZ_CM} cm lang: ${ANZ_IN} cm liegen im Anfang des Strangs, ${ANZ_FREI} cm bleibt frei, auf dem Rest klemmt der Talon">
    <style>.fig .d{stroke:var(--ink-3);stroke-width:.8;fill:none}.fig .o{stroke:var(--ink);stroke-width:1;fill:none}</style>
    <path class="d" d="M72 20v8M222 20v8M72 24H222"/><text x="147" y="18" text-anchor="middle">Anzündstück ${ANZ_CM} cm</text>
    <text x="98" y="58" text-anchor="middle">Talon</text><text x="294" y="58" text-anchor="end">Anfang des Strangs</text>
    <path d="M64 77H6M64 85H6" stroke="var(--ink-2)" stroke-width="1.5" fill="none"/><text x="6" y="108">Leitung zum Modul</text>
    <rect x="162" y="70" width="132" height="22" rx="2" fill="var(--tm)" opacity=".9"/>
    <path d="M168 81h120" stroke="#1a1a1a" stroke-width="3" stroke-dasharray="1 3" opacity=".5"/>
    <rect x="64" y="66" width="68" height="30" rx="5" fill="var(--raise)" stroke="var(--ink)" stroke-width="1.3"/>
    <path d="M72 81H222" stroke="var(--visco)" stroke-width="7" stroke-linecap="round"/>
    <rect class="o" x="154" y="64" width="76" height="34" rx="3" stroke-dasharray="3 2.5"/>
    <path class="d" d="M132 112v8M162 112v8M132 116H162"/><text x="147" y="131" text-anchor="middle">${ANZ_FREI} cm</text>
    <path class="d" d="M222 112v8M162 116H222"/><text x="192" y="131" text-anchor="middle">${ANZ_IN} cm</text>
  </svg><figcaption>${ANZ_IN} cm liegen im Anfang des Strangs, ${ANZ_FREI} cm bleibt frei, auf dem Rest klemmt der Talon. Gestrichelt: die Stelle, die mit Klebeband umwickelt wird.</figcaption></figure>`;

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
    if (/-N$/.test(z)) return /-mL$/.test(f.id) ? 'Querstrang nach links' : /-mR$/.test(f.id) ? 'Querstrang nach rechts' : 'Strang zur Bodenreihe';
    if (/-R$/.test(z)) return 'Strang am Rohrbrett';
    if (/-P$/.test(z)) return 'Strang auf der Palette';
    return 'Strang';
  }
  if (f.role === 'stub') return 'Zwischenstück vor Visco ' + ((P.FUSE[(P.KIDS[f.id] || [])[0]] || {}).lab || '');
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
