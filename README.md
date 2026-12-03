# Druckerei Simulator

Der Einstieg ist das Spiel aus der ZIP. Gründung, Werkhalle, Aufträge, Lager, Personal, Zeitsteuerung und Buchhaltung laufen im selben Dokument. Die Betriebsleitung bucht ihre Entscheidungen direkt auf das Firmenkonto. Das aktive Spielerprofil bleibt in der Spielkopfzeile sichtbar und hält Firma, Sprache und Sicherungen getrennt. Profilwechsel sichert zuerst die laufende ZIP-Schicht. Der Sprachwechsel aktualisiert Hauptmenü, Spielbereiche, Betriebsleitung und Profilverwaltung direkt in der laufenden Ansicht.

Der Quellcode liegt unter `game/werkstatt/src/`. `career.js` verwaltet Betriebsrat, Audits, Investoren, Karriere und Profile. Die Betriebsleitung erhält Umsatz, Lieferungen, Personaldaten und Zeit aus der Werkstattsimulation. Der Build bündelt HTML, CSS, Originalbilder und die Module vor der Verschlüsselung in einer statischen Datei.

## Architektur und modularer Umbau (geplant)

Verbindlicher Arbeitsplan für die geplante fachliche Aufteilung, Modulgrenzen, Tests und stufenweise Veröffentlichung: [Architekturumbau und Releaseplan](docs/modular-architecture-roadmap-20261202.md). Status: Planung; noch kein struktureller Codeumbau. Bestehende Release-Gates und Save-Verträge bleiben erhalten.

Phase 1A – [zentrale Testregistrierung](docs/core-test-registry.md): vollständiges Inventar, gemeinsamer Standard-Test-Runner für PR und Release, separate 13er-Wirtschaftsmatrix. CI-Abnahme noch erforderlich.

## Bestehende Spielstände

Bei der ersten Übernahme eines früheren Kombinationsspielstands werden Zentral- und Werkguthaben sowie die Kredite zusammengeführt. Laufende Demo-Aufträge gehen mit Restmenge, Termin und vereinbartem Preis in die Auftragsliste. Druckmaschinen, Ausbaustufen, Personal, Fähigkeiten und Trophäen werden übernommen. Die Kennzeichnung im gespeicherten Stand verhindert eine zweite Gutschrift. Lokale Speicherplätze des eigenständigen ZIP-Spiels sind im Profildialog auswählbar.


## Industry expansion foundation

65 talents / 325 ranks, 97 trophies, 15 factory-life incidents, 6 timed digital projects, virtual company card, existing worker mentorship, supplier contracts, campaigns, network upgrades and prestige. See [implementation and remaining scope](docs/industry-expansion-foundation.md). Existing native workshop, saves and free infrastructure retained.

## Ranked career / masteries (historical)

Current source: native workshop modules, not a second game. 28 talents across production, finance, management and prepress, each with five ranks (140 purchases); 48 trophies, including five three-tier mastery families. One skill point per 100 XP. Rank one keeps the original costs/effects; subsequent ranks add 15% of the base effect and require increasing investment and prerequisites. Career level, XP, unspent points and mastery progress are available in the factory HUD and dedicated career screen. The existing save version remains 1, with automatic rank-one migration for previously unlocked talents.

- Tests: `node tests/progression.mjs`, `node tests/modes.mjs`, smoke, tycoon, CEO, cloud client, encrypted browser acceptance.
- [Progression architecture and deployment](docs/native-progression-release.md).
- Known long-run limitation: the original detailed paid/cancelled order archive and generated templates accumulate, while cloud/import saves are limited to 1 MB. Do not silently discard player records. A durable archival design and long-run size regression are required before guaranteeing thousand-order cloud careers.

## Alpha 0.7.0 — CEO & Industrial Management (historical)

- Three new-game difficulty settings: Normal (45k start), Manager (36k, higher costs and lower production capacity), Hardcore (28k, highest costs, lowest production capacity, stricter audits and CEO reviews, dismissal after three missed reviews or board confidence ≤10 at review). Difficulty, staffing morale, fatigue, strikes, safety and unlocked skills affect the ZIP game’s actual material buying, printing, finishing, shipping and prepress work. Quality audits and fatigue change inspection waste; reputation and certifications affect job quotes and market sales; environmental status affects utility costs. Difficulty changes require confirmed new career and disconnect automatic cloud sync.
- Staff morale, council trust, fatigue, wage policy, overtime, recovery days, layoffs with severance, negotiations and strikes; production and overhead respond to these decisions.
- Rotating quality, occupational safety and environment audits; readiness investment, certification and penalties; audit thresholds and cycles vary by difficulty. All eight market events now run inside the ZIP market calendar, including trade fairs and demand slowdowns.
- 14-day board reviews based on deliveries and profit. Equity funding in three rounds of €35k for 15% each, dividends on positive results, buybacks, reporting and board confidence.
- Six crisis types with deadlines, remediation or costly consequences. Deterministic game-time events; no real-world legal/compliance advice, no independent AI agents.
- 21 skills, 24 trophies, management journal; migration of existing local/cloud saves remains backward compatible with prior state version. No paid services.
- Test commands: node tests/smoke.mjs, node tests/tycoon.mjs, node tests/ceo.mjs, node tests/cloud-client.mjs; encrypted browser QA on four profiles.

## Alpha 0.6.0 — time-based printing tycoon

- 24 customers/product types, 15 skills and 16 trophies; existing save schema version 1 remains compatible.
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

- Separate lokale Benutzerprofile (2–24 Zeichen, maximal 50, keine doppelten Namen unabhängig von Groß-/Kleinschreibung); bisherige Spielstände bleiben im Gastprofil. Profilwechsel sichert den laufenden ZIP-Spielstand vor dem Wechsel. Keine echte Anmeldung oder Cloud-Synchronisierung.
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

## Charakter und Persönlichkeit (Entwicklungsstand 02.12.2026)

Sechs dauerhafte Geschäftsführer-Archetypen (Maschinenflüsterer, Zahlenmensch, Menschenkenner, Digitalpionier, Verhandlungstalent, Qualitätswächter) verändern native Simulationsfaktoren mit Vor- und Nachteilen. Der Charakter ist Teil des bestehenden Karriere-Spielstands, nicht des Online-Kontos. Alte Spielstände bleiben ohne Auswahl neutral.

Über die Karriere-Ansicht und die Charakter-Schaltfläche im HUD sind Wahl, Attribute und aktuelle Auswirkungen erreichbar. Sechs eigens gezeichnete, eingebettete SVG-Porträts unterscheiden die Klassen; die aktive Figur erscheint auch im HUD. Keine externen Bilder, zusätzliche Downloads oder Lizenzabhängigkeiten. Die Mobile- und Release-Browserprüfungen prüfen die Porträtansicht; der Mobile-Test prüft außerdem Auswahl und Reload. Die kompakte Charakteransicht enthält klare Klassenwahl, bestätigten Klassennamen, Belastungsstatus, Punktestand, Ranggrenzen, ausklappbare Betriebsfaktoren und Rückmeldung bei Aktionen. Die Browserregression prüft auch Abbruch der Auswahl, aktive Porträts, deaktivierte Ränge ohne Punkte und Überläufe der geöffneten Effekte. Sechs Attribute mit jeweils fünf Rängen; alle 500 Karriere-XP entsteht ein separater Charakterpunkt, maximal 18 pro Karriere. Keine Punkteentnahme aus dem vorhandenen Skilltree. Klassenwahl ist dauerhaft und wird bestätigt.

Belastung (0–100) steigt bei Betrieb, Überstunden und Krisen, sinkt durch Ruhe und Disziplin. Oberhalb von 35 reduziert sie Kapazität und Auditwert und erhöht Prepress-Zeit sowie Ausschussfaktor. Die Faktoren greifen in Produktion, Verschleiß, Material, Fixkosten, Zinsen, Personal, Vertrieb, Prepress, Qualitätsprüfung, Audit und Krisenkosten ein; tatsächliche Ergebnisse hängen zusätzlich von Skills, Betriebszustand, Schichten und bestehenden Caps ab.

Save-Schema v1 bleibt erhalten; `character.v=1` wird optional migriert, validiert und zusammen mit dem bestehenden lokalen/Cloud-Spielstand gespeichert. Keine neue Datenbank, keine kostenpflichtigen Dienste. Regression: `node tests/character.mjs`, zusätzlich eingebunden in `node tests/progression.mjs`. Desktop-/Mobile-Browserabnahme und verschlüsseltes Deployment bleiben verpflichtend.

## Langzeitkarriere: Ziele und Level (Entwicklungsstand 02.12.2026)

Die bestehende XP- und Levelrechnung bleibt unverändert. Zehn Karrieretitel reichen vom Gründer (Level 1) bis zum Druckimperium (Level 100); weitere Level bleiben möglich. Der Karrierepfad zeigt den nächsten Titel, den aktuellen XP-Fortschritt und die erreichten Meilensteine.

47 Ziele in acht separaten Zielreihen: Karrierelevel, erledigte und pünktliche Aufträge, Umsatz, bestandene Audits, Digitalprojekte, Skillränge und Standorte. Jede Reihe hat fünf oder sechs aufeinanderfolgende Stufen. Zielwerte kommen direkt aus der bestehenden Simulation. Ein freigeschaltetes Ziel kann verfolgt werden; der HUD zeigt den Fortschritt im laufenden Spiel. Erreichte Belohnungen müssen einmalig abgeholt werden; sie wirken permanent (multiplikativ zu vorhandenen Faktoren, Auditpunkte additiv) auf Kapazität, Vertrieb, Ausschussfaktor, Fixkosten, Audit, Prepress-Zeit, Verschleiß oder Materialkosten. Keine zusätzliche Geld- oder XP-Gutschrift.

Das optionale Feld `careerGoals.v=1` enthält eindeutige beanspruchte Ziel-IDs und das verfolgte Ziel. Alte Spielstände übernehmen XP, Charakter, Skills und Unternehmenskennzahlen unverändert; bereits erfüllte Zielstufen können nachträglich in Reihenfolge beansprucht werden. Ungültige IDs, Duplikate und übersprungene Stufen werden beim Laden abgelehnt. Keine neue Datenbank oder kostenpflichtige Infrastruktur.

Prüfung: `node tests/career-goals.mjs`, zusätzlich im Progression-Gate eingebunden. Mobile- und Release-Browsertests prüfen die Zielkarten, Fortschrittsanzeige, Auswahl, Belohnung, Neuladen und horizontale Überläufe.

## Großstörungen und Wirtschaftsbalancing (Entwicklungsstand 02.12.2026)

14 schwere, standortbezogene Ereignisse (Cyberangriff/ERP, Kundenverlust, Reklamation/Rückruf, Maschine, Material, Netz, Brand/Wasser, Personal, CTP/Stanzform, Farbe, Logistik, Audit, Kundenzahlungsausfall, Stammdaten) ergänzen die bestehenden CEO-Krisen und Alltagsereignisse. Ereignisse werden anhand von Spieltag, Welt-Seed, Schwierigkeit, Qualitäts-/Personalzustand und Prävention reproduzierbar ausgewählt. Ein aktiver Notfall hat Frist und Schweregrad; Reaktion kostet Geld, Eskalation kostet mehr und beeinträchtigt Ruf und Aufsichtsrat. Nach Eskalation folgt eine begrenzte Wiederanlaufphase mit reduzierten Faktoren. Kundenverlust sperrt betroffene Kundenangebote und Folgeaufträge vorübergehend. Kein realer Angriff, kein tatsächlicher Zugriff auf IT oder externe Systeme.

Die Effekte greifen in Druckkapazität, laufende Auftragsaufgaben, Vorstufe, Qualitätsfaktor, Vertrieb, Materialpreise und Lieferzeiten ein. Sechs Präventionsbereiche haben je drei Investitionsstufen. HUD-Warnung, Notfallzentrale, Abhilfe, Frist, Kosten und begrenzte Historie sind zweisprachig integriert. Optionales Save-Feld `disaster.v=1`; Altstände erhalten ihre erste neue Großstörung frühestens neun Spieltage nach Migration (mindestens Tag 10). Die übrigen bestehenden Systeme bleiben erhalten.

Neue öffentliche Aufträge erhalten `pricingVersion=2`: Fremdproduktionskosten 60–76 % des Budgets plus Grundkosten (statt 49 %), Vertriebsfaktor auf 1,20 begrenzt; Angebotsvorschau und Buchung verwenden dieselbe Preisfunktion. Bereits gespeicherte Angebote behalten ihre Kalkulationsversion; tatsächlich vereinbarte Preise und Zahlungen bleiben erhalten. Langzeitprüfungen prüfen alle bisherigen neun 365-Tage-Kombinationen getrennt pro Strategie/Modus (bisheriger 15-Minuten-Timeout). Gewinnniveau und Strategiestreuung sind weiterhin zu prüfen; der Test garantiert keine identische Rentabilität aller Strategien.

Regression: `node tests/disasters.mjs`, zusätzlich im Progression-Gate; Browserprüfungen prüfen Notfallzentrale und Präventionsbedienung. Kein neuer Dienst, keine kostenpflichtige Infrastruktur.

## Entwicklung

`game/index.html` ist der eigenständige HTML-Spielbundle. Änderungen auf einem Entwicklungsbranch erstellen, testen und per Pull Request in main übernehmen.

## Zusammenarbeit und KI-Entwicklung (Stand 02.12.2026)

Entwicklungs- und KI-Regeln: [AGENTS.md](AGENTS.md) und [CONTRIBUTING.md](CONTRIBUTING.md). Chat-Auftrag → Merge → vollständige automatische Release-CI auf main → verschlüsselte Veröffentlichung → Live-Test. Keine obligatorische Zweitfreigabe.

| GitHub-Konto | Privater Quellcode: `SolarEdgePS8/DruckerreiManager` | Öffentliches Deployment: `SolarEdgePS8/DruckereiManager-Play` |
| --- | --- | --- |
| `SolarEdgePS8` | Owner / Admin | Owner / Admin |
| `epitonius-coder` | Write (Lesen und Schreiben) | Write (Lesen und Schreiben) |

Die Schreibrechte des Collaborators wurden am 02.12.2026 für beide Repositories über GitHub bestätigt. Keine Übertragung von Eigentümer- oder Administratorrechten. GitHub-Rechte sind keine Freigabe für Supabase-Administration, Spielerkonten oder persönliche Zugangsdaten.

### Onboarding und verbindlicher Arbeitsablauf

1. Jeder Entwickler verbindet seinen eigenen GitHub-Account mit seiner KI-Entwicklungsumgebung (z. B. ChatGPT/Codex), soweit die Integration Zugriff auf die jeweiligen Repositories erhält. GitHub-Write allein garantiert keinen Connector-Zugriff; bei Bedarf die Installation durch den Eigentümer prüfen lassen.
2. Ausschließlich das private Quellcode-Repository als führende Entwicklungsbasis nutzen. Vor jeder Aufgabe den aktuellen Stand von `main`, README, relevante Dokumentation, offene Pull Requests und laufende Änderungen prüfen. Die native ZIP-Spielarchitektur und vorhandene Spielstände bleiben maßgeblich.
3. Pro Aufgabe einen eigenen Branch vom aktuellen `main` erstellen (z. B. `epitonius-coder/feature-...` bzw. `solaredgeps8/fix-...`). Keine parallelen Änderungen direkt auf `main`, kein Force-Push, keine fremden Änderungen überschreiben. Bei Konflikten den aktuellen Stand integrieren und erneut testen.
4. Änderungen mit aussagekräftigem Commit, Testnachweisen, bekannten Einschränkungen und aktualisierter Dokumentation per Pull Request einreichen. Review empfohlen; bei Owner-Auftrag darf der Merge die vollständige Release-CI auf main anstoßen. Desktop-/Mobile-Regression einschließlich Spielstands- und Cloud-Kompatibilität bleibt verpflichtend.
5. Das öffentliche Repository ist ausschließlich das Ziel für geprüfte verschlüsselte Release-Artefakte. Keine unabhängige Entwicklung dort, keine Veröffentlichung unverschlüsselter Quellen oder ungeprüfter Builds. Manuelle Recovery-Veröffentlichungen nur nach abgestimmter Freigabe und bestandenem Browser-Gate. Nach Deployment Live-URL prüfen.
6. Keine Passwörter, Tokens, privaten Schlüssel, echten Spielerdaten oder Supabase-Service-Role-Schlüssel in Code, Logs, KI-Chats oder Dokumentation aufnehmen. Änderungen an Secrets, CI/CD-Berechtigungen, Authentifizierung, Datenbank oder Produktionsdaten mit dem Eigentümer abstimmen. Kostenpflichtige Dienste nur nach ausdrücklicher Freigabe.

Diese Regeln dokumentieren den gemeinsamen Sollprozess; sie ändern keine technischen Branch-Schutzregeln, Workflow-Berechtigungen oder Supabase-Rollen. Bestehende GitHub-Schreibrechte können abhängig von Repository-Regeln auch Änderungen an produktiven Branches erlauben. Zugangsdaten und Release-Freigaben werden nicht zwischen persönlichen Accounts geteilt.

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

Release-Beschleunigung: [identische PR-Prüfnachweise und vorinstallierte Browser](docs/release-acceleration-20261202.md). Fehlende Nachweise lösen weiterhin die vollständige Prüfung aus.

Automatische Releases: umfassende Browser-/Save-/Cloud-Prüfung vor Veröffentlichung, anschließend [kompakte verbindliche Live-Abnahme](docs/release-live-smoke-20261203.md). Der Release-Policy-Test sichert diese Reihenfolge gegen Regressionen ab.
