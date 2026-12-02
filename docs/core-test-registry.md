# Phase 1A — vollständige Testregistrierung (02.12.2026)

Ziel: keine stillschweigend übergangenen Testdateien. `scripts/test-registry.mjs` ist die führende Klassifizierung aller `tests/*.mjs`. 26 Standardtests (inkl. Registry-Selbsttest), ein wirtschaftlicher Matrix-Test mit weiterhin 13 Jobs, zwei Helper (VM und Szenario). Neue Testdateien müssen im selben PR klassifiziert werden. Fehlende, doppelte oder veraltete Einträge stoppen die CI.

- `node scripts/run-tests.mjs --check`: Inventar gegen Dateisystem prüfen.
- `node scripts/run-tests.mjs --list`: Klassifizierung ausgeben.
- `node scripts/run-tests.mjs --run`: alle Standardtests in eigenen Node-Prozessen, Zeitmessung und vollständige Fehlerliste; Exitcode != 0 bei Fehlern. Pro Prozess maximal 180s. Progression importiert weiterhin drei Teiltests, die zusätzlich separat ausgeführt werden (bewusste Redundanz, keine Änderung der bisherigen Tests).
- Matrix: `tests/native-strategy-balance.mjs` weiterhin über die unveränderten 13 Konfigurationen in living-balance und publish-game. Browser, Verschlüsselung, Save-Verträge, Live-Prüfung und Deployment bleiben unverändert.
- PR-Validation und Publish verwenden denselben Runner. Kein neuer Dienst, keine Änderung an Gameplay, Spielstandschema oder DB. Runner-Zeitbedarf und kostenlose CI-Quote bei echter Abnahme prüfen.

Abnahmestatus: Implementierung und isolierte Registry-Checks; echte Node-/CI-Ausführung noch nachzuweisen. Phase 1 ist damit nicht insgesamt abgeschlossen: gemeinsamer Ladevertrag, HTML-Shell und Bundle-Parität werden in Phase 1B ergänzt; Symbol-/Modulgrenzen und Referenz-State-Vergleich bleiben offen. Rückweg: Revert dieses PR, keine Save-Migration.
