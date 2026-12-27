// Rein lesender Vergleich. Keine Rückschreibung in Plan, Fortschritt oder Materialrechner.
import { html, esc } from '../lib.js';
import { icon } from '../icons.js';
import { inventory } from '../bestand.js';

const sum = (rows, field) => rows.reduce((n, item) => n + item[field], 0);
const before = sum(inventory, 1), after = sum(inventory, 2);
const plus = inventory.reduce((n, [, a, b]) => n + Math.max(0, b - a), 0), minus = plus - (after - before);
const norm = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');

export function inventoryLink(from) {
  return html`<a class="stock-link" href="#/material/bestand${from === 'plan' ? '/plan' : ''}">
    <span class="row-main"><span class="row-title">Bestand V2 <span class="pill hot">${plus} neu</span></span>
    <span class="row-meta">Godny, Sharp und stärkeres Finale · ${after} Einträge</span></span>
    <span class="row-end">${icon('next')}</span>
  </a>`;
}

export function mountInventory({ view, setTop, from }) {
  setTop({ title: 'Bestand V2', sub: 'Vergleich vom 27.12.2026', back: from === 'plan' ? '#/plan' : '#/material' });
  view.innerHTML = html`<section class="stock">
    <dl class="stock-counts">
      <div><dt>Bisher</dt><dd>${before}</dd></div>
      <div><dt>Neu / raus</dt><dd>+${plus} / −${minus}</dd></div>
      <div><dt>Jetzt</dt><dd>${after}</dd></div>
    </dl>
    <p class="note">Auf Palette C stehen zwei Godny statt des Wzór, auf Palette G kommt Sharp dazu. Im Finale stehen auf Palette D der Wzór und ein zweites Funken-Finale statt Solar Flares und Big Bang, auf Palette E ein Brokat-Pastell statt Albert Flash. <b>Beide Wzór zünden früher als in FWsim: sie brennen gut 65 s, das FWsim-Modell nur 45 s.</b></p>
    <div class="stock-find">
      <input type="search" aria-label="Artikel suchen" placeholder="Artikel suchen" autocomplete="off" spellcheck="false">
      <button type="button" class="iconbtn" aria-label="Suche löschen" hidden>${icon('close')}</button>
    </div>
    <div class="stock-output" aria-live="polite" aria-atomic="true"></div>
    <div class="stock-result"></div>
    <p class="stock-help small muted">Gezählt werden Planeinträge. Ein Fächer kann mehrere Einzelartikel enthalten. Die Varianten von Albert Neon Zwerg und Lesli Big Color Orc sind hier einzeln aufgeführt.</p>
  </section>`;
  const field = view.querySelector('input'), clear = view.querySelector('button');
  const result = view.querySelector('.stock-result'), status = view.querySelector('.stock-output');
  const group = (rows, added) => !rows.length ? '' : html`
    <h2 class="h2">${added ? 'Geändert' : 'Unverändert'} <small>${sum(rows, 2)} ${sum(rows, 2) === 1 ? 'Eintrag' : 'Einträge'}</small></h2>
    <ul class="list">${rows.map(([name, old, count]) => html`
      <li><div><span class="row-title">${esc(name)}</span>
        ${added ? `<span class="row-meta">bisher ${old}×</span>` : ''}</div>
        <span class="stock-qty" aria-label="${count} ${count === 1 ? 'Eintrag' : 'Einträge'}">${count}×</span>
      </li>`)}
    </ul>`;
  function show() {
    const terms = field.value.trim().split(/\s+/).map(norm).filter(Boolean);
    const rows = inventory.filter(([name]) => terms.every(t => norm(name).includes(t)));
    clear.hidden = !field.value;
    status.textContent = !rows.length ? 'Kein Treffer. Prüfe den Namen oder lösche die Suche.' :
      terms.length ? `${rows.length} von ${inventory.length} Bezeichnungen` : '';
    result.innerHTML = group(rows.filter(([,a,b]) => a !== b), true) + group(rows.filter(([,a,b]) => a === b), false);
  }
  field.addEventListener('input', show);
  clear.addEventListener('click', () => { field.value = ''; show(); field.focus(); });
  show();
}
