// Kasse: Einkauf für die Show, der Abend außerhalb der Show, Kosten und Rangliste.
// Alle Zahlen, Namen, Läden und Bilder dieses Bereichs kommen aus verschlüsselten Dateien und stehen nicht im Code.
import * as vault from '../crypto.js';
import { $, $$, html, esc, de, done, store, plural } from '../lib.js';
import { icon } from '../icons.js';
import { toast, refresh, openSheet } from '../app.js';
import { KEYCOL } from '../data.js';

let K = null;                                   // entschlüsselte Daten, nur im Arbeitsspeicher
let PIC = null, picJob = null;                  // Bilder als Adressen im Arbeitsspeicher (Blob), nie als offene Dateien
let foldOpen = false, geldEdit = false;
const EURO = '\u20ac';
const eur = v => de(v, 2) + '\u00a0' + EURO;
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tx = k => (K.texte && K.texte[k]) || '';
const noteT = c => (c.p == null ? '' : c.pt || de(c.p, c.p % 1 ? 1 : 0));
const SEGS = [['show', 'Show', '#/kasse'], ['abend', 'Abend', '#/kasse/abend'], ['kosten', 'Kosten', '#/kasse/kosten'], ['rang', 'Rangliste', '#/kasse/rang']];
const ALT = { einkauf: 'show', budget: 'kosten', auswahl: 'rang', extra: 'abend' };   // Adressen früherer Fassungen

/* ---------- Paletten ---------- */
// Die Buchstaben A bis H sind die Paletten. Gedrückt wird auf den Sendern nur A bis D, das steht unter Show.
const chip = ch => { const c = (KEYCOL && KEYCOL[ch]) || []; return `<span class="key sm"${c[0] ? ` style="--k:${c[0]};--ki:${c[1]}"` : ''}>${esc(ch)}</span>`; };
const keysT = k => (k ? (k.length > 1 ? 'Paletten ' : 'Palette ') + k.split('').join(', ') : '');
const nKeys = () => ((K.kosten && K.kosten.tasten) || []).length;
/** Paletten als farbige Marken. Braucht ein Posten alle Paletten, steht das als Wort da. */
const chips = k => (!k ? '' : k.length > 3 && k.length === nKeys() ? `<span class="pill">alle ${k.length} Paletten</span>` : `<span class="kk" role="img" aria-label="${keysT(k)}">${k.split('').map(chip).join('')}</span>`);

/* ---------- Bilder ---------- */
/** Lädt das verschlüsselte Bilderpaket einmal: 4 Bytes Kopflänge, Kopf als JSON, danach die Bilddaten am Stück. */
function loadPics() {
  if (!picJob) picJob = (async () => {
    try {
      const buf = await vault.open('kasse', await vault.fileOf('bilder'));
      const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), map = {};
      for (const [k, [o, l]] of Object.entries(head.pics)) map[k] = URL.createObjectURL(new Blob([new Uint8Array(buf, 4 + n + o, l)], { type: head.typ }));
      PIC = map;
    } catch (e) { PIC = PIC || {}; }
  })();
  return picJob;
}
const dropPics = () => { if (PIC) Object.values(PIC).forEach(u => URL.revokeObjectURL(u)); PIC = null; picJob = null; };
const hue = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const ini = s => s.split(/[\s-]+/).filter(w => /^[A-Za-zÄÖÜ]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('');
/** Bild eines Postens: Prospektbild aus dem Paket, sonst das eigene Teilebild der App, sonst ein Feld mit den Anfangsbuchstaben. */
function thumb(i, cls) {
  const url = i.img ? PIC && PIC[i.img] : i.pic ? 'img/teile/' + i.pic + '.webp' : '';
  const inner = url ? `<img src="${url}" alt="" loading="lazy" decoding="async">` : `<span class="ph" style="--h:${hue(i.name)}">${esc(ini(i.name))}</span>`;
  return `<span class="th${cls ? ' ' + cls : ''}${i.pic ? ' own' : ''}" aria-hidden="true">${inner}</span>`;
}

/* ---------- Läden und Marken ---------- */
const COLOR = /^#[0-9a-f]{3,8}$/i;
const laden = id => (K.laeden && K.laeden[id]) || K.shops.find(s => s.id === id) || null;
const tint = s => (s && s.farbe && s.farbe.length === 2 && s.farbe.every(c => COLOR.test(c)) ? ` style="--sb:${s.farbe[0]};--sf:${s.farbe[1]}"` : '');
/** Schild eines Ladens: sein Logo, wenn eins im Bilderpaket liegt, sonst der Name in seinen Farben. */
function badge(s, cls) {
  if (!s) return '';
  const logo = s.logo && PIC && PIC[s.logo];
  return `<span class="sbadge${cls ? ' ' + cls : ''}${logo ? ' logo' : ''}"${tint(s)}>${logo ? `<img src="${logo}" alt="${esc(s.name || s.kurz)}">` : esc(s.kurz || s.name)}</span>`;
}
const pills = tags => (tags || []).map(t => `<span class="pill t-${esc(t)}">${esc((K.marken && K.marken[t]) || t)}</span>`).join('');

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

/* ---------- Show: was für die Show noch fehlt ---------- */
const shopOf = id => K.shops.find(s => s.id === id);
const cutId = (shop, name) => 'kauf:' + shop + ':' + slug(name);
const haveId = name => 'da:' + slug(name);
const sumOf = list => list.reduce((a, i) => a + (i.sum || 0), 0);
const itemsOf = s => s.groups.flatMap(g => g.items);
const openOf = (id, items) => items.filter(i => !done.has(cutId(id, i.name)));
const ca = on => (on ? 'rund ' : '');
const IMP = { kasse: 'flame', abholen: 'tag', zeit: 'clock', knapp: 'warn' };

function buyRow(bid, i, paid) {
  const on = done.has(bid);
  const sub = [i.sum && i.qty > 1 ? 'je ' + eur(i.price) : '', i.note].filter(Boolean).join(' · ');
  const price = i.sum ? ca(i.approx) + eur(i.sum) : i.open ? '<small>offen</small>' : paid ? '<small>bezahlt</small>' : '';
  const meta = pills(i.tags) + chips(i.keys);
  return `<button class="buy" type="button" role="checkbox" aria-checked="${on}" data-cut="${esc(bid)}">${thumb(i)}<span class="buy-main"><b>${i.qty ? `<span class="qty">${i.qty} ×</span> ` : ''}${esc(i.name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${meta ? `<span class="buy-meta">${meta}</span>` : ''}</span><span class="buy-end"><span class="price">${price}</span><span class="check">${icon('check')}</span></span></button>`;
}

function shopView(id) {
  if (id === 'da') return haveView();
  const s = shopOf(id), all = itemsOf(s), open = openOf(id, all), nDone = all.length - open.length;
  return html`
    <section class="shophead"${tint(s)}>
      <div class="shophead-top">${badge(s, 'lg')}<span class="shophead-n"><b>${esc(s.name)}</b><small>${esc(s.when)}</small></span></div>
      <div class="shophead-sum"><span>${open.length ? 'Noch offen' : 'Alles erledigt'}</span><b>${sumOf(all) ? ca(s.approx) + eur(sumOf(open)) : plural(open.length, 'Posten', 'Posten')}</b></div>
      <div class="bar"><i style="width:${all.length ? Math.round(nDone / all.length * 100) : 0}%"></i></div>
      <p>${nDone} von ${all.length} Posten erledigt${s.extra ? '' : ' · Summe ' + eur(sumOf(all))}</p>
    </section>
    ${s.note ? `<p class="small muted" style="margin-top:10px">${esc(s.note)}</p>` : ''}
    ${s.groups.map(g => { const gs = sumOf(g.items), left = openOf(id, g.items).length; return html`
      <div class="cutgroup${left ? '' : ' ok'}"><i class="dot"></i>${esc(g.name)}<span>${g.paid ? plural(g.items.length, 'Posten', 'Posten') : gs ? ca(g.items.some(i => i.approx)) + eur(gs) : ''}</span></div>
      ${g.hint ? `<p class="small muted" style="margin:-2px 0 6px">${esc(g.hint)}</p>` : ''}
      <div class="buys">${g.items.map(i => buyRow(cutId(id, i.name), i, g.paid))}</div>`; })}
    <button class="btn line" type="button" id="k-share" style="margin-top:18px">${icon('share')} Offene Posten als Text teilen</button>`;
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
  return html`
    <section class="shophead">
      <div class="shophead-sum"><span>${open ? 'Noch einzupacken' : 'Alles eingepackt'}</span><b>${open} von ${all.length}</b></div>
      <div class="bar"><i style="width:${all.length ? Math.round((all.length - open) / all.length * 100) : 0}%"></i></div>
      <p>${esc(tx('da'))}</p>
    </section>
    ${K.have.map(g => html`<div class="cutgroup"><i class="dot"></i>${esc(g.name)}<span>${plural(g.items.length, 'Posten', 'Posten')}</span></div>
      ${g.hint ? `<p class="small muted" style="margin:-2px 0 6px">${esc(g.hint)}</p>` : ''}
      <div class="buys">${g.items.map(h => buyRow(haveId(h.name), h, false))}</div>`)}`;
}

const tabsOf = () => K.shops.map(s => s.id).concat(['da']);
const curShop = () => { const tabs = tabsOf(), cur = store.get('k.shop', tabs[0]); return tabs.includes(cur) ? cur : tabs[0]; };

function storeCard(id, cur) {
  if (id === 'da') {
    const all = K.have.flatMap(g => g.items), n = all.filter(h => done.has(haveId(h.name))).length;
    return `<button type="button" class="store" data-v="da" aria-pressed="${cur === id}"><span class="sbadge">Schon da</span><b>${all.length} Posten</b><small>${n} von ${all.length} gepackt</small></button>`;
  }
  const s = shopOf(id), all = itemsOf(s), n = all.length - openOf(id, all).length;
  return `<button type="button" class="store" data-v="${esc(id)}" aria-pressed="${cur === id}"${tint(s)}>${badge(s)}<b>${s.sum ? ca(s.approx) + eur(s.sum) : plural(all.length, 'Posten', 'Posten')}</b><small>${n} von ${all.length} erledigt</small></button>`;
}

function showSeg() {
  const main = K.shops.filter(s => !s.extra), cur = curShop();
  const all = main.flatMap(s => itemsOf(s).map(i => [s.id, i])), open = all.filter(([id, i]) => !done.has(cutId(id, i.name)));
  const left = open.reduce((a, [, i]) => a + (i.sum || 0), 0), pct = all.length ? Math.round((all.length - open.length) / all.length * 100) : 0;
  return html`
    <section class="k-hero">
      <span class="k-hero-l">${open.length ? 'Noch zu kaufen für die Show' : 'Für die Show ist alles da'}</span>
      <b class="k-hero-n">${de(left, 2)}<small>${EURO}</small></b>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <p>${all.length - open.length} von ${all.length} Posten erledigt · ${main.map(s => esc(s.kurz || s.name) + ' ' + eur(s.sum)).join(' · ')}</p>
    </section>
    <p class="small muted" style="margin-top:10px">${esc(tx('kopf'))} Stand ${esc(K.stand)}.</p>
    ${K.wichtig && K.wichtig.length ? html`<h2 class="h2">Das ist wichtig</h2>
      <div class="imps">${K.wichtig.map(w => `<div class="imp i-${esc(w.art)}">${icon(IMP[w.art] || 'info')}<div><b>${esc(w.titel)}</b><p>${esc(w.text)}</p></div></div>`)}</div>` : ''}
    <h2 class="h2">Einkaufsliste <small>nach Laden</small></h2>
    <div class="stores" id="k-shop">${tabsOf().map(id => storeCard(id, cur))}</div>
    ${shopView(cur)}`;
}

/* ---------- Abend: außerhalb der 0-Uhr-Show ---------- */
const cands = () => K.rang.concat(K.ohne || []);
const cById = id => cands().find(c => c.id === id);
function wagen() {
  const w = store.get('k.wagen', {}), out = {};
  if (w && typeof w === 'object') for (const [id, n] of Object.entries(w)) if (n > 0 && cById(id)) out[id] = Math.min(MAXN, Math.round(n));
  return out;
}
const wagenSum = w => Object.entries(w).reduce((a, [id, n]) => a + cById(id).price * n, 0);
const wagenN = w => Object.values(w).reduce((a, n) => a + n, 0);
const MAXN = 9;                                  // mehr als neun von einer Sorte nimmt der Warenkorb nicht
/** Legt eins dazu oder nimmt eins weg. */
function wagenStep(id, d) {
  const w = wagen(), n = Math.max(0, Math.min(MAXN, (w[id] || 0) + d));
  if (n) w[id] = n; else delete w[id];
  store.set('k.wagen', w);
}
const vorschlag = () => Object.fromEntries(K.extra.tipps.filter(t => t.n).map(t => [t.id, t.n]));
const istVorschlag = w => { const v = vorschlag(), ids = Object.keys(v); return ids.length === Object.keys(w).length && ids.every(id => w[id] === v[id]); };
const geld = () => { const g = store.get('k.geld', null); return typeof g === 'number' && g >= 0 ? g : K.extra.geld.frei; };
const TS = [['emp', 'Empfohlen'], ['note', 'Note'], ['wert', 'Viel fürs Geld'], ['preis', 'Günstig zuerst']];
const tsCur = () => { const v = store.get('k.ts', 'emp'); return TS.some(t => t[0] === v) ? v : 'emp'; };
function sortTips(list) {
  const mode = tsCur(), c = t => cById(t.id);
  if (mode === 'note') return list.slice().sort((a, b) => (c(b).p || 0) - (c(a).p || 0) || c(a).price - c(b).price);
  if (mode === 'wert') return list.slice().sort((a, b) => (c(b).gpe || 0) - (c(a).gpe || 0));
  if (mode === 'preis') return list.slice().sort((a, b) => c(a).price - c(b).price);
  return list;
}

const stepper = n => `<span class="stepper"><button type="button" data-step="-1" aria-label="eine weniger"${n ? '' : ' disabled'}>${icon('minus')}</button><output>${n}</output><button type="button" data-step="1" aria-label="eine mehr"${n < MAXN ? '' : ' disabled'}>${icon('plus')}</button></span>`;

function tipCard(t, w) {
  const c = cById(t.id); if (!c) return '';
  const n = w[c.id] || 0, note = noteT(c).replace(' bis ', '–'), s = laden(c.shop);
  const why = t.w || (c.pc ? 'Eure Notiz: ' + c.pc : c.grund || '');
  const tags = pills(c.tags) + (c.show ? '<span class="pill hot">auch in der Show</span>' : '');
  return `<div class="tip${n ? ' on' : ''}${t.n ? ' emp' : ''}" data-id="${esc(c.id)}">${thumb(c, 'lg')}
    <div class="tip-main"><b>${esc(c.name)}</b>${c.facts ? `<small>${esc(c.facts)}</small>` : ''}${why ? `<p>${esc(why)}</p>` : ''}${tags ? `<span class="buy-meta">${tags}</span>` : ''}</div>
    <span class="tip-n${note ? (note.length > 3 ? ' long' : '') : ' none'}" aria-label="${note ? 'eure Note ' + esc(note) : 'ohne Note'}">${note ? esc(note) : '–'}</span>
    <div class="tip-foot">${badge(s, 'xs')}${c.gpe ? `<span class="tip-v">${de(c.gpe, 0)} g je ${EURO}</span>` : ''}<span class="price">${eur(c.price)}</span>
      ${stepper(n)}</div>
  </div>`;
}

const daTile = i => `<div class="tile">${thumb(i, 'xl')}${i.qty ? `<span class="tile-q">${i.qty} ×</span>` : ''}<b>${esc(i.name)}</b>${pills(i.tags)}</div>`;

function geldCard(w) {
  const g = geld(), sum = wagenSum(w), rest = g - sum, own = store.get('k.geld', null) != null, G = K.extra.geld;
  return html`<section class="k-geld">
    <div class="k-geld-top"><span class="k-hero-l">Geld übrig für den Abend</span><button type="button" class="k-geld-edit" id="k-geld-edit">${geldEdit ? 'schließen' : 'ändern'}</button></div>
    <b class="k-hero-n" id="g-frei">${de(g, 2)}<small>${EURO}</small></b>
    ${geldEdit ? `<form id="k-geld-form" autocomplete="off"><input id="k-geld-in" type="text" inputmode="decimal" enterkeyhint="done" aria-label="Geld übrig" value="${de(g, 2)}"><button class="btn sm" type="submit">Übernehmen</button>${own ? '<button class="btn sm line" type="button" id="k-geld-reset">Meine Rechnung</button>' : ''}</form>` : ''}
    ${own ? '<p>Eure eigene Zahl.</p>' : `<ul class="k-calc">${G.zeilen.map(([n, sub, v]) => `<li><span>${esc(n)}<small>${esc(sub)}</small></span><b>${v < 0 ? '−\u00a0' : ''}${eur(Math.abs(v))}</b></li>`).join('')}</ul><p>${esc(G.text)}</p>`}
    <div class="k-split"><button type="button" id="k-wagen" aria-label="Warenkorb ansehen"><small>Im Warenkorb${icon('next')}</small><b id="g-wagen">${eur(sum)}</b></button><div><small>Bleibt</small><b id="g-rest" class="${rest < 0 ? 'neg' : ''}">${eur(rest)}</b></div></div>
    <div class="bar${rest < 0 ? ' warn' : ''}"><i id="g-bar" style="width:${g > 0 ? Math.min(100, Math.round(sum / g * 100)) : 0}%"></i></div>
  </section>`;
}

function abendSeg() {
  const X = K.extra, w = wagen(), tips = X.tipps.filter(t => t.st !== 'rest'), rest = X.tipps.filter(t => t.st === 'rest'), mode = tsCur();
  const nDa = X.da.reduce((a, g) => a + g.items.length, 0), same = istVorschlag(w);
  return html`
    <h2 class="k-title">Außerhalb der 0-Uhr-Show</h2>
    <p class="lede">${esc(tx('extra_kopf'))}</p>
    ${geldCard(w)}
    <div class="k-acts"><button class="btn" type="button" id="k-vorschlag"${same ? ' disabled' : ''}>${icon('star')} ${same ? 'Vorschlag ist geladen' : 'Meinen Vorschlag laden'}</button><button class="btn line" type="button" id="k-leer"${wagenN(w) ? '' : ' disabled'}>Leeren</button></div>
    <p class="small muted" style="margin-top:8px">${esc(X.wagen.text)}</p>

    <h2 class="h2">Schon da <small>${plural(nDa, 'Posten', 'Posten')}, nichts mehr zu bezahlen</small></h2>
    <p class="small muted">${esc(X.da_text)}</p>
    ${X.da.map(g => html`<div class="cutgroup"><i class="dot"></i>${esc(g.name)}<span>${plural(g.items.reduce((a, i) => a + (i.qty || 1), 0), 'Stück', 'Stück')}</span></div>
      ${g.hint ? `<p class="small muted" style="margin:-2px 0 6px">${esc(g.hint)}</p>` : ''}
      <div class="tiles">${g.items.map(daTile)}</div>`)}

    <h2 class="h2">Kauftipps <small>${plural(tips.length, 'Batterie', 'Batterien')}</small></h2>
    <p class="small muted">${esc(tx('extra_tipps'))} Plus und Minus legen in den Warenkorb, oben rechnet die App mit.</p>
    <div class="chipsrow" id="k-ts">${TS.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${mode === v}">${l}</button>`)}</div>
    <div class="tips">${sortTips(tips).map(t => tipCard(t, w))}</div>
    <details class="fold" id="k-fold"${foldOpen ? ' open' : ''}><summary><span>Alle weiteren Kandidaten <small>${rest.length}</small></span>${icon('down')}</summary>
      <p class="small muted">${esc(tx('extra_rest'))}</p><div class="tips">${sortTips(rest).map(t => tipCard(t, w))}</div></details>
    <p class="muted small" style="margin-top:18px">${esc(tx('bilder'))} Stand ${esc(K.stand)}.</p>
    <div class="pickbar cartbar" id="k-cart"${wagenN(w) ? '' : ' hidden'}>${cartBar(w)}</div>`;
}

/** Leiste unten: Anzahl, Summe und Rest. Die ganze Leiste ist ein Knopf und öffnet den Warenkorb. */
function cartBar(w) {
  const sum = wagenSum(w), rest = geld() - sum;
  return `<button type="button" class="cart-open" id="k-cart-open" aria-haspopup="dialog">${icon('cart')}<span class="cart-t"><b>${plural(wagenN(w), 'Teil', 'Teile')} · ${eur(sum)}</b><small class="${rest < 0 ? 'neg' : ''}">${restT(rest)}</small></span><span class="btn sm">Ansehen</span></button>`;
}
const restT = rest => (rest < 0 ? eur(-rest) + ' zu viel' : 'bleibt ' + eur(rest));

/** Nach Plus oder Minus nur die Zahlen nachziehen, damit die Liste nicht springt. */
function syncCart(view) {
  const w = wagen(), sum = wagenSum(w), g = geld(), rest = g - sum;
  $$('.tip', view).forEach(el => {
    const n = w[el.dataset.id] || 0;
    el.classList.toggle('on', n > 0);
    $('output', el).textContent = n;
    $('[data-step="-1"]', el).disabled = !n;
    $('[data-step="1"]', el).disabled = n >= MAXN;
  });
  const set = (id, t) => { const el = $(id, view); if (el) el.textContent = t; };
  set('#g-wagen', eur(sum)); set('#g-rest', eur(rest));
  const r = $('#g-rest', view); if (r) r.className = rest < 0 ? 'neg' : '';
  const bar = $('#g-bar', view); if (bar) { bar.style.width = (g > 0 ? Math.min(100, Math.round(sum / g * 100)) : 0) + '%'; bar.parentNode.classList.toggle('warn', rest < 0); }
  const cart = $('#k-cart', view); if (cart) { cart.hidden = !wagenN(w); cart.innerHTML = cartBar(w); }
  const same = istVorschlag(w);
  const v = $('#k-vorschlag', view); if (v) { v.disabled = same; v.innerHTML = icon('star') + ' ' + (same ? 'Vorschlag ist geladen' : 'Meinen Vorschlag laden'); }
  const l = $('#k-leer', view); if (l) l.disabled = !wagenN(w);
}

/** Der Warenkorb nach Laden: [[Ort, Laden, [[Kandidat, Anzahl], …]], …]. `ids` hält auch Zeilen, die gerade auf 0 stehen. */
function cartGroups(w, ids) {
  const by = new Map();
  for (const id of ids || Object.keys(w)) { const c = cById(id); if (!c) continue; if (!by.has(c.wo || '')) by.set(c.wo || '', []); by.get(c.wo || '').push([c, w[id] || 0]); }
  return [...by].map(([wo, list]) => [wo, laden(list[0][0].shop), list]);
}
const groupSum = list => list.reduce((a, [c, n]) => a + c.price * n, 0);
const nurKasse = c => (c.tags || []).includes('kasse');

function cartText() {
  const w = wagen();
  const lines = ['Einkauf für den Abend, außerhalb der Show', ''];
  for (const [wo, , list] of cartGroups(w)) {
    lines.push((wo || 'Ohne Laden') + ':');
    list.forEach(([c, n]) => lines.push('- ' + n + ' × ' + c.name + ', ' + eur(c.price * n) + (nurKasse(c) ? ' (nur an der Kasse)' : '')));
    lines.push('');
  }
  const sum = wagenSum(w);
  const rest = geld() - sum;
  lines.push('Zusammen: ' + eur(sum), rest < 0 ? 'Zu viel: ' + eur(-rest) : 'Bleibt: ' + eur(rest));
  return lines.join('\n');
}

/* ---------- Warenkorb ansehen ---------- */
const cartRow = ([c, n]) => `<div class="cart-row${n ? '' : ' off'}" data-id="${esc(c.id)}">${thumb(c)}
  <span class="cart-main"><b>${esc(c.name)}</b><small>je ${eur(c.price)}</small>${pills(c.tags) ? `<span class="buy-meta">${pills(c.tags)}</span>` : ''}</span>
  <span class="cart-end"><span class="price">${n ? eur(c.price * n) : 'entfernt'}</span>${stepper(n)}</span></div>`;

/** Inhalt des Blatts „Warenkorb“. Zeilen bleiben stehen, auch wenn sie auf 0 gehen: So lässt sich ein Tipper gleich zurücknehmen. */
function cartSheet(ids) {
  const w = wagen(), sum = wagenSum(w), g = geld(), rest = g - sum, groups = cartGroups(w, ids);
  if (!groups.length) return html`
    <p class="lede" style="margin-top:4px">Der Warenkorb ist leer.</p>
    <p class="muted">Unter „Kauftipps“ legst du mit Plus etwas hinein. Oder du nimmst meinen Vorschlag und änderst ihn danach.</p>
    <button class="btn" type="button" id="c-vorschlag" style="margin-top:16px">${icon('star')} Meinen Vorschlag laden</button>`;
  return html`
    <div class="cart-sum"><span><b id="c-n">${plural(wagenN(w), 'Teil', 'Teile')}</b><small>Geld übrig ${eur(g)}</small></span><span><b id="c-sum">${eur(sum)}</b><small id="c-rest" class="${rest < 0 ? 'neg' : ''}">${restT(rest)}</small></span></div>
    ${groups.map(([wo, s, list]) => html`<div class="cart-group" data-wo="${esc(wo)}">${s ? badge(s, 'xs') : ''}<b>${esc(wo || 'Ohne Laden')}</b><span class="price">${eur(groupSum(list))}</span></div>
      <div class="cart-rows">${list.map(cartRow)}</div>`)}
    <div class="k-acts" style="margin-top:18px"><button class="btn" type="button" id="c-share">${icon('share')} Liste teilen</button><button class="btn line" type="button" id="c-leer">Leeren</button></div>
    <p class="small muted" style="margin-top:8px">Plus und Minus ändern die Anzahl, hier und bei den Kauftipps. „Liste teilen“ gibt den Warenkorb als Text weiter.</p>`;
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

    <h2 class="h2">Wert je Palette <small>in der Reihenfolge der Show</small></h2>
    <div class="kvs">${c.tasten.map(t => { const col = (KEYCOL && KEYCOL[t.ch]) || []; return `<div class="kv"${col[0] ? ` style="--k:${col[0]}"` : ''}>${chip(t.ch)}<span class="kv-main"><b>${esc(t.platz)}</b><small>${esc(t.who)} · ${plural(t.n, 'Teil', 'Teile')}</small></span><span class="price">${eur(t.wert)}</span><span class="bar"><i style="width:${Math.round(t.wert / max * 100)}%"></i></span></div>`; })}</div>
    <p class="small muted" style="margin-top:10px">${esc(tx('kosten_rest'))}</p>

    <h2 class="h2">Schon da und in der Show <small>${plural(nHave, 'Posten', 'Posten')}</small></h2>
    ${K.have.map(g => html`<div class="cutgroup"><i class="dot"></i>${esc(g.name)}</div>
      <div class="buys">${g.items.map(h => `<div class="buy flat">${thumb(h)}<span class="buy-main"><b><span class="qty">${h.qty} ×</span> ${esc(h.name)}</b>${h.keys ? `<span class="buy-meta">${chips(h.keys)}</span>` : ''}</span></div>`)}</div>`)}
    <p class="muted small" style="margin-top:16px">Stand ${esc(K.stand)}, Fassung ${esc(K.fassung || '')}.</p>`;
}

/* ---------- Rangliste ---------- */
const RF = [['alle', 'Alle'], ['in', 'In der Show'], ['aus', 'Nicht dabei']];

function rangRow(c) {
  const meta = [eur(c.price), c.wo].filter(Boolean).join(' · ');
  const n = noteT(c).replace(' bis ', '–');
  const st = c.show
    ? `<span class="rk-st"><span class="pill hot">in der Show</span>${chips(c.show.keys)}${c.show.qty > 1 ? `<small>${c.show.qty} Stück</small>` : ''}${pills(c.tags)}</span>`
    : `<span class="rk-st"><span class="pill">nicht dabei</span>${pills(c.tags)}${c.grund ? `<small>${esc(c.grund)}</small>` : ''}</span>`;
  const more = [
    c.note ? `<p>${esc(c.note)}</p>` : '',
    c.facts ? `<p class="rk-facts">${esc(c.facts)}${c.gpe ? ' · ' + de(c.gpe, 0) + ' g je ' + EURO : ''}</p>` : '',
    c.pc ? `<p><span class="muted">Notiz:</span> ${esc(c.pc)}</p>` : '',
    c.plus ? `<p><span class="muted">${esc(tx('plus'))}:</span> ${eur(c.plus)}</p>` : '',
    c.other ? `<p><span class="muted">Woanders:</span> ${c.other.map(o => eur(o[1]) + ' ' + esc(o[0])).join(', ')}</p>` : '',
  ].join('');
  return `<details class="rk pic${c.show ? ' in' : ''}"><summary><span class="rk-n${n.length > 3 ? ' long' : ''}${n ? '' : ' none'}"${n ? ` aria-label="Note ${esc(n)}"` : ' aria-label="ohne Note"'}>${n ? esc(n) : '–'}</span>${thumb(c)}<span class="rk-main"><b>${esc(c.name)}</b><small>${esc(meta)}</small>${st}</span>${icon('down')}</summary><div class="rk-more">${more}</div></details>`;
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
  if (!vault.has('kasse')) { K = null; dropPics(); lockView(view, setTop, again); return null; }
  if (!K) {
    view.innerHTML = '<p class="muted" style="margin-top:24px">Wird geöffnet …</p>';
    try { K = await vault.openJson('kasse', await vault.fileOf('kasse')); }
    catch (e) {
      if (vault.has('kasse')) { view.innerHTML = `<p class="note warn" style="margin-top:24px"><b>Das hat nicht geklappt.</b> ${navigator.onLine ? 'Bitte die App neu öffnen.' : 'Für das erste Öffnen braucht die App einmal Netz.'}</p>`; setTop({ title: 'Kasse', big: true }); return null; }
      lockView(view, setTop, again, 'Das Passwort wurde geändert. Bitte neu eingeben.'); return null;
    }
  }
  if (!K.kosten || !K.rang || !K.shops || !K.have || !K.extra) {   // noch die Daten einer früheren Fassung im Zwischenspeicher
    K = null; setTop({ title: 'Kasse', big: true });
    view.innerHTML = `<p class="note warn" style="margin-top:24px"><b>Die Kasse wird gerade erneuert.</b> Bitte die App einmal schließen und neu öffnen.</p>`;
    return null;
  }
  const seg = SEGS.some(s => s[0] === params[0]) ? params[0] : ALT[params[0]] || 'show';
  setTop({ title: 'Kasse', big: true, right: `<button class="iconbtn" id="k-lock" aria-label="Sperren">${icon('open')}</button>` });
  view.innerHTML = html`<div class="seg" role="tablist">${SEGS.map(([v, l, go]) => `<button role="tab" data-go="${go}" aria-selected="${seg === v}">${l}</button>`)}</div><div id="k-body" class="kasse"></div>`;
  const body = $('#k-body', view);
  const render = () => { body.innerHTML = seg === 'kosten' ? kosten() : seg === 'rang' ? rang() : seg === 'abend' ? abendSeg() : showSeg(); };
  const keep = fn => { const y = view.scrollTop, wy = window.scrollY; fn(); view.scrollTop = y; if (window.scrollY !== wy) window.scrollTo(0, wy); };
  let alive = true;
  // Die Bilder kommen aus einer zweiten verschlüsselten Datei. Kurz darauf warten, sonst erst die Liste zeigen und die Bilder nachreichen.
  if (!PIC) await Promise.race([loadPics(), new Promise(r => setTimeout(r, 350))]);
  if (!body.isConnected) return null;             // inzwischen wurde ein anderer Bereich geöffnet
  const hadPics = !!PIC;
  render();
  if (!hadPics) loadPics().then(() => { if (alive && body.isConnected) keep(render); });

  const onLock = () => { vault.lock(); K = null; dropPics(); again(); toast('Kasse ist gesperrt.'); };
  $('#k-lock').addEventListener('click', onLock);

  const share = async text => {
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Liste kopiert.'); } }
    catch (x) { if (x && x.name !== 'AbortError') toast('Teilen geht hier nicht.'); }
  };
  /** Leert den Warenkorb. Ein Tipper daneben lässt sich ein paar Sekunden lang zurückholen. */
  const leeren = after => {
    const old = wagen(); if (!wagenN(old)) return;
    store.set('k.wagen', {}); syncCart(view); if (after) after();
    toast('Warenkorb geleert.', 'Zurückholen', () => { store.set('k.wagen', old); if (!K) return; syncCart(view); if (after) after(); }, 7000);
  };
  /** Blatt „Warenkorb“: ansehen, Anzahl ändern, teilen, leeren. Die Seite dahinter rechnet mit. */
  const openCart = () => {
    let ids = Object.keys(wagen());
    openSheet({
      title: 'Warenkorb',
      body: cartSheet(ids),
      onMount(sheet) {
        sheet.classList.add('cart');
        const box = $('.sheet-body', sheet);
        const draw = () => { if (!sheet.isConnected) return; ids = Object.keys(wagen()); const y = box.scrollTop; box.innerHTML = cartSheet(ids); box.scrollTop = y; };
        /** Nach Plus oder Minus nur die Zahlen nachziehen: Die Zeilen bleiben stehen, auch die mit 0. */
        const sync = () => {
          const w = wagen(), sum = wagenSum(w), rest = geld() - sum;
          $$('.cart-row', box).forEach(el => {
            const c = cById(el.dataset.id), n = w[c.id] || 0;
            el.classList.toggle('off', !n);
            $('output', el).textContent = n; $('.price', el).textContent = n ? eur(c.price * n) : 'entfernt';
            $('[data-step="-1"]', el).disabled = !n; $('[data-step="1"]', el).disabled = n >= MAXN;
          });
          const heads = $$('.cart-group', box);
          cartGroups(w, ids).forEach(([wo, , list]) => { const h = heads.find(el => el.dataset.wo === wo); if (h) $('.price', h).textContent = eur(groupSum(list)); });
          $('#c-n', box).textContent = plural(wagenN(w), 'Teil', 'Teile'); $('#c-sum', box).textContent = eur(sum);
          const r = $('#c-rest', box); r.textContent = restT(rest); r.className = rest < 0 ? 'neg' : '';
          $('#c-share', box).disabled = $('#c-leer', box).disabled = !wagenN(w);
        };
        sheet.addEventListener('click', e => {
          const t = e.target, step = t.closest('[data-step]');
          if (step) { wagenStep(step.closest('.cart-row').dataset.id, Number(step.dataset.step)); sync(); syncCart(view); return; }
          if (t.closest('#c-share')) { share(cartText()); return; }
          if (t.closest('#c-vorschlag')) { store.set('k.wagen', vorschlag()); syncCart(view); draw(); return; }
          if (t.closest('#c-leer')) leeren(draw);
        });
      },
    });
  };
  const onClick = async e => {
    const t = e.target;
    const go = t.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
    const cut = t.closest('[data-cut]'); if (cut) { done.set(cut.dataset.cut, !done.has(cut.dataset.cut)); keep(render); return; }
    const sh = t.closest('#k-shop button'); if (sh) { store.set('k.shop', sh.dataset.v); keep(render); return; }
    const rf = t.closest('#k-rf button'); if (rf) { store.set('k.rf', rf.dataset.v); keep(render); return; }
    const ts = t.closest('#k-ts button'); if (ts) { store.set('k.ts', ts.dataset.v); keep(render); return; }
    const step = t.closest('[data-step]');
    if (step) { wagenStep(step.closest('.tip').dataset.id, Number(step.dataset.step)); syncCart(view); return; }
    if (t.closest('#k-vorschlag')) { store.set('k.wagen', vorschlag()); syncCart(view); toast('Mein Vorschlag liegt im Warenkorb.'); return; }
    if (t.closest('#k-leer')) { leeren(); return; }
    if (t.closest('#k-cart-open') || t.closest('#k-wagen')) { openCart(); return; }
    if (t.closest('#k-geld-edit')) { geldEdit = !geldEdit; keep(render); if (geldEdit) { const inp = $('#k-geld-in', view); if (inp) { inp.focus(); inp.select(); } } return; }
    if (t.closest('#k-geld-reset')) { store.del('k.geld'); geldEdit = false; keep(render); return; }
    if (t.closest('#k-share')) share(shopText(curShop()));
  };
  const onSubmit = e => {
    if (e.target.id !== 'k-geld-form') return;
    e.preventDefault();
    const v = Number($('#k-geld-in', view).value.replace(/[^0-9,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    if (!isFinite(v) || v < 0 || v > 99999) { toast('Bitte einen Betrag eintragen.'); return; }
    store.set('k.geld', Math.round(v * 100) / 100); geldEdit = false; keep(render);
  };
  const onToggle = e => { if (e.target.id === 'k-fold') foldOpen = e.target.open; };
  view.addEventListener('click', onClick);
  view.addEventListener('submit', onSubmit);
  view.addEventListener('toggle', onToggle, true);
  return () => { alive = false; view.removeEventListener('click', onClick); view.removeEventListener('submit', onSubmit); view.removeEventListener('toggle', onToggle, true); };
}
