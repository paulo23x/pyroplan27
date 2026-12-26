#!/usr/bin/env python3
"""Schreibt sw.js: alle Dateien, die ohne Netz da sein müssen, mit Prüfsummen und einer Versionsnummer.
Nach jeder Änderung an der App laufen lassen, sonst bekommen die Handys die Änderung nicht mit.
An den Prüfsummen erkennt ein Handy, welche Dateien es schon hat: Es lädt nur, was sich geändert hat."""
import hashlib, json, os, re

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
    tpl = open(os.path.join(ROOT, 'tools', 'sw.template.js'), encoding='utf-8').read()
    sums, h = {}, hashlib.sha256(tpl.encode())
    for f in fs:
        d = hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read())
        sums[f] = d.hexdigest()[:16]
        h.update(f.encode())
        h.update(d.digest())
    version = h.hexdigest()[:10]
    app = re.search(r"export const VERSION = '([^']+)'", open(os.path.join(ROOT, 'assets', 'app.js'), encoding='utf-8').read()).group(1)
    media = sorted(os.listdir(os.path.join(ROOT, 'media'))) if os.path.isdir(os.path.join(ROOT, 'media')) else []
    mver = hashlib.sha256('|'.join(media).encode()).hexdigest()[:8]
    core = {f: s for f, s in sums.items() if not f.startswith(HEAVY)}
    extra = {f: s for f, s in sums.items() if f.startswith(HEAVY)}
    with open(os.path.join(ROOT, 'index.html'), 'rb') as index:
        shell = index.read().decode('utf-8')
    js = (tpl.replace('__VERSION__', version).replace('__APP__', app).replace('__MEDIA__', mver)
             .replace('__CORE__', json.dumps(core, ensure_ascii=False, indent=1)).replace('__EXTRA__', json.dumps(extra, ensure_ascii=False, indent=1))
             .replace('__SHELL__', json.dumps(shell, ensure_ascii=False)))
    with open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8', newline='\n') as out:
        out.write(js)
    size = sum(os.path.getsize(os.path.join(ROOT, f)) for f in fs)
    print('sw.js zu App-Version', app, '·', version, '·', len(fs), 'Dateien ·', round(size / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
