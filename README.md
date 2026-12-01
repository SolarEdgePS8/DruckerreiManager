# DruckereiManager

Browserbasierte Druckerei-Wirtschaftssimulation mit Produktionsplanung, Maschinenmanagement und Unternehmensentwicklung.

## Alpha 0.4.0 — cloud accounts (development branch, not enabled in production)

- Email/password authentication with player display name and email confirmation (Supabase Auth).
- Each authenticated account has one central save row, isolated by the authenticated UUID and PostgreSQL Row Level Security.
- Explicit load/save of a local profile, plus optional automatic synchronization after the profile is bound by the user. Revisions detect stale writes and stop automatic sync on conflicts; the local copy is retained.
- Browser session credentials are kept in memory, not localStorage. Sign-in is required again after a reload; local saves remain available to anyone using that browser.
- The existing shared website password remains unchanged. It protects the game bundle, not server-side user registration.
- Cloud UI remains disabled unless the validated Supabase project configuration is injected. Only a publishable key is allowed, never a service-role key.

See [cloud setup and acceptance criteria](docs/cloud-setup.md).

## Alpha 0.3.0

- Separate lokale Benutzerprofile (2–24 Zeichen, maximal 50, keine doppelten Namen unabhängig von Groß-/Kleinschreibung); bisherige Spielstände bleiben im Gastprofil. Profilwechsel speichert den aktuellen Stand. Keine echte Anmeldung oder Cloud-Synchronisierung.
- Animierte isometrische Produktionshalle, drei Zoomstufen, anklickbare Bereiche, Schichtmodelle mit Kapazitäts-/Kosten-/Verschleißeffekten, Auftragspriorisierung und Storno, Ablehnung von Angeboten.
- Automatisierte Browserprüfungen umfassen Profilanlage, Isolation, Wiederanmeldung, Zoom, Schichten, Bereiche und Auftragspriorisierung.

## Alpha 0.2.0

- Desktop-, Tablet- und Smartphone-Oberfläche, Touch-Ziele mindestens 44 CSS-Pixel.
- Deutsch / English, Sprache wird im Spielstand gespeichert.
- Skill-Manager mit drei Entwicklungszweigen, XP, neun Skills mit wirtschaftlichen Effekten und Voraussetzungen.
- Neun Trophäen, dauerhaft im Spielstand gespeichert.
- Automatischer lokaler Spielstand, zusätzlicher manueller Speicherplatz, JSON-Export und -Import (geräteübergreifender Transfer).
- Kompatibilität mit bestehenden Alpha-0.1-Spielständen; frühere Tagebucheinträge bleiben im Original erhalten.
- Einzelspieler, kein Cloud-Sync; Spielstände sind nicht für kompetitive Online-Ranglisten manipulationssicher.

## Entwicklung

`game/index.html` ist der eigenständige HTML-Spielbundle. Änderungen auf einem Entwicklungsbranch erstellen, testen und per Pull Request in main übernehmen.

## Verbindliche Release-Prüfung

Bei jeder Änderung am Spiel vor der Veröffentlichung:

1. `node tests/smoke.mjs`: Spiellogik.
2. Verschlüsselung mit dem GitHub-Secret GAME_PASSWORD, bytegenauer Entschlüsselungsvergleich.
3. `node qa/responsive.cjs`: Chromium Desktop (1440), Android (360), WebKit iPhone und Tablet (768). Passwortschutz, Layout ohne horizontalen Überlauf, Touch-Ziele, Spiellogik, Skilltree, Trophäen, Sprachwechsel, Export/Import, ungültige Dateien und Persistenz prüfen.
4. Ausschließlich den geprüften verschlüsselten Bundle veröffentlichen. Bei fehlgeschlagenen Tests bleibt die bisherige Website unverändert.
5. Live-Deployment und Live-URL prüfen. Browseremulation ersetzt keine ergänzenden Tests auf realen Endgeräten.

## Deployment

Privater Quellcode, öffentliche verschlüsselte Website:
https://solaredgeps8.github.io/DruckereiManager-Play/

Der Workflow `Publish encrypted game` nutzt GAME_PASSWORD und DEPLOY_TOKEN. Bei HTTP 403 muss der Fine-grained Token für das öffentliche Repository Contents: Read and write erhalten. Als Recovery wird die verifizierte verschlüsselte Datei auf dem privaten Branch `encrypted-release` unter `release/index.html` hinterlegt. Eine manuelle Veröffentlichung darf nur nach erfolgreichem Browser-Gate erfolgen.

Kein Passwort oder Token im Repository hinterlegen. Ein starkes, zufälliges Spielpasswort verwenden; statische Verschlüsselung kann offline angegriffen werden und autorisierte Spieler können entschlüsselten Code extrahieren.
