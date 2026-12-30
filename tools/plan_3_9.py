#!/usr/bin/env python3
"""Zieht data/plan.json von Stand 3.8 auf 3.9: fünf Weco Mosaik im Finale und 6 cm Zündschnur bis zum Effekt.

  Palette D: Fünf Weco Mosaik (16 Schuss, 20 s, F2), zur selben Zeit wie bis 3.2 die Big Bang: durch die
         Strophe bis kurz vor den letzten lauten Teil. Ihr alter Platz an der Hinterkante ist seit 3.3 belegt, deshalb stehen sie
         hintereinander am rechten Rand. Sie stehen gerade: Links von ihnen stehen andere Batterien, und in Kipprichtung darf in
         derselben Reihe nichts stehen. Sie hängen an einem eigenen Visco-Stück, das vorn am Sammler des Wzór beginnt.
         Alle vorhandenen Teile und Stücke der Palette bleiben, wie sie sind.
  Vorlauf: Die Zündschnur der Teile ist bis zum Effekt eher 6 als 5 cm lang (gemessen am 30.12.). Das sind 5,4 statt 4,5 s, also
         kommen alle Drückzeiten 0,9 s früher. Effekte, Visco-Längen und Musik bleiben gleich.

Läuft nach tools/plan_3_8.py. Ein zweiter Lauf ändert nichts. Danach die Tonspuren neu bauen:
  python3 tools/regie/build_regie.py, python3 tools/plan_3_4.py, python3 tools/regie/check_regie.py

Aufruf:  python3 tools/plan_3_9.py
"""
from plan_hilfe import ITEM, KEY, VS, Y, ZONE, battery, d, finish, snake, step, tape, visco

if not any(i['short'] == 'Yin' for i in d['items']):
    raise SystemExit('Zuerst tools/plan_3_8.py laufen lassen.')
if any(i['short'] == 'Mosaik' for i in d['items']):
    raise SystemExit('data/plan.json hat den Stand 3.9 schon.')

# ---------- Palette D: fünf Mosaik am rechten Rand ----------
X, RAND = 0.5, 0.585                        # Mitte der Kartons, Schnur außen am Rand
ECKE = [0.405, Y, -30.136]                  # vorn rechts, dort biegt der Sammler D-P-c2 nach hinten ab
ids = [f'i{186 + n}' for n in range(5)]
fuse = {f['id']: f for f in d['fuses']}
c2 = fuse['D-P-c2']
assert ECKE in c2['pts']

v5 = visco('D-P-v5', [ECKE, [RAND, Y, ECKE[2]]], 35 * VS, c2['r1'], 'D-P-c2', ids, 5)
v5['pts'] = snake(v5['pts'][0], v5['pts'][1], v5['bcm'], 1)
zs = [round(-30.25 - 0.13 * n, 3) for n in range(5)]
c5 = tape('D-P-c5', 'coll', [[RAND, Y, ECKE[2]], [RAND, Y, zs[-1]]], ids, v5['r1'], 'D-P-v5', 'D-P-n5')
neu = []
for iid, z in zip(ids, zs):
    b = battery(iid, 'Weco Mosaik', 'Mosaik', 'Weco', (0.08, 0.08, 0.1), [4, 4], 16, X, z, 'S', 'Rand', 'D', v5['r1'], 20.0, 0.0,
                'fünf Mosaik gleichzeitig: Knistersterne in Gold, Grün und Rot bis kurz vor den letzten lauten Teil',
                'geschätzt (16 Schuss)', fx='Knister', fpz=z, node='D-P-n5', fz='D-P-c5')
    b['fp'][0], b['f3'] = RAND, False
    neu.append(b)

zone = ZONE['D-P']
zone['items'] += ids
zone['chain'].append(step(v5))
at = max(i for i, f in enumerate(d['fuses']) if f.get('zone') == 'D-P') + 1
d['fuses'][at:at] = [v5, c5]
at = max(i for i, n in enumerate(d['nodes']) if n['zone'] == 'D-P') + 1
d['nodes'].insert(at, {'id': 'D-P-n5', 'ch': 'D', 'zone': 'D-P', 'k': 5, 'dl': v5['r1'], 't': v5['r1'], 'items': ids, 'vi': 'D-P-v5'})
d['items'] += neu
d['show']['n_eff'] += 1

# ---------- Vorlauf: 6 cm Zündschnur bis zum Effekt ----------
S = d['show']
alt = S['vorlauf']
S['einheit_cm'] = 6
S['vorlauf_einheit'] = round(6 * VS, 2)
S['vorlauf'] = round(S['vorlauf_anz'] + S['vorlauf_tm'] + S['vorlauf_einheit'], 2)
frueher = round(S['vorlauf'] - alt, 2)
assert frueher == 0.9
for k in d['keys']:
    k['press'], k['press0'] = round(k['press'] - frueher, 2), round(k['press0'] - frueher, 2)
    assert abs(k['press'] + S['vorlauf'] - k['base']) < 0.011, k['id']
for c in d['regie']['cues']:
    c['t'] = round(c['t'] - frueher, 2)
    c['sayT'] = round(c['sayT'] - frueher, 3)
    assert all(KEY[x]['press'] == c['t'] for x in c['keys'])
finish('D')
