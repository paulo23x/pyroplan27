#!/usr/bin/env python3
"""Entwirft eine Stimme aus einer Beschreibung (Qwen3-TTS VoiceDesign) und spricht damit die Sprechprobe.

Die Probe ist später die Vorlage, mit der sprechen.py alle Sätze in derselben Stimme spricht.
Die Beschreibung auf Englisch schreiben: Deutsche Beschreibungen trafen im Versuch die Stimmlage nicht.
Je Startwert entsteht eine andere Stimme. Mehrere erzeugen, mit messen.py vergleichen, anhören, eine wählen.

Aufruf:  entwerfen.py ZIELORDNER NAME "BESCHREIBUNG" STARTWERT [STARTWERT ...]
Braucht: Python 3.12 mit qwen-tts, das Modell unter REGIE_MODELLE/qwen-voicedesign. Ohne Grafikkarte rund 40 s je Probe.
"""
import os
import sys
import time

PROBE = 'Achtung, hier ist die Regie. In dreißig Sekunden kommt dein nächster Knopf. Bleib ruhig stehen und warte auf den Piepton.'
MODELLE = os.environ.get('REGIE_MODELLE', os.path.expanduser('~/regie-modelle'))      # Ordner mit den Modellen, siehe ../README.md

if __name__ == '__main__':
    import numpy as np
    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel
    out, name, beschreibung = sys.argv[1:4]
    torch.set_num_threads(os.cpu_count() or 4)
    model = Qwen3TTSModel.from_pretrained(os.path.join(MODELLE, 'qwen-voicedesign'), device_map='cpu', dtype=torch.float32)
    os.makedirs(out, exist_ok=True)
    for seed in map(int, sys.argv[4:]):
        torch.manual_seed(seed)
        t = time.time()
        with torch.inference_mode():
            wavs, sr = model.generate_voice_design(text=PROBE, language='German', instruct=beschreibung, max_new_tokens=int(len(PROBE) * 2.3) + 40)
        ziel = os.path.join(out, f'{name}_s{seed}.wav')
        sf.write(ziel, np.asarray(wavs[0], dtype=np.float32), sr)
        print(f'{ziel}: {len(wavs[0]) / sr:.1f} s Ton in {time.time() - t:.0f} s', flush=True)
