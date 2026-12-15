# BlueprintLingo – Installation auf dem iPhone

BlueprintLingo ist der Bauplan für deine Fachsprache: Englisch, Spanisch, Schwedisch und Italienisch für Architekten.

Fachsprachen für Architekten: Englisch, Spanisch, Schwedisch und Italienisch.
Die App läuft komplett ohne Claude. Sie wird einmal kostenlos bei GitHub Pages online gestellt und dann auf dem iPhone zum Home-Bildschirm hinzugefügt.

## 1. Online stellen (einmalig, am Mac, ca. 10 Minuten)

1. Die ZIP-Datei auf dem Mac entpacken. Es entsteht der Ordner `blueprintlingo`.
2. Auf **github.com** ein kostenloses Konto anlegen und anmelden.
3. Oben rechts auf **+** und dann **New repository** klicken.
   - Repository name: `blueprintlingo`
   - **Public** auswählen (GitHub Pages ist nur für öffentliche Projekte kostenlos)
   - Auf **Create repository** klicken.
4. Auf der nächsten Seite den Link **„uploading an existing file“** anklicken.
5. Den **Inhalt** des Ordners `blueprintlingo` in das Browserfenster ziehen, also die Dateien `index.html`, `app.js`, `manifest.json` und `sw.js` sowie die Ordner `data` und `icons`. Nicht den Ordner selbst hineinziehen.
   Falls Safari die Ordner nicht mit hochlädt: Chrome verwenden.
6. Unten auf **Commit changes** klicken.
7. Oben auf **Settings** klicken, dann links auf **Pages**.
   - Unter „Build and deployment“ → Source: **Deploy from a branch**
   - Branch: **main**, Ordner: **/ (root)**, dann **Save**.
8. Nach 1–2 Minuten erscheint oben auf derselben Seite die Adresse, zum Beispiel
   `https://DEINNAME.github.io/blueprintlingo/`

## 2. Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen.
2. Auf das Teilen-Symbol tippen und **„Zum Home-Bildschirm“** wählen.
3. Fertig. Die App startet ab jetzt im Vollbild über das eigene Symbol und funktioniert auch offline.

## 3. Einrichten

- **Ton:** Für jede Sprache braucht das iPhone eine Stimme. Fehlt eine, unter
  Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen die Sprache laden.
  Kein Ton? Den Stummschalter an der Seite ausschalten.
- **Mikrofon für den Aussprache-Check:** Unter Einstellungen › Allgemein › Tastatur › Tastaturen
  die Tastaturen Englisch, Spanisch, Schwedisch und Italienisch hinzufügen und
  „Diktierfunktion aktivieren“ einschalten. Beim Üben mit der Globus-Taste auf die richtige Sprache wechseln.
- **KI-Suche beim Import (optional):** Auf aistudio.google.com mit einem Google-Konto anmelden,
  „Get API key“ wählen und den Schlüssel in der App unter ⚙︎ einfügen.
  Achtung: Im Gratis-Zugang kann Google die Texte zur Verbesserung seiner Dienste nutzen.
  Für vertrauliche Mails die Wörterbuch-Suche verwenden, sie läuft nur auf dem Gerät.

## 4. Gesprächstrainer

Unter **Gespräch** wählst du ein Niveau und eine Situation, zum Beispiel Bauherr, Statiker, Baufirma, Jury, Lieferant oder Small Talk. Du kannst auch eine eigene Situation auf Deutsch beschreiben.
- Die KI spielt dein Gegenüber und liest ihre Antworten laut vor. Du antwortest per Tastatur-Diktat.
- **Hilfe** schlägt dir eine mögliche Antwort vor.
- **Beenden & auswerten** zeigt dir ein Fazit, ein geschätztes Niveau und bessere Formulierungen. Die Korrekturen kommen ins Fehler-Tagebuch, neue Wörter auf Wunsch in die Lektionen.
- Ein laufendes Gespräch wird gespeichert. Du kannst es jederzeit später fortsetzen.
- Du brauchst dafür Internet und den Gemini-Schlüssel (siehe oben). Lass vertrauliche Projektdetails in den Gesprächen weg.

## 5. So lernst du mit der App (ab Version 3)

- **Lektion:** neue Wörter und 2 Wendungen, dann Abfrage, Schreiben, Aussprache und „Bau die Wendung“. Danach folgt ein kurzes **Abschlussgespräch** mit Zielen, in dem du die neuen Wörter und Wendungen einsetzt.
- **Kluges Wiederholen:** Jedes Wort hat eine Stufe von 1 bis 6. Richtig → es kommt später wieder (1, 3, 7, 14, 30, 60 Tage), falsch → schon morgen. Fällige Wiederholungen stehen auf der Startseite.
- **„Warum?“:** Nach einem Fehler erklärt die App sofort, was falsch war. Mit Gemini-Schlüssel gibt es zusätzlich eine KI-Erklärung mit Eselsbrücke.
- **Gespräche:** gestufte Hilfe (Stichworte → Satzanfang → ganzer Vorschlag), Teilnoten für Verständlichkeit, Genauigkeit, Satzbau und Fachwortschatz, und „Gespräch nochmal führen“ mit Vergleich zum letzten Versuch.
- Der große **Mikrofon-Knopf** unten führt von überall direkt zum Sprechen.

## 6. Gut zu wissen

- Dein Fortschritt liegt **nur auf dem iPhone**. Unter ⚙︎ › „Sicherung herunterladen“ regelmäßig
  eine Sicherung anlegen, zum Beispiel in iCloud Drive.
- Das Projekt bei GitHub ist öffentlich. Darin stehen aber nur die App und die Wortlisten,
  keine persönlichen Daten und kein Schlüssel.
- **Änderungen:** Dateien bei GitHub neu hochladen und in `sw.js` die Versionsnummer
  (z. B. `bau-sprachen-v4` → `v5`) erhöhen. Dann holt sich das iPhone die neue Version.
- **Eigene Begriffe fürs Wörterbuch:** In `data/glossary.js` eine Zeile im Format
  `Deutsch|Englisch|Spanisch|Schwedisch|Italienisch` ergänzen.
