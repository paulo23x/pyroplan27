#!/usr/bin/env python3
"""Zieht data/plan.json von Stand 3.4 auf 3.5: Namen der Knöpfe und der Module.

  Knöpfe: Auf beiden Sendern stehen nur A, B, C und D. Die Wörter dazu (A wie Alpha, B wie Bravo, C wie Charlie,
          D wie Dora) stehen jetzt auch im Plan, unter regie.wie. So zeigt die App dasselbe, was die Stimme sagt.
          Quelle ist tools/regie/ansagen.py.
  Module: Die vier Module heißen 1a, 1b, 2a und 2b. Die Ziffer ist das Zünderkit, also der Sender. Modul a
          schaltet dort die Knöpfe A und B, Modul b die Knöpfe C und D.

Drückzeiten, Paletten, Zündschnüre und Ansagen bleiben gleich.

Läuft nach tools/plan_3_4.py. Ein zweiter Lauf ändert nichts.

Aufruf:  python3 tools/plan_3_5.py
"""
import json
import os
import sys

from plan_hilfe import KEY, PLAN, ROOT, d

sys.path.insert(0, os.path.join(ROOT, 'tools/regie'))
from ansagen import WIE  # noqa: E402

R = d['regie']
if R.get('count') != 5 or not d['show'].get('film'):
    raise SystemExit('Zuerst tools/plan_3_4.py laufen lassen.')

# Knöpfe: Jedes Wort muss genau so in den Ansagen des Plans stehen. Sonst zeigt die App etwas anderes, als die Stimme sagt.
knoepfe = sorted({'ABCD'[k['knopf'] - 1] for k in d['keys']})
if knoepfe != sorted(WIE):
    raise SystemExit(f'Im Plan gibt es die Knöpfe {knoepfe}, tools/regie/ansagen.py nennt Wörter für {sorted(WIE)}.')
gesagt = ' '.join([t for _, t in R['intro']] + [c['say'] for c in R['cues']])
for k, w in WIE.items():
    if f'Knopf {k} wie {w}' not in gesagt:
        raise SystemExit(f'Die Ansagen im Plan nennen Knopf {k} nicht als „{k} wie {w}“: '
                         'erst tools/regie/build_regie.py und tools/plan_3_4.py laufen lassen.')
R['wie'] = {k: WIE[k] for k in sorted(WIE)}

# Module: je Sender nach dem ersten Knopf sortiert, den sie schalten
for s in sorted({m['sender'] for m in d['modules']}):
    eigene = sorted((m for m in d['modules'] if m['sender'] == s), key=lambda m: min(KEY[c]['knopf'] for c in m['chs']))
    for i, m in enumerate(eigene):
        m['name'] = f"{s}{'abcd'[i]}"

neu = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
if neu == open(PLAN, encoding='utf-8').read():
    raise SystemExit('data/plan.json hat den Stand 3.5 schon.')
with open(PLAN, 'w', encoding='utf-8') as f:
    f.write(neu)
print('data/plan.json: Knöpfe', ', '.join(f'{k} wie {w}' for k, w in R['wie'].items()),
      '· Module', ', '.join(f"{m['name']} (Sender {m['sender']}: Palette {' und '.join(sorted(m['chs']))})" for m in d['modules']))
