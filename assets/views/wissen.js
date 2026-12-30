// Wissen: Handgriffe und Regeln, kurz erklärt. Jedes Thema ist eine eigene Seite.
import { P, viBurn, rate, tiltTxt, orderTable, jointPairs, jointKnopfTxt, wieAlle, ANZ_CM, ANZ_IN, ANZ_FREI, anzLage, anzZeit, anzNote, anzFig, einheitNote } from '../data.js';
import { html, esc, de, done, plural } from '../lib.js';
import { icon } from '../icons.js';

const key = id => `<span class="key sm" style="--k:${P.KEY[id].col};--ki:${P.KEY[id].ink}">${id}</span>`;      // Palette: eckig, in ihrer Farbe
const knopf = kn => `<span class="key sm knopf">${kn}</span>`;                                               // Knopf auf dem Sender: rund
const fz = (cls, t) => `<span class="fz ${cls}">${t}</span>`;
/** „A, B und C“ */
const andList = a => (a.length > 1 ? a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1] : a.join(''));
/** Je Sender: wer ihn hält, seine Paletten in der Reihenfolge der Knöpfe A bis D und als Spanne („E bis H“). */
const senderRows = () => [...new Set(P.keys.map(k => k.sender))].sort().map(s => {
  const keys = P.keys.filter(k => k.sender === s).sort((a, b) => a.knopf - b.knopf), ids = keys.map(k => k.id).sort();
  const run = ids.every((id, i) => !i || id.charCodeAt(0) === ids[i - 1].charCodeAt(0) + 1);
  return { sender: s, who: keys[0].who || 'Sender ' + s, keys, span: ids.length > 2 && run ? ids[0] + ' bis ' + ids[ids.length - 1] : andList(ids) };
});
const ids = () => P.keys.map(k => k.id).sort();

/* ---------- Zeichnungen ---------- */
const dim = (x0, x1, y, t, up) => `<path class="d" d="M${x0} ${y - 4}v8M${x1} ${y - 4}v8M${x0} ${y}H${x1}"/><text x="${(x0 + x1) / 2}" y="${up ? y - 6 : y + 14}" text-anchor="middle">${t}</text>`;
const FIG = {
  verbinden: `<svg viewBox="0 0 340 146" role="img" aria-label="Visco liegt an beiden Enden 2 cm tief im Tapematch">
    <style>.d{stroke:var(--ink-3);stroke-width:.8;fill:none}.o{stroke:var(--ink);stroke-width:1;fill:none}</style>
    ${dim(98, 242, 26, 'Schnittlänge = Brennstrecke + 4 cm', true)}
    <text x="6" y="58">Tapematch vom Verteiler</text><text x="334" y="58" text-anchor="end">Sammler zu den Teilen</text>
    <rect x="6" y="72" width="112" height="22" rx="2" fill="var(--tm)" opacity=".9"/><rect x="222" y="72" width="112" height="22" rx="2" fill="var(--tm)" opacity=".9"/>
    <path d="M12 83h100M228 83h100" stroke="#1a1a1a" stroke-width="3" stroke-dasharray="1 3" opacity=".5"/>
    <path d="M98 83H242" stroke="var(--visco)" stroke-width="7" stroke-linecap="round"/>
    <rect class="o" x="90" y="66" width="34" height="34" rx="3" stroke-dasharray="3 2.5"/><rect class="o" x="216" y="66" width="34" height="34" rx="3" stroke-dasharray="3 2.5"/>
    ${dim(98, 118, 120, '2 cm')}${dim(118, 222, 120, 'Brennstrecke')}${dim(222, 242, 120, '2 cm')}
  </svg>`,
  sperre: `<svg viewBox="0 0 340 112" role="img" aria-label="Bei sehr kurzen Stücken trennt Alufolie die beiden Tapematch-Enden">
    <style>.d{stroke:var(--ink-3);stroke-width:.8;fill:none}</style>
    <rect x="6" y="44" width="146" height="22" rx="2" fill="var(--tm)" opacity=".9"/><rect x="188" y="44" width="146" height="22" rx="2" fill="var(--tm)" opacity=".9"/>
    <path d="M134 55H206" stroke="var(--visco)" stroke-width="7" stroke-linecap="round"/>
    <path d="M170 22V88" stroke="var(--ink)" stroke-width="2.2"/><path d="M163 26l14 6M163 40l14 6M163 68l14 6M163 82l14 6" stroke="var(--ink)" stroke-width=".8"/>
    <rect x="146" y="40" width="8" height="30" rx="2" fill="var(--ink-2)"/><rect x="186" y="40" width="8" height="30" rx="2" fill="var(--ink-2)"/>
    <text x="170" y="14" text-anchor="middle">Alufolie als Sperre</text><text x="150" y="104" text-anchor="middle">Enden mit Klebeband zu</text><path class="d" d="M150 92V72M190 92V72"/>
  </svg>`,
  faecher: `<svg viewBox="0 0 340 196" role="img" aria-label="Fünf Rohre auf einem Brettchen, die äußeren etwa 15 Grad nach außen geneigt">
    <style>.d{stroke:var(--ink-3);stroke-width:.8;fill:none}.t{fill:var(--raise);stroke:var(--ink);stroke-width:1.3}</style>
    ${[-16, -8, 0, 8, 16].map((a, i) => `<g transform="translate(${102 + i * 34} 150) rotate(${a})"><rect class="t" x="-10" y="-112" width="20" height="112" rx="2"/><path d="M-10 -112h20" stroke="var(--ink)" stroke-width="3"/></g>`).join('')}
    <rect x="62" y="150" width="216" height="13" rx="2" fill="var(--tm)" fill-opacity=".3" stroke="var(--ink)" stroke-width="1.2"/>
    <path d="M86 141H254" stroke="var(--tm)" stroke-width="7" stroke-linecap="round"/>
    <text x="66" y="26" text-anchor="middle">15°</text><text x="118" y="22" text-anchor="middle">8°</text><text x="170" y="22" text-anchor="middle">senkrecht</text><text x="222" y="22" text-anchor="middle">8°</text><text x="274" y="26" text-anchor="middle">15°</text>
    ${dim(62, 278, 178, 'Brettchen 20 cm')}
    <text x="290" y="145">Querband</text><path class="d" d="M286 141H258"/>
  </svg>`,
  tform: `<svg viewBox="0 0 340 208" role="img" aria-label="T-Form: ein Brett liegt flach, darauf steht hochkant das Stützbrett mit Winkel. Jedes Rohr hängt mit zwei Kabelbindern in zwei Lochpaaren">
    <style>.d{stroke:var(--ink-3);stroke-width:.8;fill:none}.w{fill:var(--tm);fill-opacity:.3;stroke:var(--ink);stroke-width:1.2}.t{fill:var(--raise);stroke:var(--ink);stroke-width:1.3}.b{stroke:var(--ink);stroke-width:4;stroke-linecap:round;fill:none}.h{fill:var(--stage);stroke:var(--ink);stroke-width:1.1}</style>
    <text x="83" y="13" text-anchor="middle">von der Seite</text><text x="257" y="13" text-anchor="middle">von vorn</text>
    <path d="M8 176H160M176 176H336" stroke="var(--ink-3)" stroke-width="1"/>
    <rect class="w" x="38" y="166" width="90" height="10"/><rect class="w" x="98" y="76" width="10" height="90"/>
    <path d="M110 147V164H127" stroke="var(--ink)" stroke-width="3" fill="none" stroke-linejoin="round"/>
    <rect class="t" x="72" y="41" width="25" height="125" rx="2"/><path d="M72 41h25" stroke="var(--ink)" stroke-width="3.5"/>
    <path class="b" d="M70 92H112M70 150H112"/>
    <text x="4" y="96">Binder oben</text><text x="4" y="154">Binder unten</text><path class="d" d="M60 92h6M63 150h3"/>
    <text x="84" y="32" text-anchor="middle">Öffnung frei</text>
    <text x="116" y="72">Stützbrett</text><text x="132" y="159">Winkel</text>
    ${dim(38, 128, 188, 'Brett ab 14 cm tief')}
    <rect class="w" x="182" y="166" width="150" height="10"/><rect class="w" x="188" y="76" width="138" height="90"/>
    ${[215, 257, 299].map(c => `<rect class="t" x="${c - 12.5}" y="41" width="25" height="125" rx="2"/><path d="M${c - 12.5} 41h25" stroke="var(--ink)" stroke-width="3.5"/><path class="b" d="M${c - 17} 92h34M${c - 17} 150h34"/>${[92, 150].map(y => `<circle class="h" cx="${c - 17}" cy="${y}" r="3"/><circle class="h" cx="${c + 17}" cy="${y}" r="3"/>`).join('')}`).join('')}
    <text x="257" y="196" text-anchor="middle">je Rohr 2 Lochpaare und 2 Kabelbinder</text>
  </svg>`,
  rohrbrett: `<svg viewBox="0 0 340 184" role="img" aria-label="Rohr steht auf dem Brett und ist zweimal am Stützbrett festgebunden">
    <style>.d{stroke:var(--ink-3);stroke-width:.8;fill:none}.w{fill:var(--tm);fill-opacity:.3;stroke:var(--ink);stroke-width:1.2}</style>
    <path d="M10 150H330" stroke="var(--ink-3)" stroke-width="1"/>
    <rect class="w" x="96" y="138" width="130" height="12"/><rect class="w" x="196" y="52" width="14" height="86"/>
    <rect x="146" y="30" width="48" height="108" rx="3" fill="var(--raise)" stroke="var(--ink)" stroke-width="1.3"/><path d="M146 30h48" stroke="var(--ink)" stroke-width="3.5"/>
    <path d="M143 66h70M143 116h70" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
    <path d="M194 132c26 0 40 6 60 12s40 2 70 2" stroke="var(--ink-2)" stroke-width="2" fill="none" stroke-dasharray="1 4" stroke-linecap="round"/>
    <path d="M250 140H330" stroke="var(--tm)" stroke-width="6" stroke-linecap="round"/>
    <text x="64" y="62" text-anchor="middle">Band oben</text><text x="64" y="120" text-anchor="middle">Band unten</text><path class="d" d="M96 62h44M98 116h42"/>
    <text x="238" y="48">Stützbrett</text><path class="d" d="M234 52h-22"/>
    <text x="290" y="128" text-anchor="middle">Strang zur Palette</text>
    ${dim(96, 226, 162, 'Brett 14 cm tief')}
    <text x="24" y="146">Publikum</text>
  </svg>`,
};
const fig = (name, cap) => `<figure class="fig">${FIG[name]}<figcaption>${cap}</figcaption></figure>`;

/* ---------- Ablauf am Aufbautag ---------- */
const DAY = [
  ['Zu Hause', 'ein paar Tage vorher', [
    ['Visco prüfen und zuschneiden', 'Ein Probestück abbrennen und im Visco-Rechner eintragen. Dann alle Stücke nach der Zuschnittliste schneiden und beschriften.', '#/material/rechner', 'Zum Visco-Rechner'],
    ['Fächer bauen', 'Einzelschüsse und Römische Lichter auf ihre Brettchen setzen, Zündschnüre nach einer Seite.', '#/wissen/faecher', 'So geht ein Fächer'],
    ['Bodennester vorbauen', 'Je Nest ein Brett mit allen Teilen, die an derselben Stelle stehen, samt Visco-Kette. Jedes Brett mit Palette und Nummer beschriften.', '#/wissen/reihen', 'Bodenreihen und Nester'],
    ['Rohrbretter und Keile zuschneiden', 'Acht Rohrbretter als T-Form mit Stützbrett, die Lochpaare für die Rohre gleich mitbohren. Dazu die Holzkeile für die gekippten Batterien. Längen und Winkel stehen im Material.', '#/material', 'Zur Liste'],
    ['Zündanlage testen', 'Draußen mit einem Talon: Zündet er sicher, welcher Knopf schaltet welchen Ausgang, reicht der Funk?', '#/wissen/anlage', 'Was zu prüfen ist'],
    ['Alles packen', 'Material nach der Packliste: Schnüre, Bretter, Folie, Klebeband, Werkzeug, Wasser.', '#/material', 'Zur Packliste'],
  ]],
  ['Vor Ort', 'bei Tageslicht', [
    ['Reihe einmessen', 'Erst prüfen: vom rechten Flügel E bis zum ersten Busch am Waldrand mindestens 50 m, sonst die ganze Reihe zur Dorfseite schieben. Dann von der Mittellinie aus die Mitte der Reihe und die acht Plätze markieren.', '#/plan', 'Maße unter der Platzkarte'],
    ['Paletten hinlegen, Batterien stellen', 'Lange Seite parallel zur Mittellinie. Kartons nach Plan stellen und gegen Umkippen sichern, gekippte auf ihren Keil.', '#/wissen/batterien', 'Batterien sichern und kippen'],
    ['Rohrbretter bestücken', 'Mitte 90 cm vor der Palettenmitte. Rohre und Fächer in der Reihenfolge der Liste, alles festbinden.', '#/wissen/rohre', 'Rohre befestigen'],
    ['Bodennester stellen', 'Die Bodenlinie liegt 1,40 m vor der Palettenmitte. Nester an ihre Plätze stellen und mit dem Querstrang verbinden. Alles steht auf Brett oder Blech.', '#/wissen/reihen', 'Bodenreihen und Nester'],
    ['Visco und Tapematch verbinden', 'Palette für Palette nach den Bauschritten. Etiketten mit dem Bild vergleichen.', '#/wissen/verbinden', 'So hält die Verbindung'],
    ['Module und Leitungen legen', 'Module auf kleine Bretter stellen, Anlage aus. Leitungen von den Verteilern zu den Modulen legen, noch nichts einstecken.', '#/wissen/anlage', 'Wo die Module stehen'],
    ['Abdecken', 'Alufolie über alle Stränge, Sammler, Visco-Stücke und Zündschnüre. Rohröffnungen und Fontänen bleiben frei. In der Bodenreihe alles, was später drankommt, bis auf die Öffnung abdecken.', '#/wissen/wetter', 'Abdecken und Wetter'],
  ]],
  ['Zum Schluss', 'wenn alles steht', [
    ['Talons setzen', 'Anlage aus, Sender weg vom Feld. Anzündstücke unter die Stränge kleben, Talons aufklemmen, zuletzt die Leitungen in die Module stecken. Danach geht niemand mehr ins Feld.', '#/wissen/sicherheit', 'Sicherheit am Platz'],
    ['Kurz vor 0 Uhr', 'Module einschalten, Ohrhörer rein, Musik bereit. Den Rest zählt die App herunter.', '#/show', 'Zum Countdown'],
  ]],
];
const dayIds = () => DAY.flatMap((g, gi) => g[2].map((s, i) => `day2:${gi}.${i}`));    // „day2“: neue Liste, alte Haken zählen nicht mehr

/* ---------- Themen ---------- */
const TOPICS = [
  ['ablauf', 'Ablauf am Aufbautag', () => `${done.count(dayIds())} von ${dayIds().length} erledigt`],
  ['legende', 'Plan lesen', () => 'Farben, Etiketten und Begriffe'],
  ['verbinden', 'Visco und Tapematch verbinden', () => 'Überlappung, Klebestelle, Talon, kurze Stücke'],
  ['faecher', 'Fächer bauen', () => `${P.mat.fans + P.mat.rfans} Fächer auf Brettchen`],
  ['rohre', 'Bujny und Rohre befestigen', () => `${P.mat.bujny} Rohre auf ${P.keys.reduce((s, k) => s + (k.racks || []).length, 0)} Rohrbrettern`],
  ['batterien', 'Batterien sichern und kippen', () => 'Stand, Richtung, Keil, Zündschnur'],
  ['reihen', 'Bodenreihen und Nester', () => `${P.mat.nests} Nester, zu Hause vorgebaut`],
  ['wetter', 'Abdecken und Wetter', () => 'Alufolie, Funkenflug, Nässe, Wind'],
  ['anlage', 'Zündanlage testen', () => 'Belegung, Reihenfolge der Knöpfe'],
  ['sicherheit', 'Sicherheit am Platz', () => 'Regeln, die für alle gelten'],
];

const ART = {
  legende: () => html`
    <p class="lede">Der Plan nutzt überall dieselben Farben und Wörter. Wer diese Seite kennt, kann jede Palette lesen.</p>
    <h2>Richtungen</h2>
    <p><b>Links und rechts gelten immer vom Publikum aus.</b> Vorn heißt zum Publikum hin, hinten heißt vom Publikum weg.</p>
    <p>Quer wird von der Mitte der Reihe gemessen, das ist die Linie durch die Paletten D und H. Sie liegt ${de(P.site.mu, 1)} m links neben der Längsachse des Platzes (Tor zu Tor). Längs wird von der Mittellinie des Platzes gemessen. Die Reihe steht auf der Hälfte, die vom Publikum weg liegt.</p>
    <h2>Paletten und Knöpfe</h2>
    <p>Jede Palette hat einen Buchstaben von ${P.keys.map(k => k.id).sort()[0]} bis ${P.keys.map(k => k.id).sort().pop()} und eine Farbe. Zu jeder gehört eine Einheit: die Palette, 90 cm davor ein Rohrbrett und 1,40 m davor die Bodenreihe mit ihren Nestern. Jede Einheit hat ihren eigenen Zünder.</p>
    <p><b>Gedrückt wird nur ${andList([...new Set(P.keys.map(k => k.kn))].sort())}:</b> Mehr steht auf den Sendern nicht. ${senderRows().map(r => `${esc(r.who)} zündet mit Sender ${r.sender} die Paletten ${r.span}`).join(', ')}. ${senderRows().filter(r => r.keys.some(k => k.kn !== k.id)).map(r => `Bei ${esc(r.who)} heißt das: ${r.keys.map(k => `Knopf ${k.kn} zündet ${k.id}`).join(', ')}.`).join(' ')}</p>
    <div class="list">${P.order.map(id => { const k = P.KEY[id]; return `<a class="row" href="#/plan/${id}">${key(id).replace('key sm', 'key')}<span class="row-main"><span class="row-title">${k.title}</span><span class="row-meta">${k.side}</span></span><span class="row-end">${esc(k.who)} ${knopf(k.kn)}</span></a>`; })}</div>
    <p class="small muted" style="margin-top:8px">Die Liste steht in der Reihenfolge, in der gedrückt wird. Eckig und farbig ist die Palette, rund der Knopf auf dem Sender. Die Paletten ${jointPairs().map(p => p.join(' und ')).join(' sowie ')} zünden im selben Moment: ${jointKnopfTxt()} drückt ihr beide zugleich, jeder auf seinem Sender. Die Ansage nennt die Knöpfe so: ${esc(wieAlle())}. Auf den Flügeln A und E steht nur F2.</p>
    <h2>Schnüre</h2>
    <div class="defs">
      <div>${fz('vi', 'Visco')}<p>Im Plan immer rot gezeichnet, die Schnur selbst ist grün. Sie brennt langsam und gleichmäßig: ${de(rate(), 2)} s je Zentimeter. Jedes Stück ist eine Pause im Ablauf.</p></div>
      <div>${fz('tm', 'Tapematch')}<p>Flaches Band, brennt in einem Wimpernschlag durch. Es verteilt das Feuer ohne Verzögerung.</p></div>
      <div>${fz('ta', 'Talon')}<p>Der elektrische Anzünder der Zündanlage. Einer je Palette, er sitzt am Verteiler und klemmt auf einem Anzündstück aus ${ANZ_CM} cm Visco, ${ANZ_FREI} cm vor dem Strang. <a href="#/wissen/verbinden">So sitzt er</a></p></div>
    </div>
    <h2>Etiketten</h2>
    <p>Jedes Visco-Stück trägt ein Etikett auf Kreppband, das im Plan genauso heißt.</p>
    <dl class="gloss">
      <dt>D·P·3</dt><dd>Palette D, auf der Palette selbst, drittes Visco der Kette</dd>
      <dt>D·R·2</dt><dd>Palette D, Rohrbrett, zweites Visco</dd>
      <dt>B·N3·2</dt><dd>Palette B, Nest 3, zweites Visco</dd>
      <dt>G·N·4</dt><dd>Palette G, Bodenreihe mit einer Kette für alle Nester, viertes Visco</dd>
    </dl>
    <h2>Knöpfe über dem Bild</h2>
    <p><b>Schritt</b> hebt hervor, was gerade dran ist, alles andere wird durchsichtig. <b>Alles</b> zeigt die ganze Palette mit Rohrbrett und Bodenreihe. Tapematch, Visco, Zünder, Batterien und Paletten zeigen nur das, was angetippt ist, auch mehreres zusammen.</p>
    <h2>Begriffe</h2>
    <dl class="gloss">
      <dt>Einheit</dt><dd>Alles, was ein Knopf zündet: Palette, Rohrbrett und Bodenreihe</dd>
      <dt>Verteiler</dt><dd>Die Ecke der Palette, an der der Talon sitzt und alle Stränge starten</dd>
      <dt>Strang</dt><dd>Ein langes Tapematch, das vom Verteiler an den Teilen entlangläuft</dd>
      <dt>Querstrang</dt><dd>Der Strang an der Bodenlinie, an dem die Nester hängen</dd>
      <dt>Kette</dt><dd>Visco und Tapematch im Wechsel: Jedes Visco verzögert alles, was danach kommt</dd>
      <dt>Sammler</dt><dd>Kurzes Tapematch hinter einem Visco, das mehrere Teile gleichzeitig zündet</dd>
      <dt>Querband</dt><dd>Kurzes Tapematch quer über die Zündschnüre eines Fächers</dd>
      <dt>Anzündstück</dt><dd>${ANZ_CM} cm Visco, darauf klemmt der Talon: ${anzLage()}. Der freie Zentimeter ${anzZeit()}</dd>
      <dt>Rohrbrett</dt><dd>Brett 90 cm vor der Palettenmitte, nur für Rohre und Fächer</dd>
      <dt>Bodenreihe</dt><dd>Die Linie 1,40 m vor der Palettenmitte, an der die Nester stehen</dd>
      <dt>Nest</dt><dd>Ein Brett mit allen Bodenteilen, die an derselben Stelle stehen</dd>
      <dt>Keil</dt><dd>Holzkeil unter einer Batterie, die schräg zur Seite schießt</dd>
      <dt>Bujny</dt><dd>Einzelschuss im Rohr: ein Schuss, ein Effekt</dd>
      <dt>Modul</dt><dd>Der Empfänger der Zündanlage im Feld, mit zwei Ausgängen für die Talons. Die vier heißen ${andList(P.modules.map(m => esc(m.name)))}: Die Ziffer ist der Sender, a schaltet die Knöpfe A und B, b die Knöpfe C und D</dd>
    </dl>`,

  verbinden: () => {
    const short = P.fuses.filter(f => f.kind === 'vi' && viBurn(f) <= 3).length;
    return html`
    <p class="lede">Jede Pause im Ablauf ist ein Stück Visco zwischen zwei Tapematch. Die Klebestelle entscheidet, ob das Feuer weiterläuft.</p>
    ${fig('verbinden', 'Das Visco liegt an beiden Enden 2 cm im Tapematch. Nur die Strecke dazwischen zählt als Brennzeit. Gestrichelt: die Stellen, die mit Klebeband umwickelt werden.')}
    <ol class="do">
      <li>Visco nach der Zuschnittliste schneiden und mit Kreppband beschriften. Schnittlänge ist Brennstrecke plus 4 cm.</li>
      <li>Das Tapematch am Ende 2 bis 3 cm öffnen, bis der schwarze Kern frei liegt.</li>
      <li>Das Visco 2 cm tief auf den Kern legen. Es muss ihn berühren.</li>
      <li>Band schließen und mit Klebeband fest umwickeln, zwei bis drei Lagen.</li>
      <li>Am anderen Ende genauso in den Sammler.</li>
      <li>Leicht daran ziehen. Nichts darf rutschen.</li>
    </ol>
    <a class="btn line" href="#/material/zuschnitt">Zur Zuschnittliste</a>
    <h2>Zündschnur einer Batterie anschließen</h2>
    <p>Die Schutzkappe erst jetzt abnehmen. Die Zündschnur der Batterie 2 cm in das Tapematch legen und umwickeln, genau wie beim Visco. Nicht knicken und nicht unter Zug setzen.</p>
    <p class="note">${einheitNote()}</p>
    <h2>Talon und Anzündstück</h2>
    <p>Jede Palette hat einen Talon. Er klemmt nicht auf dem Tapematch, sondern auf einem kurzen Stück Visco, dem Anzündstück. Beides kommt erst ganz zum Schluss dran, wenn alle Stationen fertig sind.</p>
    ${anzFig()}
    <ol class="do">
      <li>Anzündstück schneiden: ${ANZ_CM} cm Visco, eins je Palette. Das ist schon die Schnittlänge, es kommt nichts dazu.</li>
      <li>Den Anfang des Strangs öffnen und das Anzündstück ${ANZ_IN} cm tief auf den Kern legen. Band schließen und fest umwickeln.</li>
      <li>Den Talon auf das freie Ende klemmen, und zwar ${ANZ_FREI} cm vor dem Strang.</li>
    </ol>
    <p class="note visco">${anzNote()}</p>
    <h2>Sehr kurze Stücke</h2>
    <p>${plural(short, 'Stück brennt', 'Stücke brennen')} nur 1 bis 3 cm. Dort liegen die beiden Tapematch-Enden fast aneinander, und die Flamme kann überspringen. Dann kommt der Effekt bis zu 2,7 s zu früh.</p>
    ${fig('sperre', 'Beide Enden rundum zukleben und ein Stück Alufolie dazwischen falten. Das Visco geht durch ein kleines Loch.')}
    <h2>Worauf es ankommt</h2>
    <ul class="dot">
      <li>Tapematch schneiden, nie reißen. Offene Enden mit Klebeband verschließen.</li>
      <li>Kreuzen sich zwei Stränge, kommt Alufolie dazwischen.</li>
      <li>Visco nicht scharf knicken. Der Kern kann brechen, dann geht es aus.</li>
      <li>Jede fertige Klebestelle mit dem Bild in den Bauschritten vergleichen.</li>
    </ul>`;
  },

  faecher: () => html`
    <p class="lede">Ein Fächer sind mehrere Rohre auf einem Brettchen, die gleichzeitig schießen und sich am Himmel auffächern. Im Plan stehen ${P.mat.fans} Fächer aus je 5 Einzelschüssen und ${P.mat.rfans} aus je 6 Römischen Lichtern.</p>
    ${fig('faecher', 'Von vorn gesehen. Alle Zündschnüre zeigen nach derselben Seite, das Querband liegt darüber.')}
    <ol class="do">
      <li>Brettchen zuschneiden: 20 cm lang und etwa 7 cm breit. Für Römische Lichter eine Latte von 26 cm.</li>
      <li>Die Plätze der Rohre anzeichnen, alle 3,5 cm einer.</li>
      <li>Das mittlere Rohr steht senkrecht. Die Nachbarn neigen sich etwa 8 Grad, die äußeren etwa 15 Grad nach außen.</li>
      <li>Rohre am Fuß mit Heißkleber oder Montagekleber setzen und mit Gewebeband um Rohre und Brettchen sichern.</li>
      <li>Alle Zündschnüre nach einer Seite drehen.</li>
      <li>Das Querband quer über alle Zündschnüre legen, jede 2 cm darunter, und festkleben.</li>
    </ol>
    <div class="note"><b>Schablone:</b> Ein Stück Pappe mit den drei Winkeln ausschneiden. Damit stehen alle ${P.mat.fans} Fächer gleich.</div>
    <h2>Aufstellen</h2>
    <ul class="dot">
      <li>Der Fächer öffnet sich quer zum Publikum, nicht auf das Publikum zu.</li>
      <li>Alle Fächer stehen auf den Rohrbrettern. Dort festschrauben oder festbinden.</li>
      <li>Kein Rohr darf wackeln. Der Rückstoß drückt nach unten und zur Seite.</li>
    </ul>
    <p class="small muted">Die Maße der Brettchen sind ein Vorschlag. Maßgeblich ist, was sicher steht.</p>`,

  rohre: () => html`
    <p class="lede">Einzelne Rohre sind schmal und hoch. Ohne Halt kippen sie beim Schuss oder schon vorher im Wind. Im Plan stehen ${P.mat.bujny} Bujny auf den Rohrbrettern.</p>
    <h2>Das Rohrbrett ist eine T-Form</h2>
    <p>Ein breites Brett liegt flach, ein zweites steht hochkant darauf. Die Rohre stehen auf dem liegenden Brett und lehnen am stehenden, dem Stützbrett. Gehalten werden sie von Kabelbindern, die durch gebohrte Löcher laufen. Schellen braucht es nicht.</p>
    ${fig('tform', 'Das Stützbrett endet ein gutes Stück unter der Rohröffnung. Die Winkel sitzen hinter dem Stützbrett oder vorn in einer Lücke zwischen zwei Rohren.')}
    <ol class="do">
      <li>Liegendes Brett zuschneiden. Die Längen stehen unten, die Tiefe ist mindestens 14 cm. Ein breiteres Brett steht sicherer.</li>
      <li>Stützbrett hochkant daraufstellen und mit Winkeln verschrauben, etwa alle 40 cm einer. Vor dem Stützbrett bleiben 10 bis 12 cm frei für Rohre und Fächer.</li>
      <li>Das Stützbrett ist etwa zwei Drittel so hoch wie das Rohr. Am echten Rohr messen, nicht schätzen.</li>
      <li>Die Plätze der Rohre nach der Liste in den Bauschritten anzeichnen.</li>
      <li>Je Rohr zwei Lochpaare durch das Stützbrett bohren: eins knapp über dem Fuß, eins im oberen Drittel. Die beiden Löcher eines Paars sitzen links und rechts dicht neben dem Rohr.</li>
      <li>Rohr hinstellen, je Lochpaar einen Kabelbinder durch die Löcher und um das Rohr ziehen und festziehen.</li>
      <li>Fächer mit ihrem Brettchen auf das liegende Brett schrauben, zwei Schrauben je Brettchen.</li>
    </ol>
    <div class="note"><b>Zum Einkaufen:</b> ${P.mat.bujny * 2} Kabelbinder für die ${P.mat.bujny} Rohre, dazu Reserve. Breite Binder nehmen, die Frost vertragen. Winkel: etwa ${Math.ceil(P.mat.rack_m / 0.4 / 5) * 5} Stück.</div>
    <h2>Noch schneller: Lochband</h2>
    <p>Statt für jedes Rohr zu bohren, ein Lochband aus dem Baumarkt quer über alle Rohre legen und zwischen je zwei Rohren ins Stützbrett schrauben. Zwei Reihen: unten und im oberen Drittel.</p>
    <h2>Worauf es ankommt</h2>
    <ul class="dot">
      <li>Der Rückstoß geht nach unten ins liegende Brett. Binder und Lochband halten das Rohr nur aufrecht.</li>
      <li>Nichts ragt über die Rohröffnung, auch kein Binderende.</li>
      <li>Nie in ein Rohr bohren oder schrauben. Binder fest anziehen, aber das Rohr nicht quetschen.</li>
      <li>Zum Schluss an jedem Rohr rütteln. Es darf nichts wackeln.</li>
      <li>Verlangt die Anleitung des Herstellers beim Aufstellen etwas anderes, gilt die Anleitung.</li>
    </ul>
    <h2>Auf dem Platz</h2>
    ${fig('rohrbrett', 'Von der Seite gesehen. Die Zündschnur zeigt nach hinten zur Palette, dort läuft der Strang.')}
    <ol class="do">
      <li>Rohrbrett 90 cm vor die Palettenmitte legen, mittig vor die Palette, das Stützbrett auf der Seite zur Palette.</li>
      <li>Rohre in der Reihenfolge der Liste aufstellen, vom Rand aus, der in den Bauschritten steht.</li>
      <li>Jedes Rohr zweimal am Stützbrett festbinden: unten und im oberen Drittel.</li>
      <li>Zündschnüre nach hinten drehen.</li>
      <li>Das Brett an beiden Enden gegen Verrutschen sichern: mit Sandsäcken oder Steinen beschweren oder mit Heringen feststecken.</li>
    </ol>
    <h2>Nur Rohre und Fächer</h2>
    <p>Auf dem Rohrbrett stehen nur Rohre und Fächer. Bengalfeuer, Fontänen und Strobes stehen 50 cm weiter vorn in der <a href="#/wissen/reihen">Bodenreihe</a>.</p>
    <div class="note warn"><b>Nie über eine Rohröffnung beugen.</b> Auch nicht beim Festbinden und nicht beim Abdecken.</div>
    <h2>Längen</h2>
    <div class="kitlist">${ids().map(id => { const k = P.KEY[id]; return `<div><span>${key(id)}${esc(k.side)}</span><span><b>${de(k.rackLen, 2)} m</b></span></div>`; })}</div>
    <p class="small muted" style="margin-top:6px">Zusammen sind es ${de(P.mat.rack_m, 1)} m Rohrbrett, mindestens 14 cm tief.</p>`,

  batterien: () => {
    const wedge = k => k.items.filter(i => i.tilt && i.kind === 'box'), lean = P.items.filter(i => i.tilt && i.kind !== 'box');
    const nWedge = P.keys.reduce((s, k) => s + wedge(k).length, 0);
    const rows = n => P.keys.filter(k => k.nrows === n).map(k => k.id).sort();
    const lines = its => { const m = new Map(); its.forEach(i => { if (!m.has(i.short)) m.set(i.short, []); m.get(i.short).push(i); }); return Array.from(m, ([n, l]) => `${esc(n)}: ${l.slice().sort((a, b) => a.tilt - b.tilt).map(tiltTxt).join(', ')}`); };
    return html`
    <p class="lede">Eine Batterie, die umfällt, schießt waagerecht. Deshalb wird jede gesichert, auch die schweren.</p>
    <ol class="do">
      <li>Kartons in der Reihenfolge der Bauschritte stellen, vom Rand mit dem Verteiler aus.${rows(3).length || rows(2).length ? ` ${[rows(3).length ? 'Palette ' + andList(rows(3)) + (rows(3).length > 1 ? ' haben' : ' hat') + ' drei Reihen' : '', rows(2).length ? andList(rows(2)) + (rows(2).length > 1 ? ' haben' : ' hat') + ' zwei' : ''].filter(Boolean).join(', ')}, alle anderen eine.` : ''}</li>
      <li>Die orange Kante im Bild zeigt die Seite mit der Zündschnur. Vordere Reihe mit der Zündschnur nach vorn, hintere Reihe nach hinten.</li>
      <li>Gewebeband einmal rund um die ganze Gruppe ziehen. Bei hohen, schmalen Kartons zusätzlich einen Spanngurt um Kartons und Palette.</li>
      <li>Die Schutzkappe über der Zündschnur bleibt drauf, bis verbunden wird.</li>
    </ol>
    <h2>Richtung</h2>
    <ul class="dot">
      <li>Fächerbatterien so drehen, dass sich der Fächer quer zum Publikum öffnet. Auf dem Karton steht meist, wo vorn ist.</li>
      <li>Auf den Flügeln A und E steht nur F2.</li>
    </ul>
    <h2>Gekippte Batterien</h2>
    <p>${nWedge} Batterien stehen schräg auf einem Holzkeil. So entstehen am Himmel X, V und Fächer. Dafür gelten feste Regeln:</p>
    <ul class="dot">
      <li>Gekippt wird nur F2, höchstens 30°. Einzige Ausnahme sind die zwei Godny (F3) auf Palette C mit 15° nach außen.</li>
      <li>Immer nur zur Seite, also nach links oder rechts. Nie zum Publikum und nie nach hinten.</li>
      <li>Holzkeil unterschrauben, Batterie auf den Keil, links und rechts eine Latte dagegen schrauben, Spanngurt oder Gewebeband darüber.</li>
      <li>Vorher von Hand kräftig rütteln. Es darf nichts wandern.</li>
    </ul>
    <div class="note warn">Die Gebrauchsanleitungen verlangen senkrechten Stand. Wer kippt, weicht davon ab und verantwortet das als Erlaubnisinhaber. Ohne Keile bleiben alle Zeiten gleich, dann fehlen nur X, V und Fächer.</div>
    <div class="kitlist" style="margin-top:14px">${ids().filter(id => wedge(P.KEY[id]).length).map(id => { const k = P.KEY[id]; return `<div><span>${key(id)}${esc(k.side)}</span><span>${plural(wedge(k).length, 'Keil', 'Keile')}</span><span class="kl-sub">${lines(wedge(k)).join('<br>')}</span></div>`; })}</div>
    <p class="small muted" style="margin-top:6px">Links und rechts vom Publikum aus gesehen.${lean.length ? ` Dazu stehen ${lean.length} kleine Silber-Fontänen bei ${andList(Array.from(new Set(lean.map(i => i.ch))).sort())} im Dreierstrauß: eine gerade, zwei um 25° nach außen geneigt.` : ''}</p>
    <h2>Oben bleibt frei</h2>
    <p>Die Oberseite wird nicht überklebt. Die Alufolie gehört nur über die Schnüre. Gegen Nässe darf dünne Folie locker über die Batterie, mehr nicht.</p>`;
  },

  reihen: () => {
    const artA = P.keys.filter(k => k.art === 'A').map(k => k.id).sort(), artB = P.keys.filter(k => k.art === 'B').map(k => k.id).sort();
    const big = Array.from(new Set(P.items.filter(i => /XXL/.test(i.short)).map(i => i.ch))).sort();
    const most = P.keys.slice().sort((a, b) => (b.nests || []).length - (a.nests || []).length)[0];
    return html`
    <p class="lede">Vor jeder Palette liegt eine Bodenreihe: 1,40 m vor der Palettenmitte, also 50 cm vor dem Rohrbrett. Dort stehen Bengalfeuer, Fontänen, Strobes und einige kleine Batterien in Nestern. Im Plan sind es ${P.mat.nests} Nester.</p>
    <h2>Was ein Nest ist</h2>
    <p>Ein Nest ist ein Brett oder eine Latte mit allen Teilen, die an derselben Stelle stehen. Was in welches Nest gehört, steht in den Bauschritten jeder Palette. Die Größe der Bretter steht im <a href="#/material">Material</a>.</p>
    <h2>Zu Hause vorbauen</h2>
    <ol class="do">
      <li>Brett zuschneiden und mit Palette und Nummer beschriften, zum Beispiel B3.</li>
      <li>Die Teile des Nests so aufkleben oder festschrauben, wie sie in den Bauschritten stehen. Nichts darf wackeln.</li>
      <li>Die Visco-Kette des Nests gleich mit aufbauen und jedes Stück beschriften.</li>
      <li>Fertige Nester trocken lagern und so transportieren, dass nichts verrutscht.</li>
    </ol>
    <h2>Auf dem Platz</h2>
    <ol class="do">
      <li>Bodenlinie mit einer Schnur spannen: 1,40 m vor der Palettenmitte, parallel zur Mittellinie.</li>
      <li>Nester an ihre Plätze stellen. Die hintere Kante der Bretter liegt an der Bodenlinie.</li>
      <li>Den Strang vom Rohrbrett nach vorn zur Bodenlinie legen, dann den Querstrang an der Linie entlang.</li>
      <li>Jedes Nest mit einem Streifen Tapematch an den Querstrang hängen, so wie es in den Bauschritten steht.</li>
      <li>Bretter und Strang mit Erdnägeln oder Heringen sichern.</li>
    </ol>
    <h2>Zwei Arten</h2>
    <ul class="dot">
      ${artA.length ? `<li><b>${andList(artA)}:</b> Jedes Nest hat seine eigene Kette. Sie beginnt am Querstrang.</li>` : ''}
      ${artB.length ? `<li><b>${andList(artB)}:</b> Eine Kette für die ganze Bodenreihe. Nach jedem Visco-Stück läuft ein Sammler quer über alle Nester, in denen diese Stufe steht.</li>` : ''}
    </ul>
    <h2>Funken fernhalten</h2>
    <ul class="dot">
      <li>Alle Bodenteile stehen auf Brett oder Blech, nie direkt auf dem Rasen.</li>
      <li>Alles, was später drankommt, bis auf die Öffnung mit Alufolie abdecken, auch die Schnüre daneben. Sonst zünden die Funken der Fontänen zu früh.</li>
      ${big.length ? `<li>Die großen Fontänen (XXL-Vulkan, bei ${andList(big)}) stehen mindestens 1,2 m von jedem Nest weg, das nach ihnen brennt.</li>` : ''}
    </ul>
    <a class="btn line" href="#/plan/${most.id}">${most.title} im Bild</a>`;
  },

  wetter: () => html`
    <p class="lede">Funken von brennenden Nachbarn sind das größte Risiko für den Zeitplan. Alufolie hält sie von den Schnüren fern.</p>
    <h2>Abdecken</h2>
    <ol class="do">
      <li>Alufolie über alle Stränge, Sammler, Visco-Stücke und Zündschnüre legen.</li>
      <li>Ränder andrücken oder mit Klebeband fassen, damit der Wind nichts anhebt.</li>
      <li>Rohröffnungen, Fächer und Fontänen bleiben frei.</li>
      <li>In der Bodenreihe alles, was später drankommt, bis auf die Öffnung abdecken.</li>
    </ol>
    <div class="note warn"><b>Besonders gründlich in den Bodenreihen:</b> Dort brennen Fontänen und Bengalfeuer lange direkt neben Nestern, die erst später drankommen.${P.items.some(i => /XXL/.test(i.short)) ? ' Die großen Fontänen (XXL-Vulkan) stehen mindestens 1,2 m von jedem Nest weg, das nach ihnen brennt.' : ''}</div>
    <h2>Nässe</h2>
    <ul class="dot">
      <li>Visco verträgt Feuchtigkeit. Tapematch, Klebestellen und Kartons nicht.</li>
      <li>Bei Niesel oder Tau die Batterien oben locker mit dünner Folie abdecken. Die Schüsse gehen hindurch.</li>
      <li>In den Bodenreihen alles auf Bretter stellen, nicht direkt auf nassen Rasen.</li>
      <li>Klebeband hält nur auf trockenem Untergrund. Vorher abwischen.</li>
    </ul>
    <h2>Wind</h2>
    <p>Weht der Wind kräftig zum Publikum, fällt die Glut dorthin. Dann rückt das Publikum weiter weg, oder es wird nicht geschossen. Das entscheidet, wer zündet.</p>
    <h2>Kälte</h2>
    <p>Batterien in Modulen und Sendern werden in der Kälte schwach. Frische einsetzen und Ersatz mitnehmen.</p>`,

  anlage: () => {
    const who = s => (P.keys.find(k => k.sender === s) || {}).who || '';
    const byOut = m => m.chs.slice().sort((a, b) => P.KEY[a].out - P.KEY[b].out);
    const nJoint = jointPairs().length;
    return html`
    <p class="lede">Zwei Sender, vier Module, acht Ausgänge. Vor dem Aufbautag wird einmal geprüft, ob alles so schaltet, wie es im Plan steht.</p>
    <h2>Belegung</h2>
    <div class="list">${P.modules.map(m => `<div class="row"><span class="row-main"><span class="row-title">Modul ${esc(m.name)}</span><span class="row-meta">Sender ${m.sender}${who(m.sender) ? ', ' + esc(who(m.sender)) : ''}</span></span><span class="row-end bel">${byOut(m).map(c => `<span title="Ausgang ${P.KEY[c].out}: Knopf ${P.KEY[c].kn} zündet Palette ${c}">Ausgang ${P.KEY[c].out}${knopf(P.KEY[c].kn)}${icon('next')}${key(c)}</span>`).join('')}</span></div>`)}</div>
    <p class="small muted" style="margin-top:8px">Rund ist der Knopf auf dem Sender, eckig und farbig die Palette, die er zündet. Auf beiden Sendern stehen nur ${andList([...new Set(P.keys.map(k => k.kn))].sort())}. ${senderRows().map(r => `Sender ${r.sender} zündet damit die Paletten ${r.span}`).join(', ')}.${nJoint ? ` ${nJoint === 2 ? 'Zweimal' : nJoint === 1 ? 'Einmal' : 'Mehrmals'} drückt ihr beide im selben Moment: ${jointKnopfTxt()}.` : ''}</p>
    <h2>Reihenfolge der Knöpfe</h2>
    <p>Jeder drückt seine Knöpfe in dieser Reihenfolge, von links nach rechts. Gefüllte Knöpfe drückt ihr im selben Moment, jeder auf seinem Sender.</p>
    ${orderTable()}
    <p class="small muted">Unter <a href="#/show">Show</a> wählt jeder in den Optionen (Zahnrad oben rechts) seinen Namen. Dann läuft im Ohr die eigene Tonspur: Sie sagt nur die eigenen Knöpfe an, mit dem Buchstaben, der auf dem Sender steht: ${esc(wieAlle())}. Zeiten und Lieder stehen dort im Ablauf (Knopf mit den drei Strichen).</p>
    <h2>Wo die Module stehen</h2>
    <p>${P.modules.map((m, i) => `Modul ${esc(m.name)} ${i ? '' : 'steht '}zwischen ${i ? '' : 'den Paletten '}${m.chs.slice().sort().join(' und ')}`).join(', ')}. Jeder Talon hängt mit seiner eigenen 5-m-Leitung direkt am Modul. Auf der <a href="#/plan">Platzkarte</a> sind die Module eingezeichnet, die Maße stehen in der Tabelle darunter.</p>
    <h2>Probe zu Hause</h2>
    <ol class="do">
      <li>Frische Batterien in Module und Sender einsetzen.</li>
      <li>Draußen einen Talon auf ein Anzündstück (${ANZ_CM} cm Visco) klemmen, das ${ANZ_IN} cm unter einem Stück Tapematch liegt. Wie im Bauplan: ${ANZ_FREI} cm vor dem Tapematch.</li>
      <li>Abstand nehmen und den Knopf etwa 1 s gedrückt halten.</li>
      <li>Prüfen: Zündet er sicher? Wie lange dauert es, bis das Tapematch brennt? Die Zeit stoppen und aufschreiben. Der Plan rechnet dafür mit ${de(P.show.vorlauf_anz, 1)} s und insgesamt bei allen Paletten mit ${de(P.show.vorlauf, 1)} s vom Knopfdruck bis zum ersten Schuss.</li>
      <li>Die Belegung prüfen: Welcher Knopf schaltet welchen Ausgang? Danach die Module mit ${andList(P.modules.map(m => esc(m.name)))} beschriften und jede Leitung mit dem Buchstaben ihrer Palette.</li>
      <li>Reichweite prüfen: Am Abend sind es vom Publikum bis zu den Modulen rund 55 m.</li>
    </ol>
    <p class="small muted">Weicht eure gestoppte Zeit vom Planwert ab, ändert sich im Plan nur dieser Vorlauf: Alle Knöpfe werden um denselben Betrag früher oder später gedrückt. Die Schnüre bleiben, wie sie sind.</p>
    <div class="note">Für Bedienung und Sicherheit der Anlage gilt die Anleitung des Herstellers. Steht dort etwas anderes als hier, gilt die Anleitung.</div>
    <h2>Am Aufbautag</h2>
    <ul class="dot">
      <li>Module bleiben aus und die Sender beim Publikum, solange jemand im Feld ist.</li>
      <li>Leitungen erst ganz zum Schluss einstecken.</li>
      <li>Module auf kleine Bretter stellen, nicht ins nasse Gras.</li>
    </ul>`;
  },

  sicherheit: () => html`
    <p class="lede">Diese Regeln gelten für alle, die beim Aufbau helfen. Wer etwas nicht versteht, fragt, bevor er weitermacht.</p>
    <h2>Beim Aufbau</h2>
    <ul class="dot">
      <li>Kein Feuer, keine Zigarette, kein Feuerzeug im Feld.</li>
      <li>Schutzbrille beim Verbinden der Schnüre.</li>
      <li>Nie über eine Rohröffnung oder eine Batterie beugen.</li>
      <li>Gekippte Batterien zeigen nur zur Seite, nie zum Publikum und nie nach hinten. Auf den Flügeln A und E steht nur F2.</li>
      <li>Die Sender bleiben beim Verantwortlichen, weit weg vom Feld. Die Module sind aus.</li>
      <li>Wer aufbaut und wer zündet, trinkt vorher keinen Alkohol.</li>
    </ul>
    <h2>Vor dem Zünden</h2>
    <ul class="dot">
      <li>Talons kommen ganz zum Schluss. Danach geht niemand mehr ins Feld.</li>
      <li>Publikum, Paul und Michi stehen auf der Hälfte des Vereinsheims, mindestens ${de(P.site.publ, 0)} m von der Mittellinie weg. Bis zu den Batterien sind es dann 46 bis 55 m.</li>
      <li>Der Sperrbereich ist frei: keine Menschen, keine Tiere, keine Autos.</li>
      <li>Ein Eimer Wasser und ein Feuerlöscher stehen griffbereit.</li>
      <li>Gedrückt wird nur, wenn der Sperrbereich frei ist. Im Zweifel bleibt ein Knopf ungedrückt, und seine Palette fällt aus.</li>
    </ul>
    <h2>Danach</h2>
    <ul class="dot">
      <li>Nach dem letzten Schuss mindestens 15 Minuten warten, bevor jemand ins Feld geht.</li>
      <li>Beide Anlagen ausschalten, bevor jemand ins Feld geht.</li>
      <li>Versager nicht noch einmal anzünden. Mit Wasser tränken und am nächsten Tag entsorgen.</li>
      <li>Bei Tageslicht das Feld noch einmal absuchen.</li>
    </ul>
    <div class="note warn"><b>Im Notfall 112.</b> Kleine Brandwunden sofort mit lauwarmem Wasser kühlen.</div>`,
};

/* ---------- Ansichten ---------- */
function mountDay(view) {
  const ids = dayIds();
  const paint = () => {
    const n = done.count(ids);
    view.innerHTML = html`
      <div class="progress" style="margin-top:6px"><div class="bar"><i style="width:${n / ids.length * 100}%"></i></div><span>${n} von ${ids.length}</span></div>
      ${DAY.map(([name, when, steps], gi) => html`
        <div class="day-head">${name}<span>${when}</span></div>
        <div class="list">${steps.map(([t, txt, href, label], i) => { const id = `day2:${gi}.${i}`, on = done.has(id); return `<div class="dstep${on ? ' done' : ''}"><button class="dcheck" type="button" role="checkbox" aria-checked="${on}" data-id="${id}" aria-label="${t}"><span class="check">${icon('check')}</span></button><div class="dmain"><b>${t}</b><p>${txt}</p>${href ? `<a href="${href}">${label}${icon('next')}</a>` : ''}</div></div>`; })}</div>`)}`;
  };
  paint();
  const onClick = e => { const b = e.target.closest('.dcheck'); if (!b) return; const y = view.scrollTop; done.set(b.dataset.id, !done.has(b.dataset.id)); paint(); view.scrollTop = y; };
  view.addEventListener('click', onClick);
  return () => view.removeEventListener('click', onClick);
}

export async function mount({ view, params, setTop }) {
  const topic = TOPICS.find(t => t[0] === params[0]);
  if (!topic) {
    setTop({ title: 'Wissen', big: true, sub: 'Handgriffe und Regeln, kurz erklärt' });
    view.innerHTML = html`<div class="list" style="margin-top:8px">${TOPICS.map(([id, title, meta]) => `<a class="row" href="#/wissen/${id}"><span class="row-main"><span class="row-title">${title}</span><span class="row-meta">${meta()}</span></span><span class="row-end">${icon('next')}</span></a>`)}</div>`;
    return null;
  }
  setTop({ title: topic[1], back: '#/wissen' });
  if (topic[0] === 'ablauf') return mountDay(view);
  view.innerHTML = `<article class="article">${ART[topic[0]]()}</article>`;
  return null;
}
