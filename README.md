# Pyroplan 27

Web-App fürs Pyroteam (Silvester 2026/27). Läuft auf dem iPhone über Safari: Teilen → „Zum Home-Bildschirm“.

Private Inhalte (Einkaufsliste, Musik) kommen nur verschlüsselt in dieses öffentliche Projekt.

## Für die Weiterentwicklung

- Läuft als statische Seite über GitHub Pages (Branch `main`, Ordner `/`): https://paulo23x.github.io/pyroplan27/
- `sw.js` liefert sofort die gespeicherte Version und lädt im Hintergrund die neue (stale-while-revalidate). Dateien, die offline da sein müssen, in `SHELL` aufnehmen.
- Private Inhalte (Einkaufsliste, Musik, Shop-Bilder) nur verschlüsselt einchecken, nie im Klartext.
