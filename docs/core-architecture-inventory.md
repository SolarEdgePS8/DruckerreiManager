# Phase 1D — Abhängigkeitsinventar und Modulgrenzen

Stand 02.12.2026. `node scripts/architecture-inventory.mjs --write` erzeugt ein maschinenlesbares Inventar in dist/architecture-inventory.json. Alle bestehenden JavaScript-Dateien wurden eingelesen und den 17 Zielclustern zugeordnet. Die Symbolerkennung berücksichtigt Deklarationskandidaten am Zeilenanfang und textuelle Referenzkandidaten; sie ist bewusst kein AST, keine Scope-Auflösung und kein vollständiger Callgraph. Mehrfachdeklarationen werden ausgewiesen, nicht automatisch als Fehler interpretiert. Verschiebungen benötigen weiterhin fachliche Prüfung der tatsächlichen Aufrufer.

| Datei | Zeilen | Deklarationskandidaten | Referenzkandidaten zu Dateien |
|---|---:|---:|---:|
| src/career.js | 916 | 221 | 5 |
| src/desk.js | 344 | 23 | 7 |
| src/factory.js | 1098 | 17 | 5 |
| src/floorplan.js | 267 | 34 | 4 |
| src/i18n.js | 102 | 0 | 6 |
| src/model.js | 1050 | 134 | 5 |
| src/orders.js | 1465 | 154 | 6 |
| src/plan-ui.js | 54 | 5 | 5 |
| src/play.js | 1483 | 123 | 8 |
| src/studio.js | 188 | 28 | 6 |

Die vorhandenen klassischen Scripts bleiben unverändert und können zyklische Referenzen enthalten. Neu extrahierte Dateien müssen im LOAD_ORDER, im Zielordner und im EXTRACTED_GRAPH registriert sein. Fehlende Verträge, deklarierte Zyklen, unbekannte Abhängigkeiten und erkennbare Host-API-Verwendung in reinen Domänen stoppen die Architekturprüfung. Die Host-API-Regel ist ebenfalls eine konservative Textprüfung; sie ersetzt keine AST-/Review-Prüfung. Bei späterer ESM-Umstellung die Regeln um tatsächliche Importanalyse erweitern. Keine neue Bibliothek, keine Laufzeitänderung.

`tests/architecture.mjs` ist Teil der vollständigen Testregistry. Rückweg: Revert des Architektur-PR.
