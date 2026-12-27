# Pyroplan 27

Web-App für ein Bauteam: Aufbauplan eines Feuerwerks mit 3D-Ansicht je Palette, Zündschnur-Längen, Visco-Rechner, Zuschnittliste, Tipps und einem Countdown für die Show. Läuft auf dem Handy und nach dem ersten Öffnen ohne Netz. Im Browser am PC (ab 1100 px Fensterbreite) steht im Aufbau links die Karte oder das 3D-Bild in voller Höhe, rechts die Spalte mit Schritten, Teilen und Zündschnur.

Installieren auf dem iPhone: Seite in Safari öffnen, Teilen, „Zum Home-Bildschirm“.

## Aufbau

- `index.html`, `assets/app.js`: Rahmen mit den fünf Bereichen Aufbau, Material, Show, Wissen, Kasse.
- `assets/views/`: je Bereich eine Ansicht. `assets/scene.js` zeichnet die 3D-Bilder (three.js liegt in `assets/vendor/`).
- `data/plan.json`: der Plan (Paletten, Teile, Zündleitungen, Zeiten). Erzeugt von `tools/build_data.py`.
- `img/teile/`: Bilder der Teile, aus den 3D-Modellen gerechnet.
- `audio/`: Tonspuren mit Ansagen und Countdown: eine für beide Sender, je eine eigene für Sender 1 und Sender 2. Gebaut von `tools/regie/build_regie.py` aus den Sprachclips in `tools/regie/stimmen/` (siehe `tools/regie/README.md`).
- `sw.js`: Offline-Speicher mit Prüfsummen aller Dateien. Erzeugt von `tools/build_sw.py`.

## Geschützte Inhalte

Dieses Projekt ist öffentlich. Einkauf, Budget, die Bilder dazu und die Tonspur mit Musik liegen deshalb nur verschlüsselt hier (`data/kasse.bin`, `data/bilder.bin`, `media/`): AES-256-GCM, der Schlüssel entsteht per PBKDF2 aus dem Passwort und wird erst auf dem Gerät gebildet. `data/locks.json` enthält die verpackten Schlüssel, keine Passwörter.

`tools/seal.py` verschließt die Inhalte. Klartext, Passwörter und Schlüssel liegen außerhalb des Projekts und gehören nie hinein.

Die Tonspuren mit Musik lassen sich auch ohne den Schlüsselspeicher von `tools/seal.py` erneuern: mischen, im Browser mit dem Team-Passwort verschließen, einbauen. Der Weg steht in `tools/regie/README.md` unter „Fassung mit Musik“.

## Nach einer Änderung

1. Bei geändertem Plan: `python3 tools/build_data.py`, danach `python3 tools/plan_3_2.py` (Godny und Sharp), `python3 tools/plan_3_3.py` (Finale auf D und E, Wzór auf G früher) und `python3 tools/plan_3_4.py` (neue Ansagen, Zählen ab fünf, Film der Show), solange der Quelldatensatz das nicht enthält
2. Bei geänderten Drückzeiten: `python3 tools/regie/build_regie.py` baut die drei Tonspuren neu, danach `python3 tools/plan_3_4.py` und `python3 tools/regie/check_regie.py`. Neue Sätze oder Namen brauchen erst neue Sprachclips (siehe `tools/regie/README.md`). Danach die Fassung mit Musik neu mischen, verschließen und einbauen (ebenda)
3. Bei geänderten geschützten Inhalten: `tools/seal.py` (siehe Kopf der Datei)
4. Immer: `python3 tools/build_sw.py`, dann committen und auf `main` pushen. GitHub Pages veröffentlicht von dort.

Neue Versionen kommen von selbst auf die Handys (`assets/update.js`, `tools/sw.template.js`): Die App sucht beim Öffnen und bei jeder Rückkehr, lädt nur die geänderten Dateien und startet neu, solange noch nichts angetippt ist. Sonst meldet sie „Neue Version ist da“ und erneuert sich beim nächsten Öffnen, nie in der Show oder mitten in einer Messung. Unter Einstellungen steht die Version, dort lässt sich auch von Hand suchen.
