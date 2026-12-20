// Bauschritte je Station, aus den Plandaten erzeugt. Jeder Schritt sagt, was zu tun ist,
// welche Teile dazugehören, was im 3D-Bild hervortritt und was dort beschriftet wird.
import { P, viCm, viBurn, cmT, xTxt, zTxt, namesOf, thumb, fuseName } from './data.js';
import { de, lenT, esc, sec, done } from './lib.js';

const mid = f => { const a = f.pts, i = Math.floor((a.length - 1) / 2), p = a[i], q = a[Math.min(i + 1, a.length - 1)]; return [(p[0] + q[0]) / 2, Math.max(p[1], q[1]) + 0.02, (p[2] + q[2]) / 2]; };
const topOf = it => [it.pos[0], it.pos[1] + (it.kind === 'fan' || it.kind === 'rfan' ? it.h + 0.02 : it.kind === 'kan' ? 0.03 : it.kind === 'kette' ? it.h : it.h) + 0.015, it.pos[2]];
const selI = its => its.map(i => 'b:' + i.id);
const selF = fs => fs.map(f => 'f:' + f.id);

const partRow = (it, n, extra, right) => `<button class="part" type="button" data-item="${it.id}">${n ? `<span class="pn">${n}</span>` : ''}<img class="thumb" src="${thumb(it)}" alt="" loading="lazy"><span class="part-main">${esc(it.short)}${extra ? `<small>${extra}</small>` : ''}</span>${right ? `<span class="part-end">${right}</span>` : ''}</button>`;
const fz = (cls, label, val) => `<span class="fz ${cls}">${label ? esc(label) + ' ' : ''}<span>${val}</span></span>`;
const faceTxt = it => ({ F: 'Zündschnur nach vorn', B: 'Zündschnur nach hinten', L: 'Zündschnur zur Kette', S: 'Zündschnur zur Außenseite' }[it.face] || '');

/** Visco-Stücke einer Zone in Kettenreihenfolge, mit Sammler und Zielen. */
function chainRows(z) {
  return z.vi.map(v => {
    const coll = z.fuses.find(f => f.kind === 'tm' && f.role === 'coll' && f.par === v.id);
    const bars = z.fuses.filter(f => f.role === 'fan' && v.items.includes(f.items[0]));
    const its = v.items.map(id => P.ITEM[id]);
    const short = viBurn(v) <= 3;
    return `<div class="part" data-fuse="${v.id}">
      <span class="part-main">${fz('vi', v.lab, cmT(viCm(v)))}<small>brennt ${sec(v.dsec)}, zündet ${esc(namesOf(its))}${short ? '. Sehr kurz: Alufolie als Sperre' : ''}</small></span>
      <span class="part-end">${coll ? fz('tm', '', 'Sammler ' + lenT(coll.len)) : ''}${bars.map(b => fz('tm', '', 'Querband ' + lenT(b.len))).join('')}</span></div>`;
  }).join('');
}
const viTags = z => z.vi.map(v => ({ at: mid(v), text: v.lab + '  ' + cmT(viCm(v)), cls: 'vi' }));

const COVER = k => ({
  id: 'cover', title: 'Abdecken', sum: 'Alufolie über alle Schnüre',
  body: `<p>Alufolie über alle Stränge, Sammler, Visco-Stücke und Zündschnüre legen und andrücken. Rohröffnungen, Fächer und Fontänen bleiben frei.</p><p class="muted small">So kann kein Funke von einer Nachbarbatterie etwas zu früh anzünden.</p>`,
  sel: selF(k.fuses.filter(f => f.kind !== 'lead')), dir: 'iso',
});
const LEAD = k => ({
  id: 'lead', title: 'Talon-Leitung legen', sum: `zu Modul ${k.mod}, noch nicht einstecken`,
  body: `<p>Die Leitung (5 m) vom Verteiler zu <b>Modul ${k.mod}</b> legen. Der Weg ist ${de(k.lead, 1)} m, den Rest als Schlaufe am Modul ablegen.</p><p><b>Noch nichts einstecken</b> und noch keinen Talon aufsetzen.</p>`,
  sel: ['f:' + k.id + '-lead', 'm:' + k.mod, 't'], dir: 'top', frame: ['f:' + k.id + '-lead', 'm:' + k.mod],
  tags: [{ at: [P.MOD[k.mod].pos[0], 0.08, P.MOD[k.mod].pos[2]], text: 'Modul ' + k.mod }, { at: [k.V[0], k.V[1] + 0.03, k.V[2]], text: 'Verteiler' }],
});
const TALON = k => ({
  id: 'talon', title: 'Ganz zum Schluss: Talon setzen', sum: `Ausgang ${k.out} an Modul ${k.mod}`, last: true,
  body: `<p>Erst wenn <b>alle Stationen fertig</b> sind, beide Anlagen aus sind und die Sender beim Publikum liegen.</p>
    <p>Anzündstück (5 cm Visco) 2 cm unter den Anfang des Strangs kleben. Talon auf das freie Ende klemmen. Leitung in <b>Ausgang ${k.out}</b> von <b>Modul ${k.mod}</b> stecken.</p>
    <p>Danach geht niemand mehr ins Feld.</p>`,
  sel: ['t', 'f:' + k.id + '-lead', ...selF(k.tmF.filter(f => f.role === 'main'))], dir: 'iso', frame: ['t'], zoom: 0.5,
  tags: [{ at: [k.V[0], k.V[1] + 0.03, k.V[2]], text: 'Talon ' + k.id }],
});

function palletSteps(k) {
  const zp = P.ZONE[k.id + '-P'], zr = P.ZONE[k.id + '-R'];
  const bySide = (a, b) => (k.s > 0 ? b.pos[0] - a.pos[0] : a.pos[0] - b.pos[0]);
  const front = zp.its.filter(i => i.row === 'vorn').sort(bySide), back = zp.its.filter(i => i.row === 'hinten').sort((a, b) => -bySide(a, b));
  const boxes = front.concat(back), rackIts = zr.its.slice().sort((a, b) => (a.row || '').localeCompare(b.row || '') || bySide(a, b));
  const side = k.s > 0 ? 'rechten' : 'linken', other = k.s > 0 ? 'links' : 'rechts', m = Math.round(k.m * 100);
  const mains = k.tmF.filter(f => f.role === 'main');
  const steps = [];
  steps.push({
    id: 'lay', title: 'Palette hinlegen', sum: `${xTxt(k.x)}, ${zTxt(k.z)}`,
    body: `<p>Die lange Seite (1,20 m) liegt parallel zur Linie. Mitte der Palette: <b>${xTxt(k.x)}${Math.abs(k.x) < 0.01 ? '' : ' der Platzmitte'}</b>, <b>${zTxt(k.z)}</b>.</p><p class="muted small">Links und rechts gelten immer vom Publikum aus gesehen.</p>`,
    sel: ['p'], dir: 'iso', frame: ['p', 'r'],
  });
  steps.push({
    id: 'boxes', title: 'Batterien stellen', sum: namesOf(boxes, 3),
    body: `<p>Vordere Reihe vom <b>${side} Rand</b> aus${back.length ? ', dann die hintere Reihe von ' + other + ' zurück' : ''}. Die Kartons stehen ${m} cm hinter der Vorderkante${back.length ? ' und ' + m + ' cm vor der Hinterkante' : ''}.</p>
      <div class="parts">${boxes.map((it, i) => partRow(it, i + 1, (it.row === 'hinten' ? 'hintere Reihe, ' : 'vordere Reihe, ') + faceTxt(it))).join('')}</div>
      <p>Die orange Kante im Bild zeigt, wo die Zündschnur herauskommt. Kartons mit Klebeband oder einem Gurt gegen Umkippen sichern.</p>`,
    sel: ['p', ...selI(boxes)], dir: 'iso', frame: ['p'],
    tags: boxes.map((it, i) => ({ at: topOf(it), text: String(i + 1), cls: 'n' })),
  });
  steps.push({
    id: 'rack', title: k.racks.length > 1 ? 'Rohrbretter bestücken' : 'Rohrbrett bestücken', sum: namesOf(rackIts, 3),
    body: `<p>${k.racks.length > 1 ? k.racks.length + ' Rohrbretter (' + k.racks.map(r => lenT(r.x1 - r.x0)).join(' und ') + ')' : 'Rohrbrett ' + lenT(k.rackLen)}, 14 cm tief. Die Mitte liegt <b>1,20 m vor der Palettenmitte</b>${k.racks.length > 1 ? ', das zweite Brett 40 cm dahinter' : ''}.</p>
      <div class="parts">${rackIts.map((it, i) => partRow(it, i + 1, it.row && k.racks.length > 1 ? (it.row === 'Linie 1' ? 'vorderes Brett' : 'hinteres Brett') : '')).join('')}</div>
      <p>Reihenfolge vom ${side} Ende aus. Alle Zündschnüre zeigen nach hinten zur Palette. Rohre und Fächer festbinden oder anschrauben.</p>`,
    sel: ['r', ...selI(rackIts)], dir: 'iso', frame: ['r'],
    tags: rackIts.map((it, i) => ({ at: topOf(it), text: String(i + 1), cls: 'n' })),
  });
  steps.push({
    id: 'tm', title: 'Tapematch-Stränge legen', sum: `${mains.length} Stränge vom Verteiler, ${de(mains.reduce((s, f) => s + f.len, 0), 2)} m`,
    body: `<p>Der Verteiler ist die vordere <b>${k.s > 0 ? 'rechte' : 'linke'} Ecke</b> der Palette. Von dort starten die Stränge:</p>
      <div class="parts">${mains.map(f => `<div class="part" data-fuse="${f.id}"><span class="part-main">${esc(fuseName(f))}${f.items && f.items.length ? `<small>zündet sofort: ${esc(namesOf(f.items.map(id => P.ITEM[id])))}</small>` : ''}</span><span class="part-end">${fz('tm', '', lenT(f.len))}</span></div>`).join('')}</div>
      <p>Tapematch wie Klebeband über die Zündschnüre der Teile kleben, die sofort zünden. Von der Rolle abrollen und erst am Ende des Stücks schneiden.</p>`,
    sel: ['p', 'r', ...selF(mains), ...mains.flatMap(f => (f.items || []).map(id => 'b:' + id))], dir: 'top', frame: ['p', 'r'],
    tags: mains.map(f => ({ at: mid(f), text: lenT(f.len), cls: 'tm' })),
  });
  for (const z of [zp, zr]) {
    if (!z.vi.length) continue;
    const fs = z.fuses.filter(f => f.role !== 'main');
    steps.push({
      id: 'chain-' + z.typ, title: z.typ === 'P' ? 'Visco-Kette auf der Palette' : 'Visco-Kette am Rohrbrett', sum: z.vi.map(v => cmT(viCm(v))).join(', '),
      body: `<p>In dieser Reihenfolge vom Strang aus. Jedes Visco-Stück liegt direkt vor seinem Ziel und steckt vorn und hinten je 2 cm unter dem Tapematch. Klebestellen fest andrücken.</p>
        <div class="parts">${chainRows(z)}</div>
        <p class="muted small">Der Sammler ist das Stück Tapematch nach dem Visco. Er läuft über die Zündschnüre aller Teile, die gleichzeitig kommen.</p>`,
      sel: [z.typ === 'P' ? 'p' : 'r', ...selF(fs), ...selI(z.its)], dir: 'top', frame: [z.typ === 'P' ? 'p' : 'r'],
      tags: viTags(z),
    });
  }
  steps.push(COVER(k), LEAD(k), TALON(k));
  return steps;
}

function rowSteps(k) {
  const G = P.gallows && P.gallows.ch === k.id ? P.gallows : null;
  const mL = P.FUSE[k.id + '-S-mL'], mR = P.FUSE[k.id + '-S-mR'];
  const toward = k.dir > 0 ? 'zum Publikum hin' : 'zur Linie hin';
  const steps = [];
  const stations = k.zs.filter(z => z.typ === 'S');
  steps.push({
    id: 'line', title: 'Linie spannen, Stationen markieren', sum: zTxt(k.z),
    body: `<p>Richtschnur <b>${zTxt(k.z)}</b> spannen, parallel zur Linie. Fünf Stationen markieren: 2,5 m und 1,25 m links, Platzmitte, 1,25 m und 2,5 m rechts.</p>`,
    sel: ['line'], dir: 'iso', frame: ['line'],
    tags: stations.map(z => ({ at: [z.x, 0.05, k.z], text: z.name.replace('Station ', '') })),
  });
  steps.push({
    id: 'strand', title: 'Tapematch-Strang kleben', sum: `${lenT(mL.len)} nach links, ${lenT(mR.len)} nach rechts`,
    body: `<p>Der Talon sitzt <b>30 cm links der Platzmitte</b>. Von dort läuft ein Arm nach links (${lenT(mL.len)}) und einer nach rechts (${lenT(mR.len)})${G ? ', der rechte weiter bis zum Galgen und am Pfosten hoch zum hängenden Kanonenschlag' : ''}.</p><p>Den Strang auf der Richtschnur am Boden festkleben oder mit Erdnägeln fixieren.</p>`,
    sel: ['line', 'f:' + mL.id, 'f:' + mR.id], dir: 'iso', frame: ['line'],
    tags: [{ at: mid(mL), text: lenT(mL.len), cls: 'tm' }, { at: [1.6, 0.03, k.z], text: lenT(mR.len), cls: 'tm' }],
  });
  for (const z of stations) {
    const now = z.its.filter(i => i.row === 'am Strang'), later = z.its.filter(i => i.row !== 'am Strang');
    const fs = z.fuses;
    steps.push({
      id: 'st' + z.n, title: z.name, sum: `${xTxt(z.x)}, ${z.its.length} Teile`,
      body: `<p><b>Am Strang</b> stehen die Teile, die sofort zünden. Kleinteile links, Fächer rechts von der Stationsmitte.</p>
        <div class="parts">${now.map(it => partRow(it, 0, 'direkt am Strang')).join('') || '<p class="muted small" style="padding:8px 0">Hier zündet nichts sofort.</p>'}</div>
        ${later.length ? `<p><b>An der Kette</b>, die im rechten Winkel ${toward} läuft, steht alles Spätere. Kartons rechts neben die Kette, Fächer quer darüber.</p>
        <div class="parts">${chainRows(z)}</div>` : ''}
        <p class="muted small">Fontänen und Fächer mit Heringen oder einem Brett gegen Umfallen sichern.</p>`,
      sel: ['line', ...selI(z.its), ...selF(fs)], dir: 'iso', frame: selI(z.its),
      tags: viTags(z),
    });
  }
  if (G) {
    const zg = P.ZONE[k.id + '-G'], v = zg.vi[0];
    steps.push({
      id: 'gallows', title: 'Galgen aufstellen und behängen', sum: `${de(G.x0, 1)} bis ${de(G.x1, 1)} m rechts`,
      body: `<p>Zwei Pfosten, ${de(G.h, 1)} m hoch, bei <b>${de(G.x0, 1)} m</b> und <b>${de(G.x1, 1)} m rechts</b> der Platzmitte auf der Linie von Reihe ${k.id}. Querlatte darüber, gut abspannen.</p>
        <p>Die <b>Knallkette</b> hängt bei ${de(G.kette, 1)} m, vier Kanonenschläge sind eingebunden. Der <b>einzelne Kanonenschlag</b> hängt bei ${de(G.kan, 1)} m in ${de(G.kan_h, 1)} m Höhe am Ende des Strangs.</p>
        ${v ? `<div class="parts"><div class="part"><span class="part-main">${fz('vi', v.lab, cmT(viCm(v)))}<small>führt vom Strang am Boden hoch zur Knallkette, brennt ${sec(v.dsec)}</small></span></div></div>` : ''}`,
      sel: ['g', 'line', ...selI(zg.its), ...selF(zg.fuses), 'f:' + mR.id], dir: 'front', frame: ['g'],
      tags: (v ? [{ at: mid(v), text: v.lab + '  ' + cmT(viCm(v)), cls: 'vi' }] : []).concat([{ at: [G.kan, G.kan_h + 0.06, G.z], text: 'Kanonenschlag' }, { at: [G.kette, G.h * 0.62, G.z], text: 'Knallkette' }]),
    });
  }
  steps.push(COVER(k), LEAD(k), TALON(k));
  return steps;
}

const cache = {};
export function stepsOf(keyId) {
  const k = P.KEY[keyId];
  return k.row ? rowSteps(k) : palletSteps(k);
}
/** Kennungen aller Schritte einer Taste (fürs Abhaken und Zählen). */
export function stepIds(keyId) {
  if (!cache[keyId]) cache[keyId] = stepsOf(keyId).map(s => keyId + ':' + s.id);
  return cache[keyId];
}
export function progress(keyId) {
  const ids = stepIds(keyId);
  return [done.count(ids), ids.length];
}
export function progressAll() {
  let d = 0, n = 0;
  for (const k of P.keys) { const [a, b] = progress(k.id); d += a; n += b; }
  return [d, n];
}
