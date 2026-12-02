# Zusammenarbeit und Veröffentlichung

## Normaler Ablauf

Chat-Auftrag → Arbeitsbranch → Pull Request → Merge in main → automatische Tests → verschlüsselte Veröffentlichung → Live-Test.

SolarEdgePS8 ist Owner; epitonius-coder und weitere berechtigte Mitwirkende arbeiten unter ihrem eigenen Konto. Parallele Branches koordinieren, main integrieren, Konflikte lösen, Spielstände schützen. Kritische Änderungen an CI, Auth, Save/Cloud und Datenbank mit dem Owner abstimmen. Reviews sind empfohlen, nicht mehr als zusätzlicher Release-Blocker erzwungen. Keine erfundenen Tests, keine direkten öffentlichen Pushes, kein Force-Push. Bei Owner-Auftrag darf die endgültige vollständige Prüfung nach Merge auf main erfolgen.

## Release starten

- Normal: Merge in main startet `publish-game.yml` automatisch.
- Ersatzweg aus Chat: Owner-Kommentar auf einem PR exakt `/publish <vollständiger aktueller main-SHA>`. Der Workflow verwendet ausschließlich den default-branch/main-Commit, niemals Code aus dem kommentierten PR.
- Manuell: GitHub Actions → Publish encrypted game → Run workflow → main. SHA optional; wenn angegeben, muss er exakt stimmen.
- CLI: `node scripts/merge-reviewed-pr.mjs <PR>` (Dry Run), `--apply` integriert den konfliktfreien PR mit aktuellem main und erwarteter Head-SHA. Alter Schalter `--owner-apply` bleibt kompatibel. Kein --admin.

## Qualität und Sicherheit

Der eine Publish-Workflow enthält alle 13 Wirtschaftssimulationsjobs und danach Syntax-, Charakter-, Karriere-, Krisen-, Save-, Smoke-, Tycoon-, CEO-, Modus-, Progression-, Cloud-, Verschlüsselungs- sowie Desktop-/Mobile- und Scrollprüfungen. Screenshots werden privat archiviert; 3px Scroll-Toleranz bleibt. Die vollständige geplante Architekturabnahme ist davon getrennt.

Die Veröffentlichung hängt nicht mehr von historischen PR-Runs, GitHub-PR-Zuordnung, Reviewer-Identität oder Freigabekommentaren ab. Stattdessen werden alle Release-Tests im selben Workflow auf dem exakten aktuellen main ausgeführt. Die Quelle wird vor Build, Staging und öffentlichem Push erneut geprüft. Nur sechs erlaubte öffentliche Dateien; keine Secrets, kein Quellcode, kein echter Save. Bei Fehler kein Public-Push. Keine parallelen Veröffentlichungen. Danach Pages-Hash und Live-Smoke auf gleicher Quellversion im selben Workflow prüfen. Der separate Live-Smoke-Workflow bleibt ausschließlich für manuelle Wiederholungsprüfungen verfügbar.

Bei Fehler nach Deployment nur zuvor geprüften verschlüsselten Build mit gesicherter Save-Lesbarkeit wiederherstellen. Keine Rückmigration oder Löschung von Spielständen. Keine kostenpflichtigen Dienste oder Tarifänderung. Bei erschöpfter Gratisquote stoppen.

Native GitHub-Rechte bleiben maßgeblich; optionalen Branch-Schutz ohne Pflicht-Zweitfreigabe konfigurieren. Ohne nativen Schutz sind die Entwicklungsregeln organisatorisch, keine technische Grenze gegen Schreibberechtigte.
