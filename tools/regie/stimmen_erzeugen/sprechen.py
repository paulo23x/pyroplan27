#!/usr/bin/env python3
"""Spricht die Sätze einer Stimme in mehreren Fassungen (Qwen3-TTS Base, Stimme aus der Sprechprobe).

Ohne --alle nur die Sätze aus ansagen.py, für die in stimmen/N/ noch kein Clip liegt: So bleibt alles Vorhandene, wie es ist.
Mit --alle jeden Satz und das Zählen (in drei Schreibweisen, je vier Fassungen). waehlen.py sucht danach je Satz die beste
Fassung aus. Vorhandene Dateien im Fassungen-Ordner bleiben, ein abgebrochener Lauf macht dort weiter.

Aufruf:  sprechen.py STIMME(1|2) SPRECHPROBE FASSUNGEN-ORDNER [--alle] [Fassungen je Satz, Standard 3]
Braucht: Python 3.12 mit qwen-tts, das Modell unter REGIE_MODELLE/qwen-base. Ohne Grafikkarte rund 4 s Rechenzeit je Sekunde Ton.
"""
import hashlib
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
sys.path.insert(0, os.path.dirname(HERE))
import ansagen as A              # noqa: E402
from entwerfen import MODELLE, PROBE  # noqa: E402

ZAEHLEN = {'count_p': 'Fünf. Vier. Drei. Zwei. Eins.', 'count_k': 'Fünf, vier, drei, zwei, eins.', 'count_e': 'Fünf … vier … drei … zwei … eins.'}
STAPEL = int(os.environ.get('REGIE_STAPEL', '6'))      # so viele Sätze rechnet das Modell auf einmal


def auftraege(stimme, n, alle):
    namen = A.plan(os.path.join(ROOT, 'data', 'plan.json'))['namen']
    index = os.path.join(os.path.dirname(HERE), 'stimmen', str(stimme), 'index.json')
    da = {} if alle or not os.path.exists(index) else json.load(open(index, encoding='utf-8'))['clips']
    jobs = [{'id': hashlib.sha1(t.encode()).hexdigest()[:12], 'text': t, 'seeds': list(range(1, n + 1))} for t in A.texte(namen)[stimme] if t not in da]
    if '#5' not in da:
        jobs += [{'id': k, 'text': t, 'seeds': [1, 2, 3, 4]} for k, t in ZAEHLEN.items()]
    return jobs


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--alle']
    stimme, probe, out = int(args[0]), args[1], args[2]
    jobs = auftraege(stimme, int(args[3]) if len(args) > 3 else 3, '--alle' in sys.argv)
    if not jobs:
        raise SystemExit('Für alle Sätze liegt schon ein Clip in stimmen/. Mit --alle wird alles neu gesprochen.')
    import numpy as np
    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(os.cpu_count() or 4)
    model = Qwen3TTSModel.from_pretrained(os.path.join(MODELLE, 'qwen-base'), device_map='cpu', dtype=torch.float32)
    ref, rsr = sf.read(probe, dtype='float32', always_2d=True)
    with torch.inference_mode():
        vorlage = model.create_voice_clone_prompt(ref_audio=(ref.mean(axis=1), rsr), ref_text=PROBE, x_vector_only_mode=False)
    os.makedirs(out, exist_ok=True)
    log_pfad = os.path.join(out, 'takes.json')
    log = json.load(open(log_pfad, encoding='utf-8')) if os.path.exists(log_pfad) else {}
    todo = [(j, s) for j in jobs for s in j['seeds'] if not os.path.exists(os.path.join(out, f"{j['id']}_s{s}.wav"))]
    todo.sort(key=lambda js: -len(js[0]['text']))      # ähnlich lange Sätze zusammen, so rechnet ein Stapel nicht unnötig lange
    for k in range(0, len(todo), STAPEL):
        teil = todo[k:k + STAPEL]
        texte = [j['text'] for j, _ in teil]
        torch.manual_seed(teil[0][1] * 1000 + k)
        t = time.time()
        with torch.inference_mode():
            wavs, sr = model.generate_voice_clone(text=texte, language=['German'] * len(texte), voice_clone_prompt=vorlage,
                                                  max_new_tokens=int(max(map(len, texte)) * 2.3) + 40)
        for (j, s), w in zip(teil, wavs):
            datei = f"{j['id']}_s{s}.wav"
            sf.write(os.path.join(out, datei), np.asarray(w, dtype=np.float32), sr)
            log.setdefault(j['id'], {'text': j['text'], 'takes': {}})['takes'][str(s)] = {'file': datei, 'dur': round(len(w) / sr, 3)}
        with open(log_pfad, 'w', encoding='utf-8') as f:
            json.dump(log, f, ensure_ascii=False, indent=1)
        print(f'{min(k + STAPEL, len(todo))}/{len(todo)} in {time.time() - t:.0f} s  {texte[0][:50]}', flush=True)
