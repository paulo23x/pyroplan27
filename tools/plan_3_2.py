#!/usr/bin/env python3
"""Zieht data/plan.json auf den Stand der FWsim-Show vom 27.12.2026 (App-Version 3.2).

  Taste C: zwei Iskra Godny statt des Iskra Wzór, neben dem Wilk in der vorderen Reihe.
  Taste G: Piromax Sharp hinter der Kilo One.

Alle anderen Teile, Zeiten und Drückzeiten bleiben gleich. Nach tools/build_data.py laufen lassen,
solange der Quelldatensatz die drei Batterien noch nicht kennt. Ein zweiter Lauf ändert nichts mehr.

Aufruf:  python3 tools/plan_3_2.py
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAN = os.path.join(ROOT, 'data/plan.json')
d = json.load(open(PLAN, encoding='utf-8'))
if any(i['short'] == 'Godny' for i in d['items']):
    raise SystemExit('data/plan.json hat den Stand 3.2 schon.')

VS = d['show']['vs']                       # Sekunden je cm Visco
ITEM = {i['id']: i for i in d['items']}
KEY = {k['id']: k for k in d['keys']}
ZONE = {z['id']: z for z in d['zones']}
Y = 0.148                                  # Höhe der Schnüre auf der Palette


def path(pts):
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def tape(fid, role, pts, items, r0, par=None, node=None):
    p = path(pts)
    f = {'id': fid, 'ch': fid[0], 'zone': fid[:3], 'kind': 'tm', 'role': role, 'pts': pts,
         'len': round(p + (0.04 if role == 'main' else 0.02), 3), 'path': round(p, 3)}
    if par:
        f['par'] = par
    f['items'] = items
    if node:
        f['node'] = node
    return {**f, 'r0': r0, 'r1': r0}


def visco(fid, pts, dsec, r0, par, items, k):
    z = fid[:3]
    cm = max(5, round(dsec / VS + 4))      # 2 cm Zugabe an jedem Ende
    return {'id': fid, 'ch': fid[0], 'zone': z, 'kind': 'vi', 'role': 'chain', 'pts': pts, 'len': cm / 100, 'cm': cm,
            'bcm': cm - 4, 'dsec': round(dsec, 2), 'lab': f'{fid[0]}·P·{k}', 'par': par, 'items': items,
            'node': f'{z}-n{k}', 'k': k, 'r0': r0, 'r1': round(r0 + dsec, 2)}


def battery(iid, name, short, brand, size, grid, shots, x, z, face, row, key, dl, dur, rise, note, msrc, **more):
    w, dp, h = size
    t = round(KEY[key]['base'] + dl, 2)
    fz = z + (dp / 2 + 0.02 + 0.02) * (1 if face == 'F' else -1)
    return {'id': iid, 'ch': key, 'zone': key + '-P', 'name': name, 'short': short, 'kind': 'box', 'w': w, 'd': dp, 'h': h,
            'pos': [x, 0.144, z], 'fp': [x, Y, more.pop('fpz', round(fz, 3))], 'face': face, 'row': row, 'shots': shots, 'grid': grid,
            'fx': more.pop('fx'), 'brand': brand, 't': t, 'vis': round(t + rise, 2), 'end': round(t + dur, 2), 'dl': dl,
            'note': note, **more, 'msrc': msrc, 'pack': name, 'f3': True}


def replace_zone(zone, items, chain, fuses):
    """Teile, Kette, Knoten und Leitungen einer Palette ersetzen, an derselben Stelle der Listen."""
    ZONE[zone]['items'] = items
    ZONE[zone]['chain'] = chain
    for name, new in (('fuses', fuses),
                      ('nodes', [{'id': f'{zone}-n{c["k"]}', 'ch': zone[0], 'zone': zone, 'k': c['k'], 'dl': c['dl'], 't': c['dl'],
                                  'items': c['items'], 'vi': c['vi']} for c in chain if c['k']])):
        old = d[name]
        at = next(i for i, o in enumerate(old) if o.get('zone') == zone)
        rest = [o for o in old if o.get('zone') != zone]
        d[name] = rest[:at] + new + rest[at:]


def step(v):
    return {'k': v['k'], 'vi': v['id'], 'cm': v['cm'], 'dsec': v['dsec'], 'dl': v['r1'], 'items': v['items']}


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
d['items'] = sorted([i for i in d['items'] if i['id'] != 'i56'] + [g1, g2, sh], key=lambda i: i['t'])
d['show']['n_items'] = len(d['items'])
d['show']['n_eff'] += 2                    # Godny und Sharp; der Wzór bleibt auf Taste G in der Show
mat = d['mat']
mat['wedges'] += 2                         # je ein Keil unter den beiden Godny
for ch in 'CG':
    fs = [f for f in d['fuses'] if f['ch'] == ch]
    vi = [f['cm'] for f in fs if f['kind'] == 'vi']
    mat['tm_ch'][ch] = round(sum(f['len'] for f in fs if f['kind'] == 'tm'), 2)
    mat['vi_ch'][ch], mat['vi_n'][ch] = sum(vi), len(vi)
mat['tm'] = round(sum(f['len'] for f in d['fuses'] if f['kind'] == 'tm'), 2)
mat['vi_cm'], mat['vi_pieces'] = sum(mat['vi_ch'].values()), sum(mat['vi_n'].values())

with open(PLAN, 'w', encoding='utf-8') as f:
    f.write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
print('data/plan.json', len(d['items']), 'Teile, Visco', mat['vi_cm'], 'cm in', mat['vi_pieces'], 'Stücken, Tapematch', mat['tm'], 'm')
