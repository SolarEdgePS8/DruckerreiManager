# Phase 1B — kanonischer Ladevertrag und HTML-Shell

Die kanonische Shell ist `game/werkstatt/index.html`. Die Root-Shell `game/index.html` bleibt ein eingechecktes, deterministisch abgeleitetes Dokument, damit bestehende Browser-, Cloud- und Releasepfade unverändert bleiben. `node scripts/sync-shell.mjs --write` aktualisiert die Root-Shell; `--check` prüft Drift ohne Schreiben. Die beiden bestehenden Shells sind bereits identisch bis auf Pfadpräfixe.

`scripts/load-order.mjs` definiert die exakte bestehende Reihenfolge aller 11 Browser-Scripts und die VM-Teilmenge: model, studio, orders, floorplan, dann deterministischer Runtime-Shim, dann career. Keine geänderte globale Laufzeitreihenfolge. Der Build bricht bei unregistrierter Script-Reihenfolge oder abweichender Shell ab. Der Test `tests/load-order.mjs` vergleicht den tatsächlichen Bundler bytegenau mit dem ursprünglichen Algorithmus auf beiden Shells, prüft die Ladefolge, Existenz der Dateien und Ablehnung von Drift. Keine Änderung an Spielcode, CSS, Assets, Datenbank oder Save-Verträgen.

Die vollständige Node-Ausführung und Release-CI sind noch nachzuweisen. Build-Ausgabe außerhalb Quellen, umfassender Symbol-/Abhängigkeitsgraph, Zustandsparität und Modulgrenzen bleiben offene Phase-1-Arbeiten. Rückweg: Revert des PR, kein Save-Eingriff.
