#!/usr/bin/env python3
"""Zieht data/plan.json von Stand 3.2 auf 3.3: das stärkere Finale in Seven Nation Army.

  Taste D: zweites Funken-Finale, der frei gewordene Wzór und eine spätere Fermata statt der gekippten
           Solar Flares und Big Bang.
  Taste E: Brokat-Pastell statt Albert Flash, gleich wie auf dem linken Flügel.
  Taste G: der Wzór im Gimme-Teil zündet 20 s früher.
  Rohrbrett D: zwei Visco-Stücke 9 statt 8 cm, damit die Bujny im letzten lauten Teil nicht zu früh kommen.

Der Wzór brennt in den Herstellerfilmen der Chargen 2024 und 2025 vom ersten Schuss bis zur letzten Salve
65 bis 66 s, nicht 43 s wie das FWsim-Modell. Deshalb zündet er auf beiden Paletten so früh, dass seine
letzte Salve noch in die Musik fällt: auf D kurz vor den Schlussakkord (6:46,3), auf G in den Ausklang von
Gimme (4:24). Die Fermata (40 s) endet mit ihren 10er-Salven in der letzten Runde vor dem Schlussakkord.
Drückzeiten, Rohrbretter und Bodenreihen bleiben gleich.

Läuft nach tools/plan_3_2.py. Ein zweiter Lauf ändert nichts mehr.

Aufruf:  python3 tools/plan_3_3.py
"""
from plan_hilfe import ITEM, KEY, Y, ZONE, battery, d, finish, replace_zone, retime, snake, step, tape, visco

if not any(i['short'] == 'Godny' for i in d['items']):
    raise SystemExit('Zuerst tools/plan_3_2.py laufen lassen.')
if any(i['short'] == 'Wzór' and i['ch'] == 'D' for i in d['items']):
    raise SystemExit('data/plan.json hat den Stand 3.3 schon.')

KISTE = {i['short']: i for i in d['items']}     # Maße und Bilder der Batterien, die es schon im Plan gibt
WZOR, FERMATA = 68.0, 40.0                      # Sekunden von der Zündung bis zum Ende (Herstellerfilme)
WZOR_NOTE = 'brennt gut 65 s, alle 13 s eine Salve mit Titansalut'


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
T_UW = ITEM['i127']['dl']                  # Untamed Warrior bleibt bei 5:51,05
v1 = visco('D-P-v1', old['D-P-v1']['pts'], 2.0, 0.0, 'D-P-m', ['i178', 'i118'], 1)
c1 = tape('D-P-c1', 'coll', [[-0.439, Y, FRONT], [-0.119, Y, FRONT]], ['i178', 'i118'], v1['r1'], 'D-P-v1', 'D-P-n1')
v2 = visco('D-P-v2', [[-0.119, Y, FRONT], [0.02, Y, FRONT]], 17.1, v1['r1'], 'D-P-c1', ['i179'], 2)
c2 = tape('D-P-c2', 'coll', [[0.02, Y, FRONT], [0.405, Y, FRONT], [0.405, Y, BACK], [0.19, Y, BACK]], ['i179'], v2['r1'], 'D-P-v2', 'D-P-n2')
v3 = visco('D-P-v3', [[0.19, Y, BACK], [0.08, Y, BACK]], T_UW - v2['r1'], v2['r1'], 'D-P-c2', ['i127'], 3)
c3 = tape('D-P-c3', 'coll', [[0.08, Y, BACK], [-0.2, Y, BACK]], ['i127'], v3['r1'], 'D-P-v3', 'D-P-n3')
v4 = visco('D-P-v4', [[-0.2, Y, BACK], [-0.314, Y, BACK]], 47.0 - v3['r1'], v3['r1'], 'D-P-c3', ['i126'], 4)
for v, inward in ((v2, -1), (v3, 1), (v4, 1)):
    v['pts'] = snake(v['pts'][0], v['pts'][1], v['bcm'], inward)

ff = like('Funken-Finale', 'i178', -0.42, -30.2505, 'F', 'vorn', 'D', v1['r1'], 19.8, 0.0,
          'erster lauter Teil: 36 blaue Feuertöpfe, jeder Schuss endet mit Titansalut', fpz=FRONT, node='D-P-n1', fz='D-P-c1')
wz = like('Wzór', 'i179', 0.19, FRONT - 0.21, 'F', 'vorn', 'D', v2['r1'], WZOR, 1.7,
          'F3: löst Funken-Finale und Snowblind ab und trägt durch Strophe und letzten lauten Teil, letzte Salve kurz vor dem '
          f'Schlussakkord ({WZOR_NOTE})', fpz=FRONT, node='D-P-n2', fz='D-P-c2')


def move(iid, x, z, face, row, dl, k, fz, note=None, dur=None):
    """Vorhandene Batterie auf der Palette umstellen und, wenn sich dl ändert, samt Effektzeiten verschieben."""
    i = ITEM[iid]
    shift = round(KEY['D']['base'] + dl, 2) - i['t']
    i.update(pos=[x, i['pos'][1], z], fp=[x, Y, FRONT if face == 'F' else BACK], face=face, row=row, dl=dl, node=f'D-P-n{k}', fz=fz)
    for a in ('t', 'vis', 'end'):
        i[a] = round(i[a] + shift, 2)
    if dur:
        i['end'] = round(i['t'] + dur, 2)
    if note:
        i['note'] = note


move('i118', -0.17, -30.298, 'F', 'vorn', v1['r1'], 1, 'D-P-c1')
move('i127', 0.02, BACK + 0.14, 'B', 'hinten', v3['r1'], 3, 'D-P-c3')
move('i126', -0.314, -30.6345, 'B', 'hinten', v4['r1'], 4, 'D-P-v4',
     'aus der Mitte durch Aufbau und letzten lauten Teil: 100 Schuss Dahlien und Gold mit Titan, die 10er-Salven fallen in die '
     'letzte Runde vor dem Schlussakkord (Teppich)', FERMATA)
replace_zone('D-P', ['i178', 'i118', 'i179', 'i127', 'i126'], [step(v1), step(v2), step(v3), step(v4)], [m, v1, c1, v2, c2, v3, c3, v4])
ZONE['D-P']['rows'] = 2
KEY['D'].update(nfront=3, nback=2, nrows=2)

# ---------- Rohrbrett D ----------
# Sechs Stücke hintereinander wurden einzeln abgerundet, die drei Bujny im letzten lauten Teil kämen so 1,3 bis 1,6 s zu früh.
# Jetzt sind die Verzögerungen ganze Zentimeter (0,9 s je cm) und treffen die alten Zeiten auf höchstens 0,43 s.
retime('D-R', [3.6, 4.5, 3.6, 59.4, 4.5, 3.6])

# ---------- Palette E ----------
links = KISTE['Brokat-Pastell']
ITEM['i134']['pos'][0] = ITEM['i134']['fp'][0] = 11.81     # Nebula wie links, damit das breitere Brokat-Pastell daneben passt
bp = like('Brokat-Pastell', 'i177', 12.14, links['pos'][2], 'F', 'vorn', 'E', links['dl'], 17.1, 0.0,
          'Gegenstück zu den Brokat-Minen links', fpz=links['fp'][2], node='E-P-n1', fz='E-P-v1')
for o in [f for f in d['fuses'] if f['id'] == 'E-P-v1'] + [n for n in d['nodes'] if n['id'] == 'E-P-n1'] + [ZONE['E-P']] + ZONE['E-P']['chain']:
    o['items'] = ['i177' if i == 'i148' else i for i in o['items']]

# ---------- Palette G: Wzór früher, Corolla Blue bleibt bei 3:45,57 ----------
g = {f['id']: f for f in d['fuses'] if f.get('zone') == 'G-P'}
T_CB = ITEM['i93']['dl']
n1 = visco('G-P-v1', g['G-P-v1']['pts'], 20.7, 0.0, 'G-P-m', ['i85'], 1)
n2 = visco('G-P-v2', g['G-P-v2']['pts'], T_CB - n1['r1'], n1['r1'], 'G-P-c1', ['i93'], 2)
x0, z0 = n1['pts'][0][0], n1['pts'][0][2]
n1['pts'] = [[x0, Y, z0], [round(x0 + n1['bcm'] / 100, 3), Y, z0]]     # das kürzere Stück endet früher, der Sammler beginnt dort
n2['pts'] = snake(n2['pts'][0], n2['pts'][-1], n2['bcm'], 1)
g['G-P-v1'].update(n1)
g['G-P-v2'].update(n2)
g['G-P-c1'].update(tape('G-P-c1', 'coll', [n1['pts'][1]] + g['G-P-c1']['pts'][1:], ['i85'], n1['r1'], 'G-P-v1', 'G-P-n1'))
for c, v in zip(ZONE['G-P']['chain'][1:3], (n1, n2)):
    c.update(step(v))
for n in d['nodes']:
    if n['id'] == 'G-P-n1':
        n.update(dl=n1['r1'], t=n1['r1'])
w = ITEM['i85']
w.update(dl=n1['r1'], t=round(KEY['G']['base'] + n1['r1'], 2),
         note=f'F3: ab der Strophe durch den ganzen Refrain, letzte Salve im Ausklang ({WZOR_NOTE})')
w.update(vis=round(w['t'] + 1.7, 2), end=round(w['t'] + WZOR, 2))

# ---------- Listen und Summen ----------
weg = {i['id'] for i in d['items'] if i['zone'] == 'D-P' and i['short'] in ('Solar Flare', 'Big Bang')} | {'i148'}
d['mat']['wedges'] -= sum(1 for i in d['items'] if i['id'] in weg and i.get('tilt'))
d['items'] = [i for i in d['items'] if i['id'] not in weg] + [ff, wz, bp]
d['show']['n_eff'] -= 2                    # Big Bang und Albert Flash fallen ganz weg
finish('DEG')
