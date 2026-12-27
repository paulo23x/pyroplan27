#!/usr/bin/env python3
"""Wählt je Satz die beste Fassung aus, schneidet das Zählen in einzelne Wörter und legt alles nach tools/regie/stimmen/N/.

Es zählt, was sich messen lässt (siehe messen.py): Der erkannte Text muss stimmen, Tempo und Tonlage sollen zu den
anderen Sätzen der Stimme passen, lange Löcher und schlechte Klangnoten kosten Punkte. Beim Zählen gewinnt die Fassung
mit gleich langen, gleich lauten Wörtern, ruhiger Tonhöhe und sauberen Pausen dazwischen.
Alle Messwerte stehen danach in stimmen/N/auswahl.json. Anhören ersetzt das nicht.
Clips für Sätze, zu denen im Fassungen-Ordner nichts liegt, bleiben unverändert.

Aufruf:  waehlen.py STIMME(1|2) FASSUNGEN-ORDNER SPRECHPROBE.wav "BESCHREIBUNG der Stimme"
Braucht: numpy, scipy, soundfile, sherpa-onnx, onnxruntime und die Modelle unter REGIE_MODELLE (whisper/, dnsmos/).
"""
import hashlib
import json
import os
import re
import statistics
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import messen as M                # noqa: E402
from entwerfen import PROBE       # noqa: E402

REIHE = (5, 4, 3, 2, 1)
VORLIEBE = {'count_p': 3.0, 'count_e': 1.5, 'count_k': 0.0}      # einzeln und fest gesprochene Zahlen bevorzugt


def note(text, m, tempo, tonlage):
    s = -400 * max(0.0, 0.97 - m['sim'])                              # falscher oder fehlender Text
    s -= 30 * abs(m['cps'] - tempo) / tempo                            # Tempo wie die anderen Sätze
    s -= 25 * max(0.0, m['pause_max'] - (0.75 if re.search(r'[.:,] ', text) else 0.45))   # lange Löcher
    if m['f0'] > 0:
        s -= 20 * abs(m['f0'] - tonlage) / tonlage                     # Tonlage wie die anderen Sätze
    if m['f0_lo'] > 0:
        s -= 6 * max(0.0, m['f0_hi'] / m['f0_lo'] - 2.0)                # überdrehte Melodie
    s -= 0.3 * max(0.0, m['floor_db'] + 45)                            # Rauschen
    s += 12 * (m['ovr'] - 3.3)                                         # Klangnote
    return round(s, 2)


def zaehlen(x, sr, pid, tonlage, klang):
    """Zerlegt eine Zähl-Fassung in fünf Wörter. Rückgabe: (Note, Wörter, Messwerte) oder (None, None, Messwerte)."""
    asr = M.transcribe(x, sr)
    segs = M.segmente(x, sr, 0.14)
    info = {'asr': asr, 'wörter': len(segs)}
    if M.norm(asr).split() != [str(n) for n in REIHE] or len(segs) != 5:
        return None, None, info
    # Schnitt in der Mitte jeder Pause: so bleiben leise Anfänge (f, z) und das Ausklingen beim richtigen Wort
    grenzen = [max(0.0, segs[0][0] - 0.05)] + [(segs[k][1] + segs[k + 1][0]) / 2 for k in range(4)] + [min(len(x) / sr, segs[4][1] + 0.12)]
    words = [x[int(a * sr):int(b * sr)] for a, b in zip(grenzen, grenzen[1:])]
    dauer = [b - a for a, b in segs]
    pausen = [segs[k + 1][0] - segs[k][1] for k in range(4)]
    f0 = []
    for w in words:
        f = M.f0_track(w, sr)
        f0.append(float(np.median(f[f > 0])) if (f > 0).any() else 0.0)
    laut = [float(np.sqrt((w ** 2).mean())) for w in words]
    s = -40 * sum(max(0.0, 0.28 - d) + max(0.0, d - 0.75) for d in dauer)      # Wortlängen
    s -= 30 * float(np.std(laut) / (np.mean(laut) + 1e-9))                        # gleich laut
    s -= 25 * (max(f0) - min(f0)) / tonlage if min(f0) > 0 else 20                # ruhige Tonhöhe
    s -= 15 * sum(max(0.0, 0.16 - g) for g in pausen)                             # sauber trennbar
    s += VORLIEBE.get(pid, 0.0) + 12 * (klang - 3.3)
    info.update({'note': round(float(s), 2), 'längen': [round(d, 2) for d in dauer], 'pausen': [round(g, 2) for g in pausen], 'f0': [round(f, 1) for f in f0], 'ovr': klang})
    return float(s), words, info


def main():
    stimme, src, probe, beschreibung = sys.argv[1:5]
    out = os.path.join(os.path.dirname(HERE), 'stimmen', stimme)
    os.makedirs(out, exist_ok=True)
    takes = json.load(open(os.path.join(src, 'takes.json'), encoding='utf-8'))
    cache_pfad = os.path.join(src, 'messung.json')
    cache = json.load(open(cache_pfad, encoding='utf-8')) if os.path.exists(cache_pfad) else {}

    def lade(datei):
        return sf.read(os.path.join(src, datei), dtype='float32')

    rows = []
    for pid, p in takes.items():
        if pid.startswith('count_'):
            continue
        for t in p['takes'].values():
            if t['file'] not in cache:
                cache[t['file']] = M.measure(*lade(t['file']), p['text'])
                json.dump(cache, open(cache_pfad, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            rows.append((pid, t['file'], p['text'], cache[t['file']]))
    def alt(name, leer):
        pfad = os.path.join(out, name)
        return json.load(open(pfad, encoding='utf-8')) if os.path.exists(pfad) else leer

    index, bericht, pruefen = alt('index.json', {'clips': {}})['clips'], alt('auswahl.json', {'sätze': {}, 'zählen': {}}), 0
    # Tempo und Tonlage der Stimme: beim ersten Lauf aus allen Sätzen, später gilt der gemerkte Wert
    tempo = bericht.get('tempo') or statistics.median(m['cps'] for *_, m in rows)
    tonlage = bericht.get('tonlage') or statistics.median(m['f0'] for *_, m in rows if m['f0'] > 0)
    bericht.update({'tempo': tempo, 'tonlage': tonlage})
    je = {}
    for pid, datei, text, m in rows:
        je.setdefault(pid, []).append((note(text, m, tempo, tonlage), datei, text, m))
    for lst in je.values():
        lst.sort(key=lambda r: -r[0])
        n, datei, text, m = lst[0]
        x, sr = lade(datei)
        ziel = hashlib.sha1(text.encode()).hexdigest()[:12] + '.flac'
        sf.write(os.path.join(out, ziel), x, sr, subtype='PCM_16')
        index[text] = ziel
        bericht['sätze'][text] = {'gewählt': datei, 'note': n, **{k: m[k] for k in ('sim', 'asr', 'dur', 'cps', 'f0', 'pause_max', 'ovr')},
                                  'andere': [{'datei': r[1], 'note': r[0], 'sim': r[3]['sim'], 'asr': r[3]['asr'], 'ovr': r[3]['ovr']} for r in lst[1:]]}
        if m['sim'] < 0.95:
            pruefen += 1
        print(f"{n:7.1f}  sim {m['sim']:.2f}  {m['dur']:5.2f} s  {m['cps']:4.1f} Z/s  f0 {m['f0']:5.1f}  Klang {m['ovr']:.2f}  {text[:52]:52s} | {m['asr'][:64]}{'  <<< TEXT PRÜFEN' if m['sim'] < 0.95 else ''}")

    beste = None
    for pid, p in takes.items():
        if not pid.startswith('count_'):
            continue
        for t in p['takes'].values():
            x, sr = lade(t['file'])
            key = t['file'] + '#ovr'
            if key not in cache:
                cache[key] = M.dnsmos(x, sr)['ovr']
            s, words, info = zaehlen(x, sr, pid, tonlage, cache[key])
            bericht['zählen'][t['file']] = info
            print('Zählen', t['file'], json.dumps(info, ensure_ascii=False))
            if s is not None and (beste is None or s > beste[0]):
                beste = (s, t['file'], words, sr)
    json.dump(cache, open(cache_pfad, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if beste is not None:
        for n, w in zip(REIHE, beste[2]):
            sf.write(os.path.join(out, f'zahl{n}.flac'), w, beste[3], subtype='PCM_16')
            index[f'#{n}'] = f'zahl{n}.flac'
        bericht['zählen']['gewählt'] = beste[1]
    elif '#5' not in index:
        raise SystemExit('Keine brauchbare Zähl-Fassung gefunden')
    x, sr = sf.read(probe, dtype='float32')
    sf.write(os.path.join(out, 'referenz.flac'), x, sr, subtype='PCM_16')
    with open(os.path.join(out, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump({'clips': index}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(os.path.join(out, 'stimme.json'), 'w', encoding='utf-8') as f:
        json.dump({'modell': 'Qwen3-TTS 12Hz 1.7B (VoiceDesign für die Sprechprobe, Base für die Sätze)', 'beschreibung': beschreibung, 'sprechprobe': 'referenz.flac', 'text_der_sprechprobe': PROBE},
                  f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(os.path.join(out, 'auswahl.json'), 'w', encoding='utf-8') as f:
        json.dump(bericht, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f"{len(index)} Clips in {out}, Zählen aus {bericht['zählen'].get('gewählt')}, {pruefen} Sätze zum Prüfen, Tempo {tempo:.1f} Z/s, Tonlage {tonlage:.0f} Hz")


if __name__ == '__main__':
    main()
