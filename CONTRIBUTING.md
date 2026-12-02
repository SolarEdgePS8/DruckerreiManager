# Zusammenarbeit, Merge und Live-Freigabe

Führende Regeln: [AGENTS.md](AGENTS.md), [Architekturplan](docs/modular-architecture-roadmap-20261202.md).

## Rollen und Arbeitsablauf

SolarEdgePS8 ist Owner; epitonius-coder ist Mitwirkender. KI-Agenten handeln ausschließlich unter der Identität ihres autorisierenden Nutzers. Kein direkter Push auf main, kein Force-Push, keine ungeprüfte Publikation. Ein klarer Cluster pro Arbeitsbranch und PR; parallele Dateiänderungen koordinieren, aktuellen main integrieren, exakten Head festhalten, bestehende Spielstände schützen. Nur verschlüsselte Release-Ausgabe im öffentlichen Repository.

## Zwei Freigabewege

**Owner / Chat:** Der Owner kann ausdrücklich per Chat die Integration und Veröffentlichung beauftragen. Die KI darf unter dessen authentifiziertem GitHub-Konto den konfliktfreien und aktuellen PR mit erwartetem Head-SHA mergen. Eine zweite Person ist nicht erforderlich. Der Merge startet die automatischen Prüfungen auf dem endgültigen main-Commit. Das Gate erkennt den Owner anhand von GitHubs merged_by.login, nicht anhand eines Kommentars oder eines vorgetäuschten Reviews. Offene CHANGES_REQUESTED sperren weiterhin. Kein ungeprüfter Public-Push.

**Mitwirkende:** Standardmäßig vor Merge grüne Pull request validation, Mobile touch acceptance und Living Industry economic simulation auf dem aktuellen PR-Head, unabhängige APPROVE-Review eines berechtigten anderen Kontos auf exakt diesem Head mit VISUAL-QA: PASS und Link zum erfolgreichen Mobile-Run nach Sichtung der Screenshots. Wenn der Owner einen PR selbst autorisiert und mergt, gilt der Owner-Weg. Keine Selbstfreigabe durch andere Konten. Bei fehlenden PR-Events können exakte Branch-/Head-Runs manuell gestartet werden; alte und fremde Runs zählen nicht.

## Merge und automatische Veröffentlichung

1. CLI: node scripts/merge-reviewed-pr.mjs <PR> (Dry Run), --apply (Standardweg) oder --owner-apply (expliziter Owner-Auftrag unter authentifiziertem Owner-Login). Chat-Connector kann den entsprechenden Merge mit expected_head_sha ausführen. Squash bevorzugt, normaler Merge zulässig. Keine automatischen Branch-Löschungen, kein --admin, kein Rebase.
2. Ein Merge startet publish-game.yml. Wiederholung manuell auf main mit exakt angegebenem source_sha. Kein direkter Public-Push. Der Release-Workflow prüft den endgültigen main-Commit: alle 13 Wirtschaftssimulationsjobs, Syntax, Charakter, Karriereziele, Krisen, Save-Kompatibilität/umfangreiche Saves sowie bestehende Smoke-, Tycoon-, CEO-, Modus-, Progression-, Cloud-, Verschlüsselungs- und Browserprüfungen. Nicht alle geplanten Architekturtests sind damit abgedeckt.
3. Browser: 13 Bereiche, Desktop/Tablet/Android/iPhone/320px/Querformat, Navigation/Scroll, Charakter, Saves und Sprachen gemäß Plan. Sticky-Navigation per echten Touchscreen-Koordinaten bedienen (Hit-Test und 44px-Ziel), 3px Scroll-Toleranz bleibt. Screenshot-Artefakt erforderlich. Menschliche Sichtprüfung beim Owner-Weg empfohlen, nicht zwingend; nicht als durchgeführt behaupten.
4. Release-Gate verlangt aktuelle main-Spitze, eindeutig zugehörigen gemergten PR, identischen Git-Tree und Abstammung vom vorherigen main. Owner-Merge oder unabhängige Review mit erfolgreichen PR-Nachweisen erforderlich. Alle Release-Tests müssen vorher erfolgreich sein. Vor Staging und öffentlichem Push main erneut prüfen, Veröffentlichung serialisieren. Nur sechs erlaubte verschlüsselte öffentliche Dateien. Danach Pages-Hash und Live-Smoke prüfen.
5. Bei Fehler oder neuer main-Spitze: alten Kandidaten nicht veröffentlichen; neue Version prüfen. Bei Fehler nach Veröffentlichung nur dokumentierten, zuvor geprüften verschlüsselten Build wiederherstellen, sofern Save-Lesbarkeit gesichert ist. Keine Rückmigration oder Löschung von Spielständen.
6. Keine kostenpflichtigen Dienste oder Tarifänderungen. Bei erschöpfter Gratisquote stoppen.

## Repository-Schutz

Private main: falls kostenlos verfügbar, PR-Pflicht, Force-Push/Löschen sperren. Native Regeln so konfigurieren, dass der Owner den Chat-Integrationsweg nutzen kann; keine obligatorische Fremdfreigabe für Owner. Öffentliche main nur über autorisierten Release-Mechanismus. Ohne nativen Schutz können Schreibberechtigte die Workflows ändern oder direkt pushen; das Prozess-Gate ist keine separate Sicherheitsgrenze. Alte Workflow-Läufe übernehmen neue Regeln nicht rückwirkend.
