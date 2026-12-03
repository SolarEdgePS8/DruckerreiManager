# Dauerhafte kompakte Live-Abnahme

Messbasis erfolgreicher Release #63 (47051996337): vollständige verschlüsselte Browserprüfung 118 s, Cloud-UI 76 s, Pages-Wartezeit 31 s, erneute vollständige Live-Browserprüfung 110 s, separate Live-Auth 8 s. Die doppelte Vollprüfung wird entfernt, nicht die Qualitätssicherung.

## Verbindlicher Ablauf
1. Exact-tree PR-Nachweise oder vollständiger automatischer Fallback wie bisher.
2. Exakter aktueller main, Build, Verschlüsselung und bytegenauer Entschlüsselungsvergleich.
3. Vollständige sechs Geräteprofile inkl. Spielstand-, Import-/Export-, Karriere- und Gameplay-Regression sowie vier Cloud-UI-Profile; Scrollprüfung entweder nachweislich im PR oder Release. Alle vor öffentlichem Push.
4. Staging, öffentliche Sechs-Dateien-Allowlist, stale-main-Prüfung und Push unverändert.
5. Pages-Bereitschaft anhand SHA-256 wie bisher; kompakter Live-Test vergleicht zusätzlich die tatsächlich in jedem Browser empfangene HTML-Datei sowie alle ausgelieferten PWA-Dateien mit dem geprüften Public-Checkout. Vier Geräteprofile prüfen falsches/richtiges Spielpasswort, Startmenü, eine Navigation, lokale Speicherung und tatsächliche Ablehnung eines synthetischen ungültigen Cloud-Logins. Keine echten Konten, keine Cloud-Schreibvorgänge.
6. Erst nach allen Pflichtprüfungen erfolgreich. Kein automatischer zweiter vollständiger Browserlauf; optional manuell über Live browser smoke test / full_validation.

`tests/release-policy.mjs` prüft Reihenfolge, verbindliche Pre-Publish-Prüfungen, genau einen Vollbrowserlauf im automatischen Publish und den kompakten Live-Test. Bei fehlenden Nachweisen, Hashabweichung oder Live-Fehler kein grüner Release. Der Test ersetzt keine native Branch-Protection. Keine Änderung an Spielcode, Save-Schema, Secrets, Supabase oder Tarifen. Einsparung erst nach erstem erfolgreichen neuen Publish messbar; Ziel: Live-Abnahme deutlich unter der bisherigen Wiederholung von ca. zwei Minuten, ohne feste Garantie für Pages-Propagation oder Runner-Verfügbarkeit.
