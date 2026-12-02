# UI-Hotfix: Betriebsübersicht ohne Überlagerungen

Befund 02.12.2026 (iPhone-Screenshot): Die absolut positionierte Betriebsübersicht und die sticky Seitennavigation teilen eine Z-Ebene; Inhalte der Betriebsübersicht erscheinen hinter Navigation und Arbeitstisch. Ursache ist die schwebende Box, nicht eine falsche Reihenfolge der z-index-Werte allein.

Korrektur: Disclosure-Button mit aria-expanded/aria-controls, normaler Grid-Fluss ohne absolute Position und ohne neue Z-Ebene. Die geöffneten Kennzahlen belegen ihre eigene Zeile; nachfolgende Bereiche werden nach unten verschoben. Kein Überdecken der Navigation, keine horizontale Überbreite. Schließen per Button, Escape bei Fokus, Bereichswechsel oder Profil-/Screenwechsel. Statuswerte werden weiterhin am selben DOM-Knoten aktualisiert. Kein Eingriff in Spielzustand oder Save.

Regression: sechs Browserprofile, beide Themes, tatsächlicher Öffnungszustand, Geometrie, DOM-Hit-Testing von Navigation und Charakter, Escape, Bereichswechsel und zusätzliche Screenshots. Bestehende Navigationstests bleiben unverändert. CI und Live-Veröffentlichung noch nachzuweisen. Rückweg: Revert dieses PR.
