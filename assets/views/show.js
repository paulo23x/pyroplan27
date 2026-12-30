// Show: Countdown bis zum nächsten Drücken, im Takt mit der Tonspur im Ohr.
// Die Uhr des Handys gibt den Takt vor (die Musikanlage läuft unabhängig davon in Echtzeit),
// der Ton wird daran ausgerichtet. Der Lauf übersteht auch einen Wechsel der Ansicht.
// Regie-Spur und Showmusik starten im selben Moment (kein Vorlauf): Zeit in der Spur = Showzeit.
// Drei Spuren: eine für beide Sender und je eine eigene für jeden Sender (nur dessen Knöpfe). Welche läuft, bestimmt „Wer drückt mit diesem Handy?“.
// Auf dem Bildschirm steht, was auf dem Sender steht: Knopf A bis D mit dem Wort der Ansage. Die Paletten E bis H sind keine Knöpfe.
import { P, t0Txt, orderTable, wie, wieWort, wieAlle, jointKnopfTxt } from '../data.js';
import { $, $$, html, de, mmss, store, clamp, esc } from '../lib.js';
import { icon } from '../icons.js';
import { openSheet, toast } from '../app.js';
import * as vault from '../crypto.js';

const E = { state: 'idle', probe: false, t0: 0, armAt: 0, timer: 0, audio: null, url: null, kind: null, loading: null, seq: 0, wake: null, lastFix: 0, finished: false };
let ui = null;      // Zeichenfläche, solange die Ansicht offen ist
const app = () => document.getElementById('app');
const opt = {
  get who() { return store.get('who', 0); },             // 0 = beide Sender, sonst 1 oder 2
  get track() { return musikAlt ? 'ansagen' : store.get('track', 'ansagen'); },   // ansagen | musik
  get sound() { return store.get('sound', true); },
};
const HINT_OPEN = 'Mit Musik läuft die Showmusik leise mit. So hört ihr sofort, ob Ohr und Anlage gleich laufen.';
/* Die Spuren mit Musik in media/ sind vor Version 3.4 gemischt. Seit 3.9 wird 0,9 s früher gedrückt, ihr Piepton käme also zu spät.
   Deshalb laufen bis zum Einbau neuer Spuren nur die Ansagen. Neu eingebaute Dateien heißen anders, dann ist die Wahl von selbst wieder da. */
const MUSIK_ALT = ['media/musik-62745fd134.bin', 'media/musik1-49903d942a.bin', 'media/musik2-639c425aec.bin'];
const HINT_ALT = 'Die Fassung mit Musik ist gerade aus: Ihr Piepton käme 0,9 s zu spät, weil die Drückzeiten seit Version 3.9 früher liegen. Sie kommt zurück, sobald sie neu eingebaut ist.';
let musikAlt = true;       // bis feststeht, welche Dateien eingebaut sind
const now = () => (Date.now() - E.t0) / 1000;
const pad2 = n => String(n).padStart(2, '0');
const hms = s => { s = Math.ceil(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad2(m) : m) + ':' + pad2(s % 60); };
const clockT = ms => { const d = new Date(ms); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`; };

/* ---------- Ton ---------- */
function loadAudio() {
  const art = opt.track === 'musik' && vault.has('team') ? 'musik' : 'ansagen', who = opt.who || '', want = art + who;   // who: '' = Spur für beide Sender
  if (E.audio && E.kind === want) return Promise.resolve(E.audio);
  if (E.loading && E.loading.kind === want) return E.loading.p;
  const seq = ++E.seq;
  const p = (async () => {
    let buf = null;
    if (art === 'musik') {
      try { buf = await vault.open('team', await vault.fileOf('musik' + who)); }
      catch (e) { store.set('track', 'ansagen'); toast('Die Tonspur mit Musik ließ sich nicht öffnen. Es laufen die Ansagen.'); }
    }
    const kind = (buf ? 'musik' : 'ansagen') + who;
    if (!buf) {
      const res = await fetch(`audio/regie_ansagen${who ? '_' + who : ''}.mp3`);
      if (!res.ok) throw new Error('fehlt');
      buf = await res.arrayBuffer();
    }
    if (seq !== E.seq) return E.loading ? E.loading.p : E.audio;      // inzwischen wurde eine andere Spur gewählt
    if (E.audio) E.audio.pause();
    if (E.url) URL.revokeObjectURL(E.url);
    E.url = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }));
    E.audio = new Audio(E.url); E.audio.preload = 'auto'; E.kind = kind; E.loading = null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* nicht überall vorhanden */ }
    return E.audio;
  })();
  E.loading = { kind: want, p };
  p.catch(() => { if (seq === E.seq) E.loading = null; });
  return p;
}
const soundFailed = () => toast('Der Ton ließ sich nicht starten. Der Countdown läuft ohne Ton weiter.');
/** Muss direkt im Antippen laufen: danach darf das Handy den Ton auch später von selbst starten. */
function unlockAudio() {
  const a = E.audio; if (!a || !opt.sound) return;
  const p = a.play(); if (p) p.then(() => { if (E.state !== 'run') { a.pause(); a.currentTime = 0; } }).catch(() => {});
}
function playFrom(t) {
  if (!opt.sound) return;
  const go = a => { if (E.state !== 'run') return; try { a.currentTime = Math.max(0, t == null ? now() : t); } catch (e) { /* noch nicht bereit */ } const p = a.play(); if (p) p.catch(soundFailed); };
  if (E.audio && !E.loading) go(E.audio); else loadAudio().then(go).catch(soundFailed);
}
/** Hält den Ton an der Uhr: nach einer Unterbrechung (Anruf, Ohrhörer getrennt) wieder an die richtige Stelle. */
function syncAudio() {
  const a = E.audio; if (!a || E.state !== 'run') return;
  if (!opt.sound) { if (!a.paused) a.pause(); return; }
  const t = now(); if (t >= P.regie.len || a.seeking || Date.now() - E.lastFix < 2500) return;
  if (a.paused) { E.lastFix = Date.now(); a.currentTime = t; const p = a.play(); if (p) p.catch(() => {}); }
  else if (Math.abs(a.currentTime - t) > 0.4) { E.lastFix = Date.now(); a.currentTime = t + 0.08; }
}

/* ---------- Bildschirm wach halten ---------- */
async function keepAwake() {
  try { if ('wakeLock' in navigator && !(E.wake && !E.wake.released)) E.wake = await navigator.wakeLock.request('screen'); } catch (e) { /* dann kann der Bildschirm ausgehen */ }
}
function letSleep() { if (E.wake) { E.wake.release().catch(() => {}); E.wake = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && E.state !== 'idle') { keepAwake(); syncAudio(); } });

/* ---------- Ablauf ---------- */
function setLive(on) { app().classList.toggle('live', on); }
function start(t0, probe) {
  clearInterval(E.timer);
  E.state = 'run'; E.probe = !!probe; E.t0 = t0; E.finished = false; E.lastFix = Date.now();
  setLive(true); keepAwake(); playFrom();
  E.timer = setInterval(() => { if (now() >= P.regie.len) stop(true); else syncAudio(); }, 400);
  if (ui) ui.enter();
}
function stop(finished) {
  clearInterval(E.timer); E.timer = 0;
  if (E.audio) { E.audio.pause(); try { E.audio.currentTime = 0; } catch (e) { /* egal */ } }
  letSleep(); setLive(false);
  E.state = 'idle'; E.finished = !!finished;
  if (ui) ui.enter();
}
function arm(at) {
  clearInterval(E.timer);
  E.state = 'armed'; E.armAt = at; E.finished = false;
  setLive(true); keepAwake();
  E.timer = setInterval(() => { if (Date.now() >= E.armAt) start(E.armAt, false); }, 30);
  if (ui) ui.enter();
}

/* ---------- Ansicht ---------- */
export async function mount({ view, setTop }) {
  const R = P.regie, END = R.len, C = 2 * Math.PI * 46;
  const COUNT = R.count || 3;      // ab so vielen Sekunden vor dem Piepton zählt die Stimme herunter
  vault.fileOf('musik').then(f => { musikAlt = MUSIK_ALT.includes(f); if (!musikAlt && ui) ui.enter(); }).catch(() => {});
  const cues = R.cues.map(c => ({ t: c.t, keys: c.keys.split('') }));
  const senderOf = k => P.KEY[k].sender;
  const senders = [...new Set(P.keys.map(k => k.sender))].sort();
  const whoOf = s => (P.keys.find(k => k.sender === s) || {}).who || 'Sender ' + s;     // wer den Sender hält
  const firstBeat = R.lead + P.show.t0;                        // Sekunden vom Start bis zum Knall um 0 Uhr
  /** Startzeit für einen Knall zur gewählten Uhrzeit, auf die volle Sekunde: so lässt sich die Musik im selben Moment starten. */
  const whole = Math.round(firstBeat), lateBy = firstBeat - whole;    // Start liegt volle Sekunden vor dem Knall, der Rest verschiebt den Knall
  const startFor = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); let at = d.getTime() - whole * 1000; if (at < Date.now() - 500) at += 864e5; return at; };
  const lateTxt = Math.abs(lateBy) < 0.05 ? 'genau auf die volle Minute' : de(Math.abs(lateBy), 1) + ' s ' + (lateBy > 0 ? 'nach' : 'vor') + ' der vollen Minute';
  const startClock = '23:59:' + pad2(60 - whole);                    // „los“ für den Knall um 0 Uhr
  const jointTxt = jointKnopfTxt();      // „Knopf B und später Knopf A“: Diese Knöpfe drücken beide im selben Moment
  const at0 = t => (Math.abs(t) < 0.05 ? 'um 0 Uhr' : t0Txt(t));
  let raf = 0, alive = true, sure = 0;

  setTop({ title: 'Show', big: true, sub: 'Countdown bis zum nächsten Drücken', right: `<button class="iconbtn" id="show-list" aria-label="Ablauf">${icon('list')}</button><button class="iconbtn" id="show-opt" aria-label="Optionen">${icon('gear')}</button>` });
  view.className = 'fixed';
  view.innerHTML = html`<div class="regie">
    <div class="ring-wrap"><div class="ring" id="ring">
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="46" fill="none" stroke-width="3"/><circle class="arc" id="arc" cx="50" cy="50" r="46" fill="none" stroke-width="3" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
      <div class="ring-in"><div class="ring-nr" id="rnr"></div><div class="ring-keys" id="rkeys"></div><div class="ring-time" id="rtime"></div><div class="ring-label" id="rlabel"></div></div>
    </div></div>
    <div class="hands"><div class="hand" id="hand1"><small>${esc(whoOf(1))} · Sender 1</small><b></b></div><div class="hand" id="hand2"><small>${esc(whoOf(2))} · Sender 2</small><b></b></div></div>
    <div class="timeline" id="tline" role="button" tabindex="0" aria-label="Ablauf ansehen"><div class="tl"><i id="tlbar" style="width:0"></i></div><div id="tlrows"></div></div>
    <div class="regie-meta"><span id="rclock"></span><span id="rmark"></span></div>
    <div class="regie-ctl" id="ctl"></div>
  </div>`;
  const kn = k => P.KEY[k].kn;
  /** Zeitleiste: je Sender eine Reihe mit seinen Knöpfen, so wie sie auf dem Sender stehen. Gefüllt = beide drücken im selben Moment.
      Mit eigenem Namen steht nur die eigene Reihe da. Die Striche stehen auf der echten Zeit. Liegen zwei Einsätze dicht beieinander, rücken nur die Schilder auseinander. */
  const tline = $('#tline', view), tlrows = $('#tlrows', view);
  function drawTimeline() {
    const rows = opt.who ? [opt.who] : senders, two = rows.length > 1;
    tline.classList.toggle('two', two); tline.dataset.who = opt.who;
    const own = rows.map(s => cues.map(c => ({ c, k: c.keys.find(k => senderOf(k) === s) })).filter(x => x.k));
    tlrows.innerHTML = rows.map((s, r) => (two ? `<span class="tl-who r${r}">${esc(whoOf(s))}</span>` : '') + own[r].map(({ c, k }) =>
      `<span class="tk tk2 r${r}" style="left:calc(var(--g) + (100% - var(--g)) * ${(c.t / END).toFixed(4)})"><span class="tkl"><span class="key sm knopf${c.keys.length > 1 ? '' : ' solo'}">${kn(k)}</span></span></span>`).join('')).join('');
    const W = (tline.getBoundingClientRect().width || 354) - (parseFloat(getComputedStyle(tline).getPropertyValue('--g')) || 0), HW = 11, GAP = 3;   // --g: Platz für die Namen links
    rows.forEach((s, r) => {
      const at = own[r].map(({ c }) => c.t / END * W), x = at.slice();
      for (let i = 0; i < x.length; i++) x[i] = Math.max(x[i], HW, i ? x[i - 1] + 2 * HW + GAP : 0);
      for (let i = x.length - 1; i >= 0; i--) x[i] = Math.min(x[i], i < x.length - 1 ? x[i + 1] - 2 * HW - GAP : W - HW);
      $$('.tk.r' + r + ' .tkl', tlrows).forEach((el, i) => { el.style.left = (x[i] - at[i]).toFixed(1) + 'px'; });
    });
  }
  drawTimeline();
  const ring = $('#ring', view), arc = $('#arc', view), rkeys = $('#rkeys', view), rnr = $('#rnr', view), rtime = $('#rtime', view), rlabel = $('#rlabel', view);
  const hands = { 1: $('#hand1', view), 2: $('#hand2', view) }, tlbar = $('#tlbar', view), rclock = $('#rclock', view), rmark = $('#rmark', view), ctl = $('#ctl', view);

  const mine = c => !opt.who || c.keys.some(k => senderOf(k) === opt.who);
  const markAt = t => { const m = t - R.lead; if (m < 0) return 'Gleich startet die Musik'; let name = ''; for (const [mt, n] of P.marks) if (m >= mt) name = n; return name === 'Countdown' ? 'Vorspiel und Countdown bis 0 Uhr' : name; };
  /** Kopf im Ring: groß der Knopf, wie er auf dem Sender steht, daneben das Wort der Ansage. Darüber, wer drückt. */
  const setCue = c => {
    const sig = c ? opt.who + c.keys.join('') : '-';
    if (rkeys.dataset.sig === sig) return;
    rkeys.dataset.sig = sig;
    if (!c) { rkeys.innerHTML = ''; rkeys.removeAttribute('aria-label'); rnr.textContent = ''; return; }
    const ks = opt.who ? c.keys.filter(x => senderOf(x) === opt.who) : c.keys, ls = [...new Set(ks.map(kn))];
    rkeys.innerHTML = ls.map(l => `<span class="key xl knopf">${l}</span>`).join('') + (ls.length === 1 && wieWort(ls[0]) ? `<span class="ring-wie">wie ${esc(wieWort(ls[0]))}</span>` : '');
    rkeys.setAttribute('aria-label', ls.map(l => 'Knopf ' + wie(l)).join(', '));
    if (opt.who) {
      const mit = c.keys.filter(x => senderOf(x) !== opt.who).map(x => whoOf(senderOf(x)));
      rnr.textContent = 'Dein Knopf' + (mit.length ? ' · mit ' + mit.join(' und ') : '');
    } else rnr.textContent = c.keys.length < 2 ? whoOf(senderOf(c.keys[0])) : ls.length === 1 ? 'Beide' : c.keys.map(k => `${whoOf(senderOf(k))} ${kn(k)}`).join(' · ');
  };
  const trackTxt = () => (!opt.sound ? 'Ohne Ton' : `Ton für ${opt.who ? whoOf(opt.who) : 'beide'}, ${opt.track === 'musik' && vault.has('team') ? 'mit Musik' : 'nur Ansagen'}`);
  const handTxt = (s, txt, cls) => { const h = hands[s]; if (h.dataset.c !== cls) { h.dataset.c = cls; h.className = 'hand' + (cls ? ' ' + cls : '') + (opt.who && opt.who !== s ? ' off' : ''); } const b = h.lastElementChild; if (b.textContent !== txt) b.textContent = txt; };

  function controls() {
    sure = 0;
    if (E.state === 'run' && E.probe) ctl.innerHTML = `<button class="btn line" type="button" id="jump">Zum nächsten Knopf</button><button class="btn" type="button" id="stop">${icon('stop')}Stopp</button>`;
    else if (E.state === 'run') ctl.innerHTML = `<button class="btn line" type="button" id="stop">${icon('stop')}Stopp</button>`;
    else if (E.state === 'armed') ctl.innerHTML = `<button class="btn line" type="button" id="stop">Abbrechen</button>`;
    else ctl.innerHTML = `<button class="btn" type="button" id="start">${icon('play')}Auf „los“ starten</button><button class="btn line" type="button" id="probe">Probelauf</button>`;
  }
  function idle() {
    const c = cues.find(mine);
    ring.className = 'ring'; arc.style.strokeDashoffset = C; rkeys.dataset.sig = '';
    if (E.finished) { setCue(null); rtime.innerHTML = icon('check', 'huge'); rlabel.textContent = opt.who ? 'Fertig. Sender ausschalten.' : 'Fertig. Beide Sender ausschalten.'; }
    else { setCue(c); rtime.innerHTML = `${Math.round(c.t)}<small> s</small>`; rlabel.textContent = 'vom Start bis zum ersten Drücken'; }
    for (const s of [1, 2]) { const n = cues.find(x => x.keys.some(k => senderOf(k) === s)), key = n.keys.find(k => senderOf(k) === s); hands[s].dataset.c = '?'; handTxt(s, `Knopf ${kn(key)}`, ''); }
    tlbar.style.width = '0'; rclock.textContent = `Start ${startClock} · ${mmss(P.show.dur)} lang`;
    rmark.textContent = trackTxt();
  }
  function paint() {
    raf = 0; if (!alive) return;
    if (E.state === 'armed') {
      const left = Math.max(0, (E.armAt - Date.now()) / 1000);
      ring.className = 'ring'; arc.style.strokeDashoffset = C * clamp(left / 60, 0, 1);
      setCue(cues.find(mine));
      rtime.innerHTML = left >= 60 ? hms(left) : `${Math.ceil(left)}<small> s</small>`;
      rlabel.textContent = 'bis zum Start um ' + clockT(E.armAt);
      rmark.textContent = 'Scharf geschaltet';
    } else if (E.state === 'run') {
      const t = Math.min(now(), END), i = cues.findIndex(c => mine(c) && t < c.t + R.beep), c = cues[i];
      tlbar.style.width = (t / END * 100).toFixed(2) + '%';
      rclock.textContent = `${mmss(Math.floor(t))} / ${mmss(END)}`; rmark.textContent = (E.probe ? 'Probelauf · ' : '') + markAt(t);
      if (!c) {
        ring.className = 'ring'; arc.style.strokeDashoffset = 0; setCue(null); rtime.innerHTML = icon('check', 'huge'); rlabel.textContent = opt.who ? 'Alle deine Knöpfe gedrückt.' : 'Alle Knöpfe gedrückt.';
      } else {
        const prev = cues.slice(0, i).reverse().find(mine), tp = prev ? prev.t + R.beep : 0, left = c.t - t;
        setCue(c);
        if (left <= 0) {
          ring.className = 'ring press'; arc.style.strokeDashoffset = C * clamp(1 + left / R.beep, 0, 1);
          rtime.textContent = 'DRÜCKEN'; rlabel.textContent = 'halten, bis der Ton endet';
        } else {
          ring.className = 'ring' + (left <= COUNT ? ' hot' : ''); arc.style.strokeDashoffset = C * (1 - clamp(left / (c.t - tp), 0, 1));
          rtime.innerHTML = left < 10 ? `${Math.floor(left)}<small>,${Math.floor(left * 10) % 10} s</small>` : left < 60 ? `${Math.ceil(left)}<small> s</small>` : mmss(left);
          rlabel.textContent = 'bis zum Drücken';
        }
      }
      for (const s of [1, 2]) {
        const n = cues.find(x => t < x.t + R.beep && x.keys.some(k => senderOf(k) === s));
        if (!n) { handTxt(s, 'fertig', ''); continue; }
        const key = n.keys.find(k => senderOf(k) === s), left = n.t - t;
        handTxt(s, left <= 0 ? `Knopf ${kn(key)} drücken` : `Knopf ${kn(key)} · ${left < 60 ? Math.ceil(left) + ' s' : mmss(left)}`, left <= 0 ? 'now' : left <= 8 ? 'next' : '');
      }
    } else return;
    raf = requestAnimationFrame(paint);
  }
  ui = { enter() { if (tline.dataset.who !== String(opt.who)) drawTimeline(); controls(); cancelAnimationFrame(raf); raf = 0; if (E.state === 'idle') idle(); else { rkeys.dataset.sig = ''; hands[1].dataset.c = hands[2].dataset.c = '?'; paint(); } $('#show-opt').hidden = $('#show-list').hidden = E.state !== 'idle'; } };
  ui.enter();
  if (opt.sound) loadAudio().catch(() => {});

  /** Der ganze Ablauf zum Nachlesen: Start, die Einsätze in der Reihenfolge des Drückens, die drei Lieder. */
  function rundown() {
    const perSender = senders.map(s => P.keys.filter(k => k.sender === s)), nPress = P.keys.length;
    const span = ks => { const ids = ks.map(k => k.id).sort(), run = ids.every((id, i) => !i || id.charCodeAt(0) === ids[i - 1].charCodeAt(0) + 1); return ids.length > 2 && run ? ids[0] + ' bis ' + ids[ids.length - 1] : ids.join(' und '); };
    const c0 = cues[0], l0 = [...new Set(c0.keys.map(kn))];
    const knall = c0.keys.length > 1 && l0.length === 1 ? 'Beide drücken Knopf ' + l0[0] : c0.keys.map(k => `${esc(whoOf(senderOf(k)))} drückt Knopf ${kn(k)}`).join(', ');
    const rows = cues.map(c => {
      const ks = c.keys.map(k => P.KEY[k]), k0 = ks[0], ls = [...new Set(ks.map(k => k.kn))];
      const hit = esc(String(k0.accn || '').replace(/\s*\(mit [A-H]\)/, ''));
      const wer = ks.length > 1 && ls.length === 1 ? [`Beide: Knopf ${esc(wie(ls[0]))}`] : ks.map(k => `${esc(k.who)}: Knopf ${esc(k.wie)}`);
      return `<div class="run-row">
        <span class="run-keys">${ls.map(l => `<span class="key knopf${ks.length > 1 ? '' : ' solo'}">${l}</span>`).join('')}</span>
        <span class="run-main"><b>Drücken ${at0(k0.press0)}</b>
          ${wer.map(w => `<span>${w}</span>`).join('')}
          <span>Zündet ${ks.length > 1 ? 'die Paletten ' + ks.map(k => `${k.id} (${esc(k.who)})`).join(' und ') : 'Palette ' + k0.id}</span>
          <span>Erster Schuss: ${hit}${Math.abs(k0.acc0) < 0.05 ? '' : ', ' + t0Txt(k0.acc0)}</span></span>
        <span class="run-end">${mmss(c.t)}<small>nach Start</small></span></div>`;
    });
    const songs = P.marks.map(([t, n]) => `<div class="result"><span>${esc(n === 'Countdown' ? 'Vorspiel und Countdown' : n)}${t > P.show.t0 + 0.05 ? `<small class="sub">${t0Txt(t - P.show.t0)}</small>` : ''}</span><span>${mmss(R.lead + t)}</span></div>`);
    openSheet({
      title: 'Ablauf',
      body: html`
        <div class="result"><span>Start („los“)<small class="sub">Handy und Showmusik im selben Moment, für den Knall um 0 Uhr</small></span><b>${startClock} Uhr</b></div>
        <div class="result"><span>Der Knall um 0 Uhr<small class="sub">${knall}. Der Knall fällt ${lateTxt}.</small></span><b>${de(firstBeat, 1)} s nach Start</b></div>
        <div class="result"><span>Länge der Show</span><b>${mmss(P.show.dur)}</b></div>
        ${P.show.film ? `<a class="btn line" href="${esc(P.show.film)}" target="_blank" rel="noopener" style="margin-top:14px">${icon('play')}Film der Show ansehen</a>
        <p class="small muted" style="margin-top:8px">Die ganze Show aus dem Simulator, auf YouTube. Braucht Netz.</p>` : ''}
        <h3 class="h2">${cues.length} Momente, ${perSender.every(ks => ks.length === perSender[0].length) ? 'jeder drückt ' + perSender[0].length + ' Knöpfe' : nPress + '-mal drücken'}</h3>
        <p class="small muted">Auf beiden Sendern stehen nur ${esc([...new Set(P.keys.map(k => k.kn))].sort().join(', ').replace(/, ([^,]*)$/, ' und $1'))}. Jeder Knopf zündet eine Palette: ${senders.map((s, i) => `bei ${esc(whoOf(s))} ${span(perSender[i])}`).join(', ')}.${jointTxt ? ` ${jointTxt} drückt ihr beide im selben Moment, jeder auf seinem Sender.` : ''} Vom Drücken bis zum ersten Schuss rechnet der Plan ${de(P.show.vorlauf, 1)} s.</p>
        <div class="run">${rows}</div>
        <h3 class="h2">Reihenfolge der Knöpfe</h3>
        <p class="small muted">Jeder drückt seine Knöpfe in dieser Reihenfolge, von links nach rechts. Gefüllte Knöpfe drückt ihr im selben Moment. Wer in den Optionen seinen Namen wählt, sieht und hört nur die eigenen Knöpfe.</p>
        ${orderTable()}
        <h3 class="h2">Musik</h3>
        ${songs}
        <p class="small muted" style="margin-top:12px">Die Zeiten rechts zählen ab dem Start. Die Ansage im Ohr nennt vor jedem Einsatz den Knopf, so wie er auf dem Sender steht: ${esc(wieAlle())}. Dann zählt sie ${COUNT === 5 ? 'fünf, vier, drei, zwei, eins' : 'drei, zwei, eins'}, und beim Piepton wird gedrückt. Bei „Beide Sender“ sagt sie auch, wer drückt.</p>`,
    });
  }

  function options() {
    const teamOpen = vault.has('team'), who = opt.who, track = opt.track === 'musik' && teamOpen ? 'musik' : 'ansagen';
    openSheet({
      title: 'Optionen',
      body: html`
        <p class="small muted">Wer drückt mit diesem Handy?</p>
        <div class="choice" id="o-who">${[[0, 'Beide Sender'], [1, esc(whoOf(1)) + ' · 1'], [2, esc(whoOf(2)) + ' · 2']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${who === v}">${l}</button>`).join('')}</div>
        <p class="small muted" style="margin:6px 0 0">Mit deinem Namen zeigt das Handy nur deine Knöpfe, und im Ohr läuft deine eigene Tonspur. Mit „Beide Sender“ kommen die Knöpfe von euch beiden, die Ansage nennt dann, wer drückt.</p>
        <p class="small muted" style="margin-top:16px">Tonspur im Ohr</p>
        <div class="choice" id="o-track"><button type="button" data-v="ansagen" aria-pressed="${track === 'ansagen'}">Nur Ansagen</button>${musikAlt ? '' : `<button type="button" data-v="musik" aria-pressed="${track === 'musik'}">Mit Musik</button>`}</div>
        <p class="small muted" style="margin:6px 0 10px" id="o-hint">${musikAlt ? HINT_ALT : teamOpen ? HINT_OPEN : 'Die Fassung mit Musik öffnet das Team-Passwort. Die Ansagen laufen immer.'}</p>
        <form class="pw" id="o-pw" autocomplete="off" hidden><input type="password" placeholder="Team-Passwort" aria-label="Team-Passwort" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"><button class="btn sm" type="submit">Öffnen</button></form>
        <p class="err" id="o-err" role="alert" hidden></p>
        <button class="opt" type="button" role="switch" aria-checked="${opt.sound}" id="o-sound"><span class="opt-main">Ton abspielen<small>Ansagen, Countdown und Piepton über Ohrhörer</small></span><span class="switch"></span></button>
        <h3 class="h2">Start zur Uhrzeit</h3>
        <p class="small muted">Das Handy startet von selbst zur vollen Sekunde, ${whole} s vor dem Knall. Die Showmusik an der Anlage muss im selben Moment starten: Der Knall um 0 Uhr liegt ${de(firstBeat, 1)} s nach dem Anfang der Musik.</p>
        <label class="field" style="margin-top:12px"><span>Der Knall um</span><input id="o-time" type="time" value="${store.get('beat', '00:00')}"></label>
        <div class="result" style="margin-top:14px"><span>Start („los“) für Handy und Musik<small class="sub">Der Knall fällt dann ${lateTxt}.</small></span><b id="o-start"></b></div>
        <button class="btn" type="button" id="o-arm" style="margin-top:14px">Scharf schalten</button>
        <h3 class="h2">So läuft es</h3>
        <div class="article"><ol class="do">
          <li>Ohrhörer rein, Lautstärke prüfen. Die App hält den Bildschirm wach.</li>
          <li>Auf „los“ tippen, im selben Moment startet die Showmusik an der Anlage. Es gibt keinen Vorlauf: Regie und Musik laufen von der ersten Sekunde an gleich. Start um ${startClock} bringt den Knall auf 0 Uhr.</li>
          <li>Mit zwei Handys: Jeder wählt oben seinen Namen. Beide stellen unter „Start zur Uhrzeit“ dieselbe Zeit ein und tippen „Scharf schalten“. Dann starten beide Handys von selbst im selben Moment.</li>
          <li>Der Ring läuft bis zum nächsten Drücken. Bei „DRÜCKEN“ und beim Piepton den Knopf drücken und halten, bis der Ton endet.</li>
          ${jointTxt ? `<li>${jointTxt} drückt ihr beide im selben Moment, jeder auf seinem Sender.</li>` : ''}
          <li>Nur drücken, wenn der Sperrbereich frei ist.</li>
        </ol></div>`,
      onMount(sheet, close) {
        const inp = $('#o-time', sheet), out = $('#o-start', sheet);
        const startAt = () => { const [h, m] = (inp.value || '00:00').split(':').map(Number); return startFor(h, m); };
        const show = () => { out.textContent = clockT(startAt()) + ' Uhr'; };
        inp.addEventListener('input', show); show();
        const pw = $('#o-pw', sheet), err = $('#o-err', sheet);
        const setTrack = v => { store.set('track', v); $$('#o-track button', sheet).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); loadAudio().catch(() => {}); if (ui) ui.enter(); };
        pw.addEventListener('submit', async e => {
          e.preventDefault();
          const field = $('input', pw), btn = $('button', pw);
          if (!field.value.trim() || btn.disabled) return;
          btn.disabled = true; err.hidden = true;
          try { await vault.unlock(field.value); } catch (x) { /* ohne Netz: Meldung unten */ }
          btn.disabled = false;
          if (vault.has('team')) { pw.hidden = true; $('#o-hint', sheet).textContent = HINT_OPEN; setTrack('musik'); toast('Tonspur mit Musik ist frei.'); }
          else { err.hidden = false; err.textContent = navigator.onLine ? 'Das Passwort passt nicht.' : 'Für das erste Öffnen braucht die App einmal Netz.'; field.select(); }
        });
        sheet.addEventListener('click', e => {
          const w = e.target.closest('#o-who button');
          if (w) { store.set('who', +w.dataset.v); $$('#o-who button', sheet).forEach(b => b.setAttribute('aria-pressed', b === w)); if (opt.sound) loadAudio().catch(() => {}); if (ui) ui.enter(); return; }
          const tr = e.target.closest('#o-track button');
          if (tr) {
            if (tr.dataset.v === 'musik' && !vault.has('team')) { pw.hidden = false; $('input', pw).focus(); return; }
            setTrack(tr.dataset.v); return;
          }
          const so = e.target.closest('#o-sound');
          if (so) { store.set('sound', !opt.sound); so.setAttribute('aria-checked', opt.sound); if (opt.sound) loadAudio().catch(() => {}); if (ui) ui.enter(); return; }
          if (e.target.closest('#o-arm')) { store.set('beat', inp.value || '00:00'); unlockAudio(); const at = startAt(); close(); arm(at); }
        });
      },
    });
  }

  const onClick = e => {
    if (e.target.closest('#start')) { start(Date.now(), false); return; }
    if (e.target.closest('#probe')) { start(Date.now(), true); return; }
    const st = e.target.closest('#stop');
    if (st) {
      if (E.state === 'run' && !E.probe && !sure) {      // mitten in der Show: erst nachfragen
        sure = setTimeout(() => { if (alive && E.state === 'run') controls(); }, 4000);
        st.classList.remove('line'); st.classList.add('danger'); st.textContent = 'Wirklich stoppen? Noch einmal tippen';
        return;
      }
      clearTimeout(sure); stop(false); return;
    }
    if (e.target.closest('#jump')) {
      const t = now(), c = cues.find(x => mine(x) && x.t - 8 > t);
      if (c) { E.t0 = Date.now() - (c.t - 8) * 1000; E.lastFix = 0; syncAudio(); }
    }
  };
  view.addEventListener('click', onClick);
  $('#show-opt').addEventListener('click', options);
  $('#show-list').addEventListener('click', rundown);
  tline.addEventListener('click', () => { if (E.state === 'idle') rundown(); });
  window.addEventListener('resize', drawTimeline);

  return () => { alive = false; ui = null; cancelAnimationFrame(raf); clearTimeout(sure); view.removeEventListener('click', onClick); window.removeEventListener('resize', drawTimeline); };
}
