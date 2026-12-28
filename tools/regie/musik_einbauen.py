#!/usr/bin/env python3
"""Baut die verschlossenen Tonspuren mit Musik in die App ein.

Eingabe ist die Datei, die die Seite Musik_verschliessen.html gespeichert hat (Pyroplan_Musik_verschlossen.json):
die verschlossenen Spuren und das Schlossverzeichnis mit ihren neuen Namen. Ein Passwort braucht dieser Schritt
nicht, und er kann die Spuren auch nicht öffnen. Geprüft wird, was sich ohne Passwort prüfen lässt:
  - Die Schlösser sind dieselben wie in data/locks.json: Wer die App schon geöffnet hat, bleibt drin.
  - Geändert sind nur die Einträge musik, musik1 und musik2.
  - Jede Datei heißt nach ihrer Prüfsumme, ist so groß wie die Spur plus 28 Bytes und sieht verschlüsselt aus.
  - Mit --spuren ORDNER: Verschlossen wurden genau die Spuren musik.mp3, musik1.mp3, musik2.mp3 aus diesem Ordner.
Danach liegen die neuen Dateien in media/, die alten sind entfernt, und data/locks.json nennt die neuen.

Aufruf:  python3 tools/regie/musik_einbauen.py ERGEBNISDATEI [--spuren ORDNER]
Danach:  python3 tools/build_sw.py
"""
import argparse
import base64
import hashlib
import json
import os
import re
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NAMEN = ('musik', 'musik1', 'musik2')
DATEI = re.compile(r'media/(musik[12]?)-([0-9a-f]{10})\.bin')
SUMME = re.compile(r'[0-9a-f]{64}')


def halt(text):
    raise SystemExit('Nicht eingebaut. ' + text)


def pruefen(paket, alt, spuren=None):
    """Prüft die Ergebnisdatei gegen das Schlossverzeichnis im Projekt. Rückgabe: {Name: (Pfad, verschlossene Spur)}."""
    if not isinstance(paket, dict) or paket.get('art') != 'pyroplan-musik' or paket.get('v') != 1:
        halt('Das ist keine Ergebnisdatei von Musik_verschliessen.html.')
    neu, info, dateien = paket.get('locks'), paket.get('spuren'), paket.get('dateien')
    if not (isinstance(neu, dict) and isinstance(neu.get('files'), dict) and isinstance(info, dict) and info and isinstance(dateien, dict)):
        halt('Die Ergebnisdatei ist unvollständig.')
    ohne = lambda L: {k: v for k, v in L.items() if k != 'files'}
    if ohne(neu) != ohne(alt):
        halt('Die Schlösser in der Datei sind nicht die aus data/locks.json: Die Seite stammt von einem anderen Stand. '
             'Bitte mix_musik.py noch einmal laufen lassen und mit der neuen Seite verschließen.')
    if set(info) - set(NAMEN) or not all(isinstance(i, dict) and isinstance(i.get('datei'), str) and isinstance(i.get('bytes'), int)
                                         and isinstance(i.get('sha256'), str) and SUMME.fullmatch(i['sha256']) for i in info.values()):
        halt('Die Angaben zu den Spuren passen nicht.')
    soll = dict(alt['files'])
    soll.update({name: i['datei'] for name, i in info.items()})
    if neu['files'] != soll:
        halt('Im Schlossverzeichnis der Datei ist mehr geändert als die Einträge für die Musik.')
    if set(dateien) != {i['datei'] for i in info.values()} or len(dateien) != len(info):
        halt('Spuren und Dateien passen nicht zusammen.')
    out = {}
    for name, i in info.items():
        pfad, m = i['datei'], DATEI.fullmatch(i['datei'])
        if not m or m.group(1) != name:
            halt(f'Der Dateiname für {name} passt nicht: {pfad}')
        try:
            blob = base64.b64decode(dateien[pfad], validate=True)
        except (ValueError, TypeError):
            halt(f'{pfad} ist beschädigt.')
        if hashlib.sha256(blob).hexdigest()[:10] != m.group(2):
            halt(f'{pfad} ist beschädigt: Die Prüfsumme stimmt nicht.')
        if len(blob) != i['bytes'] + 28:        # 12 Bytes Startwert vorn, 16 Bytes Siegel hinten
            halt(f'{pfad} hat nicht die Größe einer verschlossenen Spur.')
        # Verschlüsseltes lässt sich nicht zusammendrücken, eine Tonspur im Klartext ein wenig. Die Musik darf nie offen ins Projekt.
        if len(zlib.compress(blob, 6)) < len(blob):
            halt(f'{pfad} sieht nicht verschlüsselt aus.')
        if spuren:
            quelle = os.path.join(spuren, name + '.mp3')
            if not os.path.isfile(quelle):
                halt(f'{quelle} fehlt.')
            with open(quelle, 'rb') as f:
                klar = f.read()
            if len(klar) != i['bytes'] or hashlib.sha256(klar).hexdigest() != i['sha256']:
                halt(f'Verschlossen wurde nicht die Spur {quelle}: Die Seite ist älter als die Spuren im Ordner.')
        out[name] = (pfad, blob)
    return out


def main():
    ap = argparse.ArgumentParser(description='Baut die verschlossenen Tonspuren mit Musik in die App ein.')
    ap.add_argument('ergebnis', help='Pyroplan_Musik_verschlossen.json aus der Seite Musik_verschliessen.html')
    ap.add_argument('--spuren', help='Ordner mit musik.mp3, musik1.mp3, musik2.mp3 zum Gegenprüfen')
    a = ap.parse_args()
    lpfad = os.path.join(ROOT, 'data', 'locks.json')
    with open(lpfad, encoding='utf-8') as f:
        alt = json.load(f)
    try:
        with open(a.ergebnis, encoding='utf-8') as f:
            paket = json.load(f)
    except (OSError, ValueError) as e:
        halt(f'Die Ergebnisdatei lässt sich nicht lesen: {e}')
    neu = pruefen(paket, alt, a.spuren)

    media = os.path.join(ROOT, 'media')
    os.makedirs(media, exist_ok=True)
    for name, (pfad, blob) in neu.items():
        with open(os.path.join(ROOT, pfad), 'wb') as f:
            f.write(blob)
        alt['files'][name] = pfad
    with open(lpfad, 'w') as f:                 # dieselbe Form wie tools/seal.py
        json.dump(alt, f, separators=(',', ':'))
    for name, (pfad, blob) in neu.items():      # je Spur gilt nur noch die neue Datei
        for datei in sorted(os.listdir(media)):
            if datei.startswith(name + '-') and 'media/' + datei != pfad:
                os.remove(os.path.join(media, datei))
        print(f'{name}: {pfad}, {len(blob)} Bytes')
    print('Eingebaut' + (' und mit den Spuren im Ordner verglichen' if a.spuren else '') + '. Jetzt: python3 tools/build_sw.py')


if __name__ == '__main__':
    main()
