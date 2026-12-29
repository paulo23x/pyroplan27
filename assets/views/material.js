// Material: Bedarf an Zündschnur, was zu Hause vorzubauen ist, Visco-Rechner mit Testbrennung, Zuschnittliste.
import { P, viCm, viBurn, cmT, viscoTotals, rate, rateIsMeasured, fuseName, namesOf, tiltTxt, PROBE_CM, ANZ_CM, anzLage, anzZeit } from '../data.js';
import { $, html, esc, de, sec, lenT, done, store, plural } from '../lib.js';
import { icon } from '../icons.js';
import { toast } from '../app.js';
import { hold } from '../update.js';

const ROLLE_TM = 15;      // Meter Tapematch je Rolle
const keyTag = k => `<span class="key sm" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>`;
const byId = () => P.keys.slice().sort((a, b) => a.id.localeCompare(b.id));
/** Gleiche Einträge zählen: [[Text, Anzahl], …] in der Reihenfolge des ersten Auftretens. */
function tally(list) {
  const m = new Map();
  list.forEach(t => m.set(t, (m.get(t) || 0) + 1));
  return Array.from(m);
}

/* ---------- Was vorzubauen ist, aus den Plandaten gezählt ---------- */
const fanRows = () => tally(P.items.filter(i => i.kind === 'fan' || i.kind === 'rfan').map(i => i.short))
  .map(([n, c]) => { const per = /Römisch/.test(n) ? 6 : 5; return [n, c, per]; });
const tubeRows = () => tally(P.items.filter(i => i.kind === 'tube').map(i => i.short).sort());
const wedgeItems = k => k.items.filter(i => i.tilt && i.kind === 'box');          // gekippte Batterien: je ein Keil
const leanItems = k => k.items.filter(i => i.tilt && i.kind !== 'box');           // kleine Fontänen, geneigt im Strauß
const boardTxt = b => `${Math.round((b.x1 - b.x0) * 100)} × ${Math.round((b.z1 - b.z0) * 100)} cm`;
/** „Solar Flare: 24° nach links, 12° nach links, 12° nach rechts, 24° nach rechts“ */
function tiltLines(its) {
  const m = new Map();
  its.forEach(i => { if (!m.has(i.short)) m.set(i.short, []); m.get(i.short).push(i); });
  return Array.from(m, ([n, l]) => `${esc(n)}: ${tally(l.slice().sort((a, b) => a.tilt - b.tilt).map(tiltTxt)).map(([t, c]) => (c > 1 ? c + '× ' : '') + t).join(', ')}`);
}

const KIT = [
  ['Paletten', () => `${P.keys.length} Einwegpaletten (1,20 × 0,80 m), eine je Buchstabe`],
  ['Rohrbretter', () => `${P.mat.racks} Stück, zusammen ${de(P.mat.rack_m, 1)} m, mindestens 14 cm tief, als T-Form mit Stützbrett. Die Längen stehen oben.`],
  ['Brettchen für Fächer', () => `${P.mat.fans} Stück à 20 cm für je 5 Einzelschüsse, ${P.mat.rfans} Latten à 26 cm für je 6 Römische Lichter`],
  ['Bretter für die Bodennester', () => `${P.mat.nests} Stück nach der Liste oben. Alle Bodenteile stehen auf Brett oder Blech, nie direkt auf dem Rasen.`],
  ['Holzkeile und Latten', () => `${P.keys.reduce((s, k) => s + wedgeItems(k).length, 0)} Keile nach der Liste oben, je Keil zwei Latten zum Gegenschrauben`],
  ['Winkel und Kabelbinder', () => `rund ${Math.ceil(P.mat.rack_m / 0.4 / 5) * 5} Winkel für die Stützbretter, ${P.mat.bujny * 2} breite Kabelbinder für die Rohre und Reserve`, 'winkel'],   // eigene Kennung: ein alter Haken dieser Zeile gilt nicht weiter
  ['Spanngurte', () => 'zum Sichern der Batterien, vor allem der gekippten'],
  ['Module und Sender', () => `${P.modules.length} Module (${P.modules.map(m => esc(m.name)).join(', ')}), 2 Sender, frische Batterien (je Modul 4 × AA) und ein Satz Ersatz`],
  ['Alufolie', () => 'mehrere Rollen: für alle Schnüre und für jedes Nest, das später drankommt'],
  ['Klebeband', () => 'Gewebeband zum Sichern, Kreppband und Stift für die Etiketten'],
  ['Werkzeug', () => 'Schere, Seitenschneider, langes Maßband (30 m oder mehr), Richtschnur, Kabelbinder, Akkuschrauber mit Holzbohrer, Schrauben'],
  ['Zum Einmessen', () => 'Hütchen oder Pflöcke für die acht Plätze und die Mitte der Reihe'],
  ['Sichern am Boden', () => 'Heringe oder Erdnägel für Bretter, Nester und die Stränge am Boden'],
  ['Sicherheit', () => 'Schutzbrillen, Handschuhe, Stirnlampen, Eimer Wasser oder Feuerlöscher'],
];

function overview() {
  const v = viscoTotals(), m = P.mat;
  const tmNeed = m.tm + v.extraTm, tmLeft = m.stock.tm - tmNeed, viLeft = m.stock.vi - v.total;
  const tmWarn = tmLeft < 3, viWarn = viLeft < 100;
  const rolls = tmWarn ? Math.max(1, Math.ceil((3 - tmLeft) / ROLLE_TM)) : 0, tmAfter = tmLeft + rolls * ROLLE_TM;
  const nWedge = P.keys.reduce((s, k) => s + wedgeItems(k).length, 0), nLean = P.keys.reduce((s, k) => s + leanItems(k).length, 0);
  const byAngle = tally(P.keys.flatMap(k => wedgeItems(k)).map(i => Math.abs(Math.round(i.tilt))).sort((a, b) => a - b).map(a => a + '°'));
  return html`
    <section class="meter tm">
      <div class="meter-top"><span class="meter-name">Tapematch</span><span class="big">${de(tmNeed, 1)}<small>m</small></span></div>
      <div class="bar${tmWarn ? ' warn' : ''}"><i style="width:${Math.min(100, Math.round(tmNeed / m.stock.tm * 100))}%"></i></div>
      <p>${P.fuses.filter(f => f.kind === 'tm').length} Stücke, die Zugaben zum Anlegen sind eingerechnet, Verschnitt nicht. Vorrat ${de(m.stock.tm, 0)} m: ${tmLeft >= 0 ? 'es bleiben ' + (tmLeft < 1 ? Math.round(tmLeft * 100) + ' cm' : de(tmLeft, 1) + ' m') + ' Reserve' : 'es fehlen ' + de(-tmLeft, 1) + ' m'}.${rolls ? ` <b style="color:var(--warn)">${plural(rolls, 'Rolle', 'Rollen')} zu ${ROLLE_TM} m nachkaufen</b> (steht auch im Einkauf), dann bleiben ${de(tmAfter, 1)} m Reserve.` : ''}${v.extraTm > 0.05 ? ' Darin ' + de(v.extraTm, 2) + ' m mehr, weil das Visco kürzer ausfällt als geplant.' : ''}</p>
    </section>
    <section class="meter vi">
      <div class="meter-top"><span class="meter-name">Visco</span><span class="big">${de(v.total / 100, 2)}<small>m</small></span></div>
      <div class="bar${viWarn ? ' warn' : ''}"><i style="width:${Math.min(100, Math.round(v.total / m.stock.vi * 100))}%"></i></div>
      <p>${v.pieces} Stücke in der Show (${de(v.cm / 100, 2)} m), ${m.anz} Anzündstücke à ${ANZ_CM} cm, 1 Probestück ${PROBE_CM} cm. Vorrat ${de(m.stock.vi / 100, 0)} m: ${viLeft >= 0 ? de(viLeft / 100, 2) + ' m Reserve' : '<b style="color:var(--warn)">es fehlen ' + de(-viLeft / 100, 2) + ' m</b>'}.${viWarn && viLeft >= 0 ? ' <b style="color:var(--warn)">Das ist knapp:</b> sauber schneiden, nichts verschneiden.' : ''}</p>
      <p style="margin-top:6px">${rateIsMeasured() ? 'Gerechnet mit eurem Messwert: ' + de(rate(), 2) + ' s je cm.' : 'Gerechnet mit dem Planwert ' + de(rate(), 2) + ' s je cm. Brennt eure Rolle schneller, werden alle Stücke länger, und diese Seite zeigt, wie viel dann fehlt. <a href="#/material/rechner">Probestück abbrennen</a>'}</p>
    </section>
    <section class="meter">
      <div class="meter-top"><span class="meter-name" style="--x:1">Talon-Zünder</span><span class="big">${m.talon}<small>Stück</small></span></div>
      <p style="margin-top:8px">Einer je Palette, mit 5 m Leitung. Vorrat ${m.stock.talon5} Stück.</p>
      <p style="margin-top:6px">Jeder klemmt auf einem Anzündstück aus ${ANZ_CM} cm Visco: ${anzLage()}. Der freie Zentimeter ${anzZeit()}.</p>
    </section>

    <h2 class="h2">Je Palette <small>Tapematch und Visco</small></h2>
    <div class="list">${byId().map(k => `<a class="row" href="#/plan/${k.id}" style="min-height:54px"><span class="key" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>
      <span class="row-main"><span class="row-title">${k.title}</span></span>
      <span class="row-end" style="gap:14px"><span class="fz tm"><span>${de(k.tm, 1)} m</span></span><span class="fz vi"><span>${k.vi.length ? cmT(v.perKey[k.id] || 0) : 'keins'}</span></span></span></a>`)}</div>

    <h2 class="h2">Zu Hause vorbauen</h2>
    <p class="small muted" style="margin:-4px 0 0">Alles hier lässt sich vor dem Aufbautag fertig machen. Die Zahlen kommen aus dem Plan.</p>

    <h3 class="h3">Fächer <small>${m.fans + m.rfans} Stück</small></h3>
    <div class="kitlist">${fanRows().map(([n, c, per]) => `<div><span><b>${c} ×</b> ${esc(n)}</span><span>je ${per}, zusammen ${c * per}</span></div>`)}</div>
    <p class="small muted" style="margin-top:6px"><a href="#/wissen/faecher">So geht ein Fächer</a></p>

    <h3 class="h3">Einzelschüsse im Rohr <small>${m.bujny} Stück</small></h3>
    <div class="kitlist">${tubeRows().map(([n, c]) => `<div><span><b>${c} ×</b> ${esc(n)}</span><span></span></div>`)}</div>

    <h3 class="h3">Rohrbretter <small>${m.racks} Stück, zusammen ${de(m.rack_m, 1)} m</small></h3>
    <div class="kitlist">${byId().map(k => `<div><span>${keyTag(k)}${esc(k.side)}</span><span><b>${(k.racks || []).map(r => de(r.x1 - r.x0, 2) + ' m').join(' und ') || 'keins'}</b></span></div>`)}</div>
    <p class="small muted" style="margin-top:6px">Mindestens 14 cm tief, als T-Form mit Stützbrett. Auf dem Rohrbrett stehen alle Rohre und Fächer der Palette nebeneinander. <a href="#/wissen/rohre">So wird es gebaut</a></p>

    <h3 class="h3">Bretter für die Bodennester <small>${m.nests} Stück</small></h3>
    <div class="kitlist">${byId().map(k => `<div><span>${keyTag(k)}${plural((k.boards || []).length, 'Brett', 'Bretter')}</span><span></span><span class="kl-sub">${tally((k.boards || []).map(boardTxt)).map(([t, c]) => t + (c > 1 ? ' (' + c + ' Stück)' : '')).join(' · ')}</span></div>`)}</div>
    <p class="small muted" style="margin-top:6px">Richtmaß quer × tief, gerechnet aus geschätzten Größen der Teile: lieber etwas größer schneiden. Auf jedes Brett kommen alle Teile seines Nests samt Visco-Kette und ein Etikett mit Palette und Nummer. <a href="#/wissen/reihen">Bodenreihen und Nester</a></p>

    <h3 class="h3">Keile für gekippte Batterien <small>${nWedge} Stück</small></h3>
    <div class="kitlist">${byId().filter(k => wedgeItems(k).length + leanItems(k).length).map(k => `<div><span>${keyTag(k)}${esc(k.side)}</span><span>${plural(wedgeItems(k).length, 'Keil', 'Keile')}</span><span class="kl-sub">${tiltLines(wedgeItems(k)).join('<br>')}${leanItems(k).length ? '<br>ohne Keil, geneigt im Strauß: ' + tiltLines(leanItems(k)).join(', ') : ''}</span></div>`)}</div>
    <p class="small muted" style="margin-top:6px">Nach Winkel: ${esc(byAngle.map(([a, c]) => c + '× ' + a).join(', '))}.${nLean ? ` Dazu stehen ${nLean} kleine Fontänen geneigt im Dreierstrauß.` : ''} Links und rechts gelten vom Publikum aus gesehen. Gekippt wird nur zur Seite, nie zum Publikum und nie nach hinten. <a href="#/wissen/batterien">So wird eine gekippte Batterie gesichert</a></p>

    <h2 class="h2">Sonst noch einpacken</h2>
    <div>${KIT.map(([n, t, own], i) => { const id = 'kit2:' + (own || i), on = done.has(id); return `<button class="cut" type="button" role="checkbox" aria-checked="${on}" data-cut="${id}"><span class="check">${icon('check')}</span><span class="cut-main">${n}<small>${t()}</small></span><span></span></button>`; })}</div>`;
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
        ${Math.abs(r - cur) > 0.004 ? `<button class="btn" type="button" id="apply" style="margin-top:14px">Für alle Längen übernehmen</button>` : `<p class="note ok" style="margin-top:14px"><b>Übernommen.</b> Alle Längen im Plan rechnen mit ${de(cur, 2)} s je cm.</p>`}` : ''}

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
      else { running = true; t0 = performance.now(); elapsed = 0; hold('messung', true); tick(); }      // bis zum Eintragen kein Neuladen
      const cmv = $('#in-cm', el).value; render(); $('#in-cm', el).value = cmv; return;
    }
    if (t.closest('#add')) {
      const cm = num($('#in-cm', el).value), s = num($('#in-s', el).value);
      if (!(cm >= 5 && cm <= 300) || !(s >= 1 && s <= 900)) { toast('Bitte Länge (5 bis 300 cm) und Zeit (ab 1 s) eintragen.'); return; }
      const rr = s / cm;
      if (rr < 0.2 || rr > 3) { toast('Das ergibt ' + de(rr, 2) + ' s je cm. Das passt nicht zu Visco, bitte Werte prüfen.'); return; }
      store.set('probe', cm); store.set('meas', meas().concat([{ cm, s }])); elapsed = 0; hold('messung', false); render(); return;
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
  return () => { cancelAnimationFrame(raf); hold('messung', false); };
}

/* ---------- Zuschnittliste ---------- */
/** Überschrift einer Zone in der Zuschnittliste. */
function zoneHead(k, z) {
  if (z.typ === 'P') return 'Palette';
  if (z.typ === 'R') return 'Rohrbrett';
  if (z.typ === 'N1') { const dx = z.x - k.x; return `Nest ${z.n}: ${Math.abs(dx) < 0.05 ? 'mittig vor der Palette' : de(Math.abs(dx), 1) + ' m ' + (dx < 0 ? 'links' : 'rechts') + ' von der Mitte der Palette'}`; }
  return k.art === 'B' ? 'Bodenreihe: eine Kette für alle Nester' : 'Bodenreihe: Zuleitung und Querstrang';
}

function cuts() {
  const kind = store.get('cutkind', 'vi'), isVi = kind === 'vi';
  const row = (id, main, sub, right) => { const on = done.has(id); return `<button class="cut" type="button" role="checkbox" aria-checked="${on}" data-cut="${id}"><span class="check">${icon('check')}</span><span class="cut-main">${main}<small>${sub}</small></span><span class="len${isVi ? ' vi' : ''}">${right}</span></button>`; };
  const all = P.fuses.filter(f => f.kind === kind);
  const ids = all.map(f => 'cut:' + f.id), nDone = done.count(ids);
  const total = isVi ? de(all.reduce((s, f) => s + viCm(f), 0) / 100, 2) : de(all.reduce((s, f) => s + f.len, 0), 1);
  return html`
    <div class="choice" id="cutkind" style="margin-top:16px"><button type="button" data-v="vi" aria-pressed="${isVi}">Visco</button><button type="button" data-v="tm" aria-pressed="${!isVi}">Tapematch</button></div>
    <p class="small muted" style="margin:10px 0 0">${isVi
      ? 'Zu Hause schneiden und jedes Stück mit Kreppband beschriften. Die Länge enthält 4 cm zum Überlappen.'
      : 'Für die Nester zu Hause schneiden. Alles andere am besten erst auf dem Platz von der Rolle abrollen und am Ende des Stücks schneiden. Die Liste ist zum Nachmessen.'} ${plural(all.length, 'Stück', 'Stücke')}, zusammen ${total} m. ${nDone} von ${ids.length} abgehakt.</p>
    ${byId().map(k => {
      const fs = isVi ? k.vi : k.tmF;
      if (!fs.length) return `<div class="cutgroup">${keyTag(k)}${k.title}<span>kein ${isVi ? 'Visco' : 'Tapematch'}</span></div>`;
      const sum = isVi ? cmT(fs.reduce((s, f) => s + viCm(f), 0)) : de(k.tm, 2) + ' m';
      return `<div class="cutgroup">${keyTag(k)}${k.title}<span>${plural(fs.length, 'Stück', 'Stücke')}, ${sum}</span></div>` +
        k.zs.map(z => {
          const zf = isVi ? z.vi : z.tm;
          if (!zf.length) return '';
          return `<div class="cutzone">${esc(zoneHead(k, z))}</div>` + zf.map(f => { const its = (f.items || []).map(id => P.ITEM[id]).filter(Boolean); return isVi
            ? row('cut:' + f.id, esc(f.lab), `brennt ${cmT(viBurn(f))} = ${sec(f.dsec)}${its.length ? ', dann ' + esc(namesOf(its, 2)) : ''}${viBurn(f) <= 3 ? '. Sehr kurz: Alufolie als Sperre' : ''}`, cmT(viCm(f)))
            : row('cut:' + f.id, esc(fuseName(f)), its.length ? 'über ' + esc(namesOf(its, 3)) : 'Verbindung', lenT(f.len)); }).join('');
        }).join('');
    })}
    ${isVi ? `<div class="cutgroup">Außerdem<span>${cmT(P.mat.anz * ANZ_CM + PROBE_CM)}</span></div>
      ${row('cut:anz', P.mat.anz + ' Anzündstücke', `eins je Talon, kommt erst ganz zum Schluss dran. ${ANZ_CM} cm sind schon die Schnittlänge: ${anzLage()}. Der freie Zentimeter ${anzZeit()}`, P.mat.anz + ' × ' + cmT(ANZ_CM))}
      ${row('cut:probe', 'Probestück', 'für die Testbrennung im Visco-Rechner', cmT(PROBE_CM))}` : ''}`;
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
  else body.innerHTML = seg === 'zuschnitt' ? cuts() : overview();
  const onClick = e => {
    const go = e.target.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
    const cut = e.target.closest('[data-cut]'); if (cut) { const on = cut.getAttribute('aria-checked') !== 'true'; done.set(cut.dataset.cut, on); cut.setAttribute('aria-checked', on); return; }
    const ck = e.target.closest('#cutkind button'); if (ck) { store.set('cutkind', ck.dataset.v); const y = view.scrollTop; body.innerHTML = cuts(); view.scrollTop = y; }
  };
  view.addEventListener('click', onClick);
  return () => { view.removeEventListener('click', onClick); if (off) off(); };
}
