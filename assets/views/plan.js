// Aufbau: der Platz von oben und alle Stationen.
import { P, xTxt, zTxt, rateIsMeasured, namesOf } from '../data.js';
import { html, esc, de, mmss, done } from '../lib.js';
import { icon } from '../icons.js';
import { progress, progressAll } from '../steps.js';
import { openSettings } from '../app.js';

const S = 20, X0 = 178, Y0 = 292;
const X = x => X0 + x * S, Y = z => Y0 + z * S;
const r1 = v => Math.round(v * 10) / 10;

function dimV(x, z1, z2, label) {
  const px = X(x), a = Y(z1), b = Y(z2), m = (a + b) / 2;
  return `<path class="dim" d="M${px} ${a}V${b}M${px - 3} ${a + 3}l6 -6M${px - 3} ${b + 3}l6 -6M${px - 5} ${a}h10M${px - 5} ${b}h10"/><text class="dimtx" x="${px - 5}" y="${m}" text-anchor="middle" transform="rotate(-90 ${px - 5} ${m})">${label}</text>`;
}
function dimH(z, x1, x2, label) {
  const py = Y(z), a = X(x1), b = X(x2);
  return `<path class="dim" d="M${a} ${py}H${b}M${a - 3} ${py + 3}l6 -6M${b - 3} ${py + 3}l6 -6M${a} ${py - 5}v10M${b} ${py - 5}v10"/><text class="dimtx" x="${(a + b) / 2}" y="${py - 4}" text-anchor="middle">${label}</text>`;
}
const cap = (k, cx, cy) => `<rect x="${cx - 11}" y="${cy - 11}" width="22" height="22" rx="5.5" fill="${k.col}"/><text class="keytx" x="${cx}" y="${cy + 0.5}" style="fill:${k.ink}">${k.id}</text>`;

function mapSvg() {
  let s = '';
  // Mittelachse und Linie
  s += `<path d="M${X(0)} ${Y(-12.9)}V${Y(10.3)}" stroke="var(--ink-3)" stroke-width=".6" stroke-dasharray="9 3 1.5 3" fill="none"/>`;
  s += `<path d="M${X(-5.4)} ${Y(0)}H${X(9)}" stroke="var(--ink-2)" stroke-width="1.3" stroke-dasharray="5 3.5" fill="none"/>`;
  s += `<text x="${X(9)}" y="${Y(0) - 6}" text-anchor="end">Linie mit Fangnetz</text>`;
  s += `<circle cx="${X(0)}" cy="${Y(0)}" r="3.2" fill="var(--stage)" stroke="var(--ink)" stroke-width="1.3"/><text x="${X(0) + 8}" y="${Y(0) + 14}">Platzmitte</text>`;
  s += `<text x="14" y="${Y(-12.4)}" style="fill:var(--ink-3)">hinter der Linie</text><text x="14" y="${Y(4.2)}" style="fill:var(--ink-3)">Hauptplatz</text>`;
  // Leitungen zu den Modulen
  for (const k of P.keys) {
    const pts = k.leadF.pts.map(p => `${r1(X(p[0]))} ${r1(Y(p[2]))}`).join('L');
    s += `<path d="M${pts}" stroke="var(--ink-3)" stroke-width=".8" stroke-dasharray="1.5 2.5" fill="none"/>`;
  }
  for (const m of P.modules) {
    const px = X(m.pos[0]), py = Y(m.pos[2]);
    s += `<rect x="${px - 4}" y="${py - 4}" width="8" height="8" rx="1.5" fill="var(--ink)"/><text x="${px + (m.pos[0] > 2 ? 8 : -8)}" y="${py + 4}" text-anchor="${m.pos[0] > 2 ? 'start' : 'end'}">M${m.id}</text>`;
  }
  // Paletten mit Rohrbrettern
  for (const k of P.keys) {
    if (k.row) continue;
    for (const r of k.racks) s += `<rect x="${r1(X(r.x0))}" y="${r1(Y(r.z) - 1.6)}" width="${r1((r.x1 - r.x0) * S)}" height="3.2" rx="1" fill="var(--ink-2)"/>`;
    s += `<a href="#/plan/${k.id}" class="st" aria-label="${k.title}"><rect x="${X(k.x) - 26}" y="${Y(k.z) - 24}" width="52" height="60" fill="transparent"/><rect x="${X(k.x - 0.6)}" y="${Y(k.z - 0.4)}" width="24" height="16" rx="1.5" fill="${k.col}" fill-opacity=".25" stroke="${k.col}" stroke-width="1.2"/>${cap(k, X(k.x), Y(k.z))}</a>`;
  }
  // Bodenreihen und Galgen
  for (const k of P.keys) {
    if (!k.row) continue;
    const py = Y(k.z);
    s += `<a href="#/plan/${k.id}" class="st" aria-label="${k.title}"><rect x="${X(k.x0) - 34}" y="${py - 14}" width="${(k.x1 - k.x0) * S + 44}" height="28" fill="transparent"/><path d="M${X(k.x0)} ${py}H${X(k.x1)}" stroke="${k.col}" stroke-width="2.4" stroke-linecap="round"/>${k.stations.map(x => `<circle cx="${X(x)}" cy="${py}" r="3.4" fill="var(--stage)" stroke="${k.col}" stroke-width="1.6"/>`).join('')}${cap(k, X(k.x0) - 19, py)}</a>`;
  }
  if (P.gallows) {
    const G = P.gallows, py = Y(G.z);
    s += `<path d="M${X(3.2)} ${py}H${X(G.x1)}" stroke="var(--ink-2)" stroke-width="1.2" fill="none"/><circle cx="${X(G.x0)}" cy="${py}" r="2.6" fill="var(--ink-2)"/><circle cx="${X(G.x1)}" cy="${py}" r="2.6" fill="var(--ink-2)"/><text x="${X((G.x0 + G.x1) / 2)}" y="${py + 15}" text-anchor="middle">Galgen</text>`;
  }
  // Maße
  s += dimV(-4.75, 0, -8, '8 m') + dimV(-4.75, -8, -11, '3 m') + dimV(-4.75, 0, 7.5, '7,5 m') + dimV(-4.75, 7.5, 9, '1,5 m');
  s += dimH(-12.55, -3, 0, '3 m') + dimH(-12.55, 0, 3, '3 m');
  s += dimH(10.25, -2.5, -1.25, '1,25') + dimH(10.25, -1.25, 0, '1,25') + dimH(10.25, 0, 1.25, '1,25') + dimH(10.25, 1.25, 2.5, '1,25 m');
  s += `<path d="M${X(-5.4)} ${Y(11.25)}H${X(9)}" stroke="var(--line)" stroke-width="1" fill="none"/><text x="${X(1.8)}" y="${Y(11.25) + 15}" text-anchor="middle" style="font-size:12.5px;font-weight:600;fill:var(--ink)">Publikum</text>`;
  return `<svg viewBox="0 0 390 ${Math.round(Y(12.4))}" role="img" aria-label="Der Platz von oben mit allen Stationen">${s}</svg>`;
}

function stationRow(k) {
  const [d, n] = progress(k.id), all = d === n;
  const meta = k.row ? `${zTxt(k.z)} · ${k.items.length} Teile` : `${k.side} · ${k.items.length} Teile`;
  return html`<a class="row${all ? ' done' : ''}" href="#/plan/${k.id}">
    <span class="key" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>
    <span class="row-main"><span class="row-title">${k.title}${k.id === 'E' ? ' mit Galgen' : ''}</span><span class="row-meta" style="display:block">${meta}</span></span>
    <span class="row-end">${all ? icon('check') : `<span>${d}/${n}</span>`}${icon('next')}</span></a>`;
}

export function mount({ view, setTop }) {
  setTop({
    title: 'Aufbauplan', big: true, sub: `${esc(P.show.name)} · 6 Paletten, 2 Bodenreihen, 8 Tasten`,
    right: `<button class="iconbtn" id="open-settings" aria-label="Einstellungen">${icon('gear')}</button>`,
  });
  document.getElementById('open-settings').addEventListener('click', openSettings);
  const [d, n] = progressAll();
  const behind = ['B', 'A', 'C', 'G', 'H', 'D'].map(id => P.KEY[id]), fronts = ['F', 'E'].map(id => P.KEY[id]);
  view.innerHTML = html`
    <div class="map">${mapSvg()}</div>
    <div class="progress"><span>${d} von ${n} Schritten erledigt</span><div class="bar"><i style="width:${n ? Math.round(d / n * 100) : 0}%"></i></div></div>
    ${rateIsMeasured() ? '' : `<a class="note visco" href="#/material/rechner" style="display:block;text-decoration:none;margin-top:18px"><b>Vor dem ersten Schnitt: Visco testen.</b> Alle Längen rechnen noch mit dem Planwert von ${de(P.show.vs, 1)} s je cm. Zum Visco-Rechner.</a>`}
    <h2 class="h2">Hinter der Linie <small>Paletten mit Rohrbrett</small></h2>
    <div class="list">${behind.map(stationRow)}</div>
    <h2 class="h2">Auf dem Hauptplatz <small>Bodenreihen</small></h2>
    <div class="list">${fronts.map(stationRow)}</div>
    <h2 class="h2">Der ganze Tag</h2>
    <div class="list">
      <a class="row" href="#/wissen/ablauf"><span class="row-main"><span class="row-title">Reihenfolge am Aufbautag</span><span class="row-meta" style="display:block">Zu Hause, auf dem Platz, kurz vor 0 Uhr</span></span><span class="row-end">${icon('next')}</span></a>
      <a class="row" href="#/material"><span class="row-main"><span class="row-title">Zündschnur und Zuschnitt</span><span class="row-meta" style="display:block">Was ihr insgesamt braucht und jede Schnittlänge</span></span><span class="row-end">${icon('next')}</span></a>
    </div>`;
}
