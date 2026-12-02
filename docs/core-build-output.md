# Phase 1C — Build-Ausgabe außerhalb der Quellen

Kanonische Quellen bleiben `game/werkstatt/index.html`, `game/index.html` (abgeleitete Shell) und src/ samt Assets. `node scripts/configure-cloud.mjs` erzeugt ausschließlich `dist/index.html`; der alte Parameter game/index.html bleibt als Kompatibilitätsargument zulässig, ist aber keine Ausgabedatei. dist/ und QA-Artefakte sind gitignored. Keine neue Abhängigkeit.

Publish und Tycoon-QA verschlüsseln das dist-Bundle. Cloud-Mock- und Touch-Tests lesen weiterhin direkt die unveränderte Quell-Shell. Das frühere Kopieren, Überschreiben und Zurückkopieren der Shell entfällt. PR-Validation prüft das dist-Bundle und unveränderte Quellen per git diff. Der Legacy-Algorithmus des Inlinings und die Cloud-Injection bleiben gleich; fehlende oder doppelte Cloud-Marker werden abgewiesen. Nur der bereits geprüfte verschlüsselte Output gelangt in das Public-Repository.

`tests/build-output.mjs` prüft Pfadtrennung, unveränderte Quellen, Legacy-Cloud-Ausgabe und Fehlerfälle. Vollständige Node-/CI-Abnahme noch erforderlich. Kein Spielcode, keine DB- oder Save-Migration. Rückweg: Revert des Architektur-PR.
