# BlueprintLingo – Projekt-Übergabe

Fachsprachen-Lern-App für einen deutschsprachigen Architekten: Englisch, Spanisch, Schwedisch, Italienisch.
Läuft als Web-App (PWA) auf dem iPhone, gehostet über GitHub Pages:
**https://b3ppo.github.io/blueprintlingo/** (Repo `b3ppo/blueprintlingo`, Branch `main`).

## Zusammenarbeit mit dem Nutzer

- **Immer auf Deutsch antworten**, auch bei längeren technischen Aufgaben. Kurz, klar, ohne Fachjargon. Er ist Architekt, kein Entwickler.
- **Vor Änderungen Sicherungen anlegen.** Mit Git reicht ein sauberer Commit vor jeder größeren Änderung.
- **Sofort Bescheid geben, wenn eine neue Version live ist** bzw. zum Testen bereitliegt, mit kurzer Liste, was neu ist und was er auf dem iPhone tun muss.
- **Nach einer Aufgabe Zugriffe wieder einschränken** (Browser-Tabs schließen usw.).
- Neue App-Versionen bzw. Kopien auf dem Mac liegen unter `~/Documents/02 Claude/Software/BlueprintLingo/` (bisher je Version ein Ordner `vNN_Datum`). Mit Git ist das nicht mehr nötig.
- Er testet auf dem iPhone (Safari, „Zum Home-Bildschirm“, „Als Web-App öffnen“ an). Nach einem Update: App im App-Umschalter wegwischen und neu öffnen.
- Ehrlich sagen, was getestet ist und was nicht. Echtes Vorlesen, Diktieren und echte Gemini-Antworten lassen sich nur auf seinem iPhone prüfen.

## Sicherheit

- **Keine Schlüssel ins Repo.** Der Gemini-Schlüssel und der Google-Cloud-Schlüssel (Text-to-Speech) liegen nur in `localStorage` auf dem iPhone (`CFG.key`, `CFG.gkey`) und in seinem Bitwarden. Die Sicherungsdatei (Export) schließt beide bewusst aus.
- Der Google-Cloud-Schlüssel „BlueprintLingo Stimmen“ (Projekt `blueprintlingo`, mit Rechnungskonto, Budget-Warnung 5 €) ist auf die Cloud Text-to-Speech API und den Referrer `https://b3ppo.github.io/*` beschränkt.
- Der Gemini-Schlüssel „BlueprintLingo Gemini“ (beginnt mit `AQ.`) liegt im „Default Gemini Project“ (`gen-lang-client-0876692724`), **ohne Rechnungskonto**, also kostenlose Stufe. Er wird per Header `x-goog-api-key` übergeben, nicht als URL-Parameter.
- Passwörter, Karten und Codes gibt der Nutzer immer selbst ein.

## Aufbau

Reine statische Seite ohne Build-Schritt und ohne Abhängigkeiten.

| Datei | Inhalt |
|---|---|
| `index.html` | Gesamtes CSS (Design „D“: dunkel, `#0E1116`, Karten `#171C25`, Blau `#4C8DFF`, Mint `#3DDC97`, Schriften Space Grotesk/Inter), Grundgerüst, untere Tab-Leiste (Heute, Wörter, Sprechen = großer Mikro-Knopf, Fehler, Profil) |
| `app.js` | Die ganze App (~930 Zeilen, Vanilla JS, Rendering per Template-Strings in `render()`) |
| `sw.js` | Service Worker, network-first, Offline-Cache. **Bei jeder Änderung `CACHE` hochzählen** (aktuell `bau-sprachen-v19`), sonst bekommt das iPhone die neue Version nicht |
| `manifest.json` | PWA-Manifest, Name „BlueprintLingo“ |
| `data/en.js`, `es.js`, `sv.js`, `it.js` | Sprachpakete `window.PACKS[code]`: Kategorien mit Einträgen `[Wort, Deutsch, Beispielsatz, Lautschrift, Tipp]`, dazu Lautschrift-Legende, Artikel-Regex `art`, Stimme `voice`, Tastatur-Hinweis `kbd` |
| `data/glossary.js` | `window.GLOSS`: 174 Zeilen `de|en|es|sv|it` für den Offline-Import |
| `data/phrases.js` | `window.PHR`: Wendungen, 3 je Kategorie und Sprache |
| `icons/` | App-Icons 180/192/512 px und `logo.svg` |
| `ANLEITUNG.md` | Anleitung für den Nutzer |

### Speicherung (localStorage)
- `bs.lang` = aktuelle Sprache. `bs.cfg` = Einstellungen (`key`, `model`, `gkey`, `gtts`, `gv` je Sprache, `rate`, `lvl`, `auto`).
- `bs.<lang>` = Lernstand je Sprache: `{p:{next,last,streak,days}, e:{Fehler}, c:{importierte Wörter}, s:{pausierte Lektion}, chat, g:[Gesprächskorrekturen], talks:[], r:{id:{b:Stufe 1–6, due}}}`.
- `bs.tr.<lang>` = Cache der Gemini-Satzübersetzungen.
- IndexedDB `bl-tts`, Store `a`: Audio-Cache der Google-Stimmen (Schlüssel `Stimme|Tempo|Text`).

### Wichtige Abläufe
- **Lektion:** `makePlan` → `steps` (learn, plearn, mc, type, speak max. 3, build). Kluges Wiederholen mit Intervallen `IV=[0,1,3,7,14,30,60]` (`srUpd`, `dueItems`). Pausieren und Fortsetzen über `ser`/`resume`, Zurück-Navigation über `back()`/`keepStep`/`loadStep`.
- **Übersetzungen nur auf Antippen:** `revDe()` versteckt die Bedeutung neuer Wörter und Wendungen. `trBox()` + `fillTr()` übersetzen Beispielsätze bei Bedarf per Gemini und speichern sie im Cache.
- **Gesprächstrainer:** Szenarien `SCN`, Niveaus `LVL` (Leicht/Mittel/Schwer), gestufte Hilfe `askHint` (Stichworte → Satzanfang → Vorschlag, Übersetzungen jeweils aufklappbar), Auswertung `review` mit Teilnoten, Korrekturen und neuen Wörtern.
- **Gemini:** `gem()` → `gemOnce()`. Modell `CFG.model||'gemini-flash-latest'`. Bei 5xx oder Zeitüberschreitung einmal nach 1,5 s wiederholen, dann Ausweichmodell `gemini-flash-lite-latest`. Abbruch nach 30 s. Fehlertexte in `gemErr()` (mit Fehlernummer). Schlüsselprüfung beim Speichern über `testKey()`.
- **Stimmen:** `say()` nimmt Google Cloud TTS (`gSynth`, Chirp 3 HD bevorzugt), wenn ein Schlüssel da ist und `gOn()`, sonst die iPhone-Stimme (`sayIOS`). Wiedergabe per WebAudio. `acFresh()` legt den Audio-Kanal neu an, wenn iOS ihn nach dem Hintergrund stilllegt. Die Stimmenliste wird pro Schlüssel und Sprache nur einmal geladen (`GV.fail` verhindert eine Endlosschleife bei falschem Schlüssel).
- **Wörter-Seite:** Suche (`WF.q`, Filter ohne Neuaufbau über `applyWF()`, damit die Tastatur offen bleibt) und Sortierung Kategorien / A–Z (`WF.sort`).
- **Aussprache-Check:** über die Diktierfunktion der iOS-Tastatur in ein Textfeld, Vergleich per Levenshtein (`sim`).

## Testen

Es gibt keine Testdateien im Repo. Bisher wurde mit Playwright und Chrome headless getestet:
- alle Tabs, eine komplette Lektion, Gespräch mit Hilfe und Auswertung, Import, Profil, Schlüssel speichern und löschen
- in allen 4 Sprachen, bei 320 und 375 px Breite
- Gemini-Antworten simuliert: ok, 503, 401, Netzfehler
- Prüfung auf JS-Fehler und auf Text, der über Knöpfe hinausläuft

Es lohnt sich, das als Testskript ins Repo zu legen.

## Veröffentlichen

GitHub Pages baut automatisch aus `main` (dauert 1–2 Minuten). Prüfen mit `https://b3ppo.github.io/blueprintlingo/sw.js?x=<zufall>`: Dort muss der neue `CACHE`-Name stehen.

## Offene Punkte (Stand 23.12.2026)

1. **Gemini auf dem iPhone bestätigen:** Zuletzt kam Fehler 503 (überlastet). v18 hat Wiederholung und Ausweichmodell eingebaut. Noch nicht bestätigt, dass Gespräche und Satz-Übersetzungen mit seinem `AQ.`-Schlüssel laufen.
2. **Sprechen-Knopf:** Der Nutzer meldete „geht gar nicht“. Vermutlich durch die hängenden Gemini-Anfragen, noch nicht bestätigt.
3. **„Vorgelesenes im Gespräch mitschreiben“:** KI-Antworten erscheinen bereits als Text in der Sprechblase. Prüfen, ob er etwas anderes meint (z. B. Live-Untertitel), sobald Gespräche laufen.
4. **Logo:** Aktuell weiße Sprechblase (Kontur) mit grünem Nordpfeil, der in die Spitze greift (`icons/logo.svg`). Der Nutzer will das noch überarbeiten: Sprechblase = Grundriss/Raum, Bezug zu Architektur-Symbolen (Nordpfeil, Tür), angelehnt an Apple/WhatsApp, einfach. Viele verworfene Entwürfe gab es bereits (BL-Schriftzug, runde Blase, Türaufschlag, Zirkel, Höhenkote).
5. **Ideen für später:** Aussprachetraining mit echter Bewertung (z. B. Azure Pronunciation Assessment), monatlicher Niveau-Check.

## Bekannte Eigenheiten

- Eine Web-App auf dem Home-Bildschirm hat **eigenen Speicher**. Wird sie entfernt, sind Lernstand und Schlüssel weg. Vorher unter Profil › Sicherung exportieren.
- Name und Icon auf dem Home-Bildschirm übernimmt iOS nur beim Hinzufügen. Bei einem neuen Icon muss der Nutzer die App neu hinzufügen.
