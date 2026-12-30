#!/usr/bin/env python3
"""Zieht data/plan.json von Stand 3.8 auf 3.9: fünf Weco Mosaik auf Palette C und 6 cm Zündschnur bis zum Effekt.

  Palette C: Fünf Weco Mosaik (16 Schuss, 20 s, F2) als Fächer auf Keilen in der Lücke zwischen der vorderen Reihe (Godny, Screaming
         Gold 100) und den Crossettes. Sie kommen in der zweiten Hälfte des letzten Refrains dazu und enden mit den Godny. Ihr
         Visco-Stück beginnt am Sammler des linken Godny. Alle vorhandenen Teile und Stücke der Palette bleiben, wie sie sind.
         C·P·4 heißt es, obwohl es vor C·P·2 fertig brennt: So behalten die anderen Stücke ihre Namen.
  Vorlauf: Die Zündschnur der Teile ist bis zum Effekt eher 6 als 5 cm lang (gemessen am 30.12.). Das sind 5,4 statt 4,5 s, also
         kommen alle Drückzeiten 0,9 s früher. Effekte, Visco-Längen und Musik bleiben gleich.

Läuft nach tools/plan_3_8.py. Ein zweiter Lauf ändert nichts. Danach die Tonspuren neu bauen:
  python3 tools/regie/build_regie.py, python3 tools/plan_3_4.py, python3 tools/regie/check_regie.py

Aufruf:  python3 tools/plan_3_9.py
"""
from plan_hilfe import ITEM, KEY, VS, Y, ZONE, battery, d, finish, step, tape, visco

if not any(i['short'] == 'Yin' for i in d['items']):
    raise SystemExit('Zuerst tools/plan_3_8.py laufen lassen.')
if any(i['short'] == 'Mosaik' for i in d['items']):
    raise SystemExit('data/plan.json hat den Stand 3.9 schon.')

# ---------- Palette C: fünf Mosaik zwischen den Reihen ----------
LINKS, SCHNUR, REIHE = -4.17, -26.55, -26.63       # Sammler am linken Rand, Schnur der Mosaik, Mitte ihrer Kartons
FAECHER = [(-3.80, -28.0), (-3.63, -14.0), (-3.47, 0.0), (-3.31, 14.0), (-3.14, 28.0)]
ids = [f'i{186 + n}' for n in range(5)]
c1 = next(f for f in d['fuses'] if f['id'] == 'C-P-c1')
assert c1['pts'][-1] == [LINKS, Y, -26.624]

BRENNT = 25                                 # cm
ENDE = round(LINKS + BRENNT / 100, 3)
v4 = visco('C-P-v4', [[LINKS, Y, SCHNUR], [ENDE, Y, SCHNUR]], BRENNT * VS, c1['r1'], 'C-P-c1', ids, 4)
c4 = tape('C-P-c4', 'coll', [[ENDE, Y, SCHNUR], [FAECHER[-1][0], Y, SCHNUR]], ids, v4['r1'], 'C-P-v4', 'C-P-n4')
neu = []
for iid, (x, tilt) in zip(ids, FAECHER):
    b = battery(iid, 'Weco Mosaik', 'Mosaik', 'Weco', (0.08, 0.08, 0.1), [4, 4], 16, x, REIHE, 'F', 'dazwischen', 'C', v4['r1'], 20.0, 0.0,
                'fünf Mosaik als Fächer: Knistersterne in Gold, Grün und Rot durch die zweite Hälfte des letzten Refrains',
                'geschätzt (16 Schuss)', fx='Knister', fpz=SCHNUR, node='C-P-n4', fz='C-P-c4', **({'tilt': tilt} if tilt else {}))
    b['f3'] = False
    neu.append(b)
next(i for i in d['items'] if i['id'] == 'i180')['msrc'] = 'Platz im Plan, Karton bitte nachmessen: bis 42 × 34 cm passt, dahinter stehen die Mosaik'

zone = ZONE['C-P']
zone['items'] += ids
zone['chain'].append(step(v4))
at = max(i for i, f in enumerate(d['fuses']) if f.get('zone') == 'C-P') + 1
d['fuses'][at:at] = [v4, c4]
at = max(i for i, n in enumerate(d['nodes']) if n['zone'] == 'C-P') + 1
d['nodes'].insert(at, {'id': 'C-P-n4', 'ch': 'C', 'zone': 'C-P', 'k': 4, 'dl': v4['r1'], 't': v4['r1'], 'items': ids, 'vi': 'C-P-v4'})
d['mat']['wedges'] += 4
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
finish('C')
