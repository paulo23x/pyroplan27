#!/usr/bin/env python3
"""Prüft die gebauten Regie-Spuren gegen data/plan.json und ablauf.json.

  - Länge der Spur wie im Plan, keine übersteuerte Stelle nach dem Dekodieren.
  - Jeder Piepton beginnt zur Drückzeit (Toleranz 4 ms).
  - Jedes Zählwort setzt auf seiner vollen Sekunde ein (Toleranz 20 ms).
  - Mit --text: Jede Ansage wird per Spracherkennung zurückgelesen und mit dem Soll-Text verglichen.
    Dafür braucht es sherpa-onnx und ein Whisper-Modell; der Ordner steht in der Umgebungsvariable REGIE_WHISPER.

Aufruf:  python3 tools/regie/check_regie.py [ORDNER mit den mp3 und ablauf.json] [--text]
Braucht: numpy, scipy, soundfile und ffmpeg.
"""
import difflib
import glob
import json
import os
import re
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import ton as T  # noqa: E402

ZAHLEN = {'dreißig': '30', 'zwanzig': '20', 'vier': '4', 'eine': '1', 'fünf': '5', 'drei': '3', 'zwei': '2', 'eins': '1'}
# Schreibweisen, die die Spracherkennung für Buchstaben und Namen wählt
GLEICH = [(r'\bah? wie\b', 'a wie'), (r'\bbe+h? wie\b', 'b wie'), (r'\b(ce+h?|ze+h?|tse+h?) wie\b', 'c wie'), (r'\bde+h? wie\b', 'd wie'),
          (r'\balfa\b', 'alpha'), (r'\b(tscharli|tscharlie|charly|charli|scharli)\b', 'charlie')]


def norm(s):
    s = re.sub(r'[^a-zäöüß0-9 ]', ' ', s.lower())
    s = ' '.join(ZAHLEN.get(w, w) for w in s.split())
    for muster, ersatz in GLEICH:
        s = re.sub(muster, ersatz, s)
    return s


def decode(pfad, sr):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    text = '--text' in sys.argv
    out = args[0] if args else os.path.join(ROOT, 'audio')
    rep = json.load(open(os.path.join(HERE if not args else out, 'ablauf.json'), encoding='utf-8'))
    plan = json.load(open(os.path.join(ROOT, 'data', 'plan.json'), encoding='utf-8'))['regie']
    rec = None
    if text:
        import sherpa_onnx
        m = os.environ['REGIE_WHISPER'].rstrip('/') + '/'
        rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=glob.glob(m + '*encoder*.onnx')[0], decoder=glob.glob(m + '*decoder*.onnx')[0],
                                                         tokens=glob.glob(m + '*tokens.txt')[0], language='de', task='transcribe', num_threads=4)
    bad = 0
    soll = {c['keys']: c['t'] for c in plan['cues']}
    if soll != rep['cues'] or plan['len'] != rep['len']:
        bad += 1
        print('ablauf.json passt nicht zu den Drückzeiten in data/plan.json: Spuren neu bauen.')
    for name, events in rep['spuren'].items():
        pfad = os.path.join(out, 'regie_ansagen' + ('_' + name if name else '') + '.mp3')
        x48, x16 = decode(pfad, 48000), decode(pfad, 16000)
        spitze = float(np.abs(x48).max())
        print(f'== {os.path.basename(pfad)}: {len(x48) / 48000:.3f} s, Spitze {spitze:.2f}')
        if abs(len(x48) / 48000 - rep['len']) > 0.06:
            bad += 1
            print(f"   LÄNGE {len(x48) / 48000:.3f} s statt {rep['len']} s")
        if spitze >= 0.99:
            bad += 1
            print('   ÜBERSTEUERT')
        w_zahl = w_piep = 0.0
        for e in events:
            if e['art'] == 'piep':
                P = e['t']
                seg = x48[int((P - 0.05) * 48000):int((P + 0.05) * 48000)]
                d = int(np.argmax(np.abs(seg) > 0.12)) / 48000 - 0.05
                w_piep = max(w_piep, abs(d))
                if abs(d) > 0.004:
                    bad += 1
                    print(f"   PIEPTON {e['text']} beginnt {d * 1000:+.1f} ms neben der Drückzeit")
            elif e['art'] == 'zahl':
                n = int(e['text'][1:])
                seg = x48[int((e['t'] - 0.02) * 48000):int((e['end'] + 0.02) * 48000)]
                P = min(t for t in rep['cues'].values() if t > e['t'])
                d = e['t'] - 0.02 + T.vowel_onset(seg) - (P - n)
                w_zahl = max(w_zahl, abs(d))
                if abs(d) > 0.02:
                    bad += 1
                    print(f'   ZAHL {n} vor {P}: Vokal {d * 1000:+.0f} ms neben der Sekunde')
            elif rec is not None:
                s = rec.create_stream()
                s.accept_waveform(16000, x16[max(0, int((e['t'] - 0.2) * 16000)):int((e['end'] + 0.2) * 16000)])
                rec.decode_stream(s)
                r = difflib.SequenceMatcher(None, norm(s.result.text), norm(e['text'])).ratio()
                if r < 0.9:
                    bad += 1
                    print(f"   TEXT {e['t']:7.2f} ({r:.2f}) soll: {e['text']}\n                      ist:  {s.result.text.strip()}")
        print(f'   Zählwörter: größte Abweichung {w_zahl * 1000:.0f} ms · Pieptöne: größte Abweichung {w_piep * 1000:.1f} ms')
    print('Auffälligkeiten:', bad)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
