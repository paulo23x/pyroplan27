// Eine Station im Fokus: 3D-Bild oben, darunter Schritte, Teile und Zündschnur.
import { P, KIND, viCm, viBurn, cmT, viOf, feedOf, ancestors, fuseName, namesOf, thumb, rate, rateIsMeasured, xTxt, zTxt } from '../data.js';
import { $, $$, html, esc, de, mmss, sec, lenT, done, store, plural } from '../lib.js';
import { icon } from '../icons.js';
import { stepsOf } from '../steps.js';
import { openSheet } from '../app.js';

const BUILD_ORDER = ['B', 'A', 'C', 'G', 'H', 'D', 'F', 'E'];
let lastSeg = 'steps';

const fzChip = (cls, label, val) => `<span class="fz ${cls}">${label ? esc(label) + ' ' : ''}<span>${val}</span></span>`;

function ignLine(it) {
  if (it.host) return 'in die Knallkette eingebunden';
  const v = viOf(it);
  return v ? fzChip('vi', v.lab, cmT(viCm(v))) : 'direkt am Strang';
}

export function itemSheet(it, k, onShow) {
  const v = viOf(it), feed = feedOf(it), chain = feed ? ancestors(feed) : [];
  const dur = it.end - it.vis;
  const rows = [`<li>${fzChip('ta', '', 'Talon ' + k.id)} <span class="muted small">Sender ${k.sender}, Knopf ${k.knopf}</span></li>`]
    .concat(chain.map(f => `<li>${f.kind === 'vi' ? fzChip('vi', f.lab, cmT(viCm(f)) + ', ' + sec(f.dsec)) : fzChip('tm', '', esc(fuseName(f)) + ', ' + lenT(f.len))}</li>`))
    .concat([`<li><b>${esc(it.short)}</b>${it.host ? ' <span class="muted small">hängt in der Knallkette</span>' : ''}</li>`]);
  openSheet({
    title: esc(it.name),
    body: html`
      <div class="hero"><img src="${thumb(it)}" alt="" width="112" height="112">
        <div><p>${esc(KIND[it.kind] || '')}${it.shots ? ', ' + it.shots + ' Schuss' : ''}</p>
        <p class="muted small">${esc(P.ZONE[it.zone] ? P.ZONE[it.zone].name : '')}${it.row ? ', ' + esc(it.row) : ''}</p></div></div>
      <dl class="facts">
        <div><dt>Zündet bei</dt><dd>${mmss(it.t, 1)}</dd></div>
        <div><dt>nach dem Drücken</dt><dd>${de(it.t - k.press, 1)} <small>s</small></dd></div>
        <div><dt>Dauer</dt><dd>${dur >= 1 ? de(dur, 0) + ' <small>s</small>' : 'kurz'}</dd></div>
      </dl>
      ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
      <h3 class="h2">Zündweg</h3>
      <ol class="chain">${rows}</ol>
      ${v && viBurn(v) <= 3 ? `<p class="note warn"><b>Sehr kurzes Visco.</b> Die Tapematch-Enden davor und dahinter mit Klebeband verschließen und ein Stück Alufolie als Sperre dazwischen legen, sonst springt die Flamme über.</p>` : ''}
      <p class="small muted" style="margin-top:14px">Maße im Bild: ${Math.round(it.w * 100)} × ${Math.round(it.d * 100)} × ${Math.round(it.h * 100)} cm${it.msrc ? ' (' + esc(it.msrc) + ')' : ''}. Die Bilder zeigen Form und Größe, das Druckbild der echten Packung sieht anders aus.</p>
      ${onShow ? `<button class="btn line" type="button" id="show-in-3d" style="margin-top:14px">Im Bild zeigen</button>` : ''}`,
    onMount(sheet, close) { const b = sheet.querySelector('#show-in-3d'); if (b) b.addEventListener('click', () => { close(); onShow(); }); },
  });
}

function fuseSheet(f, k) {
  const its = (f.items || []).map(id => P.ITEM[id]);
  const par = f.par ? P.FUSE[f.par] : null;
  openSheet({
    title: esc(f.kind === 'lead' ? 'Talon-Leitung ' + k.id : fuseName(f)),
    body: html`
      <dl class="facts ${f.kind === 'vi' ? '' : 'two'}">
        ${f.kind === 'vi' ? `<div><dt>Schnittlänge</dt><dd>${cmT(viCm(f))}</dd></div><div><dt>brennt</dt><dd>${cmT(viBurn(f))}</dd></div><div><dt>Verzögerung</dt><dd>${de(f.dsec, 1)} <small>s</small></dd></div>`
        : f.kind === 'lead' ? `<div><dt>Leitung</dt><dd>5 <small>m</small></dd></div><div><dt>Weg zum Modul</dt><dd>${de(k.lead, 1)} <small>m</small></dd></div>`
        : `<div><dt>Länge</dt><dd>${lenT(f.len)}</dd></div><div><dt>Sorte</dt><dd>Tapematch</dd></div>`}
      </dl>
      ${f.kind === 'vi' ? `<p style="margin-top:12px">Liegt ${par ? 'nach „' + esc(fuseName(par)) + '“' : 'am Strang'} und steckt vorn und hinten je 2 cm unter dem Tapematch. Etikett <b>${esc(f.lab)}</b> aufkleben.</p>` : ''}
      ${f.kind === 'lead' ? `<p style="margin-top:12px">Von Modul ${k.mod}, Ausgang ${k.out}, zum Verteiler der Station. Der Talon wird erst ganz zum Schluss aufgesetzt.</p>` : ''}
      ${its.length ? `<p style="margin-top:12px">Zündet: ${esc(namesOf(its))}.</p>` : ''}
      ${f.kind === 'vi' && !rateIsMeasured() ? `<p class="note visco">Gerechnet mit ${de(rate(), 2)} s je cm (Planwert). Nach der Testbrennung passt die App alle Längen an.</p>` : ''}`,
  });
}

export async function mount({ view, params, setTop }) {
  const k = P.KEY[(params[0] || '').toUpperCase()];
  if (!k) { location.hash = '#/plan'; return null; }
  const steps = stepsOf(k.id);
  setTop({
    title: k.title + (k.id === 'E' ? ' mit Galgen' : ''), sub: k.row ? zTxt(k.z) : k.side + ', ' + zTxt(k.z), back: '#/plan',
    right: `<span class="key xl" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>`,
  });
  view.className = 'fixed';
  view.innerHTML = html`
    <div class="stage" id="stage">
      <div class="stage-load">Bild wird aufgebaut</div>
      <div class="stage-ui" id="views">
        <button type="button" data-v="iso" aria-pressed="true" aria-label="Schräg von vorn">${icon('iso')}</button>
        <button type="button" data-v="top" aria-pressed="false" aria-label="Von oben">${icon('top')}</button>
        <button type="button" data-v="front" aria-pressed="false" aria-label="Von vorn">${icon('front')}</button>
      </div>
      <div class="stage-ui right"><button type="button" id="tags" aria-pressed="true" aria-label="Beschriftung">${icon('tag')}</button></div>
    </div>
    <div class="pane" id="pane">
      <dl class="facts">
        <div><dt>Sender ${k.sender}</dt><dd>Knopf ${k.knopf}</dd></div>
        <div><dt>Modul ${k.mod}</dt><dd>Ausgang ${k.out}</dd></div>
        <div><dt>Drücken bei</dt><dd>${mmss(k.press, 1)}</dd></div>
        <div><dt>Tapematch</dt><dd>${de(k.tm, 2)} <small>m</small></dd></div>
        <div><dt>Visco</dt><dd id="f-vi"></dd></div>
        <div><dt>Teile</dt><dd>${k.items.length}</dd></div>
      </dl>
      <div class="seg" role="tablist">
        <button role="tab" data-seg="steps">Schritte</button>
        <button role="tab" data-seg="parts">Teile</button>
        <button role="tab" data-seg="cuts">Zündschnur</button>
      </div>
      <div id="seg-body"></div>
    </div>`;
  const stageEl = $('#stage', view), body = $('#seg-body', view), pane = $('#pane', view);
  $('#f-vi', view).innerHTML = `${cmT(k.vi.reduce((s, f) => s + viCm(f), 0))} <small>in ${k.vi.length}</small>`;

  let stage = null, disposed = false, tagsOn = store.get('tags', true), seg = lastSeg;
  let open = Math.max(0, steps.findIndex(s => !done.has(k.id + ':' + s.id)));
  if (steps.every(s => done.has(k.id + ':' + s.id))) open = -1;
  $('#tags', view).setAttribute('aria-pressed', tagsOn);

  const setDirBtn = name => $$('#views button', view).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === name));
  function showStep(instant) {
    if (!stage) return;
    if (seg !== 'steps' || open < 0) { stage.setFocus(null); stage.setTags([]); return; }
    const s = steps[open];
    stage.setFocus(s.sel);
    stage.setTags(tagsOn ? s.tags : []);
    stage.view(s.dir || 'iso', s.frame || s.sel, instant, s.zoom);
    setDirBtn(s.dir || 'iso');
  }
  function focusItem(it) {
    if (!stage) return;
    const feed = feedOf(it), chain = feed ? ancestors(feed).map(f => 'f:' + f.id) : [];
    stage.setFocus(['b:' + it.id, 'p*', 'r*', ...chain]);
    const v = viOf(it);
    stage.setTags(tagsOn && v ? [{ at: midOf(v), text: v.lab + '  ' + cmT(viCm(v)), cls: 'vi' }] : []);
    stage.view('iso', ['b:' + it.id], false);
    setDirBtn('iso');
  }
  const midOf = f => { const a = f.pts, i = Math.floor((a.length - 1) / 2), p = a[i], q = a[Math.min(i + 1, a.length - 1)]; return [(p[0] + q[0]) / 2, Math.max(p[1], q[1]) + 0.02, (p[2] + q[2]) / 2]; };

  function renderSteps() {
    const allDone = steps.every(s => done.has(k.id + ':' + s.id));
    const nextKey = BUILD_ORDER[(BUILD_ORDER.indexOf(k.id) + 1) % BUILD_ORDER.length];
    body.innerHTML = html`<ol class="steps">${steps.map((s, i) => {
      const isDone = done.has(k.id + ':' + s.id), isOpen = i === open;
      return `<li class="step${isDone ? ' done' : ''}${isOpen ? ' open' : ''}" data-i="${i}">
        <button class="step-head" type="button" aria-expanded="${isOpen}">
          <span class="step-n">${isDone ? icon('check') : i + 1}</span>
          <span class="step-title">${esc(s.title)}<span class="step-sum">${esc(s.sum || '')}</span></span>${icon('down')}</button>
        <div class="step-body">${s.body}
          <button class="btn${isDone ? ' line' : ''}" type="button" data-done="${i}">${isDone ? 'Doch noch offen' : s.last ? 'Talon sitzt, Station scharf' : 'Erledigt, weiter'}</button></div></li>`;
    })}</ol>
    ${allDone ? `<p class="note" style="margin-top:18px"><b>Diese Station ist fertig.</b></p>` : ''}
    <a class="row" href="#/plan/${nextKey}" style="border-top:1px solid var(--line);margin-top:18px"><span class="key" style="--k:${P.KEY[nextKey].col};--ki:${P.KEY[nextKey].ink}">${nextKey}</span><span class="row-main"><span class="row-title">Weiter mit ${P.KEY[nextKey].title}</span></span><span class="row-end">${icon('next')}</span></a>`;
  }
  function renderParts() {
    const its = k.items.slice().sort((a, b) => a.t - b.t || a.id.localeCompare(b.id));
    body.innerHTML = html`<p class="small muted" style="margin:14px 0 6px">In der Reihenfolge, in der sie zünden. Antippen zeigt das Teil im Bild.</p>
      <div class="parts" style="margin-top:0">${its.map(it => `<button class="part" type="button" data-item="${it.id}"><img class="thumb" src="${thumb(it)}" alt="" loading="lazy">
        <span class="part-main">${esc(it.short)}<small>${mmss(it.t, 1)} · ${esc(P.ZONE[it.zone].name)}</small></span><span class="part-end">${ignLine(it)}</span></button>`)}</div>`;
  }
  function renderCuts() {
    const tms = k.tmF, vis = k.vi;
    const cutRow = (f, main, sub, right) => { const id = 'cut:' + f.id, on = done.has(id); return `<button class="cut" type="button" role="checkbox" aria-checked="${on}" data-cut="${id}"><span class="check">${icon('check')}</span><span class="cut-main">${main}<small>${sub}</small></span><span class="len">${right}</span></button>`; };
    body.innerHTML = html`
      <div class="cutgroup"><span class="fz vi" style="font:inherit">Visco</span><span>${plural(vis.length, 'Stück', 'Stücke')}, ${cmT(vis.reduce((s, f) => s + viCm(f), 0))}</span></div>
      ${vis.map(f => cutRow(f, esc(f.lab), `brennt ${cmT(viBurn(f))} = ${sec(f.dsec)}, plus 4 cm zum Überlappen`, cmT(viCm(f))))}
      <div class="cutgroup"><span class="fz tm" style="font:inherit">Tapematch</span><span>${plural(tms.length, 'Stück', 'Stücke')}, ${de(k.tm, 2)} m</span></div>
      ${tms.map(f => cutRow(f, esc(fuseName(f)), f.items && f.items.length ? 'über ' + esc(namesOf(f.items.map(id => P.ITEM[id]), 3)) : 'Verbindung', lenT(f.len)))}
      <div class="cutgroup"><span class="fz ta" style="font:inherit">Talon</span><span>1 Zünder, 5 m Leitung</span></div>
      <p class="small muted">Dazu ein Anzündstück aus 5 cm Visco. ${rateIsMeasured() ? 'Die Visco-Längen rechnen mit eurem Messwert von ' + de(rate(), 2) + ' s je cm.' : 'Die Visco-Längen rechnen mit dem Planwert von ' + de(rate(), 2) + ' s je cm.'} <a href="#/material/rechner">Zum Visco-Rechner</a></p>`;
  }
  function renderSeg() {
    lastSeg = seg;
    $$('.seg button', view).forEach(b => b.setAttribute('aria-selected', b.dataset.seg === seg));
    if (seg === 'steps') renderSteps(); else if (seg === 'parts') renderParts(); else renderCuts();
    showStep();
  }

  view.addEventListener('click', onClick);
  function onClick(e) {
    const t = e.target;
    const segBtn = t.closest('.seg button'); if (segBtn) { seg = segBtn.dataset.seg; renderSeg(); return; }
    const vb = t.closest('#views button'); if (vb && stage) { const s = seg === 'steps' && open >= 0 ? steps[open] : null; stage.view(vb.dataset.v, s ? (s.frame || s.sel) : null, false, s ? s.zoom : 0); setDirBtn(vb.dataset.v); return; }
    if (t.closest('#tags')) { tagsOn = !tagsOn; store.set('tags', tagsOn); $('#tags', view).setAttribute('aria-pressed', tagsOn); showStep(true); return; }
    const dn = t.closest('[data-done]');
    if (dn) {
      const i = +dn.dataset.done, id = k.id + ':' + steps[i].id, was = done.has(id);
      done.set(id, !was);
      if (!was) { const nx = steps.findIndex((s, j) => j > i && !done.has(k.id + ':' + s.id)); open = nx >= 0 ? nx : steps.findIndex(s => !done.has(k.id + ':' + s.id)); }
      renderSteps(); showStep();
      const li = $('.step.open', body); if (li) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    const part = t.closest('[data-item]');
    if (part) { const it = P.ITEM[part.dataset.item]; if (seg === 'parts') focusItem(it); itemSheet(it, k, seg === 'parts' ? null : () => focusItem(it)); return; }
    const fu = t.closest('[data-fuse]'); if (fu) { fuseSheet(P.FUSE[fu.dataset.fuse], k); return; }
    const cut = t.closest('[data-cut]'); if (cut) { const on = cut.getAttribute('aria-checked') !== 'true'; done.set(cut.dataset.cut, on); cut.setAttribute('aria-checked', on); return; }
    const head = t.closest('.step-head');
    if (head) { const i = +head.parentElement.dataset.i; open = open === i ? -1 : i; renderSteps(); showStep(); const li = $('.step.open', body); if (li) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  renderSeg();
  import('../scene.js').then(m => m.createStage(stageEl, k.id, {
    onPick(sel) {
      if (!sel) return;
      if (sel.startsWith('b:')) itemSheet(P.ITEM[sel.slice(2)], k);
      else if (sel.startsWith('f:')) fuseSheet(P.FUSE[sel.slice(2)], k);
    },
  })).then(st => {
    if (disposed) { st.dispose(); return; }
    stage = st;
    const l = $('.stage-load', stageEl); if (l) l.remove();
    showStep(true);
    if (!store.get('hint3d', false)) {
      const h = document.createElement('div'); h.className = 'stage-hint'; h.textContent = 'Ein Finger dreht, zwei Finger zoomen und schieben';
      stageEl.append(h); setTimeout(() => { h.style.opacity = 0; }, 4200); setTimeout(() => h.remove(), 4800);
      store.set('hint3d', true);
    }
  }).catch(err => { console.error(err); const l = $('.stage-load', stageEl); if (l) l.textContent = 'Das 3D-Bild lässt sich auf diesem Gerät nicht zeigen.'; });

  return () => { disposed = true; view.removeEventListener('click', onClick); if (stage) stage.dispose(); };
}
