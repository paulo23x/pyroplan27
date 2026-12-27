"""Misst Sprachclips, wo niemand zuhören kann: erkannter Text, Länge, Tempo, Tonhöhe, Pausen, Rauschen, Klangnote.

Der Text kommt per Spracherkennung zurück (Whisper über sherpa-onnx). Die Klangnote ist DNSMOS von Microsoft
(github.com/microsoft/DNS-Challenge, Ordner DNSMOS/DNSMOS): Sie fällt bei Störgeräuschen, Verzerrungen und dumpfem Klang.
Beide Modelle liegen unter REGIE_MODELLE (Unterordner whisper/ und dnsmos/).
"""
import difflib
import glob
import os
import re
from math import gcd

import numpy as np
from scipy.signal import resample_poly

MODELLE = os.environ.get('REGIE_MODELLE', os.path.expanduser('~/regie-modelle'))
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


def to16k(x, sr):
    g = gcd(int(sr), 16000)
    return resample_poly(x, 16000 // g, int(sr) // g).astype(np.float32) if sr != 16000 else x.astype(np.float32)


def frames(x, sr, win=0.01):
    n = int(win * sr)
    m = len(x) // n
    return np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(axis=1)) if m else np.zeros(0)


_rec = None


def transcribe(x, sr):
    global _rec
    if _rec is None:
        import sherpa_onnx
        m = glob.glob(os.path.join(MODELLE, 'whisper*', '**', '*encoder*.onnx'), recursive=True)[0]
        d = os.path.dirname(m) + '/'
        _rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=m, decoder=glob.glob(d + '*decoder*.onnx')[0], tokens=glob.glob(d + '*tokens.txt')[0],
                                                          language='de', task='transcribe', num_threads=4)
    pad = np.zeros(3200, np.float32)
    s = _rec.create_stream()
    s.accept_waveform(16000, np.concatenate([pad, to16k(x, sr), pad]))
    _rec.decode_stream(s)
    return s.result.text.strip()


def f0_track(x, sr):
    """Grundton je 10 ms in Hz (0 = stimmlos), einfache Autokorrelation."""
    y = to16k(x, sr).astype(np.float64)
    n, h, lo, hi = 640, 160, 16000 // 400, 16000 // 60
    laut = np.sqrt(np.mean(y ** 2)) + 1e-9
    out = []
    for i in range(0, max(1, len(y) - n), h):
        w = y[i:i + n] - y[i:i + n].mean()
        if np.sqrt(np.mean(w ** 2)) < 0.25 * laut:
            out.append(0.0)
            continue
        ac = np.correlate(w, w, 'full')[n - 1:]
        ac = ac / (ac[0] + 1e-12)
        k = lo + int(np.argmax(ac[lo:hi]))
        out.append(16000 / k if ac[k] > 0.55 else 0.0)
    return np.array(out)


def segmente(x, sr, min_gap, rel_db=-34.0, min_len=0.12):
    """Zerlegt an Pausen ab min_gap Sekunden. Rückgabe: (Anfang, Ende) in Sekunden je Stück."""
    e = frames(x, sr)
    if not len(e) or e.max() <= 0:
        return []
    idx = np.nonzero(e > e.max() * 10 ** (rel_db / 20))[0]
    segs, a, prev = [], int(idx[0]), int(idx[0])
    for i in idx[1:]:
        i = int(i)
        if (i - prev) * 0.01 > min_gap:
            segs.append((a, prev + 1))
            a = i
        prev = i
    segs.append((a, prev + 1))
    return [(a * 0.01, b * 0.01) for a, b in segs if (b - a) * 0.01 >= min_len]


_dns = None


def dnsmos(x, sr):
    """Klangnoten 1 bis 5: sig (Sprache), bak (Hintergrund), ovr (gesamt). Vorverarbeitung wie in dnsmos_local.py."""
    global _dns
    import onnxruntime as ort
    if _dns is None:
        so = ort.SessionOptions()
        so.intra_op_num_threads = 2
        _dns = ort.InferenceSession(os.path.join(MODELLE, 'dnsmos', 'sig_bak_ovr.onnx'), so)
    a = to16k(x, sr)
    n = int(9.01 * 16000)
    while len(a) < n:
        a = np.append(a, a)
    res = []
    for i in range(max(int(np.floor(len(a) / 16000) - 9.01) + 1, 1)):
        seg = a[i * 16000:i * 16000 + n]
        if len(seg) == n:
            res.append(_dns.run(None, {'input_1': seg[np.newaxis, :].astype(np.float32)})[0][0])
    s, b, o = np.mean(res, axis=0)
    return {'sig': round(float(np.poly1d([-0.08397278, 1.22083953, 0.0052439])(s)), 2), 'bak': round(float(np.poly1d([-0.13166888, 1.60915514, -0.39604546])(b)), 2),
            'ovr': round(float(np.poly1d([-0.06766283, 1.11546468, 0.04602535])(o)), 2)}


def measure(x, sr, text=None):
    """Alle Messwerte eines Clips. Mit text auch Tempo (Buchstaben je Sekunde Sprechzeit) und Übereinstimmung des erkannten Texts."""
    e = frames(x, sr)
    idx = np.nonzero(e > e.max() * 10 ** (-38 / 20))[0]
    y = x[int(idx[0] * 0.01 * sr):int((idx[-1] + 1) * 0.01 * sr)] if len(idx) else x
    e2 = frames(y, sr, 0.02)
    akt = e2[e2 > e2.max() * 0.1]
    rms = float(np.sqrt((akt ** 2).mean())) if len(akt) else 0.0
    stuecke = segmente(y, sr, 0.0, -35.0, 0.0)
    pausen = [b[0] - a[1] for a, b in zip(stuecke, stuecke[1:])]
    f0 = f0_track(y, sr)
    v = f0[f0 > 0]
    m = {'dur': round(len(y) / sr, 3), 'peak': round(float(np.abs(x).max()), 3), 'rms': round(rms, 4),
         'f0': round(float(np.median(v)), 1) if len(v) else 0.0, 'f0_lo': round(float(np.percentile(v, 10)), 1) if len(v) else 0.0,
         'f0_hi': round(float(np.percentile(v, 90)), 1) if len(v) else 0.0,
         'pause_max': round(max(pausen), 2) if pausen else 0.0, 'pause_sum': round(sum(pausen), 2),
         'floor_db': round(20 * float(np.log10((np.percentile(e, 5) + 1e-7) / (rms + 1e-7))), 1) if len(e) else 0.0}
    m.update(dnsmos(x, sr))
    m['asr'] = transcribe(x, sr)
    if text is not None:
        buchstaben = len(re.sub(r'[^a-zäöüß]', '', text.lower()))
        m['cps'] = round(buchstaben / max(m['dur'] - m['pause_sum'], 0.05), 1)
        m['sim'] = round(difflib.SequenceMatcher(None, norm(m['asr']), norm(text)).ratio(), 3)
    return m
