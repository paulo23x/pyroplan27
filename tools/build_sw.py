#!/usr/bin/env python3
"""Schreibt sw.js: die Liste aller Dateien, die ohne Netz da sein müssen, mit einer Versionsnummer.
Nach jeder Änderung an der App laufen lassen, sonst bekommen die Handys die Änderung nicht mit."""
import hashlib, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOP = ['index.html', 'manifest.webmanifest']
DIRS = ['assets', 'data', 'icons', 'img', 'audio']
HEAVY = ('audio/', 'img/', 'assets/vendor/', 'data/bilder.bin')          # groß: wird nach dem Kern geladen


def files():
    out = list(TOP)
    for d in DIRS:
        for base, _, names in os.walk(os.path.join(ROOT, d)):
            for n in sorted(names):
                if n.startswith(('.', '_')):
                    continue
                out.append(os.path.relpath(os.path.join(base, n), ROOT).replace(os.sep, '/'))
    return sorted(set(out))


def main():
    fs = files()
    h = hashlib.sha256()
    for f in fs:
        h.update(f.encode())
        h.update(hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).digest())
    version = h.hexdigest()[:10]
    media = sorted(os.listdir(os.path.join(ROOT, 'media'))) if os.path.isdir(os.path.join(ROOT, 'media')) else []
    mver = hashlib.sha256('|'.join(media).encode()).hexdigest()[:8]
    core = [f for f in fs if not f.startswith(HEAVY)]
    extra = [f for f in fs if f.startswith(HEAVY)]
    tpl = open(os.path.join(ROOT, 'tools', 'sw.template.js'), encoding='utf-8').read()
    js = (tpl.replace('__VERSION__', version).replace('__MEDIA__', mver)
             .replace('__CORE__', json.dumps(core, ensure_ascii=False)).replace('__EXTRA__', json.dumps(extra, ensure_ascii=False)))
    open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8').write(js)
    size = sum(os.path.getsize(os.path.join(ROOT, f)) for f in fs)
    print('sw.js Version', version, '·', len(fs), 'Dateien ·', round(size / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
