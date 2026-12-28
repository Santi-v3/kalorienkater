# Kalorienkater

<img src="icons/icon-192.png" width="96" align="right" alt="Einstein, der Kater, hinter seinem Napf ist das App-Symbol">

Eine kostenlose Web-App im Stil von iOS, mit der man Essen einträgt und sein Tagesziel im Blick behält. Einstein, ein echter Hauskater, bewacht den Napf: Er füllt sich über den Tag. Die App läuft im Browser und lässt sich auf dem iPhone wie eine App auf den Home-Bildschirm legen.

<p>
  <img src="docs/tagebuch.jpg" width="160" alt="Tagebuch mit Einstein und Napf">
  <img src="docs/eintragen.jpg" width="160" alt="Essen suchen und eintragen">
  <img src="docs/menge.jpg" width="160" alt="Menge wählen">
  <img src="docs/verlauf.jpg" width="160" alt="Verlauf der Woche">
  <img src="docs/ziel.jpg" width="160" alt="Ziel einrichten">
</p>

## Funktionen

- **Ziel:** Abnehmen, Halten oder Aufbauen. Daraus entstehen Kalorien, Eiweiß, Kohlenhydrate und Fett für den Tag. Das Defizit ist begrenzt, und es gibt eine Untergrenze. Unter 18 und bei niedrigem Gewicht plant die App kein Defizit.
- **Tagebuch:** Frühstück, Mittag, Abend, Snacks und Bewegung.
- **Barcode:** Die Kamera liest den Code auf dem Gerät, die Werte kommen von Open Food Facts. Unbekanntes tippt man einmal ab.
- **Foto:** Eine kostenlose KI (Cloudflare Workers AI) schlägt vor, was auf dem Teller liegt. Eingetragen wird erst nach dem Prüfen.
- **Schnell eintragen:** eingebaute Grundnahrungsmittel, Produktsuche, Favoriten, zuletzt Gegessenes, eigene Lebensmittel, ganze Mahlzeiten als Gericht.
- **Begrüßung:** Einstein miaut und zeigt den Napf von heute. Hält man den Knopf, fallen Leckerlis herunter und er fängt sie mit dem Maul. In den Einstellungen abschaltbar.
- **Verlauf:** Kalorien der Woche und Gewichtskurve.
- **Melden:** Probleme, Wünsche und Fragen direkt aus der App, mit Antwort.
- **Admin-Bereich:** Meldungen, Konten, Speicher und Links für vergessene Passwörter. Essen und Gewicht anderer zeigt er nicht.
- **Ohne Internet:** Einträge werden gemerkt und später nachgereicht.

Alle Werte sind Schätzungen und kein ärztlicher Rat.

## Aufbau

Reines HTML, CSS und JavaScript ohne Build-Schritt. GitHub Pages liefert die Dateien aus, Supabase (Frankfurt) übernimmt Anmeldung und Datenbank. Jedes Konto kann nur die eigenen Zeilen lesen und ändern (Row Level Security, `supabase.sql`).

| Datei | Aufgabe |
| --- | --- |
| `js/nutrition.js`, `foods.js`, `products.js`, `photo.js`, `einstein.js`, `store.js` | Rechenlogik, getestet |
| `js/basics.js` | eingebaute Lebensmittel mit Richtwerten |
| `js/diary.js`, `history.js`, `settings.js` | Ansichten |
| `js/add.js`, `goal.js`, `scanner.js`, `snap.js` | Fenster zum Eintragen, Ziel, Barcode, Foto |
| `js/greeting.js`, `feed.js`, `sound.js` | Begrüßung, Leckerlis, Töne |
| `js/admin.js`, `report.js`, `limits.js` | Admin-Bereich, Meldungen |
| `js/backend.js`, `gate.js` | Supabase und Anmeldung |

## Ausprobieren und prüfen

```
node tests/app/server.js     # erfundene Daten ohne Anmeldung: http://localhost:8000
npm test
npx eslint .
```

## Selbst einrichten

1. Supabase-Projekt anlegen, `supabase.sql` im SQL Editor ausführen.
2. Unter Authentication die Adresse der App als Site URL eintragen.
3. Für die Foto-Erkennung `supabase/functions/essen` in einem Projekt mit den Secrets `CLOUDFLARE_ACCOUNT_ID` und `CLOUDFLARE_API_TOKEN` einrichten („Verify JWT“ aus) und die Adresse in `config.js` als `PHOTO_URL` eintragen.
4. Für Passwort-Links die Funktion `supabase/functions/reset-link` einrichten („Verify JWT“ aus) und sich in `supabase.sql` beschrieben als Admin eintragen.
5. Projekt-URL und öffentlichen Schlüssel in `config.js` eintragen.
6. GitHub Pages für den Branch `main` einschalten.

## Quellen

Produktdaten: [Open Food Facts](https://world.openfoodfacts.org), Lizenz [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Barcode-Erkennung: [barcode-detector](https://github.com/Sec-ant/barcode-detector). Tagesbedarf nach Mifflin-St. Jeor.
