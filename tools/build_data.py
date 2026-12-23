#!/usr/bin/env python3
"""Baut data/plan.json fuer die App aus dem Aufbauplan der Show.

Quelle: der Datensatz des Aufbauplans der Fassung "Finale" (nicht Teil dieses Repos):
jede Taste eine Palette, davor ein Rohrbrett, davor die Bodenreihe mit ihren Nestern.
Preise, Bezugsquellen und Budget werden hier bewusst weggelassen: Das Repo und
die Seite sind oeffentlich. Alles mit Geld gehoert in den verschluesselten Teil
(tools/seal.py).

Aufruf:  python3 tools/build_data.py [Quellordner]
"""
import json, os, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/silvester/'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(SRC, 'endfassung/app/data.json')))
regie = json.load(open(os.path.join(SRC, 'pyroplan27/audio/regie.json')))


def r3(v):
    return round(v, 3) if isinstance(v, float) else v


def pts(pp):
    return [[round(c, 3) for c in p] for p in pp]


KEY_FIELDS = ['id', 'typ', 'x', 'z', 's', 'V', 'm', 'racks', 'zones', 'nfront', 'nback', 'nrows', 'press', 'press0', 'acc',
              'acc0', 'accn', 'sender', 'who', 'mod', 'out', 'knopf', 'base', 'lead', 'pname', 'boards', 'nests', 'gz',
              'art', 'f2only', 'xout']
ITEM_FIELDS = ['id', 'ch', 'zone', 'name', 'short', 'kind', 'w', 'd', 'h', 'pos', 'fp', 'face', 'row', 'shots', 'grid',
               'n', 'td', 'fx', 'tint', 'brand', 't', 'vis', 'end', 'dl', 'note', 'node', 'fz', 'host', 'frac', 'bar',
               'msrc', 'pack', 'tilt', 'nest', 'f3']
FUSE_FIELDS = ['id', 'ch', 'zone', 'kind', 'role', 'pts', 'len', 'path', 'cm', 'bcm', 'dsec', 'lab', 'par', 'items',
               'node', 'k', 'r0', 'r1']


def pick(o, fields):
    out = {}
    for k in fields:
        if k in o and o[k] is not None and o[k] != '':
            v = o[k]
            if k == 'pts':
                v = pts(v)
            elif isinstance(v, list) and v and isinstance(v[0], float):
                v = [round(c, 3) for c in v]
            elif isinstance(v, float):
                v = round(v, 3)
            out[k] = v
    return out


def pack_name(p):
    # Packungsangabe ohne Preis-Hinweise
    return p.replace(' (Preis ca.)', '')


items = []
for it in d['items']:
    o = pick(it, ITEM_FIELDS)
    if 'pack' in o:
        o['pack'] = pack_name(o['pack'])
    items.append(o)

out = {
    'show': {
        'name': 'Silvester 26/27',
        'fassung': d['show'],
        't0': round(d['t0'], 2),                 # 0 Uhr in Showzeit
        'vorlauf': d['vorlauf'],                 # Sekunden vom Tastendruck bis zum ersten Schuss (pauschal)
        'vorlauf_anz': d['vorlauf_anz'],         # davon: Anzuendstueck unter dem Talon (1 cm Visco)
        'vorlauf_tm': d['vorlauf_tm'],           # davon: Laufzeit im Tapematch bis zur Mitte der Akzent-Teile (fuer alle Tasten gleich)
        'vorlauf_einheit': d['vorlauf_einheit'], # davon: feste Einheit je Teil, fuer alle gleich
        'dur': round(d['music_end'], 1),
        'end': round(d['show_end'], 1),
        'vs': d['vs'],
        'tm_speed': d['tm_speed'],
        'tm_s': d['tm_s'],                       # Planwert: Sekunden je Meter Tapematch
        'tm_weg': d['tm_weg'],                   # mittlerer Tapematch-Weg vom Zuender bis zur Mitte der Akzent-Teile in m
        'n_items': len(d['items']),
        'n_eff': len({i['eff'] for i in d['items']}),
    },
    'marks': [[round(t, 2), n] for t, n in d['marks']],
    'order': d['order'],
    'keys': [pick(p, KEY_FIELDS) for p in d['pallets']],
    'zones': [{k: v for k, v in z.items()} for z in d['zones']],
    'nodes': [pick(n, ['id', 'ch', 'zone', 'k', 'dl', 't', 'items', 'vi']) for n in d['nodes']],
    'items': items,
    'fuses': [pick(f, FUSE_FIELDS) for f in d['fuses']],
    'modules': d['modules'],
    'net': d['net'],
    'gallows': d['gallows'],
    'mat': {k: d['mat'][k] for k in ['tm', 'vi_cm', 'vi_pieces', 'anz', 'talon', 'fans', 'rfans', 'bujny', 'rack_m', 'racks',
                                     'nests', 'wedges', 'tm_ch', 'vi_ch', 'vi_n', 'stock']},
    'site': d['site'],
    'regie': {
        'lead': regie['vorlauf_s'],
        'beep': regie['piep_s'],
        'len': regie['laenge_s'],
        'intro': [[a['t'], a['text']] for a in regie['ansagen']],
        'cues': [{'keys': c['tasten'], 't': c['piep_dateizeit'], 'say': c['ansage'], 'sayT': c['ansage_dateizeit']}
                 for c in regie['tasten']],
    },
}

txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
# Zusaetzliche verbotene Woerter (z. B. interne Namen) kommen von aussen: PP27_FORBID="wort1,wort2"
extra = [w for w in os.environ.get('PP27_FORBID', '').split(',') if w.strip()]
for bad in ['price', '"pr"', 'preis', 'Preis', '€', 'Euro', 'EUR', 'showwert', 'neukauf', 'Budget'] + extra:
    assert bad not in txt, f'Angabe gehoert nicht in den oeffentlichen Datensatz: {bad}'
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
with open(os.path.join(ROOT, 'data/plan.json'), 'w') as f:
    f.write(txt)
print('data/plan.json', len(txt), 'Bytes,', len(items), 'Teile,', len(out['fuses']), 'Leitungen')
