// Bauschritte je Palette, aus den Plandaten erzeugt. Jeder Schritt sagt, was zu tun ist,
// welche Teile dazugehören, was im 3D-Bild hervortritt und was dort beschriftet wird.
// Bauform: Palette, 90 cm davor ein Rohrbrett, 1,40 m davor die Bodenreihe mit ihren Nestern.
import { P, viCm, viBurn, cmT, xTxt, zTxt, namesOf, thumb, fuseName, tiltTxt, ANZ_CM, ANZ_IN, ANZ_FREI, anzLage, anzZeit, anzNote, anzFig, einheitNote } from './data.js';
import { de, lenT, esc, sec, done } from './lib.js';

export const mid = f => { const a = f.pts, i = Math.floor((a.length - 1) / 2), p = a[i], q = a[Math.min(i + 1, a.length - 1)]; return [(p[0] + q[0]) / 2, Math.max(p[1], q[1]) + 0.02, (p[2] + q[2]) / 2]; };
const topOf = it => {
  const a = Math.abs(it.tilt || 0) * Math.PI / 180;
  const h = it.kind === 'fan' || it.kind === 'rfan' ? it.h + 0.02 : it.tilt && it.kind === 'box' ? it.w * Math.sin(a) + it.h * Math.cos(a) : it.h;
  return [it.pos[0], it.pos[1] + h + 0.015, it.pos[2]];
};
const selI = its => its.map(i => 'b:' + i.id);
const selF = fs => fs.filter(Boolean).map(f => 'f:' + f.id);
const selN = k => (k.boards || []).map(b => 'n:' + b.n);
/** Länge im Fließtext: Zahl und Einheit bleiben in einer Zeile. */
const lenN = m => lenT(m).replace(' ', '\u00a0');

const partRow = (it, n, extra, right) => `<button class="part" type="button" data-item="${it.id}">${n ? `<span class="pn">${n}</span>` : ''}<img class="thumb" src="${thumb(it)}" alt="" loading="lazy"><span class="part-main">${esc(it.short)}${extra ? `<small>${extra}</small>` : ''}</span>${right ? `<span class="part-end">${right}</span>` : ''}</button>`;
const fz = (cls, label, val) => `<span class="fz ${cls}">${label ? esc(label) + ' ' : ''}<span>${val}</span></span>`;
const faceTxt = it => ({ F: 'Zündschnur nach vorn', B: 'Zündschnur nach hinten', L: 'Zündschnur zur Kette', S: 'Zündschnur zur Außenseite' }[it.face] || '');
const rowTxt = it => ({ vorn: 'vordere Reihe', Mitte: 'mittlere Reihe', hinten: 'hintere Reihe', dazwischen: 'zwischen den Reihen' }[it.row] || '');
/** „auf Keil, 25° nach rechts“ für gekippte Batterien, „geneigt, 25° nach links“ für kleine Fontänen im Strauß. */
export const tiltNote = it => (it.tilt ? (it.kind === 'box' ? 'auf Keil, ' : 'geneigt, ') + tiltTxt(it) : '');
/** Lage eines Nests quer zur Palette, vom Publikum aus gesehen. */
export const nestOff = (k, x) => { const dx = x - k.x; return Math.abs(dx) < 0.05 ? 'mittig vor der Palette' : de(Math.abs(dx), 1) + ' m ' + (dx < 0 ? 'links' : 'rechts') + ' von der Mitte der Palette'; };
/** Teile mit Kippwinkel und, wenn eine Stufe über mehrere Nester geht, mit Nest: „2× Flashback (22° nach links, 22° nach rechts)“. */
export function namesTilt(its, withNest) {
  const m = new Map();
  its.forEach(it => { const key = it.short + (withNest && it.nest ? '|' + it.nest : ''); if (!m.has(key)) m.set(key, { short: it.short, nest: withNest ? it.nest : 0, n: 0, tilts: [] }); const e = m.get(key); e.n++; if (it.tilt) e.tilts.push(it); });
  return Array.from(m.values(), e => {
    const cnt = new Map(), straight = e.n - e.tilts.length;
    e.tilts.slice().sort((a, b) => a.tilt - b.tilt).forEach(i => cnt.set(tiltTxt(i), (cnt.get(tiltTxt(i)) || 0) + 1));
    const t = Array.from(cnt, ([txt, c]) => (c > 1 ? c + '× ' : '') + txt);
    const extra = [];
    if (t.length) extra.push((straight ? straight + '× gerade, ' : '') + t.join(', '));
    if (e.nest) extra.push('Nest ' + e.nest);
    return (e.n > 1 ? e.n + '× ' : '') + e.short + (extra.length ? ' (' + extra.join('; ') + ')' : '');
  }).join(', ');
}

/** Visco-Stücke einer Zone in Kettenreihenfolge, mit Zwischenstück, Sammler und Zielen. */
export function chainRows(z, withNest) {
  return z.vi.map(v => {
    const coll = z.fuses.find(f => f.kind === 'tm' && f.role === 'coll' && f.par === v.id);
    const pre = P.FUSE[v.par] && P.FUSE[v.par].role === 'stub' ? P.FUSE[v.par] : null;
    const its = v.items.map(id => P.ITEM[id]);
    const short = viBurn(v) <= 3;
    return `<div class="part vrow" data-fuse="${v.id}">
      <span class="part-main">${fz('vi', v.lab, cmT(viCm(v)))}<small>brennt ${sec(v.dsec)}, zündet ${esc(namesTilt(its, withNest))}${short ? '. Sehr kurz: Alufolie als Sperre' : ''}</small></span>
      <span class="part-end">${pre ? fz('tm', '', 'davor ' + lenT(pre.len)) : ''}${coll ? fz('tm', '', 'Sammler ' + lenT(coll.len)) : ''}</span></div>`;
  }).join('');
}
export const viTags = z => z.vi.map(v => ({ at: mid(v), text: v.lab + '  ' + cmT(viCm(v)), cls: 'vi' }));
const tmTag = f => ({ at: mid(f), text: lenT(f.len), cls: 'tm' });
const mainRow = (f, its) => `<div class="part" data-fuse="${f.id}"><span class="part-main">${esc(fuseName(f))}${its && its.length ? `<small>zündet sofort: ${esc(namesTilt(its))}</small>` : ''}</span><span class="part-end">${fz('tm', '', lenT(f.len))}</span></div>`;

/** Das Anzündstück unter dem Talon als rote Zeile wie jedes Visco-Stück. Antippen öffnet das Blatt zum Talon. */
const anzRow = () => `<div class="part vrow" data-talon="sheet"><span class="part-main">${fz('vi', 'Anzündstück', cmT(ANZ_CM))}<small>${anzLage()}. Der freie Zentimeter ${anzZeit()}</small></span></div>`;
/** Schilder am Talon: sein Name und, rot wie jedes Visco, die Schnittlänge des Anzündstücks. Beide gehören zur Ebene der Zünder.
    Wird es im Bild eng, bekommen erst die Stücke der Kette ihren Platz (late). */
export const talonTags = k => { const at = [k.V[0], k.V[1] + 0.03, k.V[2]]; return [{ at, text: 'Anzündstück  ' + cmT(ANZ_CM), cls: 'vi', layer: 'z', late: true }, { at, text: 'Talon ' + k.id, cls: 'z' }]; };

const TXT_TM = '<p>Tapematch wie Klebeband über die Zündschnüre der Teile kleben, die sofort zünden. Von der Rolle abrollen und erst am Ende des Stücks schneiden.</p>';
const TXT_VI = '<p>In dieser Reihenfolge vom Strang aus. Jedes Visco-Stück liegt direkt vor seinem Ziel und steckt vorn und hinten je 2 cm unter dem Tapematch. Klebestellen fest andrücken.</p>';
const TXT_COLL = '<p class="muted small">Der Sammler ist das Stück Tapematch nach dem Visco. Er läuft über die Zündschnüre aller Teile, die gleichzeitig kommen. Ist ein Visco-Stück länger als der Weg bis zu seinem Ziel, zeigt das Bild es als Zickzack.</p>';
const txtKeil = its => `<p><b>Gekippt wird nur F2</b>, höchstens 30°${its.some(i => i.f3) ? `. Einzige Ausnahme: ${esc(namesTilt(its.filter(i => i.f3)))}, das ist F3` : ''}. Immer nur zur Seite (nach links oder rechts), nie zum Publikum und nie nach hinten. Holzkeil unterschrauben, Batterie auf den Keil, links und rechts eine Latte dagegen schrauben, Spanngurt oder Gewebeband darüber. Vorher von Hand kräftig rütteln, es darf nichts wandern.</p>
  <p><b>In Kipprichtung steht in derselben Reihe nichts.</b> Die Reihen sind danach eingeteilt, also Reihe und Reihenfolge genau so einhalten wie im Bild.</p>
  <p class="note warn">Die Gebrauchsanleitungen verlangen senkrechten Stand. Wer kippt, weicht davon ab und verantwortet das als Erlaubnisinhaber. Ohne Keile bleiben alle Zeiten gleich, dann fehlen nur X, V und Fächer.</p>`;

const COVER = k => ({
  id: 'cover', title: 'Abdecken', sum: 'Alufolie über alle Schnüre',
  body: `<p>Alufolie über alle Stränge, Sammler, Visco-Stücke und Zündschnüre legen und andrücken. Rohröffnungen, Fächer und Fontänen bleiben frei.</p><p class="muted small">So kann kein Funke von einer Nachbarbatterie etwas zu früh anzünden.</p>`,
  sel: selF(k.fuses.filter(f => f.kind !== 'lead')), dir: 'iso',
});
const LEAD = k => ({
  id: 'lead', title: 'Talon-Leitung legen', sum: `zu Modul ${esc(k.modn)}, noch nicht einstecken`,
  body: `<p>Die Leitung (5 m) vom Verteiler zu <b>Modul ${esc(k.modn)}</b> legen. Der Weg ist ${de(k.lead, 1)} m, den Rest als Schlaufe am Modul ablegen.</p><p><b>Noch nichts einstecken</b> und noch keinen Talon aufsetzen.</p>`,
  sel: ['f:' + k.id + '-lead', 'm:' + k.mod, 't', 'p*'], dir: 'top', frame: ['f:' + k.id + '-lead', 'm:' + k.mod],
  tags: [{ at: [P.MOD[k.mod].pos[0], 0.08, P.MOD[k.mod].pos[2]], text: 'Modul ' + k.modn, cls: 'z' }, { at: [k.V[0], k.V[1] + 0.03, k.V[2]], text: 'Verteiler', cls: 'z' }],
});
const TALON = k => ({
  id: 'talon', title: 'Ganz zum Schluss: Talon setzen', sum: `Anzündstück ${cmT(ANZ_CM)}, Ausgang ${k.out} an Modul ${esc(k.modn)}`, last: true,
  body: `<p>Erst wenn <b>alle Stationen fertig</b> sind, beide Anlagen aus sind und die Sender beim Publikum liegen.</p>
    <div class="parts">${anzRow()}</div>
    <p>Anzündstück (${ANZ_CM} cm Visco, das ist schon die Schnittlänge) ${ANZ_IN} cm unter den Anfang des Strangs kleben. Talon auf das freie Ende klemmen, und zwar <b>${ANZ_FREI} cm vor dem Strang</b>. Leitung in <b>Ausgang ${k.out}</b> von <b>Modul ${esc(k.modn)}</b> stecken. Das ist bei ${esc(k.who || 'Sender ' + k.sender)} der Knopf <b>${esc(k.wie)}</b>.</p>
    ${anzFig()}
    <p class="note visco">${anzNote()}</p>
    <p>Danach geht niemand mehr ins Feld.</p>`,
  sel: ['t', 'f:' + k.id + '-lead', ...selF(k.tmF.filter(f => f.role === 'main' && !f.par))], dir: 'iso', frame: ['t'], zoom: 0.5,
  tags: talonTags(k),
});

function unitSteps(k) {
  const zp = k.zP, zr = k.zR, zn = k.zN;
  const side = k.s > 0 ? 'rechten' : 'linken', sideN = k.s > 0 ? 'rechte' : 'linke', m = Math.round(k.m * 100);
  const steps = [];

  /* 1 Palette */
  steps.push({
    id: 'lay', title: 'Palette hinlegen', sum: `${xTxt(k.x)}, ${zTxt(k.z)}`,
    body: `<p>Einwegpalette, die lange Seite (1,20 m) liegt parallel zur Mittellinie. Mitte der Palette: <b>${k.pos}</b>.</p>
      <p class="muted small">Links und rechts gelten immer vom Publikum aus gesehen. Die Mitte der Reihe ist die Linie durch die Paletten D und H.</p>
      ${k.f2only ? '<p class="note">Auf diesem Flügel steht nur F2.</p>' : ''}`,
    sel: ['p'], dir: 'iso', frame: ['p', 'r'],
  });

  /* 2 Batterien */
  const boxes = zp.its, tilted = boxes.filter(i => i.tilt);
  const edge = k.x + k.s * 0.6, fromEdge = it => Math.round(Math.abs(it.pos[0] - edge) * 100) + ' cm';      // Rand an der Seite des Verteilers
  const rowF = boxes.filter(i => i.row === 'vorn'), rowM = boxes.filter(i => i.row === 'Mitte');
  const zw = boxes.filter(i => i.row === 'dazwischen');
  const midGap = rowF.length && rowM.length ? Math.round((Math.min(...rowF.map(i => i.pos[2] - i.d / 2)) - Math.max(...rowM.map(i => i.pos[2] + i.d / 2))) * 100) : 0;
  const rowsTxt = k.nrows >= 3 ? `Vordere Reihe vom <b>${side} Rand</b> aus (dort ist der Verteiler), die mittlere Reihe von der anderen Seite zurück, die hintere Reihe wieder vom ${side} Rand aus.`
    : k.nrows === 2 ? `Vordere Reihe vom <b>${side} Rand</b> aus (dort ist der Verteiler), dann die hintere Reihe von der anderen Seite zurück.`
    : `Eine Reihe an der Vorderkante, vom <b>${side} Rand</b> aus (dort ist der Verteiler).`;
  steps.push({
    id: 'boxes', title: 'Batterien stellen', sum: namesOf(boxes, 3),
    body: `<p>${rowsTxt} Die Nummern sind die Reihenfolge der Zündkette. Die vordere Reihe steht ${m} cm hinter der Vorderkante${k.nrows > 1 ? ', die hintere ' + m + ' cm vor der Hinterkante' : ''}${midGap > 0 ? ', die mittlere ' + midGap + ' cm hinter dem tiefsten Karton der vorderen Reihe' : ''}.${zw.length ? ` Dazu ${esc(namesOf(zw))} in die Lücke zwischen den beiden Reihen, von links nach rechts. Diese am besten vor der hinteren Reihe stellen und anschließen, später kommt man schlecht an ihre Schnüre.` : ''}</p>
      <p class="muted small">Die Zahl rechts ist der Abstand vom ${side} Rand der Palette bis zur Mitte des Kartons.</p>
      <div class="parts">${boxes.map((it, i) => partRow(it, i + 1, [rowTxt(it), faceTxt(it), tiltNote(it)].filter(Boolean).join(', '), `<span class="len">${fromEdge(it)}</span>`)).join('')}</div>
      <p>Die orange Kante im Bild zeigt, wo die Zündschnur herauskommt. Kartons mit Klebeband oder einem Gurt gegen Umkippen sichern.</p>
      ${tilted.length ? txtKeil(tilted) : ''}`,
    sel: ['p', ...selI(boxes)], dir: 'iso', frame: ['p'],
    tags: boxes.map((it, i) => ({ at: topOf(it), text: String(i + 1), cls: 'n' })),
  });

  /* 3 Rohrbrett */
  if (zr && zr.its.length) {
    const rackIts = zr.its, r0 = (k.racks || [])[0], rEnd = r0 ? (k.s > 0 ? r0.x1 : r0.x0) : k.x;
    const cx = r0 && r0.cx ? Math.round(Math.abs(r0.cx) * 100) : 0;
    const cxTxt = cx ? `. Das Brett liegt nicht mittig: seine Mitte ist <b>${cx} cm nach ${r0.cx < 0 ? 'links' : 'rechts'}</b> gegen die Palettenmitte versetzt${P.items.some(i => /XXL/.test(i.short)) ? ', damit die großen Fontänen (XXL-Vulkan) 1,2 m Abstand haben' : ', mit Abstand zu den Fontänen außen'}.` : ', mittig vor der Palette.';
    steps.push({
      id: 'rack', title: 'Rohrbrett bestücken', sum: namesOf(rackIts, 3) + (cx ? `, ${cx} cm nach ${r0.cx < 0 ? 'links' : 'rechts'} versetzt` : ''),
      body: `<p>Rohrbrett ${lenN(k.rackLen)}, 14\u00a0cm tief. Die Mitte liegt <b>90 cm vor der Palettenmitte</b> (zum Publikum hin)${cxTxt}</p>
        <p class="muted small">Die Zahl rechts ist der Abstand vom ${side} Ende des Bretts bis zur Mitte des Teils.</p>
        <div class="parts">${rackIts.map((it, i) => partRow(it, i + 1, '', `<span class="len">${Math.round(Math.abs(it.pos[0] - rEnd) * 100)} cm</span>`)).join('')}</div>
        <p>Reihenfolge vom ${side} Ende aus. Alle Zündschnüre zeigen nach hinten zur Palette. Rohre und Fächer festbinden oder anschrauben.</p>`,
      sel: ['r', ...selI(rackIts)], dir: 'iso', frame: ['r'],
      tags: rackIts.map((it, i) => ({ at: topOf(it), text: String(i + 1), cls: 'n' })),
    });
  }

  /* 4 Zündschnur auf der Palette */
  const mainP = P.FUSE[k.id + '-P-m'];
  const pathTxt = k.nrows >= 3 ? 'an der Vorderkante entlang, außen herum hinter die vordere Reihe und zurück, dann außen herum an die Hinterkante'
    : k.nrows === 2 ? 'an der Vorderkante entlang, außen herum nach hinten und an der Hinterkante zurück' : 'an der Vorderkante entlang';
  const zwV = zp.vi.find(v => zw.some(i => v.items.includes(i.id)));
  const directP = (zp.chain.find(c => c.k === 0) || { items: [] }).items.map(id => P.ITEM[id]);
  steps.push({
    id: 'fz-P', title: zp.vi.length ? 'Tapematch und Visco auf der Palette' : 'Tapematch auf der Palette',
    sum: (mainP ? 'Strang ' + lenT(mainP.len) : '') + (zp.vi.length ? ', Visco ' + zp.vi.map(v => cmT(viCm(v))).join(', ') : ''),
    body: `<p>Der Verteiler ist die vordere <b>${sideN} Ecke</b> der Palette. Von dort läuft die Zündschnur ${pathTxt}.${zwV ? ` Das Stück <b>${esc(zwV.lab)}</b> zweigt hinter der vorderen Reihe ab, sein Sammler läuft zwischen den beiden Reihen entlang.` : ''}</p>
      <p class="note">${einheitNote()}</p>
      <div class="parts">${mainP ? mainRow(mainP, directP) : ''}${chainRows(zp)}</div>
      ${TXT_TM}${zp.vi.length ? TXT_VI + TXT_COLL : ''}`,
    sel: ['p', ...selF(zp.fuses), ...selI(zp.its)], dir: 'top', frame: ['p'],
    tags: (mainP ? [tmTag(mainP)] : []).concat(viTags(zp)),
  });

  /* 5 Zündschnur am Rohrbrett */
  if (zr && zr.its.length) {
    const mainR = P.FUSE[k.id + '-R-m'];
    const directR = (zr.chain.find(c => c.k === 0) || { items: [] }).items.map(id => P.ITEM[id]);
    steps.push({
      id: 'fz-R', title: zr.vi.length ? 'Tapematch und Visco am Rohrbrett' : 'Tapematch am Rohrbrett',
      sum: (mainR ? 'Strang ' + lenT(mainR.len) : '') + (zr.vi.length ? ', Visco ' + zr.vi.map(v => cmT(viCm(v))).join(', ') : ''),
      body: `<p>Der Strang startet am Verteiler, läuft vorn von der Palette herunter zum ${side} Ende des Rohrbretts und dann auf dem Brett an der hinteren Kante entlang, also hinter den Rohren und Fächern.</p>
        <div class="parts">${mainR ? mainRow(mainR, directR) : ''}${chainRows(zr)}</div>
        ${TXT_TM}${zr.vi.length ? TXT_VI + TXT_COLL : ''}`,
      sel: ['r', 'p*', ...selF(zr.fuses), ...selI(zr.its)], dir: 'top', frame: ['r'],
      tags: (mainR ? [tmTag(mainR)] : []).concat(viTags(zr)),
    });
  }

  /* 6 bis 8 Bodenreihe */
  const ground = k.ground || [];
  if (zn && ground.length) {
    const nests = k.nests || [], byNest = n => ground.filter(i => i.nest === n);
    const board = n => (k.boards || []).find(b => b.n === n);
    const bigF = ground.some(i => /XXL/.test(i.short)), gTilt = ground.filter(i => i.tilt && i.kind === 'box');
    const offs = (k.boards || []).map(b => Math.round((b.z0 - k.gz) * 100)), oMax = Math.max(0, ...offs), oMin = Math.min(...offs);
    const edgeTxt = !offs.length ? '' : oMax <= 4 ? ' Die hintere Kante der Bretter liegt an der Bodenlinie.' : oMin === oMax ? ` Die hintere Kante der Bretter liegt ${oMax} cm vor der Bodenlinie, zum Publikum hin.` : ' Die Bretter liegen direkt vor der Bodenlinie, zum Publikum hin.';
    steps.push({
      id: 'nests', title: nests.length > 1 ? 'Bodennester stellen' : 'Bodennest stellen', sum: `${nests.length} ${nests.length > 1 ? 'Nester' : 'Nest'}, 1,40 m vor der Palettenmitte`,
      body: `<p>Die Bodenlinie liegt <b>1,40 m vor der Palettenmitte</b>, also 50 cm vor dem Rohrbrett, parallel zur Mittellinie. Ein Nest ist ein Brett mit allen Teilen, die an derselben Stelle stehen.${edgeTxt}</p>
        <div class="parts">${nests.map(n => { const b = board(n.n), its = byNest(n.n); return `<div class="part"><span class="pn">${n.n}</span><span class="part-main">Nest ${k.id}${n.n}: ${nestOff(k, n.x)}<small>${esc(namesTilt(its))}${b ? ` · Brett ${Math.round((b.x1 - b.x0) * 100)} × ${Math.round((b.z1 - b.z0) * 100)} cm` : ''}</small></span></div>`; }).join('')}</div>
        <p>Die Nester zu Hause fertig bauen, samt Visco-Kette. Auf dem Platz nur noch hinstellen. Alle Bodenteile stehen auf Brett oder Blech, nie direkt auf dem Rasen.</p>
        ${bigF ? '<p class="note">Große Fontänen (XXL-Vulkan) stehen mindestens 1,2 m von jedem Nest weg, das nach ihnen brennt.</p>' : ''}
        ${gTilt.length ? txtKeil(gTilt) : ''}`,
      sel: [...selN(k), ...selI(ground), 'r*', 'p*'], dir: 'iso', frame: selN(k),
      tags: nests.map(n => { const b = board(n.n); return { at: b ? [(b.x0 + b.x1) / 2, 0.14, (b.z0 + b.z1) / 2] : [n.x, 0.14, k.gz], text: 'Nest ' + n.n, cls: 'n' }; }),
    });

    const feed = P.FUSE[k.id + '-N-m'], mL = P.FUSE[k.id + '-N-mL'], mR = P.FUSE[k.id + '-N-mR'];
    const direct = ground.filter(i => i.row === 'am Querstrang');
    const arms = [mL ? lenN(mL.len) + ' nach links' : '', mR ? lenN(mR.len) + ' nach rechts' : ''].filter(Boolean).join(' und ');
    steps.push({
      id: 'cross', title: 'Strang zur Bodenreihe und Querstrang', sum: [feed ? 'Zuleitung ' + lenT(feed.len) : '', arms].filter(Boolean).join(', '),
      body: `<p>${zr && zr.its.length ? `Vom ${side} Ende des Rohrbretts` : 'Vom Verteiler'} läuft ein Strang Tapematch außen am Brett vorbei nach vorn zur Bodenlinie. Dort läuft der Querstrang an der Bodenlinie entlang${arms ? ': ' + arms : ''}.</p>
        <div class="parts">${[feed, mL, mR].filter(Boolean).map(f => mainRow(f, (f.items || []).map(id => P.ITEM[id]))).join('')}</div>
        ${direct.length ? `<p><b>Direkt am Querstrang</b> stehen die Teile, die sofort zünden:</p><div class="parts">${direct.map(it => partRow(it, 0, 'Nest ' + it.nest + ', ' + nestOff(k, (nests.find(n => n.n === it.nest) || { x: it.pos[0] }).x))).join('')}</div>${TXT_TM}` : ''}
        <p>Den Strang am Boden festkleben oder mit Erdnägeln fixieren.</p>`,
      sel: [...selF([feed, mL, mR]), ...selI(direct), 'n*', 'r*', 'p*'], dir: 'top', frame: [...selF([feed, mL, mR]), ...selN(k)],
      tags: [feed, mL, mR].filter(Boolean).map(tmTag),
    });

    const gz = k.art === 'B' ? [zn] : k.zNests, withVi = gz.filter(z => z.vi.length);
    if (withVi.length) {
      const hasPre = withVi.some(z => z.fuses.some(f => f.role === 'stub'));
      const allVi = withVi.flatMap(z => z.vi), gf = withVi.flatMap(z => z.fuses.filter(f => f.role !== 'main'));
      steps.push({
        id: 'nchain', title: k.art === 'B' ? 'Kette der Bodenreihe' : 'Ketten der Bodennester', sum: 'Visco ' + allVi.map(v => cmT(viCm(v))).join(', '),
        body: (k.art === 'B'
          ? `<p><b>Eine Kette für die ganze Bodenreihe.</b> Sie beginnt am Ende des Querstrangs und läuft von dort nach vorn, zum Publikum hin. Nach jedem Visco-Stück kommt ein Sammler quer über alle Nester, in denen diese Stufe steht.</p><div class="parts">${chainRows(zn, nests.length > 1)}</div>`
          : `<p><b>Jedes Nest hat seine eigene Kette.</b> Sie beginnt am Querstrang und läuft an der Seite des Nests nach vorn, zum Publikum hin. Nach jedem Visco-Stück kommt ein Sammler quer zu den Teilen dieser Stufe.</p>${withVi.map(z => `<p class="zh"><span class="pn">${z.n}</span> ${esc(z.name)}, ${nestOff(k, z.x)}</p><div class="parts">${chainRows(z)}</div>`).join('')}`)
          + TXT_VI + TXT_COLL
          + (hasPre ? '<p class="muted small">„davor“ nennt ein kurzes Stück Tapematch vor dem Visco. Es überbrückt den Rest des Wegs, wenn das Visco kürzer ist als der Abstand zur nächsten Stufe.</p>' : ''),
        sel: [...selF(gf), ...selI(ground.filter(i => i.row === 'Kette')), 'n*'], dir: 'top', frame: selN(k),
        tags: withVi.flatMap(viTags),
      });
    }
  }

  steps.push(COVER(k), LEAD(k), TALON(k));
  /* Kennungen dieser Fassung: Haken aus einem älteren Plan (gleiche Schrittnamen, andere Maße) gelten hier nicht mehr. */
  steps.forEach(s => { s.id = 'f.' + s.id; });
  return steps;
}

const cache = {};
export function stepsOf(keyId) {
  return unitSteps(P.KEY[keyId]);
}
/** Kennungen aller Schritte einer Palette (fürs Abhaken und Zählen). */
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
