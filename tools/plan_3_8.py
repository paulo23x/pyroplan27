#!/usr/bin/env python3
"""Zieht data/plan.json von Stand 3.7 auf 3.8: Es gibt keine XXL-Vulkane.

  Paletten B und F: Außen in Nest 5 stehen die Weco Fontänen-Batterien Yin (B) und Yang (F). Sie brennen mit 45 s fast so lange
  wie die Vulkane (46 s). Innen in Nest 1 steht je eine Funke Silber-Fontäne (etwa 20 s). Von den zehn einer Packung braucht die
  Palette G sechs, zwei bleiben als Reserve. Platz, Bretter und Schnüre bleiben.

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
    if i['nest'] == 5:
        n = 'Yin' if i['ch'] == 'B' else 'Yang'
        del i['tint']
        i.update(name=f'Weco Fontänen-Batterie {n}', short=n, brand='Weco', kind='box', pack=f'Weco Fontänen-Batterie {n}', w=0.12, d=0.12,
                 h=0.14, grid=[3, 3], fx='Bunt', msrc='geschätzt', note='bunte Fontänen mit Knistersternen, etwa 10 m hoch, 45 s, außen ab der '
                 'letzten Countdown-Sekunde')
        dauer = 45.0
    else:
        i.update({k: klein[k] for k in ('name', 'short', 'pack', 'w', 'd', 'h', 'fx', 'tint', 'msrc')})
        i['note'] = 'Silberfontäne innen, gleichzeitig mit Yin und Yang außen'
        dauer = klein['end'] - klein['t']
    i['pos'][2] = round(i['fp'][2] + 0.03 + i['d'] / 2, 3)      # Zündschnur vorn, Fuß 3 cm dahinter
    i['end'] = round(i['t'] + dauer, 2)
for o in d['zones'] + d['nodes'] + d['fuses'] + [c for z in d['zones'] for c in z.get('chain', [])]:
    if set(o.get('items', [])) & set(ALT):
        o['items'] = [ALT.get(x, x) for x in o['items']]

assert sum(i['short'] == 'Silber-Fontäne' for i in d['items']) == 8
# n_eff bleibt: XXL-Vulkan Gold und Silber fallen weg, Yin und Yang kommen dazu
finish('BF')
