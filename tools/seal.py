#!/usr/bin/env python3
"""Verschließt die geschützten Inhalte der App.

Dieses Werkzeug enthält weder Inhalte noch Passwörter. Beides kommt von außen:
  PP27_KASSE, PP27_TEAM   die beiden Passwörter (Umgebungsvariablen, landen in keiner Datei)
  --kasse  DATEI          JSON mit Einkauf, Budget und Auswahl
  --musik  DATEI          Tonspur mit Musik für beide Sender (mp3)
  --musik1 DATEI          eigene Tonspur mit Musik für Sender 1 (freiwillig), --musik2 für Sender 2
  --bilder DATEI          Bilderpaket der Kasse (freiwillig), verschlossen mit dem Schlüssel der Kasse
  --state  DATEI          privater Schlüsselspeicher außerhalb des Repos

Ergebnis im Repo: data/locks.json (Schlösser), data/kasse.bin, data/bilder.bin, media/musik*-*.bin.
Verfahren: je Bereich ein zufälliger 256-Bit-Schlüssel (AES-GCM). Die Schlösser verpacken diese
Schlüssel mit einem Schlüssel, der per PBKDF2-SHA256 aus dem Passwort entsteht. Das Kassen-Passwort
öffnet beide Bereiche, das Team-Passwort nur die Tonspur. Die Bereichsschlüssel bleiben im privaten
Speicher erhalten, damit ein neues Verschließen bereits geöffnete Handys nicht aussperrt.
"""
import argparse, base64, hashlib, json, os, re, sys, unicodedata
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ITER = 1_500_000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b64 = lambda b: base64.b64encode(b).decode()
norm = lambda pw: re.sub(r'\s+', ' ', unicodedata.normalize('NFKC', pw).strip().lower())


def seal_bytes(key, data):
    iv = os.urandom(12)
    return iv + AESGCM(key).encrypt(iv, data, None)


def wrap(kek, key):
    iv = os.urandom(12)
    return {'iv': b64(iv), 'ct': b64(AESGCM(kek).encrypt(iv, key, None))}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kasse', required=True)
    ap.add_argument('--musik', required=True)
    ap.add_argument('--musik1')
    ap.add_argument('--musik2')
    ap.add_argument('--bilder')
    ap.add_argument('--state', required=True)
    a = ap.parse_args()
    pw = {k: os.environ.get(v, '') for k, v in (('kasse', 'PP27_KASSE'), ('team', 'PP27_TEAM'))}
    if not all(pw.values()):
        sys.exit('PP27_KASSE und PP27_TEAM müssen gesetzt sein.')
    if norm(pw['kasse']) == norm(pw['team']):
        sys.exit('Die beiden Passwörter müssen verschieden sein.')

    st = json.load(open(a.state)) if os.path.exists(a.state) else {}
    for name in ('kasse', 'team', 'salt'):
        st.setdefault(name, b64(os.urandom(32 if name != 'salt' else 16)))
    key = {n: base64.b64decode(st[n]) for n in ('kasse', 'team')}
    salt = base64.b64decode(st['salt'])
    kek = {n: hashlib.pbkdf2_hmac('sha256', norm(p).encode(), salt, ITER, 32) for n, p in pw.items()}

    os.makedirs(os.path.join(ROOT, 'media'), exist_ok=True)
    with open(os.path.join(ROOT, 'data', 'kasse.bin'), 'wb') as f:
        f.write(seal_bytes(key['kasse'], json.dumps(json.load(open(a.kasse)), ensure_ascii=False, separators=(',', ':')).encode()))

    def seal_music(name, src):
        """Eine Tonspur nur neu verschließen, wenn sie sich geändert hat: so laden die Handys sie nicht doppelt.
        Ohne neue Datei bleibt eine vorhandene Spur gültig."""
        m = st.get(name) or {}
        path = os.path.join(ROOT, m.get('file', '')) if m.get('file') else ''
        if not src:
            return m['file'] if os.path.isfile(path) else None
        music = open(src, 'rb').read()
        digest = hashlib.sha256(music + key['team']).hexdigest()
        if m.get('digest') != digest or not os.path.isfile(path):
            for old in os.listdir(os.path.join(ROOT, 'media')):
                if old.startswith(name + '-'):
                    os.remove(os.path.join(ROOT, 'media', old))
            blob = seal_bytes(key['team'], music)
            m = {'digest': digest, 'file': f'media/{name}-' + hashlib.sha256(blob).hexdigest()[:10] + '.bin'}
            open(os.path.join(ROOT, m['file']), 'wb').write(blob)
            st[name] = m
        return m['file']

    m_file = seal_music('musik', a.musik)
    locks = {'v': 1, 'iter': ITER, 'keys': [
        {'salt': b64(salt), 'grants': {'kasse': wrap(kek['kasse'], key['kasse']), 'team': wrap(kek['kasse'], key['team'])}},
        {'salt': b64(salt), 'grants': {'team': wrap(kek['team'], key['team'])}},
    ], 'files': {'kasse': 'data/kasse.bin', 'musik': m_file}}
    # Eigene Tonspur je Sender: musik1 und musik2, mit demselben Schlüssel wie die Spur für beide.
    for name, src in (('musik1', a.musik1), ('musik2', a.musik2)):
        f = seal_music(name, src)
        if f:
            locks['files'][name] = f
    # Bilder der Kasse: ein Paket, mit demselben Schlüssel wie die Kasse. Ohne --bilder bleibt ein vorhandenes Paket gültig.
    if a.bilder:
        with open(os.path.join(ROOT, 'data', 'bilder.bin'), 'wb') as f:
            f.write(seal_bytes(key['kasse'], open(a.bilder, 'rb').read()))
    if os.path.isfile(os.path.join(ROOT, 'data', 'bilder.bin')):
        locks['files']['bilder'] = 'data/bilder.bin'
    json.dump(locks, open(os.path.join(ROOT, 'data', 'locks.json'), 'w'), separators=(',', ':'))
    os.makedirs(os.path.dirname(os.path.abspath(a.state)), exist_ok=True)
    json.dump(st, open(a.state, 'w'))
    print('verschlossen:', 'data/kasse.bin', os.path.getsize(os.path.join(ROOT, 'data', 'kasse.bin')), 'Bytes ·', m_file, os.path.getsize(os.path.join(ROOT, m_file)), 'Bytes')


if __name__ == '__main__':
    main()
