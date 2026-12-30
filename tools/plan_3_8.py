#!/usr/bin/env python3
"""Zieht data/plan.json von Stand 3.7 auf 3.8: Es gibt keine XXL-Vulkane.

  Paletten B und F: In den Nestern 1 und 5 steht je eine Funke Silber-Fontäne statt eines Nico XXL-Vulkans. Eine Packung hat
  zehn Stück, sechs braucht die Palette G, vier sind übrig. Sie brennen etwa 20 statt 46 s, danach tragen Bengalfeuer und
  Gatlinga die Breite. Platz, Bretter und Schnüre bleiben, damit eine größere Fontäne später wieder passt.

Weco Big Bang stehen seit 3.3 nicht mehr im Plan. Drückzeiten, Schnüre und alle Zündzeiten bleiben gleich.

Läuft nach tools/plan_3_7.py. Ein zweiter Lauf ändert nichts.

Aufruf:  python3 tools/plan_3_8.py
"""
from plan_hilfe import ITEM, d, finish

ALT = {'i16': 'i182', 'i17': 'i183', 'i18': 'i184', 'i19': 'i185'}
if not any(i['short'] == 'Screaming Gold 100' for i in d['items']):
    raise SystemExit('Zuerst tools/plan_3_7.py laufen lassen.')
if not set(ALT) & set(ITEM):
    raise SystemExit('data/plan.json hat den Stand 3.8 schon.')

klein = next(i for i in d['items'] if i['short'] == 'Silber-Fontäne' and not i.get('tilt'))
for alt, neu in ALT.items():
    i = ITEM[alt]
    i['id'] = neu
    i.update({k: klein[k] for k in ('name', 'short', 'pack', 'w', 'd', 'h', 'fx', 'tint', 'msrc')})
    i['pos'][2] = round(i['fp'][2] + 0.03 + i['d'] / 2, 3)      # Zündschnur vorn, Fuß 3 cm dahinter
    i['end'] = round(i['t'] + klein['end'] - klein['t'], 2)
    if i.get('note'):
        i['note'] = 'vier Silberfontänen über 20 m Breite ab der letzten Countdown-Sekunde (statt der XXL-Vulkane)'
for o in d['zones'] + d['nodes'] + d['fuses'] + [c for z in d['zones'] for c in z.get('chain', [])]:
    if set(o.get('items', [])) & set(ALT):
        o['items'] = [ALT.get(x, x) for x in o['items']]

assert sum(i['short'] == 'Silber-Fontäne' for i in d['items']) == 10
d['show']['n_eff'] -= 2                    # XXL-Vulkan Gold und Silber fallen ganz weg
finish('BF')
