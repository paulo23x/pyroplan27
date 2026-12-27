#!/usr/bin/env python3
"""Zieht data/plan.json von Stand 3.3 auf 3.4: neue Ansagen, Zählen ab fünf, Film der Show.

  Regie: Die Stimme zählt vor jedem Piepton fünf, vier, drei, zwei, eins (bisher drei, zwei, eins) und nennt die Knöpfe
         als A wie Alpha, B wie Bravo, C wie Charlie, D wie Dora. Die Texte und ihre Zeiten stehen in
         tools/regie/ablauf.json. Diese Datei schreibt tools/regie/build_regie.py, wenn es die Tonspuren baut.
         Im Plan steht wie bisher die Spur für beide Sender.
  Show:  Link zum Film der Show (aus dem Simulator, auf YouTube).

Drückzeiten, Paletten und Zündschnüre bleiben gleich.

Läuft nach tools/plan_3_3.py. Ein zweiter Lauf ändert nichts, solange ablauf.json gleich bleibt.

Aufruf:  python3 tools/plan_3_4.py
"""
import json
import os

from plan_hilfe import PLAN, ROOT, d

FILM = 'https://youtu.be/4WZzFhR2nC0'

if not any(i['short'] == 'Wzór' and i['ch'] == 'D' for i in d['items']):
    raise SystemExit('Zuerst tools/plan_3_3.py laufen lassen.')

ab = json.load(open(os.path.join(ROOT, 'tools/regie/ablauf.json'), encoding='utf-8'))
R = d['regie']
if {c['keys']: c['t'] for c in R['cues']} != ab['cues'] or R['len'] != ab['len']:
    raise SystemExit('tools/regie/ablauf.json passt nicht zu den Drückzeiten im Plan: erst tools/regie/build_regie.py laufen lassen.')

beide = ab['spuren']['']                     # die Spur für beide Sender
R['count'] = ab['zaehlen_ab']
R['intro'] = [[e['t'], e['text']] for e in beide if e['art'] in ('intro', 'min', '30', 'nach', 'ende')]
for c in R['cues']:
    P = c['t']
    gleich = [e for e in beide if e['art'] == 'gleich' and P - 20 < e['t'] < P]
    c['say'], c['sayT'] = ' '.join(e['text'] for e in gleich), gleich[0]['t']
d['show']['film'] = FILM

neu = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
if neu == open(PLAN, encoding='utf-8').read():
    raise SystemExit('data/plan.json hat den Stand 3.4 schon.')
with open(PLAN, 'w', encoding='utf-8') as f:
    f.write(neu)
print('data/plan.json: Zählen ab', R['count'], '·', len(R['intro']), 'Ansagen ·', len(R['cues']), 'Einsätze · Film', FILM)
