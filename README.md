# Druckerei Simulator · Vorstufe und Betriebsleitung

Nach der Passwortfreigabe erscheint der Originalstart des Simulators. Die Gründung führt vom Firmennamen über die Mietobjekte direkt in die Werkhalle. Vorhandene Firmen werden im aktiven Profil fortgesetzt. Über Betriebsleitung sind Betriebsrat, Beirat, Fähigkeiten und Trophäen während der Produktion erreichbar. Die Zentrale enthält die ausführliche Karriereverwaltung.

Das Vorstufenstudio bietet neun zeitgebundene Projekte in Druckvorstufe, Esko-Workflow-Automation und Azure-Cloudbetrieb. Zwei alternative Verfahren pro Projekt unterscheiden sich in Kosten und Laufzeit. Drei Ausbildungsstufen je Fachgebiet verkürzen passende Schritte echter Produktionsaufträge. Drei Betriebsereignisse erfordern eine Entscheidung vor Fristablauf. Schulungen, Honorare, Terminabzüge, XP und Trophäen werden mit dem Firmenprofil gespeichert. Alle Fälle sind fiktiv, Cloudbetrieb und Automatisierung werden im Spiel simuliert.

## 3D-Werkhalle in der Karriere

Über **3D-Werkhalle** gründest du aus deinem aktiven Profil eine Niederlassung. Bei der ersten Anmietung fließen 10.000 € aus der Zentrale in das Werk. Von diesem Budget bezahlst du Kaution, Personal, Material und Maschinen. Freie Mittel kannst du in Schritten zu 1.000 € an die Zentrale auszahlen. Bezahlte Werkaufträge zählen für Erfahrung, Ruf und Lieferziele. Mit jeder simulierten Werkstunde läuft auch die Zentrale eine Stunde weiter. Im Management pausiert die Werkhalle.

Das Profil speichert die komplette Werkhalle mit der Karriere, auch beim Export oder beim bestehenden Cloud-Abgleich. Die Werkstattoberfläche ist deutsch. Die Hauptkarriere bietet Deutsch und Englisch.

Die Module und Grafiken unter `game/werkstatt/` sind Teil der verschlüsselten Einzeldatei. `scripts/configure-cloud.mjs` bündelt sie vor der Veröffentlichung. `node game/werkstatt/tests/model.cjs` prüft die Wirtschaftssimulation. Die Abnahme in `qa/responsive.cjs` prüft die Integration auch nach dem Entschlüsseln.

# DruckereiManager

Browserbasierte Druckerei-Wirtschaftssimulation mit Produktionsplanung, Maschinenmanagement und Unternehmensentwicklung.

## Alpha 0.7.0 — CEO & Industrial Management

- Three new-game difficulty settings: Normal (45k start), Manager (36k, higher costs and lower capacity), Hardcore (28k, stricter audits and CEO reviews, dismissal after three missed reviews or board confidence ≤10 at review). Difficulty changes require confirmed new career and disconnect automatic cloud sync.
- Staff morale, council trust, fatigue, wage policy, overtime, recovery days, layoffs with severance, negotiations and strikes; production and overhead respond to these decisions.
- Rotating quality, occupational safety and environment audits; readiness investment, certification and penalties; audit thresholds and cycles vary by difficulty.
- 14-day board reviews based on deliveries and profit. Equity funding in three rounds of €35k for 15% each, dividends on positive results, buybacks, reporting and board confidence.
- Six crisis types with deadlines, remediation or costly consequences. Deterministic game-time events; no real-world legal/compliance advice, no independent AI agents.
- 21 skills, 24 trophies, management journal; migration of existing local/cloud saves remains backward compatible with prior state version. No paid services.
- Test commands: node tests/smoke.mjs, node tests/tycoon.mjs, node tests/ceo.mjs, node tests/cloud-client.mjs; encrypted browser QA on four profiles.

## Alpha 0.6.0 — time-based printing tycoon

- 24 customers/product types, 15 skills, 16 trophies and eight weekly market events; existing save schema version 1 remains compatible.
- Hourly production progress with pause, 1×/2×/5× speed and manual day advance. The clock stops when the page is hidden or the save/account screen is opened; no offline time.
- Company management: loans up to €50,000, daily interest and repayments, staff training, marketing, energy efficiency, reputation-based market pressure, 14-day ledger and four career milestones.
- Production uses the existing three machine types. Rivals are a simplified market index, not independent factory agents. Multi-factory expansion, multi-stage manufacturing routes and supplier inventory are not part of this release.
- Pre-release test runs [46749881903](https://github.com/SolarEdgePS8/DruckerreiManager/actions/runs/46749881903) and [46749805050](https://github.com/SolarEdgePS8/DruckerreiManager/actions/runs/46749805050) passed; exact synthetic account fixtures removed. Source and database acceptance are distinct from production deployment.
- Cloud authorization requires server-issued account approval; direct signup attempts must additionally be disabled in Supabase Auth settings. See [account administration](docs/invite-accounts.md).
- All gameplay, mobile and cloud regressions must pass before publishing the encrypted bundle. Browser profiles are automated emulations, not physical devices.

## Alpha 0.5.0 — invite account implementation

- Free username/password accounts via a Supabase Edge Function; no SMTP provider, personal email or paid plan is required.
- The owner creates single-use invitations with an expiration date. Only SHA-256 hashes of 256-bit invitation and recovery codes are stored. No code/password in source control.
- Usernames: 3–24 ASCII characters (a–z, digits, underscore, hyphen; first character alphanumeric). Existing email accounts remain supported.
- Before registration or recovery the player must save the generated recovery code outside the game. A successful reset invalidates the previous code. On an uncertain network failure preserve both codes and contact the operator; administrative recovery is possible after identity verification.
- Existing Supabase JWTs can remain valid until expiry after a password reset; players should log out on shared devices. The game is not a competitive anti-cheat system.
- Invitations are claimed atomically before account creation. A consumed invitation is not automatically reissued if an upstream operation fails. The owner can generate a replacement.
- Account service uses built-in Supabase Auth and server-only credentials. Private tables and RPCs are not available to ordinary clients.

See [invitation administration](docs/invite-accounts.md). The invite account UI is included in the 0.6.0 release candidate.

## Alpha 0.4.0 — closed cloud beta

- Email/password authentication (Supabase Auth), with a player display name when supplied. Self-registration is prepared but intentionally disabled in the closed beta until SMTP delivery and the Auth redirect configuration are verified. The administrator can create confirmed beta accounts in the Supabase dashboard.
- Each authenticated account has one central save row, isolated by the authenticated UUID and PostgreSQL Row Level Security.
- Explicit load/save of a local profile, plus optional automatic synchronization after the profile is bound by the user. Revisions detect stale writes and stop automatic sync on conflicts; the local copy is retained.
- Browser session credentials are kept in memory, not localStorage. Sign-in is required again after a reload; local saves remain available to anyone using that browser.
- The existing shared website password remains unchanged. It protects the game bundle, not server-side user registration.
- Cloud UI uses the validated Frankfurt project configuration. Only a publishable key is included, never a service-role key. A closed-beta flag disables the self-registration UI.

See [cloud setup and acceptance criteria](docs/cloud-setup.md).

- Real Supabase integration acceptance passed in Chromium desktop, Android, WebKit iPhone and tablet (run 46723940585); temporary synthetic test users and saves were removed. Email delivery and self-service account recovery were not tested on the live service.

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

1. `node tests/smoke.mjs` und `node tests/tycoon.mjs`: 32 Tests einschließlich 365-Tage-Simulation; zusätzlich `node tests/cloud-client.mjs`.
2. Verschlüsselung mit dem GitHub-Secret GAME_PASSWORD, bytegenauer Entschlüsselungsvergleich.
3. `node qa/responsive.cjs`: Chromium Desktop (1440), Android (360), WebKit iPhone und Tablet (768). Passwortschutz, Layout ohne horizontalen Überlauf, Touch-Ziele, Spiellogik, Skilltree, Trophäen, Sprachwechsel, Export/Import, ungültige Dateien und Persistenz prüfen.
4. Ausschließlich den geprüften verschlüsselten Bundle veröffentlichen. Bei fehlgeschlagenen Tests bleibt die bisherige Website unverändert.
5. Live-Deployment und Live-URL prüfen. Browseremulation ersetzt keine ergänzenden Tests auf realen Endgeräten.

## Deployment

Privater Quellcode, öffentliche verschlüsselte Website:
https://solaredgeps8.github.io/DruckereiManager-Play/

Der Workflow `Publish encrypted game` nutzt GAME_PASSWORD und DEPLOY_TOKEN. Bei HTTP 403 muss der Fine-grained Token für das öffentliche Repository Contents: Read and write erhalten. Als Recovery wird die verifizierte verschlüsselte Datei auf dem privaten Branch `encrypted-release` unter `release/index.html` hinterlegt. Eine manuelle Veröffentlichung darf nur nach erfolgreichem Browser-Gate erfolgen.

Kein Passwort oder Token im Repository hinterlegen. Ein starkes, zufälliges Spielpasswort verwenden; statische Verschlüsselung kann offline angegriffen werden und autorisierte Spieler können entschlüsselten Code extrahieren.
