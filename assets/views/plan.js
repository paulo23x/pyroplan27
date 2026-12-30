// Aufbau: der Platz von oben, die Maße zum Einmessen und alle Paletten zum Durcharbeiten.
import { P, xTxt, zTxt, t0Txt, rateIsMeasured, viscoTotals, cmT } from '../data.js';
import { html, esc, de, store, plural } from '../lib.js';
import { icon } from '../icons.js';
import { progress, progressAll } from '../steps.js';
import { openSettings } from '../app.js';

const r1 = v => Math.round(v * 10) / 10;
/** Von links nach rechts, vom Publikum aus gesehen. In der Mitte erst die hintere, dann die vordere Palette. */
const leftToRight = () => P.keys.slice().sort((a, b) => a.x - b.x || a.z - b.z);
const uniq = a => Array.from(new Set(a.map(v => Math.round(v * 100) / 100))).sort((p, q) => p - q);
const m1 = v => de(Math.abs(v), 1);

/** Platzkarte aus den Plandaten. Oben ist die Seite, die vom Publikum weg liegt, unten steht das Publikum. */
function mapSvg() {
  const W = 390, LM = 31, RM = 9, y0 = 30;
  const xs = [], zs = [];
  for (const k of P.keys) {
    xs.push(k.x - 0.6, k.x + 0.6); zs.push(k.z + 0.4);
    for (const r of k.racks || []) { xs.push(r.x0, r.x1); zs.push(r.z); }
    for (const b of k.boards || []) { xs.push(b.x0, b.x1); zs.push(b.z1); }
  }
  for (const m of P.modules) { xs.push(m.pos[0]); zs.push(m.pos[2]); }
  const xmin = Math.min(...xs) - 0.55, xmax = Math.max(...xs) + 0.55, S = (W - LM - RM) / (xmax - xmin);
  const CAP = 9, capY = k => y0 + (k.z - 0.4 - zTop) * S - 12;                       // der Buchstabe der Palette sitzt hinter ihr
  const zTop = Math.min(...P.keys.map(k => k.z)) - 0.4 - (12 + CAP + 5) / S, zBot = Math.max(...zs) + 0.45;
  const X = x => LM + (x - xmin) * S, Y = z => y0 + (z - zTop) * S;
  const yBot = Y(zBot), yM = yBot + 46, yP = yM + 52, H = Math.round(yP + 36), ax = X(0);
  const front = P.keys.reduce((a, k) => (k.z > a.z ? k : a), P.keys[0]);               // die Palette, die dem Publikum am nächsten ist
  let s = '';

  // Maßketten: oben quer ab Mitte der Reihe, links längs ab Mittellinie
  const ux = uniq(P.keys.map(k => k.x)), uz = uniq(P.keys.map(k => k.z));
  s += `<path class="dim" d="M${r1(X(ux[0]))} 22H${r1(X(ux[ux.length - 1]))}${ux.map(x => `M${r1(X(x))} 18v8`).join('')}"/>`;
  s += ux.map(x => `<text class="dimtx" x="${r1(X(x))}" y="13" text-anchor="middle">${Math.abs(x) < 0.005 ? '0' : m1(x)}</text>`).join('');
  s += `<path class="dim" d="M26 ${r1(Y(uz[0]))}V${r1(Y(uz[uz.length - 1]))}${uz.map(z => `M22 ${r1(Y(z))}h8`).join('')}"/>`;
  s += uz.map(z => `<text class="dimtx" x="20" y="${r1(Y(z) + 3.6)}" text-anchor="end">${m1(z)}</text>`).join('');
  // Hilfslinien von den Maßketten zu den Paletten
  s += uz.map(z => `<path class="guide" d="M30 ${r1(Y(z))}H${r1(X(Math.max(...P.keys.filter(k => Math.abs(k.z - z) < 0.01).map(k => k.x))))}"/>`).join('');
  s += ux.filter(x => Math.abs(x) > 0.005).map(x => `<path class="guide" d="M${r1(X(x))} 26V${r1(Math.min(...P.keys.filter(k => Math.abs(k.x - x) < 0.01).map(k => capY(k) - CAP)))}"/>`).join('');

  // Achse der Reihe bis zur Mittellinie, mit Bruch (die Strecke ist gekürzt gezeichnet)
  const yb = yBot + 17;
  s += `<path d="M${r1(ax)} 26V${r1(yM)}" stroke="var(--ink-3)" stroke-width=".7" stroke-dasharray="9 3 1.5 3" fill="none"/>`;
  s += `<rect x="${r1(ax - 7)}" y="${r1(yb - 5)}" width="14" height="10" fill="var(--stage)"/><path class="brk" d="M${r1(ax - 6)} ${r1(yb - 1)}l12 -5M${r1(ax - 6)} ${r1(yb + 6)}l12 -5"/>`;
  s += `<text x="${r1(ax + 12)}" y="${r1(yb + 4)}">von ${front.id} bis zur Mittellinie ${m1(front.z)} m</text>`;
  // Mittellinie mit Anstoßpunkt und Längsachse
  const mu = P.site ? P.site.mu : 0, publ = P.site ? P.site.publ : 25;
  s += `<path d="M${LM - 8} ${r1(yM)}H${W - RM + 3}" stroke="var(--ink-2)" stroke-width="1.3" stroke-dasharray="5 3.5" fill="none"/>`;
  s += `<text x="${LM - 6}" y="${r1(yM - 7)}">Mittellinie</text>`;
  if (mu) {
    s += `<path d="M${r1(X(mu))} ${r1(yM - 13)}V${r1(yM + 13)}" stroke="var(--ink-3)" stroke-width=".7" stroke-dasharray="9 3 1.5 3" fill="none"/>`;
    s += `<circle cx="${r1(X(mu))}" cy="${r1(yM)}" r="3.2" fill="var(--stage)" stroke="var(--ink)" stroke-width="1.3"/><text x="${r1(X(mu) + 8)}" y="${r1(yM - 7)}">Anstoßpunkt</text>`;
    s += `<path class="dim" d="M${r1(ax)} ${r1(yM + 11)}H${r1(X(mu))}M${r1(ax)} ${r1(yM + 7)}v8M${r1(X(mu))} ${r1(yM + 7)}v8"/><text class="dimtx" x="${r1((ax + X(mu)) / 2)}" y="${r1(yM + 24)}" text-anchor="middle">${de(mu, 1)} m</text>`;
  }
  // Publikum, ebenfalls gekürzt gezeichnet
  const pxd = X(ux[1] !== undefined ? ux[1] : 0), ybr = (yM + yP) / 2;
  s += `<path class="dim" d="M${r1(pxd)} ${r1(yM)}V${r1(yP)}M${r1(pxd - 4)} ${r1(yM)}h8M${r1(pxd - 4)} ${r1(yP)}h8"/>`;
  s += `<rect x="${r1(pxd - 7)}" y="${r1(ybr - 5)}" width="14" height="10" fill="var(--stage)"/><path class="brk" d="M${r1(pxd - 6)} ${r1(ybr - 1)}l12 -5M${r1(pxd - 6)} ${r1(ybr + 6)}l12 -5"/>`;
  s += `<text x="${r1(pxd + 12)}" y="${r1(ybr + 4)}">${de(publ, 0)} m</text>`;
  s += `<path d="M${LM - 8} ${r1(yP)}H${W - RM + 3}" stroke="var(--ink-2)" stroke-width="1.6" fill="none"/>`;
  s += `<text x="${W / 2}" y="${r1(yP + 17)}" text-anchor="middle" style="font-size:12.5px;font-weight:600;fill:var(--ink)">Publikum ab hier, Seite Vereinsheim</text>`;
  s += `<text x="${LM - 6}" y="${r1(yP + 31)}" style="fill:var(--ink-3)">links: Dorfseite</text><text x="${W - RM + 3}" y="${r1(yP + 31)}" text-anchor="end" style="fill:var(--ink-3)">rechts: Waldseite</text>`;

  // Leitungen zu den Modulen
  for (const k of P.keys) {
    if (!k.leadF) continue;
    s += `<path d="M${k.leadF.pts.map(p => `${r1(X(p[0]))} ${r1(Y(p[2]))}`).join('L')}" stroke="var(--ink-3)" stroke-width=".8" stroke-dasharray="1.5 2.5" fill="none"/>`;
  }
  for (const m of P.modules) {
    const px = X(m.pos[0]), py = Y(m.pos[2]), right = m.pos[0] > 0;
    s += `<rect x="${r1(px - 3.5)}" y="${r1(py - 3.5)}" width="7" height="7" rx="1.3" fill="var(--ink)"/><text x="${r1(px + (right ? 7 : -7))}" y="${r1(py + 4)}" text-anchor="${right ? 'start' : 'end'}">${esc(m.name)}</text>`;
  }

  // Die acht Einheiten: Bodenreihe mit Nestern, Rohrbrett, Palette und ihr Buchstabe
  for (const k of P.keys) {
    const px = X(k.x), bs = k.boards || [], rs = k.racks || [];
    let g = '', x0 = k.x - 0.6, x1 = k.x + 0.6, zf = k.z + 0.4;
    if (bs.length) {
      const gx0 = Math.min(...bs.map(b => b.x0)), gx1 = Math.max(...bs.map(b => b.x1));
      x0 = Math.min(x0, gx0); x1 = Math.max(x1, gx1); zf = Math.max(zf, ...bs.map(b => b.z1));
      g += `<path d="M${r1(X(gx0))} ${r1(Y(k.gz))}H${r1(X(gx1))}" stroke="${k.col}" stroke-width="1" fill="none"/>`;
      for (const b of bs) {
        const w = Math.max(3.4, (b.x1 - b.x0) * S), h = Math.max(3.4, (b.z1 - b.z0) * S), cx = X((b.x0 + b.x1) / 2), cy = Y((b.z0 + b.z1) / 2);
        g += `<rect x="${r1(cx - w / 2)}" y="${r1(cy - h / 2)}" width="${r1(w)}" height="${r1(h)}" rx="1" fill="${k.col}"/>`;
      }
    }
    for (const r of rs) {
      x0 = Math.min(x0, r.x0); x1 = Math.max(x1, r.x1);
      g += `<rect x="${r1(X(r.x0))}" y="${r1(Y(r.z) - 1.4)}" width="${r1((r.x1 - r.x0) * S)}" height="2.8" rx="1" fill="var(--ink-2)"/>`;
    }
    g += `<rect x="${r1(X(k.x - 0.6))}" y="${r1(Y(k.z - 0.4))}" width="${r1(1.2 * S)}" height="${r1(0.8 * S)}" rx="1.5" fill="${k.col}" fill-opacity=".3" stroke="${k.col}" stroke-width="1.2"/>`;
    const cy = capY(k);
    g += `<rect x="${r1(px - CAP)}" y="${r1(cy - CAP)}" width="${CAP * 2}" height="${CAP * 2}" rx="4.5" fill="${k.col}"/><text class="keytx" x="${r1(px)}" y="${r1(cy + 0.5)}" style="fill:${k.ink};font-size:13.5px">${k.id}</text>`;
    const hx = X(x0) - 3, hy = cy - CAP - 2;
    s += `<a href="#/plan/${k.id}" class="st" aria-label="${esc(k.title)}, ${esc(k.side)}"><rect x="${r1(hx)}" y="${r1(hy)}" width="${r1(X(x1) + 3 - hx)}" height="${r1(Y(zf) + 3 - hy)}" fill="transparent"/>${g}</a>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Der Platz von oben: acht Paletten in einer Reihe, davor Rohrbretter und Bodenreihen, vier Module, unten das Publikum">${s}</svg>`;
}

/** Wer drückt welchen Knopf und wann. Drückt der andere Sender im selben Moment, steht er dabei. */
function pressTxt(k) {
  const mates = P.keys.filter(o => o.id !== k.id && Math.abs(o.press - k.press) < 0.01).map(o => esc(o.who || 'Sender ' + o.sender));
  return `${esc(k.who)} drückt Knopf ${k.kn}, ${t0Txt(k.press0)}${mates.length ? ', zusammen mit ' + mates.join(' und ') : ''}`;
}

function unitRow(k, v) {
  const [d, n] = progress(k.id), all = n > 0 && d === n;
  const nv = k.vi.length;
  return html`<a class="row unit${all ? ' done' : ''}" href="#/plan/${k.id}">
    <span class="key" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>
    <span class="row-main"><span class="row-title">${k.title} <small>${esc(k.side)}</small></span>
      <span class="row-meta">${pressTxt(k)}</span>
      <span class="row-meta unit-fz">${plural(k.items.length, 'Teil', 'Teile')}<span class="fz vi"><span>${nv ? plural(nv, 'Stück', 'Stücke') + ', ' + cmT(v.perKey[k.id] || 0) : 'kein Visco'}</span></span><span class="fz tm"><span>${de(k.tm, 1)} m</span></span></span></span>
    <span class="row-end">${all ? icon('check') : `<span>${d}/${n}</span>`}${icon('next')}</span></a>`;
}

function measureTable() {
  const row = (a, b, c, d) => `<div>${a}</div><div>${b}</div><div>${c}${d ? `<small>${d}</small>` : ''}</div>`;
  const keyCell = k => `<span class="key sm" style="--k:${k.col};--ki:${k.ink}">${k.id}</span>`;
  return `<div class="mtab" role="table" aria-label="Maße zum Einmessen">
    <div class="mh">Palette</div><div class="mh">quer</div><div class="mh">hinter der Mittellinie</div>
    ${leftToRight().map(k => row(keyCell(k), Math.abs(k.x) < 0.005 ? 'Mitte der Reihe' : xTxt(k.x), m1(k.z) + ' m', [esc(k.side), k.f2only ? 'nur F2' : ''].filter(Boolean).join(' · '))).join('')}
    ${P.modules.map(m => row(`<span class="modsq">${esc(m.name)}</span>`, xTxt(m.pos[0]), m1(m.pos[2]) + ' m', 'Modul ' + esc(m.name) + ' für die Paletten ' + m.chs.slice().sort().join(' und '))).join('')}
  </div>`;
}

export function mount({ view, setTop }) {
  setTop({
    title: 'Aufbauplan', big: true, sub: `${esc(P.show.name)}${P.show.fassung ? ' · ' + esc(P.show.fassung) : ''} · ${P.keys.length} Paletten`,
    right: `<button class="iconbtn" id="open-settings" aria-label="Einstellungen">${icon('gear')}</button>`,
  });
  document.getElementById('open-settings').addEventListener('click', openSettings);
  const vl = P.show.vorlauf, f2 = P.keys.filter(k => k.f2only).map(k => k.id);
  const paint = () => {
    const [d, n] = progressAll(), v = viscoTotals(), byPress = store.get('planorder', 'lr') === 'press';
    const keys = byPress ? P.order.map(id => P.KEY[id]) : leftToRight();
    view.innerHTML = html`
    <div class="map">${mapSvg()}</div>
    <p class="small muted" style="margin-top:8px">Zahlen oben: Meter links und rechts von der Mitte der Reihe. Zahlen links: Meter hinter der Mittellinie. Farbige Fläche = Palette, grauer Strich davor = Rohrbrett, farbige Punkte = Bodennester, schwarzes Quadrat = Modul (${P.modules.map(m => esc(m.name)).join(', ')}). Eine Palette antippen öffnet ihren Bauplan.</p>
    <div class="progress"><span>${d} von ${n} Schritten erledigt</span><div class="bar"><i style="width:${n ? Math.round(d / n * 100) : 0}%"></i></div></div>
    ${rateIsMeasured() ? '' : `<a class="note visco" href="#/material/rechner" style="display:block;text-decoration:none;margin-top:18px"><b>Vor dem ersten Schnitt: Visco testen.</b> Alle Längen rechnen noch mit dem Planwert von ${de(P.show.vs, 1)} s je cm. Zum Visco-Rechner.</a>`}

    <h2 class="h2">Von Palette zu Palette <small>jede mit Rohrbrett und Bodenreihe</small></h2>
    <div class="choice" id="planorder"><button type="button" data-v="lr" aria-pressed="${!byPress}">Von links nach rechts</button><button type="button" data-v="press" aria-pressed="${byPress}">In Drück-Reihenfolge</button></div>
    <div class="list" style="margin-top:10px">${keys.map(k => unitRow(k, v))}</div>
    <p class="small muted" style="margin-top:8px">Rot = Visco (Stücke und Länge zum Schneiden), Ocker = Tapematch. Jede Palette hat ihren eigenen Bauplan mit Bild, Schritten und Schnurkette.</p>

    <h2 class="h2">Einmessen <small>mit dem Bandmaß</small></h2>
    <p class="small muted">Quer wird von der Mitte der Reihe gemessen, längs von der Mittellinie des Platzes. ${P.site && P.site.mu ? `Die Mitte der Reihe liegt ${de(P.site.mu, 1)} m links neben der Längsachse des Platzes (Tor zu Tor), also ${de(P.site.mu, 1)} m links vom Anstoßpunkt.` : ''} Links und rechts gelten immer vom Publikum aus gesehen.</p>
    ${measureTable()}
    <p class="small muted" style="margin-top:8px">Gemessen wird bis zur Mitte der Palette. Die lange Seite der Palette (1,20 m) liegt parallel zur Mittellinie. Das Rohrbrett liegt 0,9 m, die Bodenreihe 1,4 m vor der Palettenmitte, also zum Publikum hin.${f2.length ? ` Auf ${f2.join(' und ')} steht nur F2.` : ''} Das Publikum steht auf der Hälfte des Vereinsheims, mindestens ${de(P.site ? P.site.publ : 25, 0)} m von der Mittellinie weg.</p>

    <h2 class="h2">So ist der Plan gerechnet</h2>
    <div class="article"><ul class="dot">
      <li><b>Visco:</b> ${de(P.show.vs, 1)} s je Zentimeter (Planwert). Jedes Stück wird so geschnitten: Brennstrecke plus 4 cm zum Anlegen. Die Schnittlänge steht an jedem Stück.</li>
      <li><b>Tapematch:</b> verteilt das Feuer ohne eigenes Verzögerungsstück, ist aber nicht in null Zeit durch. Der Plan rechnet mit ${de(P.show.tm_s, 1)} s je Meter (Planwert vom 23.12.).</li>
      <li><b>Vom Knopfdruck bis zum ersten Schuss:</b> ${de(vl, 1)} s, bei allen ${P.keys.length} Paletten gleich. Das sind ${de(P.show.vorlauf_anz, 1)} s für das Anzündstück unter dem Talon (1 cm Visco zwischen Talon und Strang), ${de(P.show.vorlauf_tm, 1)} s Laufzeit im Tapematch (im Mittel ${de(P.show.tm_weg, 1)} m vom Zünder bis zur Mitte der Teile, die den Akzent machen) und ${de(P.show.vorlauf_einheit, 1)} s für die eigene Zündschnur der Teile (${P.show.einheit_cm} cm bis zum Effekt, nachgemessen am 30.12.). Die Drückzeiten in der Show sind schon um diese ${de(vl, 1)} s vorgezogen.</li>
      <li><b>Einheitlich:</b> Jede Verzögerung hat ihr eigenes Stück Visco, auch die kurzen. Was ohne Visco direkt am Tapematch hängt, kommt mit dem ersten Schuss: am Anfang eines Strangs ein paar Zehntel früher, am Ende ein paar Zehntel später, weil das Tapematch seine Laufzeit hat.</li>
      <li><b>Genau sitzen nur die ${P.keys.length} Momente, in denen gedrückt wird.</b> Alles, was an Visco hängt, ist Antwort oder Teppich und darf etwas früher oder später kommen.</li>
      <li><b>Am 30.12.:</b> 30 cm Probestück von der echten Rolle abbrennen und stoppen (Planwert 27 s). Den Wert im <a href="#/material/rechner">Visco-Rechner</a> eintragen, dann rechnet die App alle Längen neu.</li>
      <li>Stoppt ihr beim Test eine andere Zeit vom Knopfdruck bis zum ersten Schuss, wird nur diese eine Zahl im Plan geändert. Die Visco-Längen bleiben.</li>
    </ul></div>

    <h2 class="h2">Der ganze Tag</h2>
    <div class="list">
      <a class="row" href="#/wissen/ablauf"><span class="row-main"><span class="row-title">Reihenfolge am Aufbautag</span><span class="row-meta" style="display:block">Zu Hause, auf dem Platz, kurz vor 0 Uhr</span></span><span class="row-end">${icon('next')}</span></a>
      <a class="row" href="#/material"><span class="row-main"><span class="row-title">Material und Zuschnitt</span><span class="row-meta" style="display:block">Was ihr insgesamt braucht und jede Schnittlänge</span></span><span class="row-end">${icon('next')}</span></a>
      ${P.show.film ? `<a class="row" href="${esc(P.show.film)}" target="_blank" rel="noopener"><span class="row-main"><span class="row-title">Film der Show</span><span class="row-meta" style="display:block">Die ganze Show aus dem Simulator, auf YouTube</span></span><span class="row-end">${icon('play')}</span></a>` : ''}
    </div>`;
  };
  paint();
  const onClick = e => {
    const b = e.target.closest('#planorder button'); if (!b) return;
    store.set('planorder', b.dataset.v);
    const y = view.scrollTop; paint(); view.scrollTop = y;
  };
  view.addEventListener('click', onClick);
  return () => view.removeEventListener('click', onClick);
}
