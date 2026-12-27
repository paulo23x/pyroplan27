"""Bausteine für die Umbauten von data/plan.json (plan_3_2.py, plan_3_3.py): Tapematch, Visco, Batterien, Summen."""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAN = os.path.join(ROOT, 'data/plan.json')
d = json.load(open(PLAN, encoding='utf-8'))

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
    cm = max(5, math.floor(dsec / VS + 4.5))   # 2 cm Zugabe an jedem Ende, gerundet wie in der App (Math.round)
    return {'id': fid, 'ch': fid[0], 'zone': z, 'kind': 'vi', 'role': 'chain', 'pts': pts, 'len': cm / 100, 'cm': cm,
            'bcm': cm - 4, 'dsec': round(dsec, 2), 'lab': f'{fid[0]}·P·{k}', 'par': par, 'items': items,
            'node': f'{z}-n{k}', 'k': k, 'r0': r0, 'r1': round(r0 + dsec, 2)}


def snake(a, b, bcm, inward):
    """Zeichenweg für ein Visco-Stück zwischen a und b: im Zickzack zur Palettenmitte hin, so lang wie die Brennlänge."""
    span, burn = math.dist(a, b), bcm / 100
    if burn <= span + 0.005:
        return [a, b]
    n = 2
    while math.sqrt((burn / n) ** 2 - (span / n) ** 2) > 0.035:
        n += 2
    amp = math.sqrt((burn / n) ** 2 - (span / n) ** 2) * inward
    return [[round(a[0] + (b[0] - a[0]) * k / n, 3), a[1], round(a[2] + (amp if k % 2 else 0), 3)] for k in range(n + 1)]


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


def retime(zone, dsecs):
    """Verzögerungen einer vorhandenen Kette neu setzen: Visco-Stücke, Sammler, Knoten, Kettenliste und die Zeiten der Teile."""
    fuse = {f['id']: f for f in d['fuses'] if f.get('zone') == zone}
    node = {n['id']: n for n in d['nodes'] if n['zone'] == zone}
    r = 0.0
    for c, dsec in zip([c for c in ZONE[zone]['chain'] if c.get('vi')], dsecs, strict=True):
        v = fuse[c['vi']]
        shift = round(r + dsec - v['r1'], 2)
        v.update({k: x for k, x in visco(v['id'], v['pts'], dsec, r, v['par'], v['items'], v['k']).items() if k != 'lab'})
        r = v['r1']
        c.update(step(v))
        node[v['node']].update(dl=r, t=r)
        for f in fuse.values():
            if f['kind'] == 'tm' and f.get('par') == v['id']:
                f.update(r0=r, r1=r)
        for i in v['items']:
            it = ITEM[i]
            it['dl'] = r
            for a in ('t', 'vis', 'end'):
                it[a] = round(it[a] + shift, 2)


def finish(keys):
    """Teile nach Zeit sortieren, Summen der geänderten Tasten neu rechnen und data/plan.json schreiben."""
    d['items'].sort(key=lambda i: i['t'])
    d['show']['n_items'] = len(d['items'])
    mat = d['mat']
    for ch in keys:
        fs = [f for f in d['fuses'] if f['ch'] == ch]
        vi = [f['cm'] for f in fs if f['kind'] == 'vi']
        mat['tm_ch'][ch] = round(sum(f['len'] for f in fs if f['kind'] == 'tm'), 2)
        mat['vi_ch'][ch], mat['vi_n'][ch] = sum(vi), len(vi)
    mat['tm'] = round(sum(f['len'] for f in d['fuses'] if f['kind'] == 'tm'), 2)
    mat['vi_cm'], mat['vi_pieces'] = sum(mat['vi_ch'].values()), sum(mat['vi_n'].values())
    with open(PLAN, 'w', encoding='utf-8') as f:
        f.write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    print('data/plan.json', len(d['items']), 'Teile, Visco', mat['vi_cm'], 'cm in', mat['vi_pieces'], 'Stücken, Tapematch', mat['tm'], 'm')
