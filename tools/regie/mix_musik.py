#!/usr/bin/env python3
"""Mischt die Showmusik leise unter die drei Regie-Spuren: die Fassung „Mit Musik“ der App.

Die Musik gehört nicht ins Projekt, denn es ist öffentlich. Sie kommt von außen, und das Ergebnis geht in einen Ordner
außerhalb des Projekts. Erst verschlossen (siehe unten) kommen die Spuren nach media/.
  - Die Musik läuft 21,5 dB leiser, als sie in der Datei steht: so leise wie in den Spuren vor Version 3.4.
    Das gilt für die fertige Spur. Der MP3-Kodierer nimmt alles noch etwas zurück, das wird vorher ausgeglichen
    und am Ende nachgemessen.
  - Von jeder Ansage bis nach dem Piepton geht sie weitere 8 dB zurück. Zwischen den Zählwörtern bleibt sie unten,
    damit sie nicht im Sekundentakt auf- und abschwillt.
  - Die Musik beginnt regie.lead Sekunden nach dem Start der Spur (im Plan zurzeit 0).
  - Die Ansagen selbst sind dieselben wie in audio/, aus denselben Clips gebaut.

Schreibt ZIELORDNER/musik.mp3 (beide Sender), musik1.mp3 (Zünderkit 1), musik2.mp3 (Zünderkit 2) und
ZIELORDNER/Musik_verschliessen.html. Diese Seite verschließt die drei Spuren im Browser mit dem Team-Passwort.
Danach: python3 tools/regie/musik_einbauen.py ERGEBNISDATEI, python3 tools/build_sw.py.

Aufruf:  python3 tools/regie/mix_musik.py MUSIKDATEI ZIELORDNER
Braucht: numpy, scipy, soundfile und ffmpeg.
"""
import base64
import json
import os
import subprocess
import sys
import tempfile

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import ansagen as A        # noqa: E402
import build_regie as B    # noqa: E402

SR = B.SR
KBPS = 96
MUSIK_DB = -21.5      # Musik in der fertigen Spur gegenüber der Datei (beide Kanäle gemittelt)
DUCK_DB = -8.0        # zusätzlich, solange gesprochen, gezählt oder gepiept wird
ANSAGEN = 0.94        # die Ansagen etwas zurück gegenüber den Spuren ohne Musik, damit mit der Musik nichts übersteuert
VOR, NACH = 0.30, 0.30    # so lange vor dem ersten und nach dem letzten Ton ist die Musik schon und noch unten
RAMPE = 0.30          # Dauer des Übergangs
HALTEN = 3.0          # Pausen bis zu dieser Länge überbrückt die Absenkung
NAMEN = {'': 'musik', '1': 'musik1', '2': 'musik2'}


def musik_laden(pfad):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def absenkung(ev, n):
    """Verlauf der Absenkung über die Spur: 0 = Musik normal, 1 = Musik ganz unten. ev sind die Töne der Spur."""
    stuecke = []
    for t, c, *_ in sorted(ev, key=lambda e: e[0]):
        a, b = t - VOR, t + len(c) / SR + NACH
        if stuecke and a - stuecke[-1][1] < HALTEN:
            stuecke[-1][1] = max(stuecke[-1][1], b)
        else:
            stuecke.append([a, b])
    r = 1000                                                    # Stützstellen je Sekunde, dazwischen geradlinig
    m = int(np.ceil(n / SR * r)) + 1
    s = np.zeros(m, dtype=np.float32)
    for a, b in stuecke:      # die Rampe liegt ganz außerhalb des Stücks: unten ist die Musik, bevor der Ton beginnt
        s[max(0, int((a - RAMPE / 2) * r)):min(m, int((b + RAMPE / 2) * r))] = 1.0
    k = np.hanning(int(RAMPE * r) | 1)
    s = np.clip(np.convolve(s, k / k.sum(), mode='same'), 0.0, 1.0)
    return np.interp(np.arange(n) / SR, np.arange(m) / r, s).astype(np.float32), stuecke


def kodierer_pegel(kbps):
    """Auf welchen Bruchteil der MP3-Kodierer alles zurücknimmt. LAME tut das bei fester Bitrate, damit beim Abspielen
    nichts übersteuert: bis 160 kbit/s auf das 0,95-Fache, also um 0,45 dB. Gemessen an einem Sinuston."""
    x = (0.25 * np.sin(2 * np.pi * 1000 * np.arange(2 * SR) / SR)).astype(np.float32)
    with tempfile.TemporaryDirectory() as tmp:
        ziel = os.path.join(tmp, 'ton.mp3')
        B.encode(x, ziel, kbps=kbps)
        y = B.decode(ziel)
    a, b = SR // 2, 3 * SR // 2
    return float(np.sqrt((y[a:b] ** 2).mean() / (x[a:b] ** 2).mean()))


def mischen(ansagen, ev, musik, lead, k):
    """Rückgabe: Mischung, die Musik an ihrem Platz in der Spur, Verlauf der Absenkung, abgesenkte Stücke."""
    n = len(ansagen)
    m = np.zeros(n, dtype=np.float32)
    i = int(round(lead * SR))
    m[i:i + len(musik)] = musik[:max(0, n - i)]
    s, stuecke = absenkung(ev, n)
    gain = 10 ** ((MUSIK_DB + DUCK_DB * s) / 20) / k
    return (ANSAGEN * ansagen + gain * m).astype(np.float32), m, s, stuecke


def nachmessen(ziel, ansagen, m, s, faktor):
    """Wie laut die Musik in der fertigen Spur gegenüber der Datei ist, in dB: frei und unter den Ansagen.
    Dazu werden die Ansagen abgezogen und halbe Sekunden der Spur mit der Musik verglichen."""
    y = B.decode(ziel)
    n = min(len(y), len(m))
    rest = y[:n] - faktor * ansagen[:n]
    w = SR // 2
    werte = {0: [], 1: []}
    for i in range(0, n - w, w):
        x, lo, hi = m[i:i + w], float(s[i:i + w].min()), float(s[i:i + w].max())
        e = float(np.dot(x, x))
        if e > 1e-4 * w and (hi == 0.0 or lo == 1.0):
            werte[int(lo)].append(float(np.dot(x, rest[i:i + w])) / e)
    return [20 * np.log10(max(float(np.median(v)), 1e-6)) if v else float('nan') for v in (werte[0], werte[1])]


def seite(out, dateien):
    """Legt die Seite zum Verschließen neben die Spuren: Vorlage aus tools/, dazu die Spuren und das Schlossverzeichnis."""
    vorlage = open(os.path.join(ROOT, 'tools', 'musik_verschliessen.html'), encoding='utf-8').read()
    paket = {'locks': json.load(open(os.path.join(ROOT, 'data', 'locks.json'), encoding='utf-8')),
             'spuren': {name: base64.b64encode(open(pfad, 'rb').read()).decode() for name, pfad in dateien.items()}}
    marke = '<script type="application/json" id="paket">null</script>'
    if marke not in vorlage:
        raise SystemExit('In tools/musik_verschliessen.html fehlt die Stelle für das Paket.')
    ziel = os.path.join(out, 'Musik_verschliessen.html')
    with open(ziel, 'w', encoding='utf-8') as f:
        f.write(vorlage.replace(marke, '<script type="application/json" id="paket">' + json.dumps(paket, separators=(',', ':')).replace('<', '\\u003c') + '</script>'))
    return ziel


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    quelle, out = sys.argv[1], os.path.abspath(sys.argv[2])
    if os.path.splitdrive(out)[0] == os.path.splitdrive(ROOT)[0] and os.path.commonpath([out, ROOT]) == ROOT:
        raise SystemExit('Der Zielordner liegt im Projekt. Die Musik darf dort nur verschlossen liegen: bitte einen Ordner außerhalb wählen.')
    plan = A.plan(os.path.join(ROOT, 'data', 'plan.json'))
    lead = json.load(open(os.path.join(ROOT, 'data', 'plan.json'), encoding='utf-8'))['regie'].get('lead', 0.0)
    musik = musik_laden(quelle)
    print(f'Musik: {len(musik) / SR:.3f} s, beginnt {lead} s nach dem Start der Spur ({plan["len"]} s)')
    os.makedirs(out, exist_ok=True)
    k = kodierer_pegel(KBPS)
    print(f'Der MP3-Kodierer nimmt bei {KBPS} kbit/s alles um {-20 * np.log10(k):.2f} dB zurück, das ist ausgeglichen.')
    dateien = {}
    for name, (ansagen, ev) in B.bauen(plan).items():
        mix, m, s, stuecke = mischen(ansagen, ev, musik, lead, k)
        ziel = os.path.join(out, NAMEN[name] + '.mp3')
        spitze, f = B.encode(mix, ziel, kbps=KBPS), 1.0
        if spitze >= 0.97:      # MP3 schwingt über: die ganze Spur etwas leiser und noch einmal
            f = 0.94 / spitze
            spitze = B.encode(mix * f, ziel, kbps=KBPS)
        frei, unten = nachmessen(ziel, ansagen, m, s, f * k * ANSAGEN)
        dateien[NAMEN[name]] = ziel
        print(f"{NAMEN[name]}.mp3: {os.path.getsize(ziel)} Bytes, Spitze {spitze:.2f}, Musik {frei:.1f} dB, unter den Ansagen {unten:.1f} dB "
              f"({len(stuecke)}-mal abgesenkt, zusammen {sum(b - a for a, b in stuecke):.0f} s)")
    print('Seite zum Verschließen:', seite(out, dateien))


if __name__ == '__main__':
    main()
