#!/usr/bin/env python3
"""Zieht data/plan.json auf den Stand der FWsim-Show vom 27.12.2026 (App-Version 3.2).

  Taste C: zwei Iskra Godny statt des Iskra Wzór, neben dem Wilk in der vorderen Reihe.
  Taste G: Piromax Sharp hinter der Kilo One.

Alle anderen Teile, Zeiten und Drückzeiten bleiben gleich. Nach tools/build_data.py laufen lassen,
solange der Quelldatensatz die drei Batterien noch nicht kennt. Ein zweiter Lauf ändert nichts mehr.

Aufruf:  python3 tools/plan_3_2.py
"""
from plan_hilfe import ITEM, KEY, Y, ZONE, battery, d, finish, replace_zone, step, tape, visco

if any(i['short'] == 'Godny' for i in d['items']):
    raise SystemExit('data/plan.json hat den Stand 3.2 schon.')


# ---------- Palette C ----------
# Beide Godny kippen 15° nach außen wie in FWsim. Ihre oberen Kanten ragen dabei außen bis 2,5 cm über den Palettenrand,
# neben jeder Unterkante bleiben 2,5 cm für die Latte und links dahinter der Weg für das Tapematch.
GODNY = 'zwei Godny als V durch den letzten Refrain: Farbwechsel und Silber. F3, auf Keilen 15° nach außen wie in FWsim'
size, src = (0.34, 0.34, 0.2), 'geschätzt aus 100 Rohren à 25 mm, bitte am Karton nachmessen'
g1 = battery('i174', 'Iskra Godny', 'Godny', 'Iskra', size, [10, 10], 100, -3.165, -26.35, 'F', 'vorn', 'C', 0.0, 43.3, 1.7,
             GODNY, src, fpz=-26.14, fx='Silber', fz='C-P-m', tilt=15.0)
g2 = battery('i175', 'Iskra Godny', 'Godny', 'Iskra', size, [10, 10], 100, -3.997, -26.35, 'F', 'vorn', 'C', 0.9, 43.3, 1.7,
             GODNY, src, fpz=-26.14, fx='Silber', node='C-P-n1', fz='C-P-c1', tilt=-15.0)
ITEM['i52']['pos'][0] = ITEM['i52']['fp'][0] = -3.58

old = {f['id']: f for f in d['fuses']}
m = tape('C-P-m', 'main', [[-3.08, Y, -26.14], [-3.88, Y, -26.14]], ['i174', 'i52'], 0.0)
v1 = visco('C-P-v1', [[-3.88, Y, -26.14], [-3.887, Y, -26.14]], 0.9, 0.0, 'C-P-m', ['i175'], 1)
c1 = tape('C-P-c1', 'coll', [[-3.887, Y, -26.14], [-4.17, Y, -26.14], [-4.17, Y, -26.624]], ['i175'], v1['r1'], 'C-P-v1', 'C-P-n1')
v2 = visco('C-P-v2', [[-4.17, Y, -26.624], [-4.17, Y, -26.86], [-3.818, Y, -26.86]], ITEM['i66']['dl'] - v1['r1'], v1['r1'], 'C-P-c1',
           ['i66', 'i67'], 2)
c2 = {**old['C-P-c1'], 'id': 'C-P-c2', 'par': 'C-P-v2', 'node': 'C-P-n2'}
v3 = {**old['C-P-v2'], 'id': 'C-P-v3', 'lab': 'C·P·3', 'par': 'C-P-c2', 'node': 'C-P-n3', 'k': 3}
c3 = {**old['C-P-c2'], 'id': 'C-P-c3', 'par': 'C-P-v3', 'node': 'C-P-n3'}
for iid, k in (('i66', 2), ('i67', 2), ('i68', 3), ('i69', 3)):
    ITEM[iid].update(node=f'C-P-n{k}', fz=f'C-P-c{k}')
replace_zone('C-P', ['i174', 'i52', 'i175', 'i66', 'i67', 'i68', 'i69'],
             [{'k': 0, 'items': ['i174', 'i52']}, step(v1), step(v2), step(v3)], [m, v1, c1, v2, c2, v3, c3])
KEY['C']['nfront'] = 3

# ---------- Palette G ----------
sh = battery('i176', 'Piromax Sharp', 'Sharp', 'Piromax', (0.18, 0.24, 0.25), [3, 4], 12, 3.1, -26.751, 'B', 'hinten', 'G', 94.33, 32.3, 0.0,
             '12 × 50 mm auf Höhe der Kilo One, Farbe zwischen den Silberschlägen. F3, bis 80 m Effekthöhe',
             'geschätzt aus 12 Rohren à 50 mm, bitte am Karton nachmessen. Neben der Kilo One sind 20 cm frei', fpz=-26.891, fx='Bunt',
             node='G-P-n4', fz='G-P-v4')
gk = [f for f in d['fuses'] if f.get('zone') == 'G-P']
g3 = tape('G-P-c3', 'coll', [[3.36, Y, -26.891], [3.107, Y, -26.891]], ['i100'], 93.43, 'G-P-v3', 'G-P-n3')
g4 = visco('G-P-v4', [[3.107, Y, -26.891], [3.1, Y, -26.891]], 0.9, 93.43, 'G-P-c3', ['i176'], 4)
ITEM['i100']['fz'] = 'G-P-c3'
z = ZONE['G-P']
replace_zone('G-P', z['items'] + ['i176'], z['chain'] + [step(g4)], gk + [g3, g4])
KEY['G']['nback'] = 3

# ---------- Listen und Summen ----------
d['items'] = [i for i in d['items'] if i['id'] != 'i56'] + [g1, g2, sh]
d['show']['n_eff'] += 2                    # Godny und Sharp; der Wzór bleibt auf Taste G in der Show
d['mat']['wedges'] += 2                    # je ein Keil unter den beiden Godny
finish('CG')
