# Zusammenarbeit, Merge und Live-Freigabe

Führende Regeln: [AGENTS.md](AGENTS.md), [Architekturplan](docs/modular-architecture-roadmap-20261202.md).

## Rollen

SolarEdgePS8 ist Owner; epitonius-coder besitzt Write-Rechte in beiden Repositories. Beide arbeiten unter eigener Identität. KI-Agenten sind Werkzeuge ihrer jeweiligen Nutzer und haben keine eigene Freigabeautorität. Weitere Mitwirkende benötigen explizit dokumentierte Rechte; das Release-Gate erlaubt aktuell die zwei genannten Konten als Freigebende. CI/CD publiziert ausschließlich verschlüsselte Ausgabe in DruckereiManager-Play. Keine manuelle parallele Entwicklung im öffentlichen Repository.

## Arbeitsablauf

- Branch vom aktuellen main: refactor/<cluster>-<thema>, feature/<cluster>-<thema>, fix/<cluster>-<thema>, hardening/<thema>. Titel [CLUSTER] Aufgabe. PR-Template ausfüllen.
- Vor Bearbeitung offene PRs und Dateikonflikte prüfen. Bei Überlappung zuerst koordinieren; Änderungen eines anderen PRs nicht blind übernehmen. Keine gemeinsamen Schreibvorgänge am selben Branch ohne Absprache.
- Vor Merge aktuellen main integrieren (normaler Merge in den Arbeitsbranch, kein Force-Push), Konflikte fachlich lösen, Prüfungen auf dem neuen Head wiederholen. Squash-Merge bevorzugt; normaler Merge-Commit zulässig. Keine direkten main-Pushes oder Rebase-Merges für Release-PRs.
- Erforderliche Checks für alle Release-relevanten Änderungen: Pull request validation, Mobile touch acceptance, Living Industry economic simulation. Vollständige Architektur-/Save-/Langzeitprüfung zusätzlich gemäß Phase und Architekturplan; diese drei Workflows ersetzen nicht die noch ausstehende vollständige Testregistry.
- Browser: 13 Bereiche, Desktop/Tablet/Android/iPhone/320px/Querformat, Navigation/Scroll, Charakter, Saves und Sprachen gemäß Plan. Screenshot-Artefakt muss existieren; unabhängiger Reviewer sieht Bilder und dokumentiert auf dem exakten PR-Head in einer APPROVE-Review: VISUAL-QA: PASS und den Link https://github.com/SolarEdgePS8/DruckerreiManager/actions/runs/<mobile-run-id>. Keine Freigabe nur aufgrund automatischer DOM-Checks. Bei neuer Änderung erneute Freigabe. Ein anderes berechtigtes Konto ist Pflicht, bei einer offenen CHANGES_REQUESTED-Review ist die Veröffentlichung gesperrt.
- Der veröffentlichte Merge/Squash-Commit muss exakt denselben Git-Tree wie der geprüfte PR-Head besitzen. Die Prüfungen müssen gegen dessen tatsächlichen vorherigen main-Commit erfolgt sein. Der Release-Gate-Check läuft vor dem Build. Fehler stoppen den Workflow vor dem öffentlichen Push.

## Release / Merge-Funktionen

1. PR erst nach grünen Checks, unabhängiger Review und aktueller Mergefähigkeit mergen; bei fremdautorisierten Änderungen an CI/Policy, Save/Cloud und Sicherheitsgrenzen prüft der Owner zusätzlich. Bei Owner-eigenem PR gilt die unabhängige Freigabe des anderen Kontos und die dokumentierte Owner-Autorisierung. KI-/CLI-Merge: `node scripts/merge-reviewed-pr.mjs <PR>` als read-only Dry Run, danach `node scripts/merge-reviewed-pr.mjs <PR> --apply` unter eigenem gh-Login. Das Skript prüft aktuellen main, Head, Mergefähigkeit, Reviews und Testnachweise; es nutzt Squash-Merge mit `--match-head-commit`, niemals `--admin`. Ein verbleibendes Zeitfenster bei parallelem main-Update erfordert Branch Protection; das Publish-Gate fängt eine abweichende Merge-Basis zusätzlich ab. Kein automatisches Löschen des Branches.
2. Ein erfolgreicher Merge mit Release-relevanten Änderungen startet den bestehenden Publish-Workflow. Wiederholung via workflow_dispatch nur auf main mit exakt angegebenem 40-stelligem source_sha. Keine direkte Publikation aus Branches.
3. Release-Gate verlangt aktuelle main-Spitze, zugehörigen gemergten PR, identischen Tree, neueste erfolgreiche PR-Runs für die drei Pflichtworkflows gegen exakten Head und Base, unabhängige APPROVE-Review mit Screenshot-Vermerk und nicht abgelaufenes Screenshot-Artefakt. Keine Selbstfreigabe. Der Gate prüft den dokumentierten Review-Nachweis, nicht ob ein Mensch tatsächlich die Screenshots betrachtet hat.
4. Bestehende Simulations-, Verschlüsselungs-, Browser- und Cloud-Gates bleiben aktiv. Vor Staging und öffentlichem Push wird main erneut geprüft. Gleichzeitige Publikationen bleiben serialisiert. Nur die erlaubten sechs öffentlichen Dateien werden ausgeliefert; danach Pages-Hash und Live-Smoke prüfen.
5. Bei Konflikt oder neuer main-Spitze: alten Kandidaten nicht veröffentlichen; neue integrierte Version prüfen. Bei Fehlschlag nach Veröffentlichung nur dokumentierten, zuvor geprüften verschlüsselten Build wiederherstellen, sofern Save-Lesbarkeit gesichert ist; keine Rückmigration, keine Löschung von Spielständen. Release-Rückweg gesondert vom normalen Gate dokumentieren und vom Owner freigeben.
6. Keine künstliche Ausweitung der Runner-Kosten: bestehende Infrastruktur nutzen; bei erschöpfter Gratisquote stoppen statt bezahlte Dienste buchen.

## Repository-Schutz (Owner-Einstellung, nicht durch Dateien aktiviert)

Private main: falls vom GitHub-Tarif unterstützt, Ruleset/Branch Protection aktivieren: Pull Request erforderlich, mindestens eine unabhängige Freigabe, stale approvals verwerfen, Branch aktuell, Pflichtchecks oben, Force-Push/Löschen sperren. Keine Ausnahmen für KI/Collaborators; Owner-Ausnahmen nur für dokumentierte Notfallwiederherstellung. Public main: nur der autorisierte Release-Mechanismus soll schreiben dürfen; keine pauschale Sperre, die den geprüften DEPLOY_TOKEN blockiert. Tarif/Verfügbarkeit zuerst prüfen; keine kostenpflichtige Umstellung. Ohne Repository-Schutz kann ein Schreibberechtigter weiterhin direkt pushen oder die Workflow-Datei verändern; das Release-Gate ist eine zusätzliche prozessuale Sperre, keine eigenständige Sicherheitsgrenze.

Die erstmalige Aktivierung der Richtlinie selbst benötigt einen geprüften PR; bereits laufende alte Workflows übernehmen keine rückwirkenden Änderungen. Der laufende UI-Fix #24 und die Langzeitkarriere #22 bleiben getrennt.
