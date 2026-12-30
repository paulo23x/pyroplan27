// Eine Palette im Fokus: 3D-Bild mit Filter, darunter wer wann drückt, dann Schritte, Teile und die Zündschnur als Kette zum Nachbauen.
import { P, KIND, viCm, viBurn, cmT, viOf, feedOf, ancestors, fuseName, namesOf, thumb, rate, rateIsMeasured, zTxt, t0Txt, ANZ_CM, ANZ_IN, ANZ_FREI, anzLage, anzZeit, anzNote, anzFig } from '../data.js';
import { $, $$, html, esc, de, mmss, sec, lenT, done, store, plural } from '../lib.js';
import { icon } from '../icons.js';
import { stepsOf, mid, namesTilt, nestOff, tiltNote, talonTags } from '../steps.js';
import { openSheet } from '../app.js';

/** Ebenen im Bild, in der Reihenfolge der Filterleiste. Die Kennungen kennt auch scene.js (setLayers). */
const LAYERS = [['tm', 'Tapematch'], ['vi', 'Visco'], ['z', 'Zünder'], ['teile', 'Batterien'], ['bau', 'Paletten']];
/** Welche Ebene ein Schild braucht, damit es stehen bleibt. */
const TAG_LAYER = { vi: 'vi', tm: 'tm', n: 'teile', z: 'z' };
const ROW_NAME = { vorn: 'vordere Reihe', Mitte: 'mittlere Reihe', hinten: 'hintere Reihe', dazwischen: 'zwischen den Reihen', Kette: 'an der Kette', 'am Querstrang': 'direkt am Querstrang' };
let lastSeg = 'steps';

const fzChip = (cls, label, val) => `<span class="fz ${cls}">${label ? esc(label) + ' ' : ''}<span>${val}</span></span>`;
const nestOf = (it, k) => (it.nest ? (k.nests || []).find(n => n.n === it.nest) : null);
/** Wo ein Teil steht: "Palette B, vordere Reihe" oder "Nest B3, 0,4 m links von der Mitte der Palette". */
function placeTxt(it, k) {
  const z = P.ZONE[it.zone], n = nestOf(it, k);
  if (n) return 'Nest ' + k.id + n.n + ', ' + nestOff(k, n.x);
  return (z ? z.name : '') + (it.row && ROW_NAME[it.row] ? ', ' + ROW_NAME[it.row] : '');
}
/** Die nächste Palette: von links nach rechts oder in Drück-Reihenfolge, so wie die Übersicht gerade sortiert ist. */
function nextKeyOf(k) {
  const ids = store.get('planorder', 'lr') === 'press' ? P.order.slice() : P.keys.slice().sort((a, b) => a.x - b.x || a.z - b.z).map(o => o.id);
  return P.KEY[ids[(ids.indexOf(k.id) + 1) % ids.length]];
}

function ignLine(it) {
  const v = viOf(it);
  return v ? fzChip('vi', v.lab, cmT(viCm(v))) : fzChip('tm', '', 'direkt');
}

export function itemSheet(it, k, onShow) {
  const v = viOf(it), feed = feedOf(it), chain = feed ? ancestors(feed) : [];
  const dur = it.end - it.vis, tilt = tiltNote(it);
  const rows = [`<li>${fzChip('ta', '', 'Talon ' + k.id)} <span class="muted small">${esc(k.who || '')}, Sender ${k.sender}, Knopf ${esc(k.wie)}</span></li>`,
    `<li>${fzChip('vi', 'Anzündstück', cmT(ANZ_CM) + ', ' + sec(P.show.vorlauf_anz))} <span class="muted small">im Vorlauf eingerechnet</span></li>`]
    .concat(chain.map(f => `<li>${f.kind === 'vi' ? fzChip('vi', f.lab, cmT(viCm(f)) + ', ' + sec(f.dsec)) : fzChip('tm', '', esc(fuseName(f)) + ', ' + lenT(f.len))}</li>`))
    .concat([`<li><b>${esc(it.short)}</b></li>`]);
  openSheet({
    title: esc(it.name),
    body: html`
      <div class="hero"><img src="${thumb(it)}" alt="" width="112" height="112">
        <div><p>${esc(KIND[it.kind] || '')}${it.shots ? ', ' + it.shots + ' Schuss' : ''}</p>
        <p class="muted small">${esc(placeTxt(it, k))}</p></div></div>
      <dl class="facts">
        <div><dt>Zündet bei</dt><dd>${mmss(it.t, 1)}</dd></div>
        <div><dt>nach dem Drücken</dt><dd>${de(it.t - k.press, 1)} <small>s</small></dd></div>
        <div><dt>Dauer</dt><dd>${dur >= 1 ? de(dur, 0) + ' <small>s</small>' : 'kurz'}</dd></div>
      </dl>
      ${tilt ? `<p class="note warn"><b>Steht ${esc(tilt)}.</b> Links und rechts gelten vom Publikum aus gesehen.</p>` : ''}
      ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
      <h3 class="h2">Zündweg</h3>
      <ol class="chain">${rows}</ol>
      ${v && viBurn(v) <= 3 ? `<p class="note warn"><b>Sehr kurzes Visco.</b> Die Tapematch-Enden davor und dahinter mit Klebeband verschließen und ein Stück Alufolie als Sperre dazwischen legen, sonst springt die Flamme über.</p>` : ''}
      <p class="small muted" style="margin-top:14px">Maße im Bild: ${Math.round(it.w * 100)} × ${Math.round(it.d * 100)} × ${Math.round(it.h * 100)} cm${it.msrc ? ' (' + esc(it.msrc) + ')' : ''}. Die Bilder zeigen Form und Größe, das Druckbild der echten Packung sieht anders aus.</p>
      ${onShow ? `<button class="btn line" type="button" id="show-in-3d" style="margin-top:14px">Im Bild zeigen</button>` : ''}`,
    onMount(sheet, close) { const b = sheet.querySelector('#show-in-3d'); if (b) b.addEventListener('click', () => { close(); onShow(); }); },
  });
}

/** Der Talon einer Palette mit seinem Anzündstück und seiner Leitung: im Bild angetippt oder aus der Liste geöffnet. */
function talonSheet(k, onShow) {
  openSheet({
    title: 'Talon-Zünder ' + k.id,
    body: html`
      <dl class="facts">
        <div><dt>Anzündstück</dt><dd class="vi-num">${cmT(ANZ_CM)}</dd></div>
        <div><dt>frei bis zum Talon</dt><dd>${cmT(ANZ_FREI)}</dd></div>
        <div><dt>brennt</dt><dd>${de(P.show.vorlauf_anz, 1)} <small>s</small></dd></div>
      </dl>
      <p style="margin-top:12px">Das Anzündstück ist ${ANZ_CM} cm Visco. Das ist schon die Schnittlänge, es kommt nichts dazu. ${ANZ_IN} cm liegen unter dem Anfang des Strangs, der Talon klemmt auf dem freien Ende, <b>${ANZ_FREI} cm vor dem Strang</b>.</p>
      ${anzFig()}
      <p class="note visco">${anzNote()}</p>
      <dl class="facts two">
        <div><dt>Leitung</dt><dd>5 <small>m</small></dd></div>
        <div><dt>Weg zum Modul</dt><dd>${de(k.lead, 1)} <small>m</small></dd></div>
      </dl>
      <p style="margin-top:12px">Die Leitung läuft von Modul ${esc(k.modn)}, Ausgang ${k.out}, zum Verteiler der Palette. Das ist bei ${esc(k.who || 'Sender ' + k.sender)} der Knopf ${esc(k.wie)}. Der Talon wird erst ganz zum Schluss aufgesetzt.</p>
      ${onShow ? `<button class="btn line" type="button" id="show-in-3d" style="margin-top:14px">Im Bild zeigen</button>` : ''}`,
    onMount(sheet, close) { const b = sheet.querySelector('#show-in-3d'); if (b) b.addEventListener('click', () => { close(); onShow(); }); },
  });
}

function fuseSheet(f, k, onShow) {
  if (f.kind === 'lead') { talonSheet(k, onShow); return; }
  const its = (f.items || []).map(id => P.ITEM[id]);
  const par = f.par ? P.FUSE[f.par] : null;
  openSheet({
    title: esc(fuseName(f)),
    body: html`
      <dl class="facts ${f.kind === 'vi' ? '' : 'two'}">
        ${f.kind === 'vi' ? `<div><dt>Schnittlänge</dt><dd class="vi-num">${cmT(viCm(f))}</dd></div><div><dt>brennt</dt><dd>${cmT(viBurn(f))}</dd></div><div><dt>Verzögerung</dt><dd>${de(f.dsec, 1)} <small>s</small></dd></div>`
        : `<div><dt>Länge</dt><dd>${lenT(f.len)}</dd></div><div><dt>Sorte</dt><dd>Tapematch</dd></div>`}
      </dl>
      ${f.kind === 'vi' ? `<p style="margin-top:12px">Liegt ${par ? 'nach „' + esc(fuseName(par)) + '“' : 'am Strang'} und steckt vorn und hinten je 2 cm unter dem Tapematch. Etikett <b>${esc(f.lab)}</b> aufkleben.</p>` : ''}
      ${its.length ? `<p style="margin-top:12px">Zündet: ${esc(namesTilt(its))}.</p>` : ''}
      ${f.kind === 'vi' && !rateIsMeasured() ? `<p class="note visco">Gerechnet mit ${de(rate(), 2)} s je cm (Planwert). Nach der Testbrennung passt die App alle Längen an.</p>` : ''}
      ${onShow ? `<button class="btn line" type="button" id="show-in-3d" style="margin-top:14px">Im Bild zeigen</button>` : ''}`,
    onMount(sheet, close) { const b = sheet.querySelector('#show-in-3d'); if (b) b.addEventListener('click', () => { close(); onShow(); }); },
  });
}

export async function mount({ view, params, setTop }) {
  const k = P.KEY[(params[0] || '').toUpperCase()];
  if (!k) { location.hash = '#/plan'; return null; }
  const steps = stepsOf(k.id);
  const talonStep = steps.find(s => s.last);      // sein Bild dient auch, wenn der Talon in der Zündschnur-Liste angetippt wird
  const mates = P.keys.filter(o => o.id !== k.id && Math.abs(o.press - k.press) < 0.05);
  const viSum = k.vi.reduce((s, f) => s + viCm(f), 0);
  setTop({
    title: k.title, sub: (k.side ? k.side + ', ' : '') + zTxt(k.z).replace(/(\d) m /, '$1\u00a0m '), back: '#/plan',
    right: `<span class="key xl" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>`,
  });
  view.className = 'fixed';
  view.innerHTML = html`
    <div class="stage" id="stage">
      <div class="stage-load">Bild wird aufgebaut</div>
      <div class="stage-filter" id="filter" role="group" aria-label="Im Bild zeigen">
        <button type="button" data-l="cur" aria-pressed="false" hidden></button>
        <button type="button" data-l="all" aria-pressed="false">Alles</button>
        ${LAYERS.map(([l, name]) => `<button type="button" data-l="${l}" aria-pressed="false">${l === 'tm' || l === 'vi' ? `<i class="sw ${l}"></i>` : ''}${name}</button>`)}
      </div>
      <div class="stage-ui" id="views">
        <button type="button" data-v="iso" aria-pressed="true" aria-label="Schräg von vorn">${icon('iso')}</button>
        <button type="button" data-v="top" aria-pressed="false" aria-label="Von oben">${icon('top')}</button>
        <button type="button" data-v="front" aria-pressed="false" aria-label="Von vorn">${icon('front')}</button>
      </div>
      <div class="stage-ui right"><button type="button" id="tags" aria-pressed="true" aria-label="Beschriftung">${icon('tag')}</button></div>
    </div>
    <div class="pane" id="pane">
      <div class="press">
        <p class="press-who"><b>${esc(k.who || 'Sender ' + k.sender)} drückt Knopf ${esc(k.wie)}</b> · Sender&nbsp;${k.sender} · Modul&nbsp;${esc(k.modn)}, Ausgang&nbsp;${k.out}</p>
        <p class="press-when">drücken <b>${t0Txt(k.press0)}</b> <span>(Showzeit ${mmss(k.press, 1)})</span>${mates.map(o => `<span class="press-mate">gleichzeitig mit ${esc(o.who || 'Sender ' + o.sender)}: Knopf ${o.kn}, Palette ${o.id}</span>`)}</p>
        <p class="press-pos">Lage: ${k.pos}</p>
      </div>
      <dl class="facts">
        <div><dt>Tapematch</dt><dd>${de(k.tm, 2)} <small>m</small></dd></div>
        <div><dt>Visco</dt><dd class="vi-num">${k.vi.length ? cmT(viSum) + ` <small>in ${k.vi.length}</small>` : 'keins'}</dd></div>
        <div><dt>Teile</dt><dd>${k.items.length}</dd></div>
      </dl>
      <div class="seg" role="tablist">
        <button role="tab" data-seg="steps">Schritte</button>
        <button role="tab" data-seg="parts">Teile</button>
        <button role="tab" data-seg="cuts">Zündschnur</button>
      </div>
      <div id="seg-body"></div>
    </div>`;
  const stageEl = $('#stage', view), body = $('#seg-body', view);

  let stage = null, disposed = false, tagsOn = store.get('tags', true), seg = lastSeg;
  let layers = null;      // Filter im Bild: null = keiner, sonst die Menge der sichtbaren Ebenen
  let whole = false;      // „Alles“ ist angetippt: alles fest zu sehen, auch wenn ein Schritt offen ist. Gilt bis zum nächsten Schritt.
  let pin = null;         // in "Teile" und "Zündschnur": das angetippte Teil oder Stück, { it } oder { f }, beim Talon mit Anzündstück { t }
  let open = Math.max(0, steps.findIndex(s => !done.has(k.id + ':' + s.id)));
  if (steps.every(s => done.has(k.id + ':' + s.id))) open = -1;
  $('#tags', view).setAttribute('aria-pressed', tagsOn);

  const on = l => !layers || layers.has(l);
  const curStep = () => (seg === 'steps' && open >= 0 ? steps[open] : null);
  const setDirBtn = name => $$('#views button', view).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === name));
  const viTag = v => ({ at: mid(v), text: v.lab + '  ' + cmT(viCm(v)), cls: 'vi' });
  const tmTag = f => ({ at: mid(f), text: lenT(f.len), cls: 'tm' });

  /** Schilder, wenn kein Schritt eigene setzt: an jedem sichtbaren Visco-Stück ein rotes Schild mit Etikett und Schnittlänge.
      Das Etikett steht immer dabei, damit eine Länge auch bei dicht stehenden Schildern eindeutig zu ihrem Stück gehört. */
  function defaultTags(focus) {
    const out = [], [anz, talon] = talonTags(k), zOnly = layers && on('z') && !on('vi') && !on('tm');
    if (on('vi') && k.vi.length) k.vi.forEach(v => { if (!focus || focus.has('f:' + v.id)) out.push(viTag(v)); });
    else if (on('tm') && layers) k.tmF.forEach(f => { if (f.len >= 0.15) out.push(tmTag(f)); });
    /* Auch das Anzündstück ist Visco: Wo die Visco-Längen stehen und der Talon zu sehen ist, steht seine Länge dabei. */
    if (on('z') && (on('vi') || zOnly) && (!focus || focus.has('t'))) out.push(anz);
    if (zOnly) {
      const mo = P.MOD[k.mod];
      out.push({ at: [mo.pos[0], 0.08, mo.pos[2]], text: 'Modul ' + k.modn, cls: 'z' }, talon);
    }
    return out;
  }
  /** Was gerade hervortritt und was beschriftet ist: Filter vor angetipptem Stück vor „Alles“ vor offenem Schritt. */
  function picture() {
    const s = curStep();
    if (layers) return { focus: null, tags: defaultTags(null) };
    if (pin && pin.it) {
      const it = pin.it, feed = feedOf(it), v = viOf(it);
      return { focus: ['b:' + it.id, 'p*', 'r*', 'n*', ...(feed ? ancestors(feed).map(f => 'f:' + f.id) : [])], tags: v ? [viTag(v)] : [] };
    }
    if (pin && pin.f) {
      const f = pin.f;
      return { focus: ['f:' + f.id, 'p*', 'r*', 'n*', ...(f.items || []).map(id => 'b:' + id)], tags: [f.kind === 'vi' ? viTag(f) : tmTag(f)] };
    }
    if (pin && pin.t) return { focus: talonStep.sel, tags: talonStep.tags };
    if (s && !whole) return { focus: s.sel, tags: s.tags && s.tags.length ? s.tags : defaultTags(new Set(s.sel)) };
    return { focus: null, tags: defaultTags(null) };
  }
  /** Bild neu einstellen. move: 'step' fährt die Kamera zum Schritt, 'pin' zum angetippten Stück, 'all' zeigt die ganze Palette aus derselben Richtung. */
  function apply(move, instant) {
    syncFilter();
    if (!stage) return;
    const sc = picture(), s = curStep();
    stage.setLayers(layers ? Object.fromEntries(LAYERS.map(([l]) => [l, layers.has(l)])) : null);
    stage.setFocus(sc.focus);
    stage.setTags(tagsOn ? sc.tags.filter(t => on(t.layer || TAG_LAYER[t.cls] || 'teile')) : []);
    if (move === 'step' && s) { stage.view(s.dir || 'iso', s.frame || s.sel, instant, s.zoom); setDirBtn(s.dir || 'iso'); }
    else if (move === 'pin' && pin && pin.t) stage.view('iso', talonStep.frame, instant, talonStep.zoom);
    else if (move === 'pin' && pin) stage.view(pin.it ? 'iso' : null, pin.it ? ['b:' + pin.it.id] : ['f:' + pin.f.id, ...(pin.f.items || []).map(id => 'b:' + id)], instant, pin.it ? 0 : 0.3);
    else if (move === 'all') stage.view(null, null, instant);
    else if (move === 'step') { stage.view('iso', null, instant); setDirBtn('iso'); }
    if (move === 'pin' && pin && (pin.it || pin.t)) setDirBtn('iso');
  }
  /** Leiste über dem Bild: Der erste Knopf nennt, was gerade hervortritt (Schritt oder angetipptes Teil). „Alles“ ist nur gedrückt, wenn wirklich alles fest zu sehen ist. */
  function syncFilter() {
    const s = curStep(), cur = pin ? (pin.it ? 'Dieses Teil' : 'Dieses Stück') : s ? 'Schritt ' + (open + 1) : '';
    const full = layers ? layers.size === LAYERS.length : !pin && (whole || !s);
    $$('#filter button', view).forEach(b => {
      const l = b.dataset.l;
      if (l === 'cur') { b.hidden = !cur; b.textContent = cur; }
      b.setAttribute('aria-pressed', l === 'all' ? full : l === 'cur' ? !layers && !full : !!layers && layers.has(l));
    });
  }
  /** Filter im Bild: Der erste Tipp auf eine Ebene zeigt nur diese, weitere nehmen Ebenen dazu oder weg. Sind alle fünf an, ist alles zu sehen.
      Die Kamera bleibt dabei, wo sie ist. „Alles“ zeigt die ganze Palette, der erste Knopf führt zurück zum Schritt. */
  function tapLayer(l) {
    if (l === 'cur') {
      if (pin && !layers) { pin = null; markRows(null); }      // noch einmal getippt: das Teil wieder loslassen
      layers = null; whole = false; apply(pin ? 'pin' : 'step'); return;
    }
    if (l === 'all') { layers = null; whole = true; if (pin) { pin = null; markRows(null); } apply('all'); return; }
    if (!layers) layers = new Set([l]);
    else if (layers.has(l)) layers.delete(l);
    else layers.add(l);
    if (!layers.size) layers = null;
    apply(null);
  }
  const rowOf = p => (p.it ? 'b:' + p.it.id : p.t ? 't' : 'f:' + p.f.id);
  const markRows = p => $$('[data-row]', body).forEach(r => r.classList.toggle('on', !!p && r.dataset.row === rowOf(p)));
  function setPin(p) {
    pin = p;
    if (p) layers = null;
    markRows(p);
    apply(p ? 'pin' : 'step');
  }
  const focusItem = it => setPin({ it });
  const focusFuse = f => setPin({ f });
  const focusTalon = () => setPin({ t: true });

  function renderSteps() {
    const allDone = steps.every(s => done.has(k.id + ':' + s.id)), nx = nextKeyOf(k);
    body.innerHTML = html`<ol class="steps">${steps.map((s, i) => {
      const isDone = done.has(k.id + ':' + s.id), isOpen = i === open;
      return `<li class="step${isDone ? ' done' : ''}${isOpen ? ' open' : ''}" data-i="${i}">
        <button class="step-head" type="button" aria-expanded="${isOpen}">
          <span class="step-n">${isDone ? icon('check') : i + 1}</span>
          <span class="step-title">${esc(s.title)}<span class="step-sum">${esc(s.sum || '')}</span></span>${icon('down')}</button>
        <div class="step-body">${s.body}
          <button class="btn${isDone ? ' line' : ''}" type="button" data-done="${i}">${isDone ? 'Doch noch offen' : s.last ? 'Talon sitzt, Station scharf' : 'Erledigt, weiter'}</button></div></li>`;
    })}</ol>
    ${allDone ? `<p class="note" style="margin-top:18px"><b>Diese Palette ist fertig.</b></p>` : ''}
    <a class="row" href="#/plan/${nx.id}" style="border-top:1px solid var(--line);margin-top:18px"><span class="key" style="--k:${nx.col};--ki:${nx.ink}">${nx.id}</span><span class="row-main"><span class="row-title">Weiter mit ${nx.title}</span><span class="row-meta">${esc(nx.side || '')}</span></span><span class="row-end">${icon('next')}</span></a>`;
  }
  function renderParts() {
    const its = k.items.slice().sort((a, b) => a.t - b.t || a.id.localeCompare(b.id, 'de', { numeric: true }));
    body.innerHTML = html`<p class="small muted" style="margin:14px 0 6px">In der Reihenfolge, in der sie zünden. Antippen zeigt das Teil im Bild.</p>
      <div class="parts" style="margin-top:0">${its.map(it => { const tl = tiltNote(it); return `<button class="part" type="button" data-item="${it.id}" data-row="b:${it.id}"><img class="thumb" src="${thumb(it)}" alt="" loading="lazy">
        <span class="part-main">${esc(it.short)}<small>${mmss(it.t, 1)} · ${esc(placeTxt(it, k))}${tl ? ' · ' + esc(tl) : ''}</small></span><span class="part-end">${ignLine(it)}</span></button>`; })}</div>`;
  }

  /* ---------- Zündschnur: die Kette zum Nachbauen, Zone für Zone ---------- */
  const cutId = f => 'cut:' + f.id;
  function zrow(f, cls, title, sub, len) {
    const isOn = done.has(cutId(f));
    return `<div class="zrow ${cls}${isOn ? ' done' : ''}" data-row="f:${f.id}">
      <button class="zcheck" type="button" role="checkbox" aria-checked="${isOn}" aria-label="${esc(fuseName(f))} abhaken" data-cut="${cutId(f)}"><span class="check">${icon('check')}</span></button>
      <button class="zmain" type="button" data-show="${f.id}"><span class="ztxt"><span class="zlab">${title}</span>${sub ? `<small>${sub}</small>` : ''}</span><span class="zlen">${len}</span></button></div>`;
  }
  function zoneRows(z) {
    const rows = [], seen = new Set();
    const tm = (f, sub) => { seen.add(f.id); rows.push(zrow(f, 'tm', esc(fuseName(f)), sub, lenT(f.len))); };
    const names = f => (f.items || []).map(id => P.ITEM[id]);
    z.fuses.filter(f => f.kind === 'tm' && f.role === 'main').forEach(f => { const its = names(f); tm(f, its.length ? 'direkt am Tapematch: ' + esc(namesTilt(its)) : 'Verbindung'); });
    z.vi.forEach(v => {
      const pre = P.FUSE[v.par], its = names(v), short = viBurn(v) <= 3;
      if (pre && pre.role === 'stub' && pre.zone === z.id) tm(pre, 'überbrückt den Weg bis zum Visco');
      seen.add(v.id);
      rows.push(zrow(v, 'vi', `<i>Visco</i> ${esc(v.lab)}`, `brennt ${sec(v.dsec)} · zündet: ${esc(namesTilt(its, z.typ === 'N' && (k.nests || []).length > 1))}${short ? '. Sehr kurz: Alufolie als Sperre' : ''}`, `${viCm(v)}<small> cm</small>`));
      z.fuses.filter(f => f.kind === 'tm' && f.par === v.id).forEach(c => { const ci = names(c); tm(c, ci.length ? 'läuft über ' + esc(namesOf(ci)) : ''); });
    });
    z.fuses.filter(f => f.kind === 'tm' && !seen.has(f.id)).forEach(f => tm(f, ''));
    return rows;
  }
  function renderCuts() {
    const zones = [k.zP, k.zR, k.zN, ...k.zNests].filter(Boolean);
    const all = k.fuses.filter(f => f.kind !== 'lead').map(cutId);
    const blocks = zones.map(z => {
      const rows = zoneRows(z), zv = z.vi.reduce((s, f) => s + viCm(f), 0), zt = z.tm.reduce((s, f) => s + f.len, 0);
      const where = z.typ === 'N1' ? nestOff(k, z.x) : '';
      const direct = z.typ === 'N1' && !rows.length ? (z.chain.find(c => c.k === 0) || { items: [] }).items.map(id => P.ITEM[id]) : [];
      if (!rows.length && !direct.length) return '';
      return `<div class="zgroup"><b>${esc(z.name)}</b><span>${[zv ? 'Visco ' + cmT(zv) : '', zt ? 'Tapematch ' + lenT(zt) : ''].filter(Boolean).join(' · ')}</span>${where ? `<small>${where}</small>` : ''}</div>
        ${rows.length ? rows.join('') : `<p class="zinfo">${esc(namesTilt(direct))} ${direct.length > 1 ? 'stehen' : 'steht'} direkt am Querstrang. Dieses Nest hat keine eigene Kette.</p>`}`;
    });
    body.innerHTML = html`
      <p class="small muted" style="margin:14px 0 0">Die Kette zum Nachbauen, vom Verteiler aus, Zone für Zone. Eine Zeile antippen zeigt das Stück im Bild, das Kästchen hakt es ab.</p>
      <p class="zlegend"><span class="fz vi">Visco <span>verzögert, Schnittlänge in cm</span></span><span class="fz tm">Tapematch <span>ohne Verzögerung, ${de(P.show.tm_s, 1)} s je Meter</span></span></p>
      ${blocks}
      <div class="zgroup"><b>Talon-Zünder ${k.id}</b><span>kommt ganz zum Schluss</span></div>
      <div class="zrow vi" data-row="t">
        <span class="zcheck" aria-hidden="true"><i class="ztal"></i></span>
        <button class="zmain" type="button" data-talon="show"><span class="ztxt"><span class="zlab"><i>Visco</i> Anzündstück</span><small>${anzLage()}. Der freie Zentimeter ${anzZeit()}</small></span><span class="zlen">${ANZ_CM}<small> cm</small></span></button></div>
      <div class="zgroup"><b>Summe Palette ${k.id}</b><span id="zdone">${done.count(all)} von ${all.length} abgehakt</span></div>
      <dl class="facts two zsum">
        <div><dt>Visco</dt><dd class="vi-num">${k.vi.length ? cmT(viSum) + ` <small>in ${plural(k.vi.length, 'Stück', 'Stücken')}</small>` : 'keins'}</dd></div>
        <div><dt>Tapematch</dt><dd>${de(k.tm, 2)} <small>m in ${plural(k.tmF.length, 'Stück', 'Stücken')}</small></dd></div>
      </dl>
      <p class="small muted" style="margin-top:12px">Dazu 1 Talon-Zünder mit 5 m Leitung und ein Anzündstück aus ${ANZ_CM} cm Visco. Die Schnittlänge ist die Brennstrecke plus 4 cm zum Überlappen. ${rateIsMeasured() ? 'Die Visco-Längen rechnen mit eurem Messwert von ' + de(rate(), 2) + ' s je cm.' : 'Die Visco-Längen rechnen mit dem Planwert von ' + de(rate(), 2) + ' s je cm.'} <a href="#/material/rechner">Zum Visco-Rechner</a></p>`;
    markRows(pin);
  }
  function renderSeg() {
    lastSeg = seg; pin = null;
    $$('.seg button', view).forEach(b => b.setAttribute('aria-selected', b.dataset.seg === seg));
    if (seg === 'steps') renderSteps(); else if (seg === 'parts') renderParts(); else renderCuts();
  }

  view.addEventListener('click', onClick);
  function onClick(e) {
    const t = e.target;
    const fl = t.closest('#filter button'); if (fl) { tapLayer(fl.dataset.l); return; }
    const segBtn = t.closest('.seg button'); if (segBtn) { seg = segBtn.dataset.seg; whole = false; renderSeg(); apply('step'); return; }
    const vb = t.closest('#views button');
    if (vb && stage) {
      const s = curStep(), sel = layers ? null : pin ? (pin.it ? ['b:' + pin.it.id] : pin.t ? talonStep.frame : ['f:' + pin.f.id]) : s && !whole ? (s.frame || s.sel) : null;
      stage.view(vb.dataset.v, sel, false, layers ? 0 : pin ? (pin.t ? talonStep.zoom : 0) : s && !whole ? s.zoom : 0); setDirBtn(vb.dataset.v); return;
    }
    if (t.closest('#tags')) { tagsOn = !tagsOn; store.set('tags', tagsOn); $('#tags', view).setAttribute('aria-pressed', tagsOn); apply(null); return; }
    const dn = t.closest('[data-done]');
    if (dn) {
      const i = +dn.dataset.done, id = k.id + ':' + steps[i].id, was = done.has(id);
      done.set(id, !was); pin = null; whole = false;
      if (!was) { const nx = steps.findIndex((s, j) => j > i && !done.has(k.id + ':' + s.id)); open = nx >= 0 ? nx : steps.findIndex(s => !done.has(k.id + ':' + s.id)); }
      renderSteps(); apply('step');
      const li = $('.step.open', body); if (li) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    const cut = t.closest('[data-cut]');
    if (cut) {
      const isOn = cut.getAttribute('aria-checked') !== 'true';
      done.set(cut.dataset.cut, isOn); cut.setAttribute('aria-checked', isOn);
      const row = cut.closest('.zrow'); if (row) row.classList.toggle('done', isOn);
      const zd = $('#zdone', body); if (zd) { const all = k.fuses.filter(f => f.kind !== 'lead').map(cutId); zd.textContent = done.count(all) + ' von ' + all.length + ' abgehakt'; }
      return;
    }
    const tal = t.closest('[data-talon]');
    if (tal) {      // in der Zündschnur-Liste zeigt die Zeile den Talon im Bild, im Schritt öffnet sie das Blatt dazu
      if (tal.dataset.talon === 'show') setPin(pin && pin.t ? null : { t: true }); else talonSheet(k, focusTalon);
      return;
    }
    const sh = t.closest('[data-show]');
    if (sh) { const f = P.FUSE[sh.dataset.show]; if (pin && pin.f === f) setPin(null); else focusFuse(f); return; }
    const part = t.closest('[data-item]');
    if (part) {
      const it = P.ITEM[part.dataset.item];
      if (seg === 'parts') focusItem(it);
      itemSheet(it, k, seg === 'parts' ? null : () => focusItem(it));
      return;
    }
    const fu = t.closest('[data-fuse]'); if (fu) { const f = P.FUSE[fu.dataset.fuse]; fuseSheet(f, k, () => focusFuse(f)); return; }
    const head = t.closest('.step-head');
    if (head) { const i = +head.parentElement.dataset.i; open = open === i ? -1 : i; pin = null; whole = false; renderSteps(); apply('step'); const li = $('.step.open', body); if (li) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  renderSeg(); syncFilter();
  import('../scene.js').then(m => m.createStage(stageEl, k.id, {
    tagTop: 56,      // Platz für die Filterleiste
    uiBottom: true,  // unten links und rechts liegen Knöpfe
    onPick(sel) {
      if (!sel) return;
      if (sel.startsWith('b:')) itemSheet(P.ITEM[sel.slice(2)], k);
      else if (sel.startsWith('f:')) fuseSheet(P.FUSE[sel.slice(2)], k);
      else if (sel === 't') talonSheet(k);
    },
  })).then(st => {
    if (disposed) { st.dispose(); return; }
    stage = st;
    const l = $('.stage-load', stageEl); if (l) l.remove();
    apply('step', true);
    if (!store.get('hint3d', false)) {
      const h = document.createElement('div'); h.className = 'stage-hint'; h.textContent = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches
        ? 'Ziehen dreht, das Mausrad zoomt, die rechte Maustaste schiebt' : 'Ein Finger dreht, zwei Finger zoomen und schieben';
      stageEl.append(h); setTimeout(() => { h.style.opacity = 0; }, 4200); setTimeout(() => h.remove(), 4800);
      store.set('hint3d', true);
    }
  }).catch(err => { console.error(err); const l = $('.stage-load', stageEl); if (l) l.textContent = 'Das 3D-Bild lässt sich auf diesem Gerät nicht zeigen.'; });

  return () => { disposed = true; view.removeEventListener('click', onClick); if (stage) stage.dispose(); };
}
