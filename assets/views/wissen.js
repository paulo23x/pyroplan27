// Wissen: Handgriffe und Regeln, kurz erklärt. Jedes Thema ist eine eigene Seite.
import { P, viBurn, rate } from '../data.js';
import { html, de, done, plural } from '../lib.js';
import { icon } from '../icons.js';

const key = id => `<span class="key sm" style="--k:${P.KEY[id].col};--ki:${P.KEY[id].ink}">${id}</span>`;
const fz = (cls, t) => `<span class="fz ${cls}">${t}</span>`;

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
  rohrbrett: `<svg viewBox="0 0 340 184" role="img" aria-label="Rohr steht auf dem Brett und ist zweimal an der Stützleiste festgebunden">
    <style>.d{stroke:var(--ink-3);stroke-width:.8;fill:none}.w{fill:var(--tm);fill-opacity:.3;stroke:var(--ink);stroke-width:1.2}</style>
    <path d="M10 150H330" stroke="var(--ink-3)" stroke-width="1"/>
    <rect class="w" x="96" y="138" width="130" height="12"/><rect class="w" x="196" y="52" width="14" height="86"/>
    <rect x="146" y="30" width="48" height="108" rx="3" fill="var(--raise)" stroke="var(--ink)" stroke-width="1.3"/><path d="M146 30h48" stroke="var(--ink)" stroke-width="3.5"/>
    <path d="M143 66h70M143 116h70" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
    <path d="M194 132c26 0 40 6 60 12s40 2 70 2" stroke="var(--ink-2)" stroke-width="2" fill="none" stroke-dasharray="1 4" stroke-linecap="round"/>
    <path d="M250 140H330" stroke="var(--tm)" stroke-width="6" stroke-linecap="round"/>
    <text x="64" y="62" text-anchor="middle">Band oben</text><text x="64" y="120" text-anchor="middle">Band unten</text><path class="d" d="M96 62h44M98 116h42"/>
    <text x="238" y="48">Stützleiste</text><path class="d" d="M234 52h-22"/>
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
    ['Zündanlage testen', 'Draußen mit einem Talon: Zündet er sicher, welcher Knopf schaltet welchen Ausgang, reicht der Funk?', '#/wissen/anlage', 'Was zu prüfen ist'],
    ['Alles packen', 'Material nach der Packliste: Schnüre, Bretter, Folie, Klebeband, Werkzeug, Wasser.', '#/material', 'Zur Packliste'],
  ]],
  ['Vor Ort', 'bei Tageslicht', [
    ['Linie und Platzmitte markieren', 'Von der Platzmitte nach hinten 8 m und 11 m abmessen, dort je 3 m nach links und rechts. Nach vorn 7,5 m und 9 m für die Bodenreihen.', '#/plan', 'Maße auf der Platzkarte'],
    ['Paletten hinlegen, Batterien stellen', 'Lange Seite parallel zur Linie. Kartons nach Plan stellen und gegen Umkippen sichern.', '#/wissen/batterien', 'Batterien sichern'],
    ['Rohrbretter bestücken', 'Mitte 1,20 m vor der Palettenmitte. Rohre, Fächer, Bengalfeuer und Strobes in der Reihenfolge der Liste, alles festbinden.', '#/wissen/rohre', 'Rohre befestigen'],
    ['Bodenreihen E und F', 'Stränge auf die Linien kleben und die fünf Stationen stellen. Fontänen und Fächer gegen Umfallen sichern.', '#/wissen/reihen', 'Bodenreihen und Galgen'],
    ['Galgen aufstellen', 'Rechts neben Reihe E aufstellen und abspannen, Knallkette und Kanonenschlag aufhängen.', '#/wissen/reihen', 'Bodenreihen und Galgen'],
    ['Visco und Tapematch verbinden', 'Station für Station nach den Bauschritten. Etiketten mit dem Bild vergleichen.', '#/wissen/verbinden', 'So hält die Verbindung'],
    ['Module und Leitungen legen', 'Module auf kleine Bretter stellen, Anlage aus. Leitungen von den Verteilern zu den Modulen legen, noch nichts einstecken.'],
    ['Abdecken', 'Alufolie über alle Stränge, Sammler, Visco-Stücke und Zündschnüre. Rohröffnungen und Fontänen bleiben frei.', '#/wissen/wetter', 'Abdecken und Wetter'],
  ]],
  ['Zum Schluss', 'wenn alles steht', [
    ['Talons setzen', 'Anlage aus, Sender weg vom Feld. Anzündstücke unter die Stränge kleben, Talons aufklemmen, zuletzt die Leitungen in die Module stecken. Danach geht niemand mehr ins Feld.', '#/wissen/sicherheit', 'Sicherheit am Platz'],
    ['Kurz vor 0 Uhr', 'Module einschalten, Ohrhörer rein, Musik bereit. Den Rest zählt die App herunter.', '#/show', 'Zum Countdown'],
  ]],
];
const dayIds = () => DAY.flatMap((g, gi) => g[2].map((s, i) => `day:${gi}.${i}`));

/* ---------- Themen ---------- */
const TOPICS = [
  ['ablauf', 'Ablauf am Aufbautag', () => `${done.count(dayIds())} von ${dayIds().length} erledigt`],
  ['legende', 'Plan lesen', () => 'Farben, Etiketten und Begriffe'],
  ['verbinden', 'Visco und Tapematch verbinden', () => 'Überlappung, Klebestelle, kurze Stücke'],
  ['faecher', 'Fächer bauen', () => `${P.mat.fans + P.mat.rfans} Fächer auf Brettchen`],
  ['rohre', 'Bujny und Rohre befestigen', () => `${P.mat.bujny} Rohre auf ${P.keys.reduce((s, k) => s + (k.racks || []).length, 0)} Rohrbrettern`],
  ['batterien', 'Batterien sichern', () => 'Stand, Richtung, Zündschnur'],
  ['reihen', 'Bodenreihen und Galgen', () => 'Stränge am Boden, Stationen, Abspannung'],
  ['wetter', 'Abdecken und Wetter', () => 'Alufolie, Funkenflug, Nässe, Wind'],
  ['anlage', 'Zündanlage testen', () => 'Belegung der Knöpfe und Ausgänge'],
  ['sicherheit', 'Sicherheit am Platz', () => 'Regeln, die für alle gelten'],
];

const ART = {
  legende: () => html`
    <p class="lede">Der Plan nutzt überall dieselben Farben und Wörter. Wer diese Seite kennt, kann jede Station lesen.</p>
    <h2>Richtungen</h2>
    <p><b>Links und rechts gelten immer vom Publikum aus.</b> Vorn heißt zum Publikum hin, hinten heißt hinter der Linie mit dem Fangnetz. Alle Maße gehen von der Platzmitte auf dieser Linie aus.</p>
    <h2>Tasten</h2>
    <p>Jede Station hat einen Buchstaben, eine Farbe und einen Knopf am Sender.</p>
    <div class="list">${P.order.map(id => { const k = P.KEY[id]; return `<a class="row" href="#/plan/${id}">${key(id).replace('key sm', 'key')}<span class="row-main"><span class="row-title">${k.title}</span><span class="row-meta">${k.side}</span></span><span class="row-end">Sender ${k.sender} · Knopf ${k.knopf}</span></a>`; })}</div>
    <h2>Schnüre</h2>
    <div class="defs">
      <div>${fz('vi', 'Visco')}<p>Grüne Zündschnur, brennt langsam und gleichmäßig: ${de(rate(), 2)} s je Zentimeter. Jedes Stück ist eine Pause im Ablauf.</p></div>
      <div>${fz('tm', 'Tapematch')}<p>Flaches Band, brennt in einem Wimpernschlag durch. Es verteilt das Feuer ohne Verzögerung.</p></div>
      <div>${fz('ta', 'Talon')}<p>Der elektrische Anzünder der Zündanlage. Einer je Taste, er sitzt am Verteiler.</p></div>
    </div>
    <h2>Etiketten</h2>
    <p>Jedes Visco-Stück trägt ein Etikett auf Kreppband, das im Plan genauso heißt.</p>
    <dl class="gloss">
      <dt>D·P·3</dt><dd>Taste D, Palette, drittes Visco der Kette</dd>
      <dt>D·R·2</dt><dd>Taste D, Rohrbrett, zweites Visco</dd>
      <dt>F2·4</dt><dd>Reihe F, Station 2, viertes Visco</dd>
      <dt>EG·1</dt><dd>Reihe E, Galgen, erstes Visco</dd>
    </dl>
    <h2>Begriffe</h2>
    <dl class="gloss">
      <dt>Verteiler</dt><dd>Die Ecke der Palette, an der der Talon sitzt und alle Stränge starten</dd>
      <dt>Strang</dt><dd>Ein langes Tapematch, das vom Verteiler an den Teilen entlangläuft</dd>
      <dt>Kette</dt><dd>Visco und Tapematch im Wechsel: Jedes Visco verzögert alles, was danach kommt</dd>
      <dt>Sammler</dt><dd>Kurzes Tapematch hinter einem Visco, das mehrere Teile gleichzeitig zündet</dd>
      <dt>Querband</dt><dd>Kurzes Tapematch quer über die Zündschnüre eines Fächers</dd>
      <dt>Anzündstück</dt><dd>5 cm Visco unter dem Anfang eines Strangs, darauf klemmt der Talon</dd>
      <dt>Station</dt><dd>Eine Palette mit Rohrbrett oder eine Gruppe in der Bodenreihe</dd>
      <dt>Rohrbrett</dt><dd>Brett vor der Palette für Rohre, Fächer, Bengalfeuer und Strobes</dd>
      <dt>Bujny</dt><dd>Einzelschuss im Rohr: ein Schuss, ein Effekt</dd>
      <dt>Modul</dt><dd>Der Empfänger der Zündanlage im Feld, mit Ausgängen für die Talons</dd>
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
      <li>Auf dem Rohrbrett festschrauben oder festbinden. In der Bodenreihe mit zwei Heringen oder einem Brett sichern.</li>
      <li>Kein Rohr darf wackeln. Der Rückstoß drückt nach unten und zur Seite.</li>
    </ul>
    <p class="small muted">Die Maße der Brettchen sind ein Vorschlag. Maßgeblich ist, was sicher steht.</p>`,

  rohre: () => html`
    <p class="lede">Einzelne Rohre sind schmal und hoch. Ohne Halt kippen sie beim Schuss oder schon vorher im Wind. Im Plan stehen ${P.mat.bujny} Bujny auf den Rohrbrettern.</p>
    ${fig('rohrbrett', 'Von der Seite gesehen. Die Zündschnur zeigt nach hinten zur Palette, dort läuft der Strang.')}
    <ol class="do">
      <li>Rohrbrett 1,20 m vor die Palettenmitte legen, die Stützleiste auf der Seite zur Palette.</li>
      <li>Rohre in der Reihenfolge der Liste aufstellen, vom Rand aus, der in den Bauschritten steht.</li>
      <li>Jedes Rohr zweimal an der Stützleiste festbinden: unten und im oberen Drittel. Kabelbinder oder Gewebeband.</li>
      <li>Zündschnüre nach hinten drehen.</li>
      <li>Das Brett mit zwei Heringen oder Steinen gegen Verrutschen sichern.</li>
    </ol>
    <h2>Bengalfeuer und Strobes</h2>
    <p>Sie stehen mit auf dem Brett und brennen lange. Mit einem Streifen Gewebeband am Fuß festkleben und so viel Abstand zu den Schnüren lassen, wie das Brett hergibt. Alles in ihrer Nähe wird abgedeckt.</p>
    <div class="note warn"><b>Nie über eine Rohröffnung beugen.</b> Auch nicht beim Festbinden und nicht beim Abdecken.</div>
    <p class="small muted">Zusammen sind es ${de(P.mat.rack_m, 1)} m Rohrbrett. Die Länge je Station steht in den Bauschritten.</p>`,

  batterien: () => html`
    <p class="lede">Eine Batterie, die umfällt, schießt waagerecht. Deshalb wird jede gesichert, auch die schweren.</p>
    <ol class="do">
      <li>Kartons dicht an dicht stellen, in der Reihenfolge der Bauschritte.</li>
      <li>Die orange Kante im Bild zeigt die Seite mit der Zündschnur. Vordere Reihe mit der Zündschnur nach vorn, hintere Reihe nach hinten.</li>
      <li>Gewebeband einmal rund um die ganze Gruppe ziehen. Bei hohen, schmalen Kartons zusätzlich einen Spanngurt um Kartons und Palette.</li>
      <li>Die Schutzkappe über der Zündschnur bleibt drauf, bis verbunden wird.</li>
    </ol>
    <h2>Richtung</h2>
    <ul class="dot">
      <li>Fächerbatterien so drehen, dass sich der Fächer quer zum Publikum öffnet. Auf dem Karton steht meist, wo vorn ist.</li>
      <li>Schräg schießende Batterien nie zum Publikum und nie zu einer Nachbarpalette neigen.</li>
    </ul>
    <h2>Oben bleibt frei</h2>
    <p>Die Oberseite wird nicht überklebt. Die Alufolie gehört nur über die Schnüre. Gegen Nässe darf dünne Folie locker über die Batterie, mehr nicht.</p>`,

  reihen: () => {
    const G = P.gallows;
    return html`
    <p class="lede">Die Reihen E und F stehen ohne Palette auf dem Platz. Der Strang liegt auf einer Linie, die Teile stehen in fünf Stationen daran.</p>
    <h2>Strang am Boden</h2>
    <ul class="dot">
      <li>Linie mit einer Schnur spannen und das Tapematch daran entlanglegen.</li>
      <li>Auf Rasen alle 50 cm mit einem Hering oder einem Stein festhalten. Auf Pflaster mit Gewebeband ankleben.</li>
      <li>Der Talon sitzt 30 cm links der Platzmitte. Von dort läuft ein Arm nach links und einer nach rechts.</li>
    </ul>
    <h2>Stationen</h2>
    <ul class="dot">
      <li>Was sofort zündet, steht direkt am Strang.</li>
      <li>Alles Spätere hängt an einer kurzen Kette, die im rechten Winkel vom Strang wegläuft.</li>
      <li>Fontänen und Batterien auf ein Brett kleben oder mit Heringen sichern. Nasser Rasen gibt nach.</li>
    </ul>
    <h2>Galgen</h2>
    <p>Er steht rechts neben Reihe E, von ${de(G.x0, 1)} m bis ${de(G.x1, 1)} m rechts der Platzmitte, und ist ${de(G.h, 1)} m hoch.</p>
    <ol class="do">
      <li>Zwei Pfosten einschlagen und die Querlatte auflegen.</li>
      <li>Mit vier Leinen und Heringen abspannen.</li>
      <li>Knallkette bei ${de(G.kette, 1)} m aufhängen. Das untere Ende hängt etwa ${Math.round(G.kb * 100)} cm über dem Boden.</li>
      <li>Kanonenschlag bei ${de(G.kan, 1)} m in ${de(G.kan_h, 1)} m Höhe aufhängen.</li>
      <li>Der Strang läuft am Pfosten hoch. Mit Klebeband am Holz festmachen.</li>
    </ol>
    <div class="note">Unter hängenden Teilen liegt nichts, was brennen kann. Sie schwingen frei und dürfen nichts berühren.</div>
    <a class="btn line" href="#/plan/E">Reihe E im Bild</a>`;
  },

  wetter: () => html`
    <p class="lede">Funken von brennenden Nachbarn sind das größte Risiko für den Zeitplan. Alufolie hält sie von den Schnüren fern.</p>
    <h2>Abdecken</h2>
    <ol class="do">
      <li>Alufolie über alle Stränge, Sammler, Visco-Stücke und Zündschnüre legen.</li>
      <li>Ränder andrücken oder mit Klebeband fassen, damit der Wind nichts anhebt.</li>
      <li>Rohröffnungen, Fächer und Fontänen bleiben frei.</li>
    </ol>
    <div class="note warn"><b>Besonders gründlich:</b> Reihe F liegt 1,5 m hinter Reihe E, deren Fontänen und Bengalfeuer gut zwei Minuten direkt davor brennen. Auch die Paletten D, G und H stehen lange neben brennenden Batterien.</div>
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

  anlage: () => html`
    <p class="lede">Zwei Sender, vier Module, acht Ausgänge. Vor dem Aufbautag wird einmal geprüft, ob alles so schaltet, wie es im Plan steht.</p>
    <h2>Belegung</h2>
    <div class="list">${P.modules.map(m => `<div class="row"><span class="row-main"><span class="row-title">Modul ${m.id}</span><span class="row-meta">Sender ${m.sender}</span></span><span class="row-end">${m.chs.map(c => `${key(c)}<span style="margin:0 8px 0 2px">Ausgang ${P.KEY[c].out}</span>`).join('')}</span></div>`)}</div>
    <p class="small muted" style="margin-top:8px">Sender 1 schaltet mit den Knöpfen 1 bis 4 die Tasten A bis D, Sender 2 die Tasten E bis H.</p>
    <h2>Probe zu Hause</h2>
    <ol class="do">
      <li>Frische Batterien in Module und Sender einsetzen.</li>
      <li>Draußen einen Talon auf ein Anzündstück klemmen, das unter einem Stück Tapematch liegt.</li>
      <li>Abstand nehmen und den Knopf etwa 1 s gedrückt halten.</li>
      <li>Prüfen: Zündet er sicher? Wie lange dauert es, bis das Tapematch brennt? Der Plan rechnet mit etwa 1 s.</li>
      <li>Die Belegung prüfen: Welcher Knopf schaltet welchen Ausgang? Module und Leitungen danach beschriften.</li>
      <li>Reichweite prüfen: vom Platz des Publikums bis hinter das Fangnetz.</li>
    </ol>
    <div class="note">Für Bedienung und Sicherheit der Anlage gilt die Anleitung des Herstellers. Steht dort etwas anderes als hier, gilt die Anleitung.</div>
    <h2>Am Aufbautag</h2>
    <ul class="dot">
      <li>Module bleiben aus und die Sender beim Publikum, solange jemand im Feld ist.</li>
      <li>Leitungen erst ganz zum Schluss einstecken.</li>
      <li>Module auf kleine Bretter stellen, nicht ins nasse Gras.</li>
    </ul>`,

  sicherheit: () => html`
    <p class="lede">Diese Regeln gelten für alle, die beim Aufbau helfen. Wer etwas nicht versteht, fragt, bevor er weitermacht.</p>
    <h2>Beim Aufbau</h2>
    <ul class="dot">
      <li>Kein Feuer, keine Zigarette, kein Feuerzeug im Feld.</li>
      <li>Schutzbrille beim Verbinden der Schnüre.</li>
      <li>Nie über eine Rohröffnung oder eine Batterie beugen.</li>
      <li>Die Sender bleiben beim Verantwortlichen, weit weg vom Feld. Die Module sind aus.</li>
      <li>Wer aufbaut und wer zündet, trinkt vorher keinen Alkohol.</li>
    </ul>
    <h2>Vor dem Zünden</h2>
    <ul class="dot">
      <li>Talons kommen ganz zum Schluss. Danach geht niemand mehr ins Feld.</li>
      <li>Der Sperrbereich ist frei: keine Menschen, keine Tiere, keine Autos.</li>
      <li>Ein Eimer Wasser und ein Feuerlöscher stehen griffbereit.</li>
      <li>Gedrückt wird nur, wenn der Sperrbereich frei ist. Im Zweifel fällt eine Taste aus.</li>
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
        <div class="list">${steps.map(([t, txt, href, label], i) => { const id = `day:${gi}.${i}`, on = done.has(id); return `<div class="dstep${on ? ' done' : ''}"><button class="dcheck" type="button" role="checkbox" aria-checked="${on}" data-id="${id}" aria-label="${t}"><span class="check">${icon('check')}</span></button><div class="dmain"><b>${t}</b><p>${txt}</p>${href ? `<a href="${href}">${label}${icon('next')}</a>` : ''}</div></div>`; })}</div>`)}`;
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
