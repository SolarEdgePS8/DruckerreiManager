# Phase 1E — deterministische Zustandsparität

Führende Referenz ist der erfolgreiche Live-Release vom 02.12.2026 (Source 52a045bae0741066cc3cd60f522a41c8034638ce, Public 10e6633e006558392a82e2b7ed92fc373e1eef7e, Publish #53 / 46944805911). Die Referenz wird in PR- und Publish-CI als separater, schreibfreier Checkout geladen und vor Benutzung anhand SHA und sauberem Arbeitsbaum geprüft. Lokale Ausführung: `git worktree add --detach .qa-baseline 52a045bae0741066cc3cd60f522a41c8034638ce` und `node tests/reference-state.mjs`.

Die bestehende Wirtschaftssimulation wurde ohne Änderung ihrer Kommandofolge in den gemeinsamen Helper `tests/strategy-scenario.mjs` extrahiert. Matrix-Balance und Zustandsvergleich verwenden dieselben echten Aktionen und Ticks. Keine XP-/Geld-Injektion. Die 13 Wirtschaftsmatrixjobs behalten ihre bisherigen Anforderungen, einschließlich bezahlter Aufträge. Der explizite 1-Tages-Referenzfall erlaubt null bezahlte Aufträge.

Drei unabhängige Referenzpaare: 1 Tag Hardcore (Seed 57, short), 30 Tage Manager (Seed 57, value), 365 Tage Normal (Seed 13, value). Living Industry für 30/365 aktiviert. Der vollständige serialisierte Spielzustand und alle Ergebniskennzahlen werden ohne fachliche Feldfilter, Rundung oder Toleranz verglichen; SHA256 über sortierte Objektschlüssel, zusätzlich struktureller Vergleich. Abweichung stoppt CI. Bei einem beabsichtigten Gameplay-Update muss eine neue Referenz nach separater fachlicher Abnahme ausdrücklich festgelegt werden; bei reinem Refactoring bleibt die Referenz unverändert. Drei Referenzfälle sind keine erschöpfende Kombination aller möglichen Strategien, dafür bleibt die 13er-Matrix erhalten.

Abnahme erst nach erfolgreicher Ausführung. Keine Änderung an Produktivdaten, Laufzeitcode, Save-Schema oder Datenbank.
