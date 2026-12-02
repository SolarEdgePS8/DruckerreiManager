# Phase 1A — vollständige Testregistrierung (02.12.2026)

Ziel: keine stillschweigend übergangenen Testdateien. `scripts/test-registry.mjs` ist die führende Klassifizierung aller `tests/*.mjs`. 26 Standardtests (inkl. Registry-Selbsttest), ein wirtschaftlicher Matrix-Test mit weiterhin 13 Jobs, zwei Helper (VM und Szenario). Neue Testdateien müssen im selben PR klassifiziert werden. Fehlende, doppelte oder veraltete Einträge stoppen die CI.

- `node scripts/run-tests.mjs --check`: Inventar gegen Dateisystem prüfen.
- `node scripts/run-tests.mjs --list`: Klassifizierung ausgeben.
- `node scripts/run-tests.mjs --run`: alle Standardtests in eigenen Node-Prozessen, Zeitmessung und vollständige Fehlerliste; Exitcode != 0 bei Fehlern. Pro Prozess maximal 180s; vollständiger Referenzvergleich mit zwei 365-Tage-Simulationen maximal 900s. Progression importiert weiterhin drei Teiltests, die zusätzlich separat ausgeführt werden (bewusste Redundanz, keine Änderung der bisherigen Tests).
- Matrix: `tests/native-strategy-balance.mjs` weiterhin über die unveränderten 13 Konfigurationen in living-balance und publish-game. Browser, Verschlüsselung, Save-Verträge, Live-Prüfung und Deployment bleiben unverändert.
- PR-Validation und Publish verwenden denselben Runner. Kein neuer Dienst, keine Änderung an Gameplay, Spielstandschema oder DB. Runner-Zeitbedarf und kostenlose CI-Quote bei echter Abnahme prüfen.

Abnahmestatus: 25/25 Standardtests vor Ergänzung des Referenzvergleichs erfolgreich (CI 46950662956). Ladevertrag, HTML-Shell, Bundle-Parität und konservatives Abhängigkeitsinventar implementiert. Referenzvergleich 1/30 Tage erfolgreich, 365 Tage im ersten Lauf durch Prozesszeitlimit abgebrochen (CI 46950972957); gezielte Zeitlimitkorrektur, erneute Abnahme offen. Rückweg: Revert dieses PR, keine Save-Migration.
