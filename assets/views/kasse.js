// Kasse: Einkauf, Kosten und Rangliste für die gewählte Fassung der Show.
// Alle Zahlen, Namen und Läden dieses Bereichs kommen aus einer verschlüsselten Datei und stehen nicht im Code.
import * as vault from '../crypto.js';
import { $, html, esc, de, done, store, plural } from '../lib.js';
import { icon } from '../icons.js';
import { toast, refresh } from '../app.js';
import { KEYCOL } from '../data.js';

let K = null;                                   // entschlüsselte Daten, nur im Arbeitsspeicher
const EURO = '\u20ac';
const eur = v => de(v, 2) + '\u00a0' + EURO;
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tx = k => (K.texte && K.texte[k]) || '';
const noteT = c => (c.p == null ? '' : c.pt || de(c.p, c.p % 1 ? 1 : 0));
const SEGS = [['einkauf', 'Einkauf', '#/kasse'], ['kosten', 'Kosten', '#/kasse/kosten'], ['rang', 'Rangliste', '#/kasse/rang']];
const ALT = { budget: 'kosten', auswahl: 'rang' };   // Adressen der früheren Fassung

/* ---------- Tasten ---------- */
const chip = ch => { const c = (KEYCOL && KEYCOL[ch]) || []; return `<span class="key sm"${c[0] ? ` style="--k:${c[0]};--ki:${c[1]}"` : ''}>${esc(ch)}</span>`; };
const keysT = k => (k ? (k.length > 1 ? 'Tasten ' : 'Taste ') + k.split('').join(', ') : '');
const nKeys = () => ((K.kosten && K.kosten.tasten) || []).length;
/** Tasten als farbige Marken. Braucht ein Posten alle Tasten, steht das als Wort da. */
const chips = k => (!k ? '' : k.length > 3 && k.length === nKeys() ? `<small>alle ${k.length} Tasten</small>` : `<span class="kk" role="img" aria-label="${keysT(k)}">${k.split('').map(chip).join('')}</span>`);

/* ---------- Schloss ---------- */
function lockView(view, setTop, again, msg) {
  setTop({ title: 'Kasse', big: true, sub: 'Einkauf, Kosten, Rangliste' });
  view.innerHTML = html`<div class="lock">
    ${icon('kasse', 'lg')}
    <h2>Nur für die Kasse</h2>
    <p class="muted">Einkaufsliste, Kosten und eure Rangliste. Dieser Teil ist verschlüsselt. Zum Aufbauen braucht ihn niemand.</p>
    <form autocomplete="off">
      <input type="password" id="pw" placeholder="Passwort" aria-label="Passwort" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go">
      <button class="btn" type="submit">Öffnen</button>
      <p class="err" role="alert">${msg || ''}</p>
    </form>
  </div>`;
  const form = $('form', view), err = $('.err', view), btn = $('button', form), inp = $('#pw', view);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!inp.value.trim() || btn.disabled) return;
    btn.disabled = true; btn.textContent = 'Wird geöffnet …'; err.textContent = '';
    let opened = [];
    try { opened = await vault.unlock(inp.value); } catch (x) { err.textContent = navigator.onLine ? 'Das hat nicht geklappt. Bitte noch einmal.' : 'Für das erste Öffnen braucht die App einmal Netz.'; }
    btn.disabled = false; btn.textContent = 'Öffnen';
    if (opened.includes('kasse')) { again(); return; }
    if (opened.includes('team')) { inp.value = ''; err.style.color = 'var(--ok)'; err.textContent = 'Das ist das Team-Passwort: Die Tonspur mit Musik ist jetzt frei (Show, Optionen). Die Kasse hat ein eigenes.'; return; }
    if (!err.textContent) { err.style.color = ''; err.textContent = 'Das Passwort passt nicht.'; inp.select(); }
  });
}

/* ---------- Einkauf ---------- */
const shopOf = id => K.shops.find(s => s.id === id);
const cutId = (shop, name) => 'kauf:' + shop + ':' + slug(name);
const haveId = name => 'da:' + slug(name);
const sumOf = list => list.reduce((a, i) => a + (i.sum || 0), 0);
const openOf = (id, items) => items.filter(i => !done.has(cutId(id, i.name)));
const ca = on => (on ? 'rund ' : '');

function cutRow(bid, i) {
  const sub = [i.sum && i.qty > 1 ? 'je ' + eur(i.price) : '', i.note].filter(Boolean).join(' · ');
  const price = i.sum ? ca(i.approx) + eur(i.sum) : i.open ? '<small>Preis offen</small>' : '';
  return `<button class="cut" type="button" role="checkbox" aria-checked="${done.has(bid)}" data-cut="${esc(bid)}"><span class="check">${icon('check')}</span><span class="cut-main">${i.qty ? `<span class="qty">${i.qty} ×</span> ` : ''}${esc(i.name)}${sub ? `<small>${esc(sub)}</small>` : ''}${chips(i.keys)}</span><span class="price">${price}</span></button>`;
}

function shopView(id) {
  if (id === 'da') return haveView();
  const s = shopOf(id), all = s.groups.flatMap(g => g.items), open = openOf(id, all);
  return html`
    <div class="sum" style="margin-top:14px"><span>${open.length ? 'Noch offen' : 'Alles erledigt'}</span><b>${ca(s.approx)}${eur(sumOf(open))}</b></div>
    <p class="small muted" style="margin-top:-6px">${esc(s.when)} · ${open.length} von ${all.length} Posten offen</p>
    ${s.note ? `<p class="small muted">${esc(s.note)}</p>` : ''}
    ${s.groups.map(g => { const gs = sumOf(g.items); return html`
      <div class="cutgroup">${esc(g.name)}<span>${g.paid ? 'abholen' : gs ? ca(g.items.some(i => i.approx)) + eur(gs) : ''}</span></div>
      ${g.hint ? `<p class="small muted" style="margin:-2px 0 4px">${esc(g.hint)}</p>` : ''}
      ${g.items.map(i => cutRow(cutId(id, i.name), i))}`; })}
    <div class="sum ksum"><span>Summe ${esc(s.name)}</span><b>${ca(s.approx)}${eur(sumOf(all))}</b></div>
    <button class="btn line" type="button" id="k-share" style="margin-top:10px">${icon('share')} Offene Posten als Text teilen</button>`;
}

function shopText(id) {
  const s = shopOf(id); if (!s) return '';
  const lines = ['Einkauf ' + s.name + ' (' + s.when + ')', ''];
  let sum = 0;
  for (const g of s.groups) {
    const open = openOf(id, g.items);
    if (!open.length) continue;
    lines.push(g.name + ':');
    open.forEach(i => { sum += i.sum || 0; lines.push('- ' + (i.qty ? i.qty + ' × ' : '') + i.name + (i.sum ? ', ' + ca(i.approx) + eur(i.sum) : '') + (i.keys ? ' (' + keysT(i.keys) + ')' : '')); });
    lines.push('');
  }
  lines.push('Offen: ' + ca(s.approx) + eur(sum));
  return lines.join('\n');
}

function haveView() {
  const all = K.have.flatMap(g => g.items), open = all.filter(h => !done.has(haveId(h.name))).length;
  const row = h => `<button class="cut" type="button" role="checkbox" aria-checked="${done.has(haveId(h.name))}" data-cut="${esc(haveId(h.name))}"><span class="check">${icon('check')}</span><span class="cut-main"><span class="qty">${h.qty} ×</span> ${esc(h.name)}${chips(h.keys)}</span><span></span></button>`;
  return html`
    <div class="sum" style="margin-top:14px"><span>${open ? 'Noch einzupacken' : 'Alles eingepackt'}</span><b>${open} von ${all.length}</b></div>
    <p class="small muted" style="margin-top:-6px">${esc(tx('da'))}</p>
    ${K.have.map(g => html`<div class="cutgroup">${esc(g.name)}<span>${plural(g.items.length, 'Posten', 'Posten')}</span></div>
      ${g.hint ? `<p class="small muted" style="margin:-2px 0 4px">${esc(g.hint)}</p>` : ''}${g.items.map(row)}`)}`;
}

const tabsOf = () => K.shops.map(s => [s.id, s.kurz || s.name]).concat([['da', 'Schon da']]);
const curShop = () => { const tabs = tabsOf(), cur = store.get('k.shop', tabs[0][0]); return tabs.some(t => t[0] === cur) ? cur : tabs[0][0]; };

function einkauf() {
  const main = K.shops.filter(s => !s.extra), tabs = tabsOf(), cur = curShop();
  return html`
    <p class="lede" style="margin-top:14px">${esc(tx('kopf'))}</p>
    <div class="sum3">${main.map(s => `<div><small>${esc(s.kurz || s.name)}</small><b>${eur(s.sum)}</b></div>`)}<div><small>Zusammen</small><b>${eur(K.neukauf)}</b></div></div>
    <p class="small muted" style="margin-top:8px">${esc(tx('verkauf'))} Stand ${esc(K.stand)}.</p>
    <div class="choice" id="k-shop" style="margin-top:14px">${tabs.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${cur === v}">${esc(l)}</button>`)}</div>
    ${shopView(cur)}`;
}

/* ---------- Kosten ---------- */
function kosten() {
  const c = K.kosten, over = c.showwert > c.grenze, pct = Math.max(0, Math.min(100, c.showwert / c.grenze * 100));
  const max = Math.max(...c.tasten.map(t => t.wert)), nHave = K.have.reduce((a, g) => a + g.items.length, 0);
  return html`
    <section class="meter" style="border-top:0;margin-top:6px">
      <div class="meter-top"><span class="meter-name">Showwert</span><span class="big${over ? ' neg' : ''}">${de(c.showwert, 2)}<small>${EURO}</small></span></div>
      <div class="bar${over ? ' warn' : ''}"><i style="width:${pct.toFixed(1)}%"></i></div>
      <p>${esc(tx('kosten_grenze'))} ${over ? 'Das liegt ' + eur(-c.luft) + ' darüber.' : 'Bis dahin ist noch ' + eur(c.luft) + ' Luft.'}</p>
    </section>
    <div class="res">${c.teile.map(([n, sub, v]) => `<div class="result"><span>${esc(n)}<small class="sub">${esc(sub)}</small></span><span class="price">${eur(v)}</span></div>`)}
      <div class="result"><span>Showwert</span><b>${eur(c.showwert)}</b></div></div>
    <p class="small muted" style="margin-top:10px">Neu gekauft wird für ${eur(c.neukauf)}. ${esc(tx('kosten_schnur'))}</p>

    <h2 class="h2">Wert je Taste <small>in der Reihenfolge der Show</small></h2>
    <div class="kvs">${c.tasten.map(t => `<div class="kv">${chip(t.ch)}<span class="kv-main"><b>${esc(t.platz)}</b><small>${esc(t.who)} · ${plural(t.n, 'Teil', 'Teile')}</small></span><span class="price">${eur(t.wert)}</span><span class="bar"><i style="width:${Math.round(t.wert / max * 100)}%"></i></span></div>`)}</div>
    <p class="small muted" style="margin-top:10px">${esc(tx('kosten_rest'))}</p>

    <h2 class="h2">Schon da und in der Show <small>${plural(nHave, 'Posten', 'Posten')}</small></h2>
    ${K.have.map(g => html`<div class="cutgroup">${esc(g.name)}</div>
      <div class="list">${g.items.map(h => `<div class="row hv"><span class="qty">${h.qty} ×</span> ${esc(h.name)}${chips(h.keys)}</div>`)}</div>`)}
    <p class="muted small" style="margin-top:16px">Stand ${esc(K.stand)}, Fassung ${esc(K.fassung || '')}.</p>`;
}

/* ---------- Rangliste ---------- */
const RF = [['alle', 'Alle'], ['in', 'In der Show'], ['aus', 'Nicht dabei']];

function rangRow(c) {
  const tags = (c.tags || []).map(t => (K.marken && K.marken[t]) || t);
  const meta = [eur(c.price), c.wo].concat(tags).filter(Boolean).join(' · ');
  const n = noteT(c).replace(' bis ', '–');
  const st = c.show
    ? `<span class="rk-st"><span class="pill hot">in der Show</span>${chips(c.show.keys)}${c.show.qty > 1 ? `<small>${c.show.qty} Stück</small>` : ''}</span>`
    : `<span class="rk-st"><span class="pill">nicht dabei</span>${c.grund ? `<small>${esc(c.grund)}</small>` : ''}</span>`;
  const more = [
    c.note ? `<p>${esc(c.note)}</p>` : '',
    c.facts ? `<p class="rk-facts">${esc(c.facts)}</p>` : '',
    c.pc ? `<p><span class="muted">Notiz:</span> ${esc(c.pc)}</p>` : '',
    c.plus ? `<p><span class="muted">${esc(tx('plus'))}:</span> ${eur(c.plus)}</p>` : '',
    c.other ? `<p><span class="muted">Woanders:</span> ${c.other.map(o => eur(o[1]) + ' ' + esc(o[0])).join(', ')}</p>` : '',
  ].join('');
  return `<details class="rk${c.show ? ' in' : ''}"><summary><span class="rk-n${n.length > 3 ? ' long' : ''}${n ? '' : ' none'}"${n ? ` aria-label="Note ${esc(n)}"` : ' aria-label="ohne Note"'}>${n ? esc(n) : '–'}</span><span class="rk-main"><b>${esc(c.name)}</b><small>${esc(meta)}</small>${st}</span>${icon('down')}</summary><div class="rk-more">${more}</div></details>`;
}

function rang() {
  let f = store.get('k.rf', 'alle'); if (!RF.some(r => r[0] === f)) f = 'alle';
  const list = K.rang.filter(c => f === 'alle' || (f === 'in') === !!c.show);
  return html`
    <p class="lede" style="margin-top:14px">${esc(tx('rang'))}</p>
    ${tx('rang_show') ? `<p class="note">${esc(tx('rang_show'))}</p>` : ''}
    <div class="choice" id="k-rf">${RF.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${f === v}">${l}</button>`)}</div>
    <p class="small muted" style="margin:10px 0 0">${plural(list.length, 'Batterie', 'Batterien')}. Antippen zeigt die Beschreibung.</p>
    <div class="rks">${list.map(rangRow)}</div>
    ${K.ohne && K.ohne.length ? html`<details class="fold"><summary><span>Frühere Kandidaten ohne Note <small>${K.ohne.length}</small></span>${icon('down')}</summary>
      <p class="small muted">${esc(tx('ohne'))} ${esc(tx('ohne2'))}</p><div class="rks">${K.ohne.map(rangRow)}</div></details>` : ''}
    <p class="muted small" style="margin-top:18px">Quellen: ${(K.quellen || []).map(esc).join('; ')}. Stand ${esc(K.stand)}.</p>`;
}

/* ---------- Ansicht ---------- */
export async function mount({ view, params, setTop }) {
  const again = refresh;
  if (!(await vault.available())) {
    setTop({ title: 'Kasse', big: true });
    view.innerHTML = `<p class="note" style="margin-top:24px"><b>Noch nicht eingerichtet.</b> Dieser Bereich kommt mit einer späteren Version.</p>`;
    return null;
  }
  if (!vault.has('kasse')) { K = null; lockView(view, setTop, again); return null; }
  if (!K) {
    view.innerHTML = '<p class="muted" style="margin-top:24px">Wird geöffnet …</p>';
    try { K = await vault.openJson('kasse', await vault.fileOf('kasse')); }
    catch (e) {
      if (vault.has('kasse')) { view.innerHTML = `<p class="note warn" style="margin-top:24px"><b>Das hat nicht geklappt.</b> ${navigator.onLine ? 'Bitte die App neu öffnen.' : 'Für das erste Öffnen braucht die App einmal Netz.'}</p>`; setTop({ title: 'Kasse', big: true }); return null; }
      lockView(view, setTop, again, 'Das Passwort wurde geändert. Bitte neu eingeben.'); return null;
    }
  }
  if (!K.kosten || !K.rang || !K.shops || !K.have) {   // noch die Daten der früheren Fassung im Zwischenspeicher
    K = null; setTop({ title: 'Kasse', big: true });
    view.innerHTML = `<p class="note warn" style="margin-top:24px"><b>Die Kasse wird gerade erneuert.</b> Bitte die App einmal schließen und neu öffnen.</p>`;
    return null;
  }
  const seg = SEGS.some(s => s[0] === params[0]) ? params[0] : ALT[params[0]] || 'einkauf';
  setTop({ title: 'Kasse', big: true, right: `<button class="iconbtn" id="k-lock" aria-label="Sperren">${icon('open')}</button>` });
  view.innerHTML = html`<div class="seg" role="tablist">${SEGS.map(([v, l, go]) => `<button role="tab" data-go="${go}" aria-selected="${seg === v}">${l}</button>`)}</div><div id="k-body"></div>`;
  const body = $('#k-body', view);
  const render = () => { body.innerHTML = seg === 'kosten' ? kosten() : seg === 'rang' ? rang() : einkauf(); };
  const keep = fn => { const y = view.scrollTop, wy = window.scrollY; fn(); view.scrollTop = y; if (window.scrollY !== wy) window.scrollTo(0, wy); };
  render();

  const onLock = () => { vault.lock(); K = null; again(); toast('Kasse ist gesperrt.'); };
  $('#k-lock').addEventListener('click', onLock);

  const onClick = async e => {
    const t = e.target;
    const go = t.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
    const cut = t.closest('[data-cut]'); if (cut) { done.set(cut.dataset.cut, !done.has(cut.dataset.cut)); keep(render); return; }
    const sh = t.closest('#k-shop button'); if (sh) { store.set('k.shop', sh.dataset.v); keep(render); return; }
    const rf = t.closest('#k-rf button'); if (rf) { store.set('k.rf', rf.dataset.v); keep(render); return; }
    if (t.closest('#k-share')) {
      const text = shopText(curShop());
      try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Liste kopiert.'); } }
      catch (x) { if (x && x.name !== 'AbortError') toast('Teilen geht hier nicht.'); }
    }
  };
  view.addEventListener('click', onClick);
  return () => { view.removeEventListener('click', onClick); };
}
