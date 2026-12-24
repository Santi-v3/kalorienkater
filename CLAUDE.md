# Kalorienkater

Kalorien-Tagebuch für zwei Personen als Web-App (GitHub Pages + Supabase). Kein Build-Schritt: Was auf `main` liegt, ist sofort live. Aufbau siehe README. Schwesterprojekt: Familienkasse, eigene Datenbank.

## Regeln
- Oberfläche auf Deutsch, einfach und kurz. Aussehen wie iOS.
- Sicherheit vor Wunsch: Kein Defizit unter 18 oder bei niedrigem Gewicht, höchstens 0,5 kg je Woche und 25 %, nie unter `FLOOR` (`nutrition.js`). Diese Grenzen nicht aufweichen.
- Einstein scherzt nie über Gewicht, Figur oder zu viel Essen und tadelt nie. Über dem Ziel ist nichts rot. Er spricht nach festen Regeln in `einstein.js`.
- Einstein ist der echte Kater: Fotos nie einfärben oder filtern. Gezeichnet ist nur der Napf (`bowl.js`). Bilder erzeugt `tools/draw-einstein.js`; `media/einstein-klatscht.webp` ist von Hand aus einem Video freigestellt.
- Die Begrüßung (`greeting.js`, `clap.js`) stammt aus der Familienkasse. Einstein redet hier nur über Essen, nie über Geld. Töne kommen aus `sound.js`: vorab geladen, damit nichts verzögert.
- Rechenlogik gehört in pure Module und braucht Tests.
- Einträge tragen ihre Nährwerte in sich (`per`, `base`, `amount`): Spätere Änderungen am Lebensmittel ändern den Verlauf nicht. Datenformat nur erweitern. Neue Sammlungen brauchen `COLLECTIONS` in `store.js`, `state.js` und `docs_col_check` in `supabase.sql`, zuerst in der Datenbank.
- Werte von Open Food Facts sind von Freiwilligen eingetragen: durch `readProduct()` prüfen, mit `esc()` ausgeben. Die Suche nur auf Knopfdruck (10 je Minute).
- Foto-Erkennung: Die Funktion `essen` läuft im Supabase-Projekt der **Familienkasse**, weil dort der Cloudflare-Schlüssel liegt; beide Apps teilen sich das Tageskontingent. Wer darf, prüft `may_scan` hier. Fotos und Antworten nie speichern oder protokollieren. Die KI schlägt nur vor: nie ohne Bestätigung eintragen, Werte immer durch `readParts()`. Nur Modelle, die im Gratis-Tarif laufen.
- Gewicht und Essen sind Gesundheitsdaten: nichts davon in Commits, Protokolle oder an Dienste. Ändert sich, wohin etwas geht, `DATA` in `settings.js` anpassen.
- Vor jedem Push: `npm test` und `npx eslint .`, `VERSION` in `js/version.js` erhöhen.
- Ausprobieren: `node tests/app/server.js` (`?neu`, `?voll`, `?drueber`).
