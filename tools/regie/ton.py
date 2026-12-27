"""Helfer für die Regie-Spuren: laden, schneiden, Lautstärke, Betonungspunkt, Piepton."""
from math import gcd

import numpy as np
import soundfile as sf
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

SR = 48000


def load(pfad, sr=SR):
    x, s = sf.read(pfad, dtype='float32', always_2d=True)
    x = x.mean(axis=1)
    if s != sr:
        g = gcd(int(s), sr)
        x = resample_poly(x, sr // g, int(s) // g).astype(np.float32)
    return x


def frames(x, win=0.01, sr=SR):
    """Lautstärke je Fenster (Effektivwert)."""
    n = int(win * sr)
    m = len(x) // n
    return np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(axis=1)) if m else np.zeros(0)


def trim(x, sr=SR, rel_db=-38.0, pre=0.012, post=0.06):
    """Stille vorn und hinten weg. Schwelle relativ zum lautesten 10-ms-Stück."""
    e = frames(x, 0.01, sr)
    if not len(e) or e.max() <= 0:
        return x
    idx = np.nonzero(e > e.max() * 10 ** (rel_db / 20))[0]
    a = max(0, int(idx[0] * 0.01 * sr) - int(pre * sr))
    b = min(len(x), int((idx[-1] + 1) * 0.01 * sr) + int(post * sr))
    return x[a:b].copy()


def fade(x, sr=SR, fin=0.004, fout=0.03):
    x = x.copy()
    a, b = int(fin * sr), int(fout * sr)
    if a:
        x[:a] *= np.linspace(0, 1, a, dtype=np.float32)
    if b:
        x[-b:] *= np.linspace(1, 0, b, dtype=np.float32)
    return x


def highpass(x, sr=SR, f=70.0):
    return sosfiltfilt(butter(2, f, 'highpass', fs=sr, output='sos'), x).astype(np.float32)


def active_rms(x, sr=SR):
    """Lautstärke der gesprochenen Teile, Pausen zählen nicht mit."""
    e = frames(x, 0.02, sr)
    if not len(e):
        return 0.0
    act = e[e > e.max() * 0.1]
    return float(np.sqrt((act ** 2).mean())) if len(act) else 0.0


def rotate(x, sr=SR, f=400.0, q=0.7, stages=4):
    """Phasendreher, wie ihn Rundfunk-Prozessoren für Sprache nutzen: vier Allpässe hintereinander. Der Klang bleibt
    gleich, aber die einseitig hohen Spitzen der Stimme werden flacher. So lässt sich lauter aussteuern, ohne viel zu
    begrenzen. 400 Hz ergab bei beiden Stimmen die flachsten Spitzen (verglichen mit 150 bis 500 Hz)."""
    w = 2 * np.pi * f / sr
    al, c = np.sin(w) / (2 * q), np.cos(w)
    sos = np.array([[(1 - al) / (1 + al), -2 * c / (1 + al), 1.0, 1.0, -2 * c / (1 + al), (1 - al) / (1 + al)]] * stages)
    return sosfilt(sos, x).astype(np.float32)


# Bewertungsfilter nach ITU-R BS.1770 für 48 kHz: hebt den Bereich an, in dem das Ohr empfindlich ist
K_SOS = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1.0, -1.69065929318241, 0.73248077421585],
                  [1.0, -2.0, 1.0, 1.0, -1.99004745483398, 0.99007225036621]])


def loudness(x, sr=SR):
    """Lautheit eines Satzes nach ITU-R BS.1770 in LUFS. Pausen zählen nicht mit."""
    assert sr == 48000
    y = sosfilt(K_SOS, x.astype(np.float64)) ** 2
    n, h = int(0.4 * sr), int(0.1 * sr)
    if len(y) < n:
        return -0.691 + 10 * np.log10(y.mean() + 1e-12)
    ms = np.array([y[i:i + n].mean() for i in range(0, len(y) - n + 1, h)])
    ms = ms[ms > 10 ** ((-70 + 0.691) / 10)]
    if not len(ms):
        return -70.0
    ms = ms[ms > ms.mean() * 0.1]
    return -0.691 + 10 * np.log10(ms.mean())


def momentary(x, sr=SR, win=0.2):
    """Lautheit des lautesten Stücks von 200 ms in LUFS: so laut wirkt die betonte Silbe."""
    assert sr == 48000
    y = sosfilt(K_SOS, x.astype(np.float64)) ** 2
    n = min(int(win * sr), len(y))
    c = np.cumsum(np.concatenate([[0.0], y]))
    return -0.691 + 10 * np.log10((c[n:] - c[:-n]).max() / n + 1e-12)


def limit(y, ceiling=0.92, sr=SR, win=0.012):
    """Vorausschauender Begrenzer: senkt die Lautstärke rund um eine Spitze kurz und weich ab, statt sie abzuschneiden.
    Das Fenster ist länger als eine Stimmperiode, damit die Absenkung über einen lauten Vokal ruhig bleibt."""
    a = np.abs(y)
    if not len(a) or a.max() <= ceiling:
        return y.astype(np.float32)
    n = int(win * sr) | 1
    g = np.minimum(1.0, ceiling / np.maximum(a, 1e-9))
    g = uniform_filter1d(minimum_filter1d(g, n, mode='nearest'), n, mode='nearest')
    return (y * g).astype(np.float32)


LUFS = -15.0       # Lautheit der Ansagen, so laut wie die Spuren vor Version 3.4
CEILING = 0.92     # höchste Spitze. Unter 1, weil MP3 beim Abspielen etwas über die Vorlage hinausschwingt


def normalize(x, lufs=LUFS, ceiling=CEILING, sr=SR):
    """Bringt einen Satz auf die gemeinsame Lautheit. Der Begrenzer nimmt nur die höchsten Spitzen zurück."""
    return limit(x * 10 ** ((lufs - loudness(x, sr)) / 20), ceiling, sr)


def match_words(words, level, ceiling=CEILING, sr=SR, spare=1.5):
    """Zählwörter: alle gleich laut, gemessen an der betonten Silbe. level ist deren gewünschte Lautheit in LUFS.
    Der Begrenzer darf höchstens spare dB wegnehmen. Bräuchte das lauteste Wort mehr, werden alle zusammen leiser,
    nie ein einzelnes: Sonst klänge etwa „Eins“ leiser als „Fünf“."""
    gain = [10 ** ((level - momentary(w, sr)) / 20) for w in words]
    over = max(np.abs(w).max() * g for w, g in zip(words, gain)) / (ceiling * 10 ** (spare / 20))
    return [limit(w * g / max(over, 1.0), ceiling, sr) for w, g in zip(words, gain)]


def vowel_onset(x, sr=SR, lo=80.0, hi=1200.0, hop=0.002, win=0.016, part=0.5, merge=0.012):
    """Betonungspunkt eines Zählworts in Sekunden ab Clipanfang: der Moment, in dem sein Vokal einsetzt.
    Gemessen wird die Lautstärke zwischen 80 und 1200 Hz (Grundton und erster Formant, also jeder Vokal, aber kein
    f, s oder z). Der Vokal ist das Stück mit der meisten Energie über der halben Höchstlautstärke, sein Anfang ist
    der Betonungspunkt. Ein kurzer Vorschlag davor zählt nicht dazu: Bei „Drei“ ist es das a, nicht das r."""
    y = sosfiltfilt(butter(4, [lo, hi], 'bandpass', fs=sr, output='sos'), x)
    n, h = int(win * sr), int(hop * sr)
    env = np.array([np.sqrt((y[i:i + n] ** 2).mean()) for i in range(0, max(1, len(y) - n), h)])
    if not len(env) or env.max() <= 0:
        return 0.0
    on = np.concatenate([[False], env >= part * env.max(), [False]])
    start, end = np.nonzero(on[1:] & ~on[:-1])[0], np.nonzero(~on[1:] & on[:-1])[0]
    runs = []
    for a, b in zip(start, end):
        if runs and (a - runs[-1][1]) * hop < merge:      # ein Einbruch von wenigen Millisekunden trennt nicht
            runs[-1][1] = b
        else:
            runs.append([a, b])
    a, b = max(runs, key=lambda r: env[r[0]:r[1]].sum())
    return a * hop + win / 2


def beep(freq=1200.0, dur=1.0, amp=0.64, sr=SR, ramp=0.005):
    t = np.arange(int(dur * sr)) / sr
    y = amp * np.sin(2 * np.pi * freq * t).astype(np.float32)
    r = int(ramp * sr)
    y[:r] *= np.linspace(0, 1, r)
    y[-r:] *= np.linspace(1, 0, r)
    return y.astype(np.float32)
