"""Was die Regie-Stimme wann sagt, je Tonspur.

Drei Spuren: '' für beide Sender, '1' für Zünderkit 1, '2' für Zünderkit 2. Stimme 1 spricht für Zünderkit 1,
Stimme 2 für Zünderkit 2. In der Spur für beide spricht Stimme 2 nur die Einsätze von Zünderkit 2 allein.
Die Drückzeiten kommen aus data/plan.json, damit Tonspur und App immer dieselben Zeiten haben.
"""
import json

ZAHL = {5: 'Fünf', 4: 'Vier', 3: 'Drei', 2: 'Zwei', 1: 'Eins'}
ZAEHLEN_AB = 5                                   # die Stimme zählt die letzten fünf Sekunden vor dem Piepton
# So heißen die vier Knöpfe, auf beiden Sendern gleich. tools/plan_3_5.py schreibt die Wörter in den Plan (regie.wie),
# damit die App dasselbe zeigt, was die Stimme sagt.
WIE = {'A': 'Alpha', 'B': 'Bravo', 'C': 'Charlie', 'D': 'Dora'}
KNOPF = {k: f'{k} wie {w}' for k, w in WIE.items()}


def spuren(namen):
    """Je Spur: Einleitung, je Einsatz die Ansagen, Schluss. Ein Eintrag ist (Stimme, Text).
    'min' kommt 60 s vor dem Piepton, '30' 30 s vorher, 'gleich' 10 s vorher, 'nach' kurz nach dem Piepton."""
    p, m = namen
    K = KNOPF
    return {
        '': {
            'intro': [(1, 'Regie für beide Sender. Jeder drückt vier Knöpfe.'),
                      (1, 'Beim Piepton drücken und halten, bis er aufhört.'),
                      (1, 'Nur drücken, wenn der Sperrbereich frei ist.')],
            'cues': {
                'BF': {'v': 1, 'gleich': [(1, f"Gleich beide, Knopf {K['B']}.")]},
                'C': {'v': 1, '30': [(1, f"In dreißig Sekunden: {p}, Knopf {K['C']}.")], 'gleich': [(1, f"Gleich {p}, Knopf {K['C']}.")]},
                'G': {'v': 2, '30': [(2, f"In dreißig Sekunden: {m}, Knopf {K['C']}.")], 'gleich': [(2, f"Gleich {m}, Knopf {K['C']}.")]},
                'D': {'v': 1, 'min': [(1, f"Noch eine Minute bis {p}, Knopf {K['D']}.")], '30': [(1, f"In dreißig Sekunden: {p}, Knopf {K['D']}.")],
                      'gleich': [(1, f"Gleich {p}, Knopf {K['D']}.")]},
                'AE': {'v': 1, '30': [(1, f"In dreißig Sekunden: beide, Knopf {K['A']}."), (2, f"Zwanzig Sekunden danach {m}, Knopf {K['D']}, der Schlussschlag.")],
                       'gleich': [(1, f"Gleich beide, Knopf {K['A']}.")]},
                'H': {'v': 2, 'gleich': [(2, f"Gleich {m}, Knopf {K['D']}, der Schlussschlag.")]},
            },
            'ende': [(1, 'Fertig. Beide Sender ausschalten.')],
        },
        '1': {
            'intro': [(1, f'Regie für {p}. Vier Knöpfe.'),
                      (1, 'Beim Piepton drücken und halten, bis er aufhört.'),
                      (1, 'Nur drücken, wenn der Sperrbereich frei ist.')],
            'cues': {
                'BF': {'v': 1, 'gleich': [(1, f"Gleich Knopf {K['B']}, zusammen mit {m}.")]},
                'C': {'v': 1, '30': [(1, f"In dreißig Sekunden: Knopf {K['C']}.")], 'gleich': [(1, f"Gleich Knopf {K['C']}.")]},
                'D': {'v': 1, 'min': [(1, f"Noch eine Minute bis Knopf {K['D']}.")], '30': [(1, f"In dreißig Sekunden: Knopf {K['D']}.")],
                      'gleich': [(1, f"Gleich Knopf {K['D']}.")]},
                'AE': {'v': 1, '30': [(1, f"In dreißig Sekunden: Knopf {K['A']}, zusammen mit {m}.")],
                       'gleich': [(1, f"Gleich Knopf {K['A']}, zusammen mit {m}.")],
                       'nach': [(1, f'Das war dein letzter Knopf. {m} drückt noch den Schlussschlag.')]},
            },
            'ende': [(1, 'Fertig. Sender ausschalten.')],
        },
        '2': {
            'intro': [(2, f'Regie für {m}. Vier Knöpfe.'),
                      (2, 'Beim Piepton drücken und halten, bis er aufhört.'),
                      (2, 'Nur drücken, wenn der Sperrbereich frei ist.')],
            'cues': {
                'BF': {'v': 2, 'gleich': [(2, f"Gleich Knopf {K['B']}, zusammen mit {p}.")]},
                'G': {'v': 2, 'min': [(2, f"Noch eine Minute bis Knopf {K['C']}.")], '30': [(2, f"In dreißig Sekunden: Knopf {K['C']}.")],
                      'gleich': [(2, f"Gleich Knopf {K['C']}.")]},
                'AE': {'v': 2, 'min': [(2, f"Noch eine Minute bis Knopf {K['A']}, zusammen mit {p}.")],
                       '30': [(2, f"In dreißig Sekunden: Knopf {K['A']}, zusammen mit {p}."), (2, f"Zwanzig Sekunden danach Knopf {K['D']}, der Schlussschlag.")],
                       'gleich': [(2, f"Gleich Knopf {K['A']}, zusammen mit {p}.")]},
                'H': {'v': 2, 'gleich': [(2, f"Gleich Knopf {K['D']}, der Schlussschlag.")]},
            },
            'ende': [(2, 'Fertig. Sender ausschalten.')],
        },
    }


def plan(pfad):
    """Länge, Piepton, Drückzeiten und die Namen der beiden, die drücken."""
    P = json.load(open(pfad, encoding='utf-8'))
    R = P['regie']
    wer = {k['sender']: k['who'] for k in P['keys']}
    return {'len': R['len'], 'beep': R['beep'], 'cues': {c['keys']: c['t'] for c in R['cues']}, 'namen': (wer[1], wer[2])}


def texte(namen):
    """Alle Sätze je Stimme, ohne die Zählwörter: {1: [...], 2: [...]}"""
    need = {1: [], 2: []}
    for sp in spuren(namen).values():
        teile = sp['intro'] + sp['ende'] + [e for c in sp['cues'].values() for art in ('min', '30', 'gleich', 'nach') for e in c.get(art, [])]
        for v, t in teile:
            if t not in need[v]:
                need[v].append(t)
    return need
