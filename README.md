# Nora & Aron

Ein ruhiger, freier Begleiter für Menschen mit Demenz auf dem Tablet (iPad oder Android).
Er begrüßt die Person, wenn sie vorbeigeht, sagt Tag, Datum, Uhrzeit und Ort, zeigt die Familie mit Fotos,
erinnert an Termine und Besuche und beantwortet wiederkehrende Sorgen immer gleich ruhig.

## Funktionen (Version 0.1)

- Helfer-Persona **Nora** (weiblich) oder **Aron** (männlich), Name, Bild und Stimme wählbar
- Große Uhr mit Wochentag, Datum, Tageszeit, Begrüßung mit Rufnamen, „Du bist zu Hause in …"
- Tagesplan mit Terminen, Besuchen und Hinweisen, auch mit Zeitfenster („zwischen 8 und 9 Uhr"), Erinnerung vorher und Wiederholung
- Familie mit Fotos, Beziehung und Notiz
- Wiederkehrende Sorgen mit festgelegter, ruhiger Antwort
- „Brauchst du etwas?" in einstellbaren Abständen
- Bewegungserkennung per Kamera (optional, nichts wird gespeichert), Bildschirm dimmt ohne Bewegung, Nachtruhe mit eigener Ansage
- Frei wählbares KI-Modell per API-Schlüssel (Claude, OpenAI, Gemini, OpenRouter, lokal) – alles funktioniert auch ohne KI
- Einrichtung im Gespräch: zuhören, mit KI auswerten, Vorschläge einzeln übernehmen
- Sprachpakete als JSON-Dateien (`lang/de.json`, `lang/en.json`), weitere ladbar
- Admin-Bereich mit PIN (Bild oben links 2 Sekunden halten, Start-PIN 1234)
- Läuft offline als Web-App, Daten bleiben auf dem Gerät, Sicherung als Datei

## Auf dem iPad nutzen

1. Die Seite über HTTPS öffnen (z. B. GitHub Pages oder Netlify), in Safari „Teilen > Zum Home-Bildschirm".
2. App vom Home-Bildschirm starten, einmal tippen, dann Bild oben links 2 Sekunden halten und einrichten.
3. Für den Dauerbetrieb: Einstellungen > Bedienungshilfen > Geführter Zugriff einschalten, App öffnen, dreimal Seitentaste drücken.
4. iPad an Strom, Automatische Sperre auf „Nie" (Einstellungen > Anzeige & Helligkeit).

## Neue Sprache hinzufügen

`lang/de.json` kopieren, `code`, `name`, `speechLang` und die Texte übersetzen, in den Einstellungen unter „Helfer & Sprache" laden
oder als Datei in `lang/` beisteuern.

## Lizenz

MIT
