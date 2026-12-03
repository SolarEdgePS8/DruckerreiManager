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

Der Publish-Workflow übernimmt vollständige erfolgreiche PR-Prüfnachweise ausschließlich bei exakt identischem Git-Baum; andernfalls führt er alle 13 Wirtschaftssimulationsjobs und die Standard-/Scrolltests selbst aus. Verschlüsselung, vollständige Desktop-/Mobile- und Cloud-Browserprüfungen bleiben vor Veröffentlichung verpflichtend. Screenshots werden privat archiviert; 3px Scroll-Toleranz bleibt. Die vollständige geplante Architekturabnahme ist davon getrennt.

Fehlende oder nicht passende PR-Nachweise führen zur vollständigen automatischen Prüfung auf dem exakten aktuellen main; keine zusätzliche manuelle Freigabe ist erforderlich. Die Quelle wird vor Build, Staging und öffentlichem Push erneut geprüft. Nur sechs erlaubte öffentliche Dateien; keine Secrets, kein Quellcode, kein echter Save. Bei Fehler kein Public-Push. Keine parallelen Veröffentlichungen. Danach verpflichtend Pages-Hash, exakte PWA-Dateien und kompakte Live-Abnahme auf Desktop, Android, iPhone und Tablet im selben Workflow prüfen. Die vollständige Browserregression wird live nicht wiederholt; der manuelle Live-Smoke-Workflow bietet dafür optional `full_validation`. Der Release-Policy-Test verhindert erneute automatische Doppelprüfungen.

Bei Fehler nach Deployment nur zuvor geprüften verschlüsselten Build mit gesicherter Save-Lesbarkeit wiederherstellen. Keine Rückmigration oder Löschung von Spielständen. Keine kostenpflichtigen Dienste oder Tarifänderung. Bei erschöpfter Gratisquote stoppen.

Native GitHub-Rechte bleiben maßgeblich; optionalen Branch-Schutz ohne Pflicht-Zweitfreigabe konfigurieren. Ohne nativen Schutz sind die Entwicklungsregeln organisatorisch, keine technische Grenze gegen Schreibberechtigte.
