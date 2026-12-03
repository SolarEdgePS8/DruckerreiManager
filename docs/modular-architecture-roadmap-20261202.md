# DruckereiManager — modularer Architekturumbau und Releaseplan

**Stand:** 02.12.2026 · **Status:** PLAN, noch nicht implementiert.
**Quellenstand:** privates `main` 9c9d7bb807dac6939d366be008d336bc834d0bd7; öffentlich zuletzt bestätigt: Release-Quelle `f02fda8baf1f`. Die UI-/Charakteränderungen im privaten main sind noch nicht als öffentlich ausgeliefert bestätigt. Dieser Dokumentationscommit enthält keine Laufzeitänderung und soll keinen Publish auslösen.

## 1. Ziel und nicht verhandelbare Regeln

Die native ZIP-Wirtschaftssimulation bleibt ein einziges Spiel. Ziel ist eine fachlich modulare Codebasis mit klaren Zuständigkeiten, expliziten Schnittstellen, kleinen Änderungseinheiten und reproduzierbaren Releases. Kein Rewrite, kein Frameworkwechsel, keine parallele zweite Simulation, keine neuen kostenpflichtigen Dienste. Die öffentliche GitHub-Pages-Ausgabe bleibt ein verschlüsseltes HTML-Bundle plus erlaubte PWA-Metadaten. Quellcode, Secrets und Testartefakte bleiben privat. Kein Datenbankumbau, keine neue Save-Version oder Balancingänderung allein durch Refactoring.

Eine Funktion oder Zustandsdomäne hat genau einen fachlichen Eigentümer. UI liest ViewModels und sendet Commands, verändert den Spielzustand nicht direkt. Persistenz kennt Daten, nicht UI oder Wirtschaftssimulation. Änderungen an Spielregeln werden getrennt von Strukturänderungen behandelt. Keine automatischen Formatierungsänderungen im gesamten Repository.

## 2. Ist-Aufnahme (GitHub-Quellcode)

| Datei | Bytes | Zeilen | Auffälligkeit |
|---|---:|---:|---|
| career.js | 122797 | 804 | SaveCodec, Cloud, Profile, Charakter, XP, Skills, Trophäen, Management, Krisen in einem Closure |
| play.js | 118385 | 1440 | Globale Laufzeit, DOM-Rendering, Navigation, Zeit, Save, viele Aktionen und Eingabebehandlung |
| orders.js | 96485 | 1457 | Welt, Living Industry, Angebote, Disposition, Produktion, Material, Wartung, QS, Fakturierung |
| model.js | 59872 | 1049 | Konstanten, Finanzen, Mitarbeiter, Standort, Produktion, Zeit |
| factory.js | 56910 | 1098 | WebGL, Geometrie, Szene, Animation, Interaktion, Fallback |
| desk.js | 33941 | 344 | Auftragskatalog, Auftragskarten, Arbeitstisch, Entscheidungen |
| studio.js | 29449 | 187 | Vorstufenlogik und zugleich Karriere-/Leitungs-UI |
| i18n.js | 26985 | 102 | Übersetzungen, MutationObserver |
| floorplan.js | 13207 | 267 | Geometrie und Wegeplanung |
| plan-ui.js | 5060 | 54 | Grundriss-UI |

Summe: 563091 Bytes eigenes JavaScript ohne Vendor, rund 60 % in den drei größten Dateien. CSS zusätzlich 58842 Bytes. Die Zeilenzahlen zählen auch die abschließende Leerzeile; lange Einzeiler verdecken Komplexität.

Aktuell werden klassische Scripts nacheinander geladen; sie teilen globale Bindings und zum Teil vorwärts aufgelöste Referenzen. `career.js` kapselt viele Funktionen in einem Closure. `tests/native-harness.mjs` lädt Module in einer eigenen, kleineren VM-Reihenfolge; deshalb ist eine bloße Verschiebung von Dateien riskant. `scripts/bundle-workshop.mjs` inlinet nur einfache Pfade per Regex, `configure-cloud.mjs` injiziert die öffentliche Client-Konfiguration über einen Marker. Zwei HTML-Einstiege enthalten ähnliche Shells. Die bestehenden PR-/Publish-Gates rufen nur eine Auswahl aller vorhandenen deterministischen Tests auf. Diese Tatsachen begründen zuerst einen Infrastruktur- und Testumbau, nicht eine große Aufspaltung auf einmal.

## 3. Zielstruktur und fachliche Zuständigkeiten

Zielpfade sind zunächst ein Architekturvertrag, keine Behauptung über existierende Dateien. Jeder Bereich erhält eigene Tests und eine kurze README mit API, State-Pfaden, Events, UI-Einstiegen und Integrationsregeln.

| Cluster | Zielordner unter src/ | Eigentümer / Beispiele | Primärquellen heute |
|---|---|---|---|
| CORE | core/ | Zustand/Schema, Zeit, deterministische Zufallsquelle, Command-Routing, Events, Spielstart/Schicht; keine DOM-Logik | model, play, career |
| DATA | catalog/ | Maschinen, Materialien, Produkte, Rezepte, Standorte, Schwierigkeitswerte, Kataloge; stabile IDs | model, orders, career, studio |
| ORD | orders/ | Angebote, Kalkulation, Aufträge, Verträge, Disposition, Kundenhistorie, SLA | orders, desk |
| PROD | production/ | Produktionsschritte, Maschinenbelegung, Rüsten, Wartung, Störungen, QS, Nacharbeit | orders, model |
| SCM | logistics/ | Lagerkapazität, Material, Einkauf, Lieferanten, Transporte, Versand | model, orders |
| HR | people/ | Personal, Rollen, Schichten, Qualifikationen, Verhalten, Betriebsrat | model, orders, career |
| FIN | finance/ | Hauptbuch, Erlöse, Faktura, Forderungen, Kosten, Kredite, Steuern, Liquidität | model, orders, career |
| PRE | prepress/ | Studiofälle, Preflight, Proof, Automation, Freigaben | studio, orders |
| WORLD | world/ | Konkurrenz, Nachfrage, Living Industry, Energie, Krisen, internationale Märkte, Expansion | orders, career |
| PROG | progression/ | XP, Level, Talentbaum, Trophäen, Ziele, Meisterschaften, Prestige | career, studio |
| CHAR | character/ | Klassen, Attribute, Belastung, Faktoren, Portrait-Assets; Portrait-Darstellung unter ui/ | career, play |
| MGMT | management/ | CEO, Investoren, Audits, Betriebsleitung, strategische Projekte | career, studio |
| LAYOUT | layout/ | Stellplätze, Grundriss, Wegesuche, Kollisionsregeln | floorplan |
| SAVE | persistence/ | SaveCodec, Validator, Migration, Autosave, Slots, Import/Export, Profiltrennung | career, play |
| CLOUD | cloud/ | Auth/Invite/Recovery, Cloud-Sync, Revision, Konflikte, Supabase-Adapter | career |
| UI | ui/ | Shell, Navigation, Charakter-HUD, Workbench, Komponenten, einzelne Screen-Renderer, Dialoge, Styles und DE/EN | play, desk, studio, plan-ui, i18n, CSS |
| GFX | graphics/ | WebGL/Canvas, Modelle, Szene, Kamera, Animation und visuelle Fallbacks | factory |

Eine UI-Datei liegt beim UI-Cluster, auch wenn sie ein anderes Fachgebiet darstellt; beispielsweise `ui/screens/character.js` konsumiert `character/` und `progression/`. Produktionsregeln bleiben in PROD, auch wenn der Auftrag ihr Ergebnis anzeigt. FIN bucht Zahlung/Steuer, ORD bestimmt Vertragsstatus. CORE orchestriert, statt die Fachregeln erneut abzubilden.

Vorgesehene Feingliederung: `character/{catalog,state,attributes,effects,stress}.js`, `progression/{xp,skills,trophies,goals,prestige}.js`, `orders/{offers,quoting,dispatch,lifecycle,customers}.js`, `production/{workflow,scheduling,machines,quality,maintenance}.js`, `persistence/{codec,migrations,validation,local-store,profiles,save-service}.js`, `ui/{shell,navigation,actions,components,screens,styles,i18n}/`. Diese Namen erst nach Inventar der tatsächlichen Abhängigkeiten finalisieren.

## 4. Schnittstellen und Kopplungsregeln

Vorgeschlagene Ziel-API (keine heute vorhandenen Exporte): `game.dispatch(command)`, `game.tick(delta)`, `game.read(selector)`, `saveService.save(snapshot, profileId)`, `saveService.load(profileId)`, `cloudSync.push(snapshot, expectedRevision)`. Fachmodule arbeiten auf expliziten State-/Context-Argumenten und geben Ergebnis/Ereignisse zurück; wirtschaftliche Nebenwirkungen werden über die zentrale Orchestrierung genau einmal angewandt. Finanzbuchungen bleiben eindeutig einem Ereignis zugeordnet. Charakterfaktoren werden zentral berechnet und von den Fachmodulen konsumiert, nicht lokal neu formuliert. XP/Trophäen werden aus bestätigten Spielereignissen ausgelöst, keine Doppelzählung nach Reload.

| Vertrag | Inhalt |
|---|---|
| GameState | Stabiler serialisierter Save; Felder, IDs, Version, Defaults, Legacy-Kompatibilität dokumentieren |
| Command | Typ, Parameter, Validierung, erlaubte Zustände, Fehler, atomare Anwendung |
| DomainEvent | Typ, Spielzeit, Entität-ID; Deduplizierung bei Übergängen mit Wiederholungsrisiko |
| ViewModel | Daten für genau eine UI-Ansicht, DE/EN über Übersetzungs-API |
| StoragePort | Read/write, Quota, atomare Konfliktbehandlung, Backup |
| CloudPort | Auth, RLS, Revision, Fehler; kein Service-Key im Browser |
| RNG/Clock | Explizit injizierbar für deterministische Vergleichsläufe |

UI -> Anwendung/Commands -> Fachmodule -> State-Verträge/Katalog. Adapter für Storage, Cloud und Grafik werden von der Anwendung angebunden. Fachmodule importieren keine DOM-, Cloud- oder Grafikmodule. Cross-Domain-Aufrufe werden über dokumentierte Ports/Orchestrierung geführt; keine neue zyklische Importkette. Keine Events als zweites führendes Save-Modell. Phase 1 nutzt bei Bedarf temporäre Legacy-Fassaden; deren Eigentümer und geplantes Entfernungs-Gate werden notiert. Erst auf ES-Module umstellen, wenn Browser, VM-Harness und verschlüsseltes Inline-Bundle dieselbe Modulreihenfolge und Semantik liefern. Ein gebündeltes IIFE/klassisches Script ist weiterhin zulässig; kein externer Runtime-Import aus Pages. CSP/Inline-Escaping und Cloud-Marker nicht vergessen.

## 5. Systematischer Umbau in einzeln abnehmbaren Etappen

| Phase | Arbeitspaket / Änderung | Abnahmekriterium |
|---|---|---|
| 0 | Laufende UI-/Charakterversion vollständig veröffentlichen und verifizieren; offenen PR #22 separat integrieren oder eindeutig zurückstellen; aktuelle main/live-SHAs, Saves, Referenz-Screenshots und Seeds sichern | Live-SHA und exakter Pages-Hash bestätigt; keine konkurrierende unbeachtete Änderung; Baseline reproduzierbar |
| 1 | Symbol-/Abhängigkeitsinventar, Manifest für Ladefolge, kanonische HTML-Shell, Build-Ausgabe außerhalb Quellen; gemeinsame Testladefolge, vollständiger Test-Runner, Modulgrenzen-Checks | Referenz-Bundle, CSS/Assets, Cloud-Injection, alle Tests, Syntax, DE/EN, Layout ohne fachliche Abweichung |
| 2 | UI-Komponenten, Navigation, Screens, Action-Router aus play.js/desk.js/studio.js trennen; CSS-Kaskade in Shell/Komponenten/Screens/Responsive gliedern | 13 Screens, Charakter dauerhaft sichtbar, Vor/Zurück und Scrollposition, Dialoge, Touch, Maus, Tastatur; visuelle Regression ohne ungewollte Änderung |
| 3 | CHAR und PROG entkoppeln; Klassen-/Effektfunktionen, XP, Skills, Ziele und Trophäen getrennt; Management-UI separat | Alle sechs Klassen, Faktoren, Ranglimits, XP/Trophäen/Goals, bestehende Saves exakt; keine verlorenen Attribute |
| 4 | ORD, PROD und SCM schrittweise trennen: Angebote/Disposition -> Produktion/QS/Wartung -> Einkauf/Lager/Versand; pro Teilgebiet eigener PR | End-to-end Auftrag bis Zahlung inkl. Störung, Priorität, Restmengen, Wiederholung; gleicher Auftragszustand und gleiche Kosten |
| 5 | FIN und HR aus model.js/career.js trennen; Buchungen, Kosten, Personal und Schichtregeln explizit | Bilanz und Cashflow identisch; Steuer, Kredit, Löhne, Betriebsrat, Stress, Überstunden getestet |
| 6 | WORLD, MGMT und PRE trennen; Projekte, Markt, Krisen, Energie, Vorstufen-Workflow, Auditlogik | Seeded Langzeitläufe, alle Schwierigkeitsgrade, gleiche Ereignisse/Faktoren; keine Doppeleffekte |
| 7 | SAVE/CLOUD sicher extrahieren: erst reiner Codec/Validierung, dann lokaler Adapter, Profile, zuletzt Cloud-Sync/Auth | Legacy-ZIP, aktuelles JSON und komprimierte Saves, Großdaten, Quota, Konflikte, 2 Geräte, RLS, Rückwärtslesbarkeit und Wiederherstellung; keine DB-Migration |
| 8 | GFX/Layout entkoppeln, Rendering-Schnittstelle stabilisieren; CORE-Fassaden abbauen; ESM-/Bundle-Ziel finalisieren | Klick auf Station, Layoutkollision, Kamera, Fallback, deterministisches Spiel auch ohne WebGL |
| 9 | Vollabnahme, Architekturregeln, Dateigrößenbudget, Dokumentation und Rollback-Übung | Alle Tests und Screenshots, verschlüsselter Release, SHA-Prüfung, Live-Smoke, dokumentierter Rückweg |

Jede Phase darf in mehrere kleine PRs zerfallen. Für Phase 4 beispielsweise 4a Angebote, 4b Auftragslebenszyklus, 4c Disposition, 4d Produktionssteuerung, 4e Wartung/QS, 4f Lager/Versand. Erst verschieben und Verhalten vergleichen, danach Schnittstellen ändern. Änderungen an Save/CLOUD werden bewusst spät durchgeführt, um das größte Datenrisiko zu isolieren. Für reine Datenkataloge können einzelne sichere Extraktionen früher stattfinden. Kein zeitlicher Zwang, keine gleichzeitige Neuentwicklung im betroffenen Modul. Keine automatisierte Freigabe über ungetestete Zwischenstände.

## 6. Tests, Abnahme und Dokumentationspflicht

- Vollständige Registry aller ausführbaren `tests/*.mjs` (Helper ausnehmen); insbesondere character, progression, legendary-career, career-economy, dispatch-control, industry, industry-balance, living-industry, world-industry, world-regression, native-strategy-balance, operations-depth, save-safety, large-saves, cloud-client, smoke, tycoon, ceo, modes. Registry und CI müssen bei neuem Test gemeinsam erweitert werden.
- Pro Cluster deterministische Unit-/Contract-Tests. Gleicher Seed, gleiche Befehlsfolge, gleiche Spielzeit, Vergleich normalisierter Zustands-Snapshots einschließlich Cash in Cent, Aufträgen, XP, Skills, Charakter, Personal und Lager; nichtdeterministische technische Metadaten separat begründen. Keine pauschale Snapshot-Neuerstellung bei Fehlern.
- Integrationspfade: Gründung, Angebot, Vorstufe, Druck, QS, Nacharbeit, Versand, Rechnung, Zahlung, Monatsabschluss, Karriere und Krisen. Native Simulation 1/30/365 Spieltage, mehrere Seeds und Normal/Manager/Hardcore; Laufzeit und Abweichungen protokollieren.
- Save-Gate: Original-ZIP-Fixture, aktuelle produktive anonymisierte/synthetische Fixture, komprimierte Envelopes, große Historie, Profilwechsel, Save/Reload, 2 Browserkontexte, RLS, Cloud-Revision, Offline/Quota/Restore. Vorhandene Produktivdaten nicht als Testmaterial ändern. Limits laut `docs/large-saves.md` gelten weiter.
- UI-Gate: Desktop, Tablet, Android, iPhone WebKit, 320px, Querformat. Alle 13 Bereiche, oben/Mitte/unten = bis zu 234 echte Screenshots; zusätzliche Zustände (Auftrag aktiv, Charakter ungewählt/gewählt, Modal, Light/Dark, DE/EN). Visuelle Stichproben/Abnahme ausdrücklich getrennt von automatischen DOM-Assertions; keine erfundene Sichtprüfung, keine physischen Geräte behaupten.
- Architecture-Gate: keine ungeklärten Zyklen, neue globale Bindings oder direkte DOM/Storage-Abhängigkeiten in Fachlogik. Zielgröße 200–500 sinnvoll strukturierte Zeilen für Implementierungsdateien, Warnung ab 600; größere reine Kataloge/Grafik begründet zulässig. Keine künstliche Aufteilung zur Erfüllung einer Kennzahl.
- Für jeden Cluster: README/API, Abhängigkeiten, Eigentümer, State-Pfade, Tests, Release-Historie, Änderungslog. Für jede PR: Ziel-Cluster, Auswirkung auf andere Cluster, geänderte Dateien, Testbefund, bekannte Lücken und Rückweg. Architekturindex und Manifest im selben PR pflegen.

## 7. Veröffentlichung, Rollback und Stop-Kriterien

1. Ausgangsrelease anhand privatem SHA, öffentlichem SHA, Hash der verschlüsselten Datei und Live-Smoke bestätigen. Alte verschlüsselte Ausgabe privat/stabil referenzieren; Git-Tags bzw. Release-Manifest pro Abnahmepunkt.
2. Je Arbeitspaket eigener Branch und PR gegen aktuellen main. Bei parallelen Änderungen rebase/merge mit erneuter Prüfung; keine fremden Änderungen überschreiben. Docs-only-Änderungen lösen kein Spielrelease aus.
3. Vor Merge vollständige Struktur-/Simulation-/Save-/Browser-Prüfung. Bei nicht automatisch ausgelöstem Actions-Lauf den vorhandenen manuellen `workflow_dispatch` für den betreffenden Prüfworkflow verwenden; falls Connector keinen Dispatch erlaubt, muss ein berechtigter Nutzer den Workflow auslösen. Keine Statusbehauptung aus einem fehlenden Run.
4. Merge erst nach grüner Abnahme; verschlüsselter Publish von exakt diesem main-SHA. Bestehende Gates beibehalten, vollständige Tests statt bisheriger Teilmenge erzwingen. Staging vor Public Push; Artefakte privat. Keine ungeprüfte direkte Veröffentlichung.
5. Exakten SHA256 der ausgelieferten Pages-Datei vergleichen; Live-Playwright-Smoke, echte Cloud-Akzeptanz bei betroffenen Änderungen, Login/Save-Reload. Erst dann LIVE/COMPLETE melden.
6. Bei Fehler vor Public Push: bisheriges Spiel bleibt live, korrigierender PR. Bei Fehler nach Push: zuvor geprüften verschlüsselten Build aus dokumentiertem Public-Commit wiederherstellen, Hash und Smoke wiederholen, Ursachen-PR. Kein force-push auf main, keine Rückmigration oder Löschung von Spielständen. Falls Save-Kompatibilität unklar: Rollback blockieren, bis Lesbarkeit verifiziert.
7. Keine kostenpflichtigen Runner/Services; Laufzeit/Quoten der bestehenden kostenlosen Infrastruktur beobachten. Kurzer Cluster-PR-Test für Entwicklerfeedback, vollständige Gate-Prüfung vor Release. Keine automatische Massenveröffentlichung ohne Sichtung.

**Stop-Kriterien:** fehlender Testlauf, fehlendes Artefakt, ungeklärte Zustandsdifferenz, verlorenes Charakter-/Save-Feld, fehlerhafte Cloud-Revision, nicht übereinstimmender Pages-Hash oder nicht aufgelöster Merge-Konflikt. Kein Umgehen der Schutzmechanismen.

## 8. Standardarbeitsweise für zukünftige Programmieraufträge

Ein neuer Auftrag wird zuerst einem Cluster (und maximal den begründeten Nachbarclustern) zugeordnet. Nur dessen README, API und relevante Tests lesen; dann gezielt die betroffenen Dateien und Verträge prüfen. Beispiele: Charakterklasse -> CHAR + PROG; neue Reklamation -> PROD/QS + ORD + FIN; neue Maschine -> DATA + PROD + GFX; UI-Reihenfolge -> UI; Save-Fehler -> SAVE/CLOUD. Keine pauschalen Änderungen in 10 Dateien ohne Begründung.

PR-Bezeichnung: `[CLUSTER] kurze Aufgabe`, Branch `refactor/<cluster>-<thema>` oder `feature/<cluster>-<thema>`. Bei Querschnittsthemen zuerst Contract-Änderung und Tests. Ein Review prüft Fachlogik, UI/UX, Datenintegrität, Regression, Dokumentation und Releasefähigkeit.

**Nächster konkreter Start:** erst Phase 0 nach Freigabe der ausstehenden UI-/Charakterversion; PR #22 (Langzeitkarriere) live neu prüfen. Dann Phase 1, ohne neue Gameplay-Funktionen. Erst nach dokumentierter Baseline mit Phase 2 beginnen. Der Plan ist freigegeben als Planungsdokument, nicht als bereits umgesetzter Umbau.

## Fortschritt 03.12.2026 – UI-Etappe 2a
Phase 1 ist abgeschlossen (Manifest, Registry, Referenzparität). Phase 2a extrahiert die Navigation und Charakter-/Ziele-Ansichten in `src/ui/`; die klassische Ladefolge bleibt explizit, `installJourneyNavigation()` läuft an der bisherigen Stelle. Fünf Stylesheets behalten exakt die bisherige Kaskadenreihenfolge und werden im Release zu einem Style-Block zusammengefügt. Die vorherige CSS-Datei wurde bei der Extraktion zeichengetreu wieder zusammengesetzt; verschobene Abschnitte haben keine relativen Asset-URLs. Legacy-Adapter bleiben vorerst, keine neue Fachlogik oder Save-Migration. Noch offen: weitere Screen-/Action-Trennung, Fachmodularisierung CHAR/PROG und anschließende Balancingänderungen getrennt vom Referenzzustands-Gate. Freigabe erst nach vollständiger CI-/Live-Abnahme.
