#!/usr/bin/env python3
"""Zieht data/plan.json auf Stand 3.7: Ersatz nach dem Einkauf vom 29.12.2026.

  Palette C: Funke Screaming Gold 100 statt Iskra Wilk, gleicher Platz, gleiche Zündung (43 statt 42 s).
  Palette F: Klasek Dumbum Salute Mine 50 mm (16 Schuss, 30 s) statt Funken-Finale. Das eine vorhandene Funken-Finale
             bleibt auf Palette D: Dort muss die Batterie nach 20 s fertig sein, bevor die Musik leise wird. Zu
             Mitternacht stören die 10 s mehr nicht.
             Der Karton ist größer. Deshalb rückt die mittlere Reihe 9,5 cm nach hinten (wie auf Palette B) und die
             Gatlinga 3,4 cm nach innen. Drei Stücke Tapematch bekommen einen neuen Weg.

Drückzeiten, alle Visco-Stücke und alle übrigen Zündzeiten bleiben gleich.

Läuft nach tools/plan_3_5.py (3.6 ändert den Plan nicht). Ein zweiter Lauf ändert nichts.

Aufruf:  python3 tools/plan_3_7.py
"""
from plan_hilfe import ITEM, Y, ZONE, d, finish, tape

if any(i['short'] == 'Screaming Gold 100' for i in d['items']):
    raise SystemExit('data/plan.json hat den Stand 3.7 schon.')
if not d['regie'].get('wie'):
    raise SystemExit('Zuerst tools/plan_3_5.py laufen lassen.')


def ersetze(alt, neu, **felder):
    """Batterie gegen eine andere tauschen: gleicher Platz in der Kette, neue Nummer, damit alte Haken nicht passen."""
    i = ITEM.pop(alt)
    i.update(id=neu, **felder)
    ITEM[neu] = i
    for o in d['zones'] + d['nodes'] + d['fuses'] + [c for z in d['zones'] for c in z.get('chain', [])]:
        if alt in o.get('items', []):
            o['items'] = [neu if x == alt else x for x in o['items']]
    return i


# ---------- Palette C ----------
sg = ersetze('i52', 'i180', name='Funke Screaming Gold 100', short='Screaming Gold 100', pack='Funke Screaming Gold 100', brand='Funke',
             shots=100, grid=[10, 10], fx='Gold', f3=False,
             note='100 Schuss Gold und Brokat mit Kreischwirbeln in V-, W- und Z-Fächern durch den letzten Refrain (statt Wilk)',
             msrc='Platz im Plan, Karton bitte nachmessen: bis 42 × 45 cm passt')
sg['end'] = round(sg['t'] + 43.0, 2)

# ---------- Palette F ----------
HINTEN = 0.095                              # so weit rückt die mittlere Reihe nach hinten
FRONT, MITTE = -25.14, round(-25.365 - HINTEN, 3)
db = ersetze('i21', 'i181', name='Klasek Dumbum Salute Mine 50 mm', short='Dumbum 50 mm', pack='Klasek Dumbum Salute Mine 50 mm',
             brand='Klasek', shots=16, grid=[4, 4], fx='Silber', f3=False, w=0.24, d=0.24, h=0.2,
             pos=[7.62, 0.144, round(FRONT - 0.04 - 0.12, 3)], fp=[7.62, Y, FRONT],
             note='Gegenstück rechts: 16 laute Silberminen mit Titansalut, 50 mm, rund alle 2 s eine. Fächer nach links und rechts stellen, nie zum Publikum. Vor dem Aufbau am Etikett prüfen: F2, 16 Schuss',
             msrc='geschätzt aus 16 Rohren à 50 mm, bitte am Karton nachmessen')
db['end'] = round(db['t'] + 30.0, 2)
ITEM['i33']['pos'][0] = ITEM['i33']['fp'][0] = 7.33
for i in ('i40', 'i42'):
    for p in ('pos', 'fp'):
        ITEM[i][p][2] = round(ITEM[i][p][2] - HINTEN, 3)

f = {x['id']: x for x in d['fuses'] if x.get('zone') == 'F-P'}
for n, pts in ((2, [[7.394, Y, FRONT], [7.162, Y, FRONT], [7.162, Y, -25.37]]),
               (3, [[7.287, Y, MITTE], [7.52, Y, MITTE]]),
               (4, [[7.528, Y, MITTE], [7.704, Y, MITTE], [7.704, Y, -25.747]])):
    c = f[f'F-P-c{n}']
    c.update(tape(c['id'], 'coll', pts, c['items'], c['r0'], c['par'], c['node']))
f['F-P-v3']['pts'] = [[7.162, Y, -25.37], [7.162, Y, MITTE], [7.287, Y, MITTE]]
f['F-P-v4']['pts'] = [[7.52, Y, MITTE], [7.528, Y, MITTE]]

d['show']['n_eff'] += 1                    # Wilk fällt weg, Screaming Gold und Dumbum kommen dazu
finish('F')
