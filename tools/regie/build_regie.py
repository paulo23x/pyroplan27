#!/usr/bin/env python3
"""Baut die drei Regie-Spuren (beide Sender, Zünderkit 1, Zünderkit 2) aus den Sprachclips in tools/regie/stimmen/.

Was gesagt wird, steht in ansagen.py. Die Drückzeiten kommen aus data/plan.json.
  - Der Piepton beginnt genau zur Drückzeit.
  - Davor zählt die Stimme fünf, vier, drei, zwei, eins. Jedes Zählwort liegt so, dass sein Vokal genau auf der
    vollen Sekunde vor dem Piepton einsetzt. So klingt das Zählen gleichmäßig, egal wie lang ein Wort ist.
  - „Gleich …“ kommt 10 s vor dem Piepton, die Vorwarnungen 30 und 60 s vorher.
Ändern sich die Drückzeiten im Plan, reicht ein neuer Lauf. Für einen neuen Satz oder Namen muss erst ein Clip in
stimmen/ dazukommen (siehe README.md in diesem Ordner).

Schreibt audio/regie_ansagen.mp3, audio/regie_ansagen_1.mp3, audio/regie_ansagen_2.mp3 und tools/regie/ablauf.json.
Danach: python3 tools/plan_3_4.py (Texte im Plan), python3 tools/regie/check_regie.py, python3 tools/build_sw.py.

Aufruf:  python3 tools/regie/build_regie.py [ZIELORDNER]      (ohne Ordner: audio/)
Braucht: numpy, scipy, soundfile und ffmpeg.
"""
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import ansagen as A  # noqa: E402
import ton as T      # noqa: E402

SR = T.SR
GAP = 0.40        # Pause zwischen zwei Sätzen einer Ansage
MIN_GAP = 0.18    # kleinster Abstand zwischen zwei beliebigen Tönen
START = 0.40      # die Einleitung beginnt kurz nach dem Start
NACH = 1.5        # „nach“ kommt so lange nach dem Ende des Pieptons
ENDE = 4.0        # der Schlusssatz beginnt so lange vor dem Ende der Spur
ZAHL_PLUS = 4.0   # ein Zählwort ist so viel lauter als ein ganzer Satz im Mittel: wie dessen betonte Silben


def encode(mix, ziel, kbps=64):
    """Schreibt die Spur als MP3 und gibt die Spitze zurück, die beim Abspielen wirklich herauskommt."""
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'spur.wav')
        sf.write(wav, mix, SR, subtype='PCM_16')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k',
                        '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', ziel], check=True)
    return float(np.abs(decode(ziel)).max())


def decode(pfad):
    """Die Spur so, wie sie beim Abspielen herauskommt."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def bauen(plan):
    """Setzt die drei Spuren aus den Clips zusammen. Rückgabe je Spur: (Signal, Töne).
    Ein Ton ist (Start in s, Signal, Text, Stimme, Art)."""
    vdir = {v: os.path.join(HERE, 'stimmen', str(v)) for v in (1, 2)}
    idx = {v: json.load(open(os.path.join(d, 'index.json'), encoding='utf-8'))['clips'] for v, d in vdir.items()}
    cache = {}

    def roh(v, text):
        if text not in idx[v]:
            raise SystemExit(f'Für Stimme {v} fehlt der Clip: {text}')
        return T.rotate(T.trim(T.highpass(T.load(os.path.join(vdir[v], idx[v][text])))))

    def clip(v, text):
        if (v, text) not in cache:
            cache[(v, text)] = T.fade(T.normalize(roh(v, text)))
        return cache[(v, text)]

    for v in (1, 2):    # die fünf Zählwörter einer Stimme gemeinsam aussteuern
        zahlen = range(A.ZAEHLEN_AB, 0, -1)
        for n, w in zip(zahlen, T.match_words([roh(v, f'#{n}') for n in zahlen], T.LUFS + ZAHL_PLUS)):
            cache[(v, f'#{n}')] = T.fade(w)

    N = int(round(plan['len'] * SR))
    piep = T.beep(dur=plan['beep'])
    spuren = {}
    for name, sp in A.spuren(plan['namen']).items():
        ev = []   # (Start in s, Signal, Text, Stimme, Art)

        def folge(teile, ab, art):
            t = ab
            for v, text in teile:
                c = clip(v, text)
                ev.append((t, c, text, v, art))
                t += len(c) / SR + GAP
            return t - GAP

        intro_ende = folge(sp['intro'], START, 'intro')
        erster = min(sp['cues'], key=lambda k: plan['cues'][k])
        for keys, c in sp['cues'].items():
            P = plan['cues'][keys]
            zahl_ab = None
            for n in range(A.ZAEHLEN_AB, 0, -1):
                w = clip(c['v'], f'#{n}')
                ab = P - n - T.vowel_onset(w)
                ev.append((ab, w, f'#{n}', c['v'], 'zahl'))
                zahl_ab = ab if zahl_ab is None else zahl_ab
            gleich_ab = P - (A.ZAEHLEN_AB + 5)
            if keys == erster:
                gleich_ab = max(gleich_ab, intro_ende + 0.5)
            gleich_ende = folge(c['gleich'], gleich_ab, 'gleich')
            if gleich_ende > zahl_ab - 0.30:
                raise SystemExit(f"Spur '{name}', Einsatz {keys}: die Ansage endet bei {gleich_ende:.2f}, das Zählen beginnt bei {zahl_ab:.2f}")
            if '30' in c:
                folge(c['30'], P - 30, '30')
            if 'min' in c:
                folge(c['min'], P - 60, 'min')
            if 'nach' in c:
                folge(c['nach'], P + plan['beep'] + NACH, 'nach')
            ev.append((P, piep, 'PIEP ' + keys, 0, 'piep'))
        folge(sp['ende'], plan['len'] - ENDE, 'ende')
        ev.sort(key=lambda e: e[0])
        for a, b in zip(ev, ev[1:]):
            a_ende = a[0] + len(a[1]) / SR
            if b[0] - a_ende < MIN_GAP:
                raise SystemExit(f"Spur '{name}': '{a[2]}' (bis {a_ende:.2f}) und '{b[2]}' (ab {b[0]:.2f}) liegen zu dicht")
        mix = np.zeros(N, dtype=np.float32)
        for t, c, text, v, art in ev:
            i = int(round(t * SR))
            if i < 0 or i + len(c) > N:
                raise SystemExit(f"Spur '{name}': '{text}' passt nicht in die Spur ({t:.2f} s)")
            mix[i:i + len(c)] += c
        spuren[name] = (mix, ev)
    return spuren


def bericht(ev):
    return [{'t': round(t, 3), 'end': round(t + len(c) / SR, 3), 'text': text, 'v': v, 'art': art} for t, c, text, v, art in ev]


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'audio')
    plan = A.plan(os.path.join(ROOT, 'data', 'plan.json'))
    os.makedirs(out, exist_ok=True)
    report = {}
    for name, (mix, ev) in bauen(plan).items():
        ziel = os.path.join(out, 'regie_ansagen' + ('_' + name if name else '') + '.mp3')
        spitze = encode(mix, ziel)
        if spitze >= 0.97:      # MP3 schwingt über: die ganze Spur etwas leiser und noch einmal
            spitze = encode(mix * (0.94 / spitze), ziel)
        report[name] = bericht(ev)
        print(f"Spur '{name or 'beide'}': {len(ev)} Töne, {os.path.getsize(ziel)} Bytes, Spitze {spitze:.2f}")
    ablauf = os.path.join(HERE if len(sys.argv) < 2 else out, 'ablauf.json')
    with open(ablauf, 'w', encoding='utf-8') as f:
        json.dump({'len': plan['len'], 'beep': plan['beep'], 'zaehlen_ab': A.ZAEHLEN_AB, 'cues': plan['cues'], 'spuren': report}, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()
