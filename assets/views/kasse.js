// Kasse: Einkauf, Budget und die Auswahl fürs freie Geld.
// Alle Zahlen und Namen dieses Bereichs kommen aus einer verschlüsselten Datei und stehen nicht im Code.
import * as vault from '../crypto.js';
import { $, $$, html, esc, de, done, store, plural } from '../lib.js';
import { icon } from '../icons.js';
import { toast, refresh } from '../app.js';

let K = null;                                   // entschlüsselte Daten, nur im Arbeitsspeicher
const eur = v => de(v, 2) + '\u00a0€';
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const SHOP = { spb: 'Baumarkt', lidl: 'Lidl', aldi: 'Aldi' };
const W = { n: 0.6, v: 0.2, f: 0.2 };            // Gewichte der Wertung: eure Note, fürs Geld, besonders
const TAG = { Kasse: 'nur an der Kasse', Vorbestellen: 'nur mit Vorbestellung', Wunsch: 'euer Wunsch', Hype: 'gefragt' };
const HOT = ['Wunsch', 'Preistipp', 'Hype', 'Vorbestellen'];
const noteT = c => c.pt || de(c.p, c.p % 1 ? 1 : 0);
const tx = k => (K.texte && K.texte[k]) || '';

/* ---------- Rechnen ---------- */
const picks = () => store.get('pick', {});
const usePlus = () => store.get('k.plus', true);
const usePre = () => store.get('k.pre', true);
const priceOf = (c, plus) => (plus && c.plus) || c.price;
const picked = shop => { const pk = picks(); return K.cands.filter(c => pk[c.id] > 0 && (!shop || c.shop === shop)); };

/** Lidl: Summe aus Show und Auswahl, dazu der Coupon aus der Lidl-Plus-App. alt = Einkauf eines neuen Entwurfs statt der Show. */
function lidl(alt) {
  const s = K.shops.find(x => x.id === 'lidl'), pk = picks(), plus = usePlus(), show = alt ? alt.lidl : s.sum;
  const extra = picked('lidl').reduce((a, c) => a + priceOf(c, plus) * pk[c.id], 0), gross = show + extra;
  const pct = !plus ? 0 : gross >= s.rabatt.ab ? s.rabatt.pct : gross >= s.rabatt.ab2 ? s.rabatt.pct2 : 0;
  const f = 1 - pct / 100;
  return { show, showNet: show * f, extra, extraNet: extra * f, gross, pct, off: gross - gross * f, net: gross * f, next: plus && gross < s.rabatt.ab ? s.rabatt.ab - gross : 0 };
}
function money(alt) {
  const b = K.budget, pk = picks(), L = lidl(alt);
  const other = picked().filter(c => c.shop !== 'lidl').reduce((a, c) => a + c.price * pk[c.id], 0);
  const free = b.gesamt - (usePre() ? b.vorbestellt : 0) - (alt ? alt.spb : b.spb) - L.showNet, sel = other + L.extraNet;
  return { free, sel, rest: free - sel, n: Object.values(pk).reduce((a, n) => a + (n > 0 ? n : 0), 0), L };
}
const alts = () => (K.budget.neu || []).map(a => ({ a, m: money(a) }));
const gpe = c => (c.nem ? c.nem / c.price : null);
let bestGpe = 1;
const vfm = c => (gpe(c) == null ? 2.5 : Math.min(5, gpe(c) / bestGpe * 5));
const nv = c => (c.p != null ? c.p / 2 : Math.min(c.w, 3));    // eure Note auf 0 bis 5, ohne Note die geschätzte Wucht (höchstens wie eine 6)
const score = c => Math.round((nv(c) * W.n + vfm(c) * W.v + c.f * W.f) * 20);
const bars = v => `<span class="score" role="img" aria-label="${de(v, 1)} von 5">${[1, 2, 3, 4, 5].map(i => `<i class="${v >= i - 0.25 ? 'on' : v >= i - 0.75 ? 'half' : ''}"></i>`).join('')}</span>`;

/* ---------- Schloss ---------- */
function lockView(view, setTop, again, msg) {
  setTop({ title: 'Kasse', big: true, sub: 'Einkauf, Budget, Auswahl' });
  view.innerHTML = html`<div class="lock">
    ${icon('kasse', 'lg')}
    <h2>Nur für die Kasse</h2>
    <p class="muted">Einkaufsliste, Budget und die Auswahl fürs freie Geld. Dieser Teil ist verschlüsselt. Zum Aufbauen braucht ihn niemand.</p>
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
    if (opened.includes('team')) { inp.value = ''; err.style.color = 'var(--visco)'; err.textContent = 'Das ist das Team-Passwort: Die Tonspur mit Musik ist jetzt frei (Show, Optionen). Die Kasse hat ein eigenes.'; return; }
    if (!err.textContent) { err.style.color = ''; err.textContent = 'Das Passwort passt nicht.'; inp.select(); }
  });
}

/* ---------- Einkauf ---------- */
const keysT = k => (k ? (k.length > 1 ? 'Tasten ' : 'Taste ') + k.split('').join(', ') : '');
const buyId = (shop, name) => 'buy:' + shop + ':' + slug(name);

function shopRows(id) {
  const pk = picks(), plus = usePlus();
  const s = K.shops.find(x => x.id === id);
  const groups = s ? s.groups.map(g => Object.assign({}, g)) : [];
  const sel = picked(id);
  if (sel.length) groups.push({ name: 'Eure Auswahl fürs freie Geld', hint: 'Aus dem Bereich „Auswahl“. Dort ändert ihr sie.', pick: true,
    items: sel.map(c => ({ name: c.name, qty: pk[c.id], price: priceOf(c, plus), sum: priceOf(c, plus) * pk[c.id], note: (c.tags || []).includes('Kasse') ? 'gibt es nur an der Kasse' : '' })) });
  return { s, groups };
}

function shopView(id) {
  if (id === 'da') return haveView();
  const { s, groups } = shopRows(id), all = groups.flatMap(g => g.items.map(i => ({ i, g })));
  const open = all.filter(x => !done.has(buyId(id, x.i.name)));
  const gross = all.reduce((a, x) => a + (x.i.sum || 0), 0), openSum = open.reduce((a, x) => a + (x.i.sum || 0), 0);
  const L = id === 'lidl' ? lidl() : null;
  const head = s || { name: SHOP[id], when: 'ab Dienstag, 29.12.', note: id === 'aldi' ? K.aldi : '' };
  return html`
    <div class="sum" style="margin-top:14px"><span>${open.length ? 'Noch offen' : 'Alles im Wagen'}</span><b>${eur(openSum)}</b></div>
    <p class="small muted" style="margin-top:-6px">${head.when} · ${open.length} von ${all.length} Posten offen${open.length < all.length ? ' · gesamt ' + eur(gross) : ''}</p>
    ${L && L.pct ? `<p class="note"><b>Mit Lidl Plus ${L.pct} % weniger:</b> ${eur(L.net)} statt ${eur(L.gross)}. Coupon vor der Kasse in der App aktivieren.</p>` : ''}
    ${L && !L.pct && usePlus() ? `<p class="note"><b>Lidl Plus:</b> ab ${eur(100)} Feuerwerk gibt es 10 %. Es fehlen ${eur(L.next)}.</p>` : ''}
    ${head.note ? `<p class="small muted">${esc(head.note)}</p>` : ''}
    ${groups.map(g => html`
      <div class="cutgroup">${esc(g.name)}<span>${g.paid ? 'abholen' : eur(g.items.reduce((a, i) => a + (i.sum || 0), 0))}</span></div>
      ${g.hint ? `<p class="small muted" style="margin:-2px 0 4px">${esc(g.hint)}</p>` : ''}
      ${g.items.map(i => { const bid = buyId(id, i.name), on = done.has(bid), sub = [keysT(i.keys), i.sum && i.qty > 1 ? eur(i.price) + ' je Stück' : '', i.note].filter(Boolean).join(' · ');
        return `<button class="cut" type="button" role="checkbox" aria-checked="${on}" data-cut="${bid}"><span class="check">${icon('check')}</span><span class="cut-main"><span class="qty">${i.qty} ×</span> ${esc(i.name)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="price">${i.sum ? eur(i.sum) : ''}</span></button>`; })}`)}
    ${all.length ? `<button class="btn line" type="button" id="k-share" style="margin-top:22px">${icon('share')} Liste als Text teilen</button>` : `<p class="note" style="margin-top:22px">Hier steht noch nichts. Was ihr unter „Auswahl“ antippt, landet in dieser Liste.</p>`}`;
}

function shopText(id) {
  const { s, groups } = shopRows(id);
  const lines = ['Einkauf ' + (s ? s.name : SHOP[id]) + (s ? ' (' + s.when + ')' : ''), ''];
  let sum = 0;
  for (const g of groups) {
    const open = g.items.filter(i => !done.has(buyId(id, i.name)));
    if (!open.length) continue;
    lines.push(g.name + ':');
    open.forEach(i => { sum += i.sum || 0; lines.push('- ' + i.qty + ' × ' + i.name + (i.sum ? ', ' + eur(i.sum) : '') + (i.note ? ' (' + i.note + ')' : '')); });
    lines.push('');
  }
  lines.push('Offen: ' + eur(sum));
  return lines.join('\n');
}

function haveView() {
  const row = h => { const bid = 'have:' + slug(h.name), on = done.has(bid);
    return `<button class="cut" type="button" role="checkbox" aria-checked="${on}" data-cut="${bid}"><span class="check">${icon('check')}</span><span class="cut-main"><span class="qty">${h.qty} ×</span> ${esc(h.name)}<small>${h.keys ? keysT(h.keys) : 'nicht in der Show'}</small></span><span></span></button>`; };
  const part = (name, hint, src) => { const l = K.have.filter(h => h.src === src); return l.length ? `<div class="cutgroup">${name}<span>${plural(l.length, 'Posten', 'Posten')}</span></div><p class="small muted" style="margin:-2px 0 4px">${hint}</p>${l.map(row).join('')}` : ''; };
  return part('Bestand', 'Gehört euch schon. Abhaken beim Einpacken für den Platz.', 'Bestand') + part('Abholung am 29.12.', 'Vorbestellt, liegt im Markt bereit.', 'Abholung');
}

function einkauf() {
  const tabs = [['spb', 'Baumarkt'], ['lidl', 'Lidl']].concat(picked('aldi').length ? [['aldi', 'Aldi']] : [], [['da', 'Schon da']]);
  let cur = store.get('k.shop', 'spb'); if (!tabs.some(t => t[0] === cur)) cur = 'spb';
  return html`<div class="choice" id="k-shop" style="margin-top:16px">${tabs.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`)}</div>${shopView(cur)}`;
}

/* ---------- Budget ---------- */
function budget() {
  const b = K.budget, m = money(), L = m.L, pre = usePre(), plus = usePlus(), w = b.wert;
  const used = b.gesamt - m.rest, pct = v => Math.max(0, Math.min(100, v / b.gesamt * 100));
  const parts = [['Schon da', w.bestand], ['Vorbestellt', w.vorbestellt], ['Baumarkt', w.spb], ['Lidl', w.lidl]];
  return html`
    <section class="meter" style="border-top:0;margin-top:6px">
      <div class="meter-top"><span class="meter-name">${m.sel ? 'Bleibt übrig' : 'Frei zum Ausgeben'}</span><span class="big${m.rest < 0 ? ' neg' : ''}">${de(m.rest, 2)}<small>€</small></span></div>
      <div class="bar${m.rest < 0 ? ' warn' : ''}"><i style="width:${pct(used)}%"></i></div>
      <p>${m.rest < 0 ? 'Die Auswahl liegt ' + eur(-m.rest) + ' über dem Budget.' : Math.round(pct(used)) + ' % des Budgets sind verplant.'}</p>
    </section>
    <div class="result"><span>Budget<small class="sub">${b.teile.map(t => de(t, 0)).join(' + ')}</small></span><b>${eur(b.gesamt)}</b></div>
    <div class="result${pre ? '' : ' off'}"><span>Vorbestellung<small class="sub">${pre ? 'liegt zur Abholung bereit' : 'zählt gerade nicht mit'}</small></span><span class="price">− ${eur(b.vorbestellt)}</span></div>
    <div class="result"><span>Baumarkt<small class="sub">was der Show noch fehlt</small></span><span class="price">− ${eur(b.spb)}</span></div>
    <div class="result"><span>Lidl<small class="sub">${L.pct ? 'mit ' + L.pct + ' % Lidl Plus, sonst ' + eur(L.show) : 'was der Show noch fehlt'}</small></span><span class="price">− ${eur(L.showNet)}</span></div>
    <div class="result"><span>Frei</span><b>${eur(m.free)}</b></div>
    <div class="result"><span>Eure Auswahl<small class="sub">${m.n ? plural(m.n, 'Teil', 'Teile') : 'noch nichts gewählt'}</small></span><span class="price">− ${eur(m.sel)}</span></div>
    <div class="result"><span>Bleibt</span><b>${eur(m.rest)}</b></div>
    ${alts().length ? html`<h2 class="h2">Mit den neuen Entwürfen</h2>
    ${tx('alt_budget') ? `<p class="small muted">${esc(tx('alt_budget'))}</p>` : ''}
    ${alts().map(({ a, m: x }) => `<div class="result"><span>${esc(a.name)}<small class="sub">Einkauf ${eur(a.spb + a.lidl)}, frei ${eur(x.free)}</small></span><span><small class="sub">bleibt</small><b class="${x.rest < 0 ? 'neg' : ''}">${eur(x.rest)}</b></span></div>`)}` : ''}
    <a class="btn line" href="#/kasse/auswahl" style="margin-top:16px">${icon('scale')} Auswahl fürs freie Geld</a>

    <h2 class="h2">So wird gerechnet</h2>
    <button class="opt" type="button" role="switch" aria-checked="${pre}" data-sw="k.pre"><span class="opt-main">Vorbestellung zählt ins Budget<small>${eur(b.vorbestellt)}. Aus, wenn sie aus einem anderen Topf bezahlt ist.</small></span><span class="switch"></span></button>
    <button class="opt" type="button" role="switch" aria-checked="${plus}" data-sw="k.plus"><span class="opt-main">Mit Lidl Plus rechnen<small>5 % ab 50 € und 10 % ab 100 € Feuerwerk, dazu die Lidl-Plus-Preise. Ob der Coupon auch auf Lidl-Plus-Preise gilt, zeigt erst die Kasse.</small></span><span class="switch"></span></button>

    <h2 class="h2">Wert der Show <small>${eur(w.gesamt)}</small></h2>
    <div class="stack" role="img" aria-label="Aufteilung des Werts">${parts.map(([, v]) => `<i style="flex:${v}"></i>`)}</div>
    <div class="legend">${parts.map(([n, v]) => `<div><i></i><span>${n}</span><b>${eur(v)}</b></div>`)}</div>
    <p class="small muted" style="margin-top:10px">Neu gekauft wird davon nur für ${eur(w.spb + w.lidl)}. Stand ${esc(K.stand)}.</p>`;
}

/* ---------- Auswahl ---------- */
const veto = (a, b) => (a.veto ? 1 : 0) - (b.veto ? 1 : 0);
const SORT = { wert: ['Wertung', (a, b) => veto(a, b) || score(b) - score(a)], note: ['Eure Note', (a, b) => (b.p ?? -1) - (a.p ?? -1) || score(b) - score(a)], viel: ['Fürs Geld', (a, b) => (gpe(b) || 0) - (gpe(a) || 0)], preis: ['Preis', (a, b) => a.price - b.price] };

function card(c, n, plus) {
  const facts = [c.shots && c.shots + ' Schuss', c.cal && c.cal + ' mm', c.dur && c.dur + ' s', c.hi && c.hi + ' m hoch', c.nem && de(c.nem, 0) + ' g'].filter(Boolean).join(' · ');
  const tags = [`<span class="pill">${SHOP[c.shop]}</span>`].concat((c.tags || []).map(t => `<span class="pill${HOT.includes(t) ? ' hot' : ''}">${TAG[t] || t}</span>`),
    [c.veto, c.show].filter(Boolean).map(t => `<span class="pill">${esc(t)}</span>`));
  const g = gpe(c), lo = c.other && Math.min(...c.other.map(o => o[1]));
  return html`<article class="mx${n ? ' on' : ''}" data-id="${c.id}">
    <div class="mx-top"><b>${esc(c.name)}</b><span class="price">${eur(priceOf(c, plus))}</span></div>
    <div class="mx-tags">${tags}${c.plus ? `<span class="small muted">${plus ? 'ohne Lidl Plus ' + eur(c.price) : 'mit Lidl Plus ' + eur(c.plus)}</span>` : ''}</div>
    ${facts ? `<p class="mx-facts">${facts}</p>` : ''}
    <p class="mx-note">${esc(c.note)}</p>
    <dl>
      <dt>Eure Note</dt><dd class="wrap">${c.p != null ? `<b class="pnote">${esc(noteT(c))}</b>${c.pc ? ` <span class="muted">${esc(c.pc)}</span>` : ''}` : '<span class="muted">noch keine</span>'}</dd>
      <dt>Wucht</dt><dd>${bars(c.w)}</dd>
      <dt>Fürs Geld</dt><dd>${g == null ? '<span class="muted">Gewicht nicht bekannt</span>' : bars(vfm(c)) + `<span>${de(g, 1)} g je €</span>`}</dd>
      <dt>Besonders</dt><dd>${bars(c.f)}</dd>
      ${c.other ? `<dt>Woanders</dt><dd class="wrap">${c.other.map(o => `${eur(o[1])} <span class="muted">${esc(o[0])}</span>`).join('<br>')}${lo > c.price ? `<br><b>hier ${Math.round((1 - c.price / lo) * 100)} % günstiger</b>` : ''}</dd>` : ''}
    </dl>
    <div class="mx-foot"><span class="mx-score">Wertung <b>${score(c)}</b></span>
      <div class="stepper"><button type="button" data-step="-1" aria-label="Eine weniger"${n ? '' : ' disabled'}>${icon('minus')}</button><output aria-label="Anzahl">${n || 0}</output><button type="button" data-step="1" aria-label="Eine mehr">${icon('plus')}</button></div></div>
  </article>`;
}

function auswahl() {
  const m = money(), pk = picks(), plus = usePlus();
  const shop = store.get('k.fshop', 'alle'), sort = store.get('k.sort', 'wert');
  const list = K.cands.filter(c => !c.showall && (shop === 'alle' || c.shop === shop)).sort(SORT[sort][1]);
  const inShow = K.cands.filter(c => c.showall).sort((a, b) => b.p - a.p || a.name.localeCompare(b.name));
  const pre = K.presets.map(p => ({ p, sum: Object.entries(p.ids).reduce((a, [id, n]) => { const c = K.cands.find(x => x.id === id); return a + (c ? priceOf(c, plus) * n : 0); }, 0) }));
  const alt = alts();
  return html`
    <p class="lede" style="margin-top:14px">Was vom freien Geld noch mitkommt. Tippt an, was euch reizt: Die Summe läuft mit, und alles landet in der Einkaufsliste.</p>
    <div class="sum3"><div><small>Frei</small><b>${eur(m.free)}</b></div><div><small>Auswahl</small><b>${eur(m.sel)}</b></div><div><small>Bleibt</small><b class="${m.rest < 0 ? 'neg' : ''}">${eur(m.rest)}</b></div></div>
    ${alt.length ? `<p class="small muted" style="margin-top:8px">${esc(tx('alt_kurz'))} ${alt.map(({ a, m: x }, i) => (i ? 'mit ' : 'Mit ') + esc(a.name.split(' ').slice(0, 2).join(' ')) + ' blieben <b class="' + (x.rest < 0 ? 'neg' : '') + '">' + eur(x.rest) + '</b>').join(', ')}.</p>` : ''}

    <h2 class="h2">Drei Vorschläge</h2>
    <div class="list">${pre.map(({ p, sum }) => `<button class="row" type="button" data-preset="${p.id}"><span class="row-main"><span class="row-title">${esc(p.name)}</span><span class="row-meta">${esc(p.text)}</span></span><span class="row-end"><span class="price">${eur(sum)}</span></span></button>`)}</div>

    <h2 class="h2">Alle Kandidaten <small>${list.length}</small></h2>
    <div class="choice" id="k-fshop">${[['alle', 'Alle'], ['spb', 'Baumarkt'], ['lidl', 'Lidl'], ['aldi', 'Aldi']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${shop === v}">${l}</button>`)}</div>
    <p class="small muted" style="margin:12px 0 0">Sortiert nach</p>
    <div class="choice" id="k-sort">${Object.entries(SORT).map(([v, s]) => `<button type="button" data-v="${v}" aria-pressed="${sort === v}">${s[0]}</button>`)}</div>
    ${shop === 'aldi' ? `<p class="note">${esc(K.aldi)}</p>` : ''}
    ${(shop === 'alle' || shop === 'spb') && tx('auswahl') ? `<p class="note">${esc(tx('auswahl'))}</p>` : ''}
    <div class="mxs">${list.map(c => card(c, pk[c.id] || 0, plus))}</div>

    ${inShow.length ? html`<h2 class="h2">Schon in der Show <small>${inShow.length}</small></h2>
    ${tx('inshow') ? `<p class="small muted">${esc(tx('inshow'))}</p>` : ''}
    <div class="list">${inShow.map(c => { const meta = [c.pc, (c.tags || []).includes('Vorbestellen') ? 'nur mit Vorbestellung, Bestellschein bis 24.12.' : (c.tags || []).includes('Kasse') ? 'nur an der Kasse' : ''].filter(Boolean).join(' · ');
      return `<div class="row"><span class="row-main"><span class="row-title">${esc(c.name)}</span>${meta ? `<span class="row-meta">${esc(meta)}</span>` : ''}</span><span class="row-end">Note ${esc(noteT(c))}</span></div>`; })}</div>` : ''}

    <h2 class="h2">So ist gewertet</h2>
    <div class="article"><ul class="dot">
      <li><b>Eure Note (60 %):</b> eure Noten zu den Videos vom 20.12., 10 ist die beste. Ohne Note zählt die geschätzte Wucht aus Kaliber, Gewicht und Dichte, höchstens so viel wie eine 6.</li>
      <li><b>Fürs Geld (20 %):</b> Gramm Effektsatz je Euro. Fehlt das Gewicht, zählt ein mittlerer Wert.</li>
      <li><b>Besonders (20 %):</b> was sie eurem Bestand hinzufügt und wie gut sie für nach der Show passt.</li>
    </ul>
    <p class="muted small">Was euch den Preis nicht wert ist, steht in der Wertung am Ende. Wucht und Besonders sind eine Einschätzung aus den Daten und Beschreibungen der Händler. Die Vergleichspreise zeigen, wo dieselbe Batterie teurer ist.</p>
    <p class="muted small">Quellen: ${K.quellen.map(esc).join('; ')}.</p></div>
    ${m.n ? `<div class="pickbar"><span><b>${plural(m.n, 'Teil', 'Teile')}</b> · ${eur(m.sel)}<small>bleibt ${eur(m.rest)}</small></span><button class="btn sm line" type="button" id="k-clear">Leeren</button><a class="btn sm" href="#/kasse">Zum Einkauf</a></div>` : ''}`;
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
    bestGpe = Math.max(...K.cands.map(c => gpe(c) || 0));
  }
  const seg = ['budget', 'auswahl'].includes(params[0]) ? params[0] : 'einkauf';
  setTop({ title: 'Kasse', big: true, right: `<button class="iconbtn" id="k-lock" aria-label="Sperren">${icon('open')}</button>` });
  view.innerHTML = html`<div class="seg" role="tablist">
      <button role="tab" data-go="#/kasse" aria-selected="${seg === 'einkauf'}">Einkauf</button>
      <button role="tab" data-go="#/kasse/budget" aria-selected="${seg === 'budget'}">Budget</button>
      <button role="tab" data-go="#/kasse/auswahl" aria-selected="${seg === 'auswahl'}">Auswahl</button>
    </div><div id="k-body"></div>`;
  const body = $('#k-body', view);
  const render = () => { body.innerHTML = seg === 'budget' ? budget() : seg === 'auswahl' ? auswahl() : einkauf(); };
  render();

  const onLock = () => { vault.lock(); K = null; again(); toast('Kasse ist gesperrt.'); };
  $('#k-lock').addEventListener('click', onLock);

  const setPick = (id, n) => { const pk = picks(); if (n > 0) pk[id] = Math.min(9, n); else delete pk[id]; store.set('pick', pk); };
  const onClick = async e => {
    const t = e.target;
    const go = t.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
    const cut = t.closest('[data-cut]'); if (cut) { done.set(cut.dataset.cut, !done.has(cut.dataset.cut)); render(); return; }
    const sh = t.closest('#k-shop button'); if (sh) { store.set('k.shop', sh.dataset.v); render(); return; }
    const sw = t.closest('[data-sw]'); if (sw) { store.set(sw.dataset.sw, !store.get(sw.dataset.sw, true)); render(); return; }
    const fs = t.closest('#k-fshop button'); if (fs) { store.set('k.fshop', fs.dataset.v); render(); return; }
    const so = t.closest('#k-sort button'); if (so) { store.set('k.sort', so.dataset.v); render(); return; }
    const st = t.closest('[data-step]');
    if (st) { const id = st.closest('[data-id]').dataset.id; setPick(id, (picks()[id] || 0) + +st.dataset.step); const y = view.scrollTop; render(); view.scrollTop = y; return; }
    const ps = t.closest('[data-preset]');
    if (ps) {
      const p = K.presets.find(x => x.id === ps.dataset.preset), old = picks();
      store.set('pick', Object.assign({}, p.ids)); render();
      toast('„' + p.name + '“ ist ausgewählt.', 'Rückgängig', () => { store.set('pick', old); render(); }, 6000); return;
    }
    if (t.closest('#k-clear')) { const old = picks(); store.set('pick', {}); render(); toast('Auswahl geleert.', 'Rückgängig', () => { store.set('pick', old); render(); }, 6000); return; }
    if (t.closest('#k-share')) {
      const text = shopText(store.get('k.shop', 'spb'));
      try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Liste kopiert.'); } }
      catch (x) { if (x && x.name !== 'AbortError') toast('Teilen geht hier nicht.'); }
    }
  };
  view.addEventListener('click', onClick);
  return () => { view.removeEventListener('click', onClick); };
}
