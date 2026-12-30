# Regie-Tonspuren

Die App spielt im Bereich Show eine Tonspur ins Ohr: Ansagen, Zählen, Piepton. Es gibt drei Fassungen in `audio/`:

- `regie_ansagen.mp3` für ein Handy, das beide Sender ansagt,
- `regie_ansagen_1.mp3` für Zünderkit 1,
- `regie_ansagen_2.mp3` für Zünderkit 2.

Jede Spur ist so lang wie die Show. Zeit in der Spur ist Showzeit, der Piepton beginnt genau zur Drückzeit aus `data/plan.json`.

## Ablauf vor jedem Piepton

| Wann | Was |
|---|---|
| 60 s vorher | „Noch eine Minute bis Knopf …“, wo der Abstand zum Einsatz davor groß genug ist |
| 30 s vorher | „In dreißig Sekunden: Knopf …“ |
| 10 s vorher | „Gleich Knopf B wie Bravo …“ |
| 5 bis 1 s vorher | „Fünf, vier, drei, zwei, eins“, ein Wort je Sekunde |
| Drückzeit | Piepton, 1 s lang: drücken und halten, bis er aufhört |

Jedes Zählwort liegt so, dass sein Vokal genau auf der vollen Sekunde einsetzt. Die Knöpfe heißen in den Ansagen
A wie Alpha, B wie Bravo, C wie Charlie, D wie Dora, auf beiden Sendern: Die Paletten E bis H zündet Sender 2 mit seinen
Knöpfen A bis D. Stimme 1 spricht für Zünderkit 1, Stimme 2 für Zünderkit 2.

Lautstärke: Jeder Satz wird auf dieselbe Lautheit gebracht (−15 LUFS nach ITU-R BS.1770, so laut wie die Spuren vor
Version 3.4). Die fünf Zählwörter werden gemeinsam ausgesteuert, gemessen an ihrer betonten Silbe, damit keines leiser
klingt als die anderen. Der Piepton ist deutlich lauter als die Stimme.

## Dateien

- `ansagen.py`: alle Texte je Spur. Hier wird geändert, was gesagt wird. Die Wörter der Knöpfe stehen dort einmal (`WIE`);
  `../plan_3_5.py` schreibt sie in den Plan, damit die App dasselbe zeigt, was die Stimme sagt.
- `stimmen/1/`, `stimmen/2/`: je Satz ein fertig gesprochener Clip, dazu `zahl5` bis `zahl1` und `index.json` (Text zu Datei).
  `referenz.flac` ist die Sprechprobe der Stimme, `stimme.json` nennt ihre Beschreibung und den Text der Probe.
- `build_regie.py`: baut aus den Clips die drei Spuren und schreibt `ablauf.json` (was wann in welcher Spur liegt).
- `check_regie.py`: prüft die fertigen Spuren (Länge, Pegel, Piepton zur Drückzeit, Zählwörter auf der Sekunde, auf Wunsch den Text per Spracherkennung).
- `mix_musik.py`: mischt die Showmusik leise unter die drei Spuren, für die Fassung „Mit Musik“. Das Ergebnis liegt außerhalb des Projekts.
- `musik_einbauen.py`: baut die verschlossenen Spuren mit Musik in die App ein. `../musik_verschliessen.html` ist die Vorlage der Seite,
  die sie im Browser mit dem Team-Passwort verschließt.
- `stimmen_erzeugen/`: so sind die Clips entstanden (Sprachmodell Qwen3-TTS). Nur nötig für neue Sätze oder eine andere Stimme.

## Neu bauen

Ändern sich nur die Drückzeiten, reichen die vorhandenen Clips:

    python3 tools/regie/build_regie.py
    python3 tools/plan_3_4.py
    python3 tools/regie/check_regie.py
    python3 tools/build_sw.py

Braucht Python mit numpy, scipy und soundfile, dazu ffmpeg. Fehlt für einen neuen Satz der Clip, bricht `build_regie.py` ab
und nennt den Satz. Liegen zwei Ansagen zu dicht beieinander, bricht es ebenfalls ab, statt sie übereinanderzulegen.

## Neue Sätze oder eine andere Stimme

Die Clips spricht das Sprachmodell Qwen3-TTS (Lizenz Apache-2.0). Es läuft auch ohne Grafikkarte, braucht dann aber rund
4 s Rechenzeit je Sekunde Ton und etwa 12 GB Arbeitsspeicher.

Vorbereitung: Python 3.12 mit `pip install qwen-tts sherpa-onnx onnxruntime scipy soundfile`. Die Modelle liegen in einem
Ordner, dessen Pfad in der Umgebungsvariable `REGIE_MODELLE` steht:

| Unterordner | Inhalt | Quelle |
|---|---|---|
| `qwen-voicedesign/` | `Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign` | Hugging Face |
| `qwen-base/` | `Qwen/Qwen3-TTS-12Hz-1.7B-Base` | Hugging Face |
| `whisper/` | `sherpa-onnx-whisper-turbo` (Spracherkennung zum Gegenlesen) | Releases von github.com/k2-fsa/sherpa-onnx |
| `dnsmos/` | `sig_bak_ovr.onnx` (Klangnote) | github.com/microsoft/DNS-Challenge, Ordner `DNSMOS/DNSMOS` |

Ein neuer Satz in derselben Stimme:

1. Satz in `ansagen.py` eintragen.
2. `python3 tools/regie/stimmen_erzeugen/sprechen.py 1 tools/regie/stimmen/1/referenz.flac /tmp/fassungen1` spricht nur die
   Sätze, für die noch kein Clip da ist, je dreimal (für Stimme 2 entsprechend).
3. `python3 tools/regie/stimmen_erzeugen/waehlen.py 1 /tmp/fassungen1 tools/regie/stimmen/1/referenz.flac "Beschreibung"`
   liest jede Fassung per Spracherkennung zurück, wählt die beste und legt sie nach `stimmen/1/`. Die Beschreibung steht in `stimme.json`.
4. Clip anhören, dann die Spuren neu bauen wie oben.

Eine andere Stimme: mit `entwerfen.py` aus einer Beschreibung mehrere Sprechproben erzeugen, eine aussuchen, dann
`sprechen.py … --alle` und `waehlen.py` mit dieser Probe. Das spricht alle Sätze und das Zählen neu.

So sind die beiden Stimmen entstanden: je fünf Sprechproben, gewählt nach Klangnote und fehlerfrei erkanntem Text. Je Satz
drei Fassungen, das Zählen zwölfmal. Gewählt wurde je Satz die Fassung, deren Text die Spracherkennung richtig zurückliest
und die in Tempo und Tonlage zu den anderen passt. Die Messwerte stehen in `stimmen/N/auswahl.json`.

## Fassung mit Musik

In der App lässt sich die Show auch „Mit Musik“ üben: dieselben Ansagen, darunter leise die Showmusik. Diese drei Spuren liegen
verschlüsselt in `media/`. Das Projekt ist öffentlich, die Musik darf nie offen hinein.

So entstehen sie neu, zum Beispiel nach geänderten Ansagen:

1. Mischen. Musikdatei und Zielordner liegen außerhalb des Projekts:

       python3 tools/regie/mix_musik.py MUSIKDATEI ZIELORDNER

   Im Zielordner liegen danach `musik.mp3` (beide Sender), `musik1.mp3`, `musik2.mp3` und `Musik_verschliessen.html`.
   Die Musik läuft 21,5 dB leiser als in der Datei und geht von jeder Ansage bis nach dem Piepton um weitere 8 dB zurück,
   so wie in den Spuren vor Version 3.4. Das Skript misst beides in den fertigen Spuren nach und nennt die Werte.
   `check_regie.py` prüft auch diese Spuren, wenn sie in einem eigenen Ordner wie die Spuren aus `audio/` heißen und
   `ablauf.json` daneben liegt.
2. Verschließen. `Musik_verschliessen.html` im Browser öffnen, das Team-Passwort eingeben und die Datei
   `Pyroplan_Musik_verschlossen.json` speichern. Die Seite enthält die drei Spuren und `data/locks.json`. Sie arbeitet ganz
   im Browser, lädt nichts und schickt nichts. Das Passwort öffnet darin den Schlüssel der Tonspur, mit dem auch die
   bisherigen Spuren verschlossen sind: Wer die App schon geöffnet hat, bleibt drin.
3. Einbauen:

       python3 tools/regie/musik_einbauen.py ZIELORDNER/Pyroplan_Musik_verschlossen.json --spuren ZIELORDNER
       python3 tools/build_sw.py

   Das prüft die Datei, soweit das ohne Passwort geht (siehe Kopf des Skripts), legt die Spuren nach `media/` und trägt
   ihre Namen in `data/locks.json` ein.

Dieser Weg braucht den privaten Schlüsselspeicher von `tools/seal.py` nicht. Dessen Speicher kennt die so eingebauten Dateien
aber auch nicht: Wer später `tools/seal.py` laufen lässt, gibt dort die drei neu gemischten Spuren als `--musik`, `--musik1`
und `--musik2` an. Sonst verschließt es die alte Spur noch einmal und lässt die Spuren je Sender weg.

Solange `media/` noch die Spuren von vor Version 3.4 enthält, bietet die App „Mit Musik“ nicht an: Seit Version 3.9 wird 0,9 s früher
gedrückt, ihr Piepton käme zu spät. Die Sperre hängt an den drei Dateinamen in `assets/views/show.js` (`MUSIK_ALT`) und verschwindet von
selbst, sobald neue Spuren eingebaut sind.
