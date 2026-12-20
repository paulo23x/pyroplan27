// Material: Bedarf an Zündschnur, Visco-Rechner mit Testbrennung, Zuschnittliste.
import { P, viCm, viBurn, cmT, viscoTotals, rate, rateIsMeasured, fuseName, namesOf, PROBE_CM, ANZ_CM } from '../data.js';
import { $, $$, html, esc, de, sec, lenT, done, store, plural } from '../lib.js';
import { icon } from '../icons.js';
import { toast } from '../app.js';

const KIT = [
  ['Rohrbretter', () => `7 Stück, zusammen ${de(P.mat.rack_m, 1)} m, 14 cm tief, mit Rückleiste`],
  ['Brettchen für Fächer', () => `${P.mat.fans} Stück à 20 cm für je 5 Einzelschüsse, ${P.mat.rfans} Latten à 26 cm für je 6 Römische Lichter`],
  ['Galgen', () => '2 Pfosten 2,2 m, Querlatte 3,3 m, Schnur zum Abspannen und Aufhängen'],
  ['Paletten', () => '6 Europaletten'],
  ['Module und Sender', () => '4 Module, 2 Sender, frische Batterien (je Modul 4 × AA) und ein Satz Ersatz'],
  ['Alufolie', () => 'mindestens 2 Rollen zum Abdecken aller Schnüre'],
  ['Klebeband', () => 'Gewebeband zum Sichern, Kreppband und Stift für die Etiketten'],
  ['Werkzeug', () => 'Schere, Seitenschneider, Maßband, Richtschnur, Kabelbinder, Akkuschrauber'],
  ['Sichern am Boden', () => 'Heringe oder Erdnägel für Fächer, Fontänen und Bretter'],
  ['Sicherheit', () => 'Schutzbrillen, Handschuhe, Stirnlampen, Eimer Wasser oder Feuerlöscher'],
];

function overview() {
  const v = viscoTotals(), m = P.mat;
  const tmNeed = m.tm + v.extraTm, tmLeft = m.stock.tm - tmNeed, viLeft = m.stock.vi - v.total;
  const tmWarn = tmLeft < 3, viWarn = viLeft < 100;
  return html`
    <section class="meter tm">
      <div class="meter-top"><span class="meter-name">Tapematch</span><span class="big">${de(tmNeed, 2)}<small>m</small></span></div>
      <div class="bar${tmWarn ? ' warn' : ''}"><i style="width:${Math.min(100, Math.round(tmNeed / m.stock.tm * 100))}%"></i></div>
      <p>${P.fuses.filter(f => f.kind === 'tm').length} Stücke. Vorrat ${de(m.stock.tm, 0)} m: ${tmLeft >= 0 ? 'es bleiben ' + (tmLeft < 1 ? Math.round(tmLeft * 100) + ' cm' : de(tmLeft, 1) + ' m') + ' Reserve' : 'es fehlen ' + de(-tmLeft, 1) + ' m'}.${tmWarn ? ' <b style="color:var(--warn)">Eine weitere Rolle besorgen.</b>' : ''}${v.extraTm > 0.05 ? ' Darin ' + de(v.extraTm, 2) + ' m mehr, weil das Visco kürzer ausfällt als geplant.' : ''}</p>
    </section>
    <section class="meter vi">
      <div class="meter-top"><span class="meter-name">Visco</span><span class="big">${de(v.total / 100, 2)}<small>m</small></span></div>
      <div class="bar${viWarn ? ' warn' : ''}"><i style="width:${Math.min(100, Math.round(v.total / m.stock.vi * 100))}%"></i></div>
      <p>${v.pieces} Stücke in der Show (${de(v.cm / 100, 2)} m), ${m.anz} Anzündstücke à ${ANZ_CM} cm, 1 Probestück ${PROBE_CM} cm. Vorrat ${de(m.stock.vi / 100, 0)} m: ${viLeft >= 0 ? de(viLeft / 100, 2) + ' m Reserve' : '<b style="color:var(--warn)">es fehlen ' + de(-viLeft / 100, 2) + ' m</b>'}.</p>
      <p style="margin-top:6px">${rateIsMeasured() ? 'Gerechnet mit eurem Messwert: ' + de(rate(), 2) + ' s je cm.' : 'Gerechnet mit dem Planwert ' + de(rate(), 2) + ' s je cm. <a href="#/material/rechner">Probestück abbrennen</a>'}</p>
    </section>
    <section class="meter">
      <div class="meter-top"><span class="meter-name" style="--x:1">Talon-Zünder</span><span class="big">${m.talon}<small>Stück</small></span></div>
      <p style="margin-top:8px">Einer je Taste, mit 5 m Leitung. Vorrat ${m.stock.talon5} Stück.</p>
    </section>

    <h2 class="h2">Je Station</h2>
    <div class="list">${P.keys.map(k => `<a class="row" href="#/plan/${k.id}" style="min-height:54px"><span class="key" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>
      <span class="row-main"><span class="row-title">${k.title}</span></span>
      <span class="row-end" style="gap:16px"><span class="fz tm"><span>${de(k.tm, 2)} m</span></span><span class="fz vi"><span>${cmT(v.perKey[k.id] || 0)}</span></span></span></a>`)}</div>

    <h2 class="h2">Sonst noch einpacken</h2>
    <div>${KIT.map(([n, t], i) => { const id = 'kit:' + i, on = done.has(id); return `<button class="cut" type="button" role="checkbox" aria-checked="${on}" data-cut="${id}"><span class="check">${icon('check')}</span><span class="cut-main">${n}<small>${t()}</small></span><span></span></button>`; })}</div>`;
}

/* ---------- Visco-Rechner ---------- */
function calc(view) {
  let running = false, t0 = 0, raf = 0, elapsed = 0;
  const meas = () => store.get('meas', []);
  const el = document.createElement('div');
  const fmt = s => { const v = Math.max(0, s); return `${Math.floor(v)}<small>,${Math.floor(v * 10 % 10)} s</small>`; };

  function render() {
    const list = meas(), cmSum = list.reduce((s, m) => s + m.cm, 0), sSum = list.reduce((s, m) => s + m.s, 0);
    const r = list.length ? sSum / cmSum : null, cur = rate(), plan = P.show.vs;
    const now = viscoTotals(cur), base = viscoTotals(plan), prev = r ? viscoTotals(r) : null;
    el.innerHTML = html`
      <p class="lede" style="margin-top:14px">Ein Probestück abbrennen und die Zeit stoppen. Danach rechnet die App jede Visco-Länge im ganzen Plan neu.</p>
      <div class="clock" id="clock">${fmt(elapsed)}</div>
      <button class="btn" type="button" id="sw">${running ? 'Stopp' : elapsed ? 'Neu starten' : 'Stoppuhr starten'}</button>
      <div class="fields">
        <label class="field"><span>Länge des Stücks in cm</span><input id="in-cm" inputmode="decimal" autocomplete="off" value="${store.get('probe', PROBE_CM)}"></label>
        <label class="field"><span>Gestoppte Zeit in s</span><input id="in-s" inputmode="decimal" autocomplete="off" placeholder="z. B. 27" value="${elapsed && !running ? de(elapsed, 1) : ''}"></label>
      </div>
      <button class="btn line" type="button" id="add">Messung eintragen</button>

      ${list.length ? html`<h2 class="h2">Messungen</h2>
        <div>${list.map((m, i) => `<div class="result" style="border-bottom:0"><span>${de(m.cm, m.cm % 1 ? 1 : 0)} cm in ${de(m.s, 1)} s</span><span><b>${de(m.s / m.cm, 2)}</b> s je cm <button type="button" class="iconbtn" data-del="${i}" aria-label="Messung löschen" style="display:inline-grid;vertical-align:middle;width:36px;height:36px">${icon('close')}</button></span></div>`)}</div>
        <div class="result"><span>Mittelwert</span><span><b>${de(r, 2)}</b> s je cm <span class="muted small">(${de(r * 10, 1)} s je 10 cm)</span></span></div>
        <div class="result"><span>Visco in der Show</span><span><b>${de(prev.cm / 100, 2)}</b> m <span class="muted small">statt ${de(base.cm / 100, 2)} m</span></span></div>
        ${Math.abs(r - cur) > 0.004 ? `<button class="btn" type="button" id="apply" style="margin-top:14px">Für alle Längen übernehmen</button>` : `<p class="note visco" style="margin-top:14px"><b>Übernommen.</b> Alle Längen im Plan rechnen mit ${de(cur, 2)} s je cm.</p>`}` : ''}

      <h2 class="h2">Stand</h2>
      <div class="result"><span>Gerechnet wird mit</span><span><b>${de(cur, 2)}</b> s je cm <span class="muted small">${rateIsMeasured() ? 'gemessen' : 'Planwert'}</span></span></div>
      <div class="result"><span>Visco gesamt mit Probe und Anzündstücken</span><span><b>${de(now.total / 100, 2)}</b> m</span></div>
      ${now.short ? `<div class="result"><span>Sehr kurze Stücke (bis 3 cm Brennstrecke)</span><span><b>${now.short}</b></span></div>` : ''}
      ${rateIsMeasured() ? `<button class="btn line" type="button" id="unset" style="margin-top:14px">Zurück zum Planwert ${de(plan, 2)} s je cm</button>` : ''}

      <h2 class="h2">So messt ihr richtig</h2>
      <div class="article"><ol class="do">
        <li>Draußen auf Stein oder Sand, nichts Brennbares in der Nähe. Wasser bereitstellen.</li>
        <li>Ein Stück Visco gerade auslegen und zwei Marken im Abstand von 30 cm setzen. Davor 3 bis 4 cm zum Anzünden lassen.</li>
        <li>Anzünden. Die Stoppuhr starten, wenn die Flamme die erste Marke erreicht, und stoppen an der zweiten.</li>
        <li>Zwei oder drei Stücke messen und alle eintragen. Die App mittelt.</li>
      </ol>
      <p class="muted small">Jede Rolle brennt etwas anders, Kälte und Feuchte machen sie langsamer. Deshalb mit der Rolle messen, die ihr verbaut, und am besten bei ähnlichem Wetter wie am Abend. Der Planwert sind 27 s für 30 cm.</p></div>`;
  }
  function tick() {
    elapsed = (performance.now() - t0) / 1000;
    const c = $('#clock', el); if (c) c.innerHTML = fmt(elapsed);
    raf = requestAnimationFrame(tick);
  }
  const num = s => parseFloat(String(s).replace(',', '.'));
  el.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#sw')) {
      if (running) { running = false; cancelAnimationFrame(raf); elapsed = (performance.now() - t0) / 1000; }
      else { running = true; t0 = performance.now(); elapsed = 0; tick(); }
      const cmv = $('#in-cm', el).value; render(); $('#in-cm', el).value = cmv; return;
    }
    if (t.closest('#add')) {
      const cm = num($('#in-cm', el).value), s = num($('#in-s', el).value);
      if (!(cm >= 5 && cm <= 300) || !(s >= 1 && s <= 900)) { toast('Bitte Länge (5 bis 300 cm) und Zeit (ab 1 s) eintragen.'); return; }
      const rr = s / cm;
      if (rr < 0.2 || rr > 3) { toast('Das ergibt ' + de(rr, 2) + ' s je cm. Das passt nicht zu Visco, bitte Werte prüfen.'); return; }
      store.set('probe', cm); store.set('meas', meas().concat([{ cm, s }])); elapsed = 0; render(); return;
    }
    const del = t.closest('[data-del]'); if (del) { const l = meas(); l.splice(+del.dataset.del, 1); store.set('meas', l); render(); return; }
    if (t.closest('#apply')) {
      const l = meas(), r = l.reduce((s, m) => s + m.s, 0) / l.reduce((s, m) => s + m.cm, 0);
      store.set('rate', { v: Math.round(r * 1000) / 1000, at: Date.now() }); render(); toast('Alle Visco-Längen sind neu gerechnet.'); return;
    }
    if (t.closest('#unset')) { store.del('rate'); render(); toast('Es gilt wieder der Planwert.'); }
  });
  render();
  view.append(el);
  return () => cancelAnimationFrame(raf);
}

function cuts() {
  const kind = store.get('cutkind', 'vi');
  const row = (f, main, sub, right) => { const id = 'cut:' + f.id, on = done.has(id); return `<button class="cut" type="button" role="checkbox" aria-checked="${on}" data-cut="${id}"><span class="check">${icon('check')}</span><span class="cut-main">${main}<small>${sub}</small></span><span class="len">${right}</span></button>`; };
  const all = P.fuses.filter(f => f.kind === kind), nDone = done.count(all.map(f => 'cut:' + f.id));
  return html`
    <div class="choice" id="cutkind" style="margin-top:16px"><button type="button" data-v="vi" aria-pressed="${kind === 'vi'}">Visco</button><button type="button" data-v="tm" aria-pressed="${kind === 'tm'}">Tapematch</button></div>
    <p class="small muted" style="margin:10px 0 0">${kind === 'vi'
      ? 'Zu Hause schneiden und jedes Stück mit Kreppband beschriften. Die Länge enthält 4 cm zum Überlappen.'
      : 'Am besten erst auf dem Platz von der Rolle abrollen und am Ende des Stücks schneiden. Die Liste ist zum Nachmessen.'} ${nDone} von ${all.length} abgehakt.</p>
    ${P.keys.map(k => {
      const fs = kind === 'vi' ? k.vi : k.tmF;
      if (!fs.length) return '';
      const sum = kind === 'vi' ? cmT(fs.reduce((s, f) => s + viCm(f), 0)) : de(k.tm, 2) + ' m';
      return `<div class="cutgroup"><span class="key sm" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>${k.title}<span>${plural(fs.length, 'Stück', 'Stücke')}, ${sum}</span></div>` +
        fs.map(f => kind === 'vi'
          ? row(f, esc(f.lab), `brennt ${cmT(viBurn(f))} = ${sec(f.dsec)}${viBurn(f) <= 3 ? ', sehr kurz: Alufolie als Sperre' : ''}`, cmT(viCm(f)))
          : row(f, esc(fuseName(f)), f.items && f.items.length ? 'über ' + esc(namesOf(f.items.map(id => P.ITEM[id]), 3)) : 'Verbindung', lenT(f.len))).join('');
    })}`;
}

export function mount({ view, params, setTop }) {
  const seg = ['rechner', 'zuschnitt'].includes(params[0]) ? params[0] : 'bedarf';
  setTop({ title: 'Material', big: true, sub: 'Zündschnur, Visco-Rechner, Zuschnitt' });
  view.innerHTML = html`<div class="seg" role="tablist">
      <button role="tab" data-go="#/material" aria-selected="${seg === 'bedarf'}">Bedarf</button>
      <button role="tab" data-go="#/material/rechner" aria-selected="${seg === 'rechner'}">Visco-Rechner</button>
      <button role="tab" data-go="#/material/zuschnitt" aria-selected="${seg === 'zuschnitt'}">Zuschnitt</button>
    </div><div id="mat-body"></div>`;
  const body = $('#mat-body', view);
  let off = null;
  if (seg === 'rechner') off = calc(body);
  else body.innerHTML = seg === 'zuschnitt' ? cuts() : `<div style="height:14px"></div>` + overview();
  const onClick = e => {
    const go = e.target.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
    const cut = e.target.closest('[data-cut]'); if (cut) { const on = cut.getAttribute('aria-checked') !== 'true'; done.set(cut.dataset.cut, on); cut.setAttribute('aria-checked', on); return; }
    const ck = e.target.closest('#cutkind button'); if (ck) { store.set('cutkind', ck.dataset.v); const y = view.scrollTop; body.innerHTML = cuts(); view.scrollTop = y; }
  };
  view.addEventListener('click', onClick);
  return () => { view.removeEventListener('click', onClick); if (off) off(); };
}
