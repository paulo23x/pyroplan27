#!/usr/bin/env python3
"""Zieht data/plan.json von Stand 3.2 auf 3.3: das stärkere Finale in Seven Nation Army.

  Taste D: zweites Funken-Finale, der frei gewordene Wzór und eine spätere Fermata statt der gekippten
           Solar Flares und Big Bang. Wzór und Fermata tragen so den ganzen letzten lauten Teil.
  Taste E: Brokat-Pastell statt Albert Flash, gleich wie auf dem linken Flügel.

Die Zeiten stammen aus "Version 3.1 lokal". Drückzeiten, Rohrbretter und Bodenreihen bleiben gleich.
Läuft nach tools/plan_3_2.py. Ein zweiter Lauf ändert nichts mehr.

Aufruf:  python3 tools/plan_3_3.py
"""
from plan_hilfe import ITEM, KEY, Y, ZONE, battery, d, finish, replace_zone, step, tape, visco

if not any(i['short'] == 'Godny' for i in d['items']):
    raise SystemExit('Zuerst tools/plan_3_2.py laufen lassen.')
if any(i['short'] == 'Wzór' and i['ch'] == 'D' for i in d['items']):
    raise SystemExit('data/plan.json hat den Stand 3.3 schon.')

KISTE = {i['short']: i for i in d['items']}     # Maße und Bilder der Batterien, die es schon im Plan gibt


def like(short, iid, x, z, face, row, key, dl, dur, rise, note, **more):
    o = KISTE[short]
    b = battery(iid, o['name'], short, o['brand'], (o['w'], o['d'], o['h']), o['grid'], o.get('shots'), x, z, face, row, key, dl,
                dur, rise, note, o['msrc'], fx=o['fx'], **more)
    b['f3'] = o['f3']
    if b['shots'] is None:
        del b['shots']
    return b


# ---------- Palette D ----------
FRONT, BACK = -30.136, -30.864             # Schnur an der Vorder- und an der Hinterkante
old = {f['id']: f for f in d['fuses']}
m = old['D-P-m']
v1 = visco('D-P-v1', old['D-P-v1']['pts'], 2.0, 0.0, 'D-P-m', ['i178', 'i118'], 1)
c1 = tape('D-P-c1', 'coll', [[-0.439, Y, FRONT], [-0.119, Y, FRONT]], ['i178', 'i118'], v1['r1'], 'D-P-v1', 'D-P-n1')
v2 = visco('D-P-v2', [[-0.119, Y, FRONT], [0.1, Y, FRONT]], ITEM['i127']['dl'] - v1['r1'], v1['r1'], 'D-P-c1', ['i127'], 2)
c2 = tape('D-P-c2', 'coll', [[0.1, Y, FRONT], [0.285, Y, FRONT], [0.285, Y, BACK], [0.127, Y, BACK]], ['i127'], v2['r1'], 'D-P-v2', 'D-P-n2')
v3 = visco('D-P-v3', [[0.127, Y, BACK], [0.1, Y, BACK]], 2.43, v2['r1'], 'D-P-c2', ['i179'], 3)
c3 = tape('D-P-c3', 'coll', [[0.1, Y, BACK], [-0.24, Y, BACK]], ['i179'], v3['r1'], 'D-P-v3', 'D-P-n3')
v4 = visco('D-P-v4', [[-0.24, Y, BACK], [-0.314, Y, BACK]], 8.4, v3['r1'], 'D-P-c3', ['i126'], 4)

ff = like('Funken-Finale', 'i178', -0.42, -30.2505, 'F', 'vorn', 'D', v1['r1'], 19.8, 0.0,
          'erster lauter Teil: 36 blaue Feuertöpfe, jeder Schuss endet mit Titansalut', fpz=FRONT, node='D-P-n1', fz='D-P-c1')
wz = like('Wzór', 'i179', 0.08, -30.657, 'B', 'hinten', 'D', v3['r1'], 49.7, 1.7,
          'F3: goldener Teppich aus der Mitte, vom Anlauf durch den ganzen letzten lauten Teil bis vor die Pause', fpz=BACK,
          node='D-P-n3', fz='D-P-c3')


def move(iid, x, z, face, row, dl, k, fz, note=None):
    """Vorhandene Batterie auf der Palette umstellen und, wenn sich dl ändert, samt Effektzeiten verschieben."""
    i = ITEM[iid]
    shift = round(KEY['D']['base'] + dl, 2) - i['t']
    i.update(pos=[x, i['pos'][1], z], fp=[x, Y, FRONT if face == 'F' else BACK], face=face, row=row, dl=dl, node=f'D-P-n{k}', fz=fz)
    for a in ('t', 'vis', 'end'):
        i[a] = round(i[a] + shift, 2)
    if note:
        i['note'] = note


move('i118', -0.17, -30.298, 'F', 'vorn', v1['r1'], 1, 'D-P-c1')
move('i127', 0.13, -30.273, 'F', 'vorn', v2['r1'], 2, 'D-P-c2')
move('i126', -0.314, -30.6345, 'B', 'hinten', v4['r1'], 4, 'D-P-v4',
     'letzter lauter Teil aus der Mitte: 100 Schuss Dahlien und Gold mit Titan bis kurz vor die Pause (Teppich)')
replace_zone('D-P', ['i178', 'i118', 'i127', 'i179', 'i126'], [step(v1), step(v2), step(v3), step(v4)], [m, v1, c1, v2, c2, v3, c3, v4])
ZONE['D-P']['rows'] = 2
KEY['D'].update(nfront=3, nback=2, nrows=2)

# ---------- Palette E ----------
links = KISTE['Brokat-Pastell']
ITEM['i134']['pos'][0] = ITEM['i134']['fp'][0] = 11.81     # Nebula wie links, damit das breitere Brokat-Pastell daneben passt
bp = like('Brokat-Pastell', 'i177', 12.14, links['pos'][2], 'F', 'vorn', 'E', links['dl'], 17.1, 0.0,
          'Gegenstück zu den Brokat-Minen links', fpz=links['fp'][2], node='E-P-n1', fz='E-P-v1')
for o in [f for f in d['fuses'] if f['id'] == 'E-P-v1'] + [n for n in d['nodes'] if n['id'] == 'E-P-n1'] + [ZONE['E-P']] + ZONE['E-P']['chain']:
    o['items'] = ['i177' if i == 'i148' else i for i in o['items']]

# ---------- Listen und Summen ----------
weg = {i['id'] for i in d['items'] if i['zone'] == 'D-P' and i['short'] in ('Solar Flare', 'Big Bang')} | {'i148'}
d['mat']['wedges'] -= sum(1 for i in d['items'] if i['id'] in weg and i.get('tilt'))
d['items'] = [i for i in d['items'] if i['id'] not in weg] + [ff, wz, bp]
d['show']['n_eff'] -= 2                    # Big Bang und Albert Flash fallen ganz weg
finish('DE')
