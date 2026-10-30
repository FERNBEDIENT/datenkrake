# NAKO – Namenskonvention für den Datenkrake-Kiosk

Stand: 4. Okt. 2026 · gilt für `apps/web/src/app/kiosk/` und `apps/web/src/components/Kiosk*.tsx`

Dieses Dokument legt fest, wie Zahlen, Einheiten, Satzzeichen und Begriffe im Kiosk geschrieben werden. Die Zahlenregeln (Abschnitte 2 bis 5) sind in `apps/web/src/lib/fmt.ts` umgesetzt; was im Bestand noch abweicht, steht in Abschnitt 9.

Die Beispiele enthalten die echten Zeichen (geschützte Leerzeichen, Minus, Auslassungspunkte) und lassen sich so kopieren.

## 1. Geltungsbereich und Grundsatz

Die NAKO gilt für alles, was auf dem Kiosk sichtbar ist: Kacheln, Charts, Achsen, Tooltips, Tabellen, Spieltexte und Fließtext. Sie gilt nicht für Code-Kommentare, Logs und die Admin-Oberfläche außerhalb des Kiosks.

Grundsatz: **auf einen Blick lesbar, aber nie falsch.** Gerundet wird nur, was eine Größenordnung zeigt. Exakt bleibt, was gespielt, verglichen oder nachgezählt wird.

## 2. Zahlenformat

### 2.1 Große Zahlen

| Stellen | Bereich | Format | Rundung | Beispiel |
|---|---|---|---|---|
| 1–3 | bis 999 | `xxx` | exakt | 7, 42, 999 |
| 4 | ab 1.000 | `x.xxx` | auf Hundert | 1.234 → 1.200 |
| 5 | ab 10.000 | `xx.xxx` | auf Hundert | 12.345 → 12.300 |
| 6 | ab 100.000 | `xxx.xxx` | auf Tausend | 123.456 → 123.000 |
| 7 | ab 1 Mio. | `x,x Mio.` | auf 100.000 | 1.234.567 → 1,2 Mio. |
| 8–9 | ab 10 Mio. | `xx Mio.` | auf ganze Mio. | 12 Mio., 345 Mio. |
| 10 | ab 1 Mrd. | `x,x Mrd.` | auf 100 Mio. | 1,3 Mrd. |
| ab 11 | ab 10 Mrd. | `xx Mrd.` | auf ganze Mrd. | 12 Mrd. |

Dazu gelten diese Regeln:

- **Erst runden, dann die Klasse wählen.** Springt eine Zahl durch das Runden in die nächste Klasse, gilt das Format der neuen Klasse: 9.960 → 10.000, 99.960 → 100.000, 999.600 → 1 Mio. (nicht „1.000.000“), 9.960.000 → 10 Mio.
- **Ein „,0“ entfällt bei Mio. und Mrd.:** `1 Mio.`, `2 Mrd.`, nicht `1,0 Mio.`
- **Kaufmännisch runden** (ab der Hälfte aufwärts), und zwar auf dem Betrag. Negative Zahlen sind damit symmetrisch: −1.250 → −1.300.
- **Dezimaltrenner ist das Komma, Tausendertrenner der Punkt.** Der Punkt steht ab vier Stellen (`1.200`).
- **Kein „k“ und kein „Tsd.“** Tausender stehen als Zahl da (`12.300`), abgekürzt wird erst ab einer Million.
- Wird eine gerundete Zahl zu null, steht `0` ohne Vorzeichen.

### 2.2 Kleine Dezimalzahlen

Raten, Faktoren und Durchschnitte unter 10 bekommen genau eine Nachkommastelle (`2,4×`, `4,0`), ab 10 sind sie ganzzahlig (`12×`). Hier bleibt „,0“ stehen, damit Spalten bündig sind und die Genauigkeit erkennbar ist. Ab 1.000 gilt Abschnitt 2.1.

Zwei Fälle brauchen mehr Stellen:

- **Kennzahlen zwischen 0 und 1** (Gini, Korrelation, R², Exponenten) stehen mit zwei Nachkommastellen: `0,62`.
- **Sehr kleine Verhältnisse**, die sonst zu „0,0“ würden, stehen mit drei Nachkommastellen: `0,014` Abos pro Like.

## 3. Ausnahmen: immer exakt

Diese Werte werden nie gerundet oder abgekürzt, sondern mit allen Stellen und Tausenderpunkt gezeigt:

- Spielantworten und Auflösungen (PriceGuess, ViewDuel, StockGame und alle weiteren Spiele)
- Punkte, Guthaben und Ränge
- Stichprobengrößen (`n = 1.234`)
- Countdowns und Zähler, die live mitlaufen
- Tooltips: Sie zeigen den exakten Wert zur gerundeten Kachel oder Achse.
- Werte, die im selben Bild miteinander verglichen werden und gerundet gleich aussähen (Vorher/Nachher-Beschriftungen in einem Chart)

Ohne Tausenderpunkt stehen Jahreszahlen (`2026`), IDs und Versionsnummern.

## 4. Prozent, Vorzeichen, Verhältnisse

- **Prozent** mit schmalem geschütztem Leerzeichen (U+202F) vor dem Zeichen, nach DIN 5008: `12 %`.
- Prozentwerte unter 10 haben eine Nachkommastelle (`4,5 %`), ab 10 sind sie ganzzahlig (`38 %`).
- Ganzzahlig bleiben Werte, die schon ganzzahlig entstehen: Achsenmarken (`0 %`, `50 %`), Schwellen und Spielergebnisse (`80 % richtig geraten`). Ein gerundeter Nullwert steht als `0 %`.
- **Prozentpunkte** heißen `Pp.`: `+3 Pp.`
- **Minus** ist das echte Minuszeichen `−` (U+2212), nicht der Bindestrich.
- **Veränderungen** tragen immer ein Vorzeichen: `+12 %`, `−3 %`, bei null `±0 %`. Bestände tragen keins.
- **Malzeichen** ist `×` (U+00D7) ohne Leerzeichen hinter der Zahl: `3× gesehen`, `2,4×`. Zwischen zwei Größen steht es mit Leerzeichen: `Wochentag × Stunde`.

| Richtig | Falsch |
|---|---|
| `38 %` | `38%` |
| `−3 %` | `-3 %` |
| `2,4×` | `2.4x` |

## 5. Einheiten und Abkürzungen

- Zwischen Zahl und Einheit steht ein geschütztes Leerzeichen (U+00A0), damit die Zeile dort nicht umbricht: `12 Mio.`, `3 Std.`, `41 GB`.
- **Feste Abkürzungen:** Mio., Mrd., Std., Min., Sek., Pp. Alles andere wird ausgeschrieben, auch Tage, Wochen, Monate und Jahre (`3,5 Tage`, nicht `3,5 T`).
- **Dauer** eines Videos: `m:ss` oder `h:mm:ss` (`4:07`, `1:02:45`).
- **Datum** in Kacheln und Fließtext: `4. Okt. 2026` (Tag ohne führende Null). In Tabellen: `04.10.2026`.
- **Uhrzeit:** `14:05 Uhr`.
- **Relative Zeit** wird ausgeschrieben: „vor 3 Tagen“, „vor 2 Wochen“, nicht „vor 3T“.
- **Leerer oder unbekannter Wert:** Halbgeviertstrich `–` (U+2013), nicht der Bindestrich und nicht der Geviertstrich.
- **Singular und Plural** stimmen: `1 Aufruf`, `2 Aufrufe`, `1 Tag`, `2 Tage`.

## 6. Typografie

- **Anführungszeichen:** „…“ und für die zweite Ebene ‚…‘. Keine geraden Zeichen und keine »…«.
- **Gedankenstrich:** Halbgeviertstrich mit Leerzeichen davor und dahinter (`Text – Text`). Der Geviertstrich `—` wird im Kiosk nicht verwendet.
- **Bis-Strich:** Halbgeviertstrich ohne Leerzeichen (`2020–2026`, `10–12 Uhr`).
- **Bindestrich** `-` nur in zusammengesetzten Wörtern (`Top-Level-Kommentar`, `50-%-Marke`).
- **Auslassung:** `…` (U+2026) als ein Zeichen, nicht drei Punkte.
- **Apostroph:** `’` (U+2019).
- **Zahlen in Kacheln und Tabellen:** `font-variant-numeric: tabular-nums`, in Tabellenspalten rechtsbündig.

| Richtig | Falsch |
|---|---|
| `Lädt …` | `Lädt ...` |
| `Jeder Streifen ist ein Video – von links nach rechts` | `Jeder Streifen ist ein Video - von links nach rechts` |
| `„Titel alt“ → „Titel neu“` | `"Titel alt" → "Titel neu"` |

## 7. Begriffe

Für dieselbe Sache steht im Kiosk immer dasselbe Wort.

| Verwenden | Nicht verwenden |
|---|---|
| Aufrufe | Views, Klicks |
| Abonnenten, kurz Abos | Subs, Follower |
| Kommentare | Comments |
| Likes | Daumen, Gefällt-mir-Angaben |
| Kanal, Kanäle | Channel |
| Video, Videos | Clip, Beitrag |
| Shorts | Kurzvideos |
| Uploads | Veröffentlichungen |
| Datenkrake-Kiosk | Kiosk-App, Dashboard |

Zahlen vor einem Substantiv stehen immer als Ziffern (`3 Kanäle`, nicht „drei Kanäle“), weil der Kiosk aus der Entfernung gelesen wird.

## 8. Referenz-Algorithmus und Testfälle

Die Formatierer liegen in `apps/web/src/lib/fmt.ts`. Zahlen im Kiosk laufen immer über eine dieser Funktionen, nie über `toFixed` oder ein von Hand angehängtes Zeichen.

| Funktion | Zweck | Beispiel |
|---|---|---|
| `fmtNum` | exakter Wert (Abschnitt 3) | 1.234.567 |
| `fmtShort` | gerundeter Wert (Abschnitt 2.1) | 1,2 Mio. |
| `fmtRate` | Raten, Faktoren, Durchschnitte (Abschnitt 2.2) | 2,4 |
| `fmtDec` | feste Zahl an Nachkommastellen | 0,62 |
| `fmtPct` | Prozent, mit `signed` für Veränderungen und `digits` für feste Stellen | +12 % |
| `fmtAgo` | relative Zeit, ausgeschrieben | vor 3 Tagen |
| `NBSP`, `NNBSP` | geschütztes und schmales geschütztes Leerzeichen | |

Der Ablauf für die gerundeten Werte ist: Betrag runden, Klasse wählen, formatieren. So arbeitet `fmtShort`:

```ts
const STUFEN = [
  { bis: 1e3, schritt: 1 },        // 1–3 Stellen: exakt
  { bis: 1e5, schritt: 100 },      // 4–5 Stellen: auf Hundert
  { bis: 1e6, schritt: 1e3 },      // 6 Stellen: auf Tausend
  { bis: 1e7, schritt: 1e5 },      // 7 Stellen: x,x Mio.
  { bis: 1e9, schritt: 1e6 },      // 8–9 Stellen: xx Mio.
  { bis: 1e10, schritt: 1e8 },     // 10 Stellen: x,x Mrd.
  { bis: Infinity, schritt: 1e9 }, // ab 11 Stellen: xx Mrd.
];

// Rundet den Betrag. Erreicht das Ergebnis die Obergrenze der Klasse,
// läuft die Schleife in die nächste Klasse weiter.
function runde(a: number): number {
  for (const s of STUFEN) {
    if (a >= s.bis) continue;
    a = Math.round(a / s.schritt) * s.schritt;
    if (a < s.bis) return a;
  }
  return a;
}

const ganz = (v: number) => v.toLocaleString("de-DE", { maximumFractionDigits: 0 });
const dez = (v: number) => v.toLocaleString("de-DE", { maximumFractionDigits: 1 });

function fmtKurz(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return "–";
  const r = runde(Math.abs(n));
  const vz = n < 0 && r > 0 ? "−" : "";
  if (r < 1e6) return vz + ganz(r);
  if (r < 1e7) return vz + dez(r / 1e6) + "\u00a0Mio.";
  if (r < 1e9) return vz + ganz(r / 1e6) + "\u00a0Mio.";
  if (r < 1e10) return vz + dez(r / 1e9) + "\u00a0Mrd.";
  return vz + ganz(r / 1e9) + "\u00a0Mrd.";
}
```

| Eingabe | Ausgabe | Grund |
|---|---|---|
| 0 | 0 | exakt |
| 999 | 999 | exakt |
| 1.049 | 1.000 | auf Hundert, abgerundet |
| 1.050 | 1.100 | auf Hundert, Hälfte rundet auf |
| 9.949 | 9.900 | auf Hundert |
| 9.960 | 10.000 | Sprung in die 5-stellige Klasse |
| 12.345 | 12.300 | auf Hundert |
| 99.960 | 100.000 | Sprung in die 6-stellige Klasse |
| 123.456 | 123.000 | auf Tausend |
| 999.499 | 999.000 | auf Tausend |
| 999.500 | 1 Mio. | Sprung in die Millionen, „,0“ entfällt |
| 999.600 | 1 Mio. | wie oben |
| 1.049.999 | 1 Mio. | auf 100.000, abgerundet |
| 1.050.000 | 1,1 Mio. | Hälfte rundet auf |
| 1.234.567 | 1,2 Mio. | auf 100.000 |
| 9.949.999 | 9,9 Mio. | auf 100.000 |
| 9.960.000 | 10 Mio. | Sprung in die 8-stellige Klasse |
| 12.500.000 | 13 Mio. | auf ganze Mio., Hälfte rundet auf |
| 345.678.901 | 346 Mio. | auf ganze Mio. |
| 999.500.000 | 1 Mrd. | Sprung in die Milliarden |
| 1.250.000.000 | 1,3 Mrd. | auf 100 Mio. |
| 12.345.678.901 | 12 Mrd. | auf ganze Mrd. |
| −1.234 | −1.200 | Betrag runden, echtes Minus |
| −999.600 | −1 Mio. | symmetrisch zum positiven Fall |
| −0,4 | 0 | null ohne Vorzeichen |
| kein Wert | – | Halbgeviertstrich |

## 9. Stand der Umsetzung

Umgesetzt am 4. Okt. 2026 sind die Regeln für Zahlen, Prozent, Vorzeichen und Einheiten:

- `fmtShort` rundet nach Abschnitt 2.1, „Tsd.“ gibt es nicht mehr. Die eigenen Kompaktformate in `StockGame.tsx` und `VideoChanges.tsx` sind entfernt. Der Vorher/Nachher-Vergleich in `VideoChanges.tsx` zeigt exakte Werte.
- Alle Prozentwerte laufen über `fmtPct`.
- Negative Zahlen tragen das echte Minus, auch aus `fmtNum` und `fmtDec`.
- Raten und Faktoren laufen über `fmtRate`, Kennzahlen über `fmtDec`. `toFixed` kommt im sichtbaren Text nicht mehr vor.
- Einheiten: „T“, „h“, „s“, „min“, „/Wo“ und „Pkt.“ sind durch `Tage`, `Std.`, `Sek.`, `Min.`, `/Woche` und `Punkte` ersetzt. Vor abgekürzten Einheiten steht ein geschütztes Leerzeichen.
- Relative Zeit im Kiosk läuft über `fmtAgo`, das Datum in Kacheln steht ohne führende Null.
- Leerwerte sind einheitlich `–`.
- Zähler, die vierstellig werden können, laufen über `fmtNum`.

Die Umstellung schließt die geteilten Komponenten ein, die der Kiosk einbindet (`ChannelContent`, `ReplayCurveCard`, `SponsorReplayCard`, `ViewTimeline`, `ThumbnailStats`).

`lib/fmt.ts` wird auch außerhalb des Kiosks benutzt. Die Admin-Oberfläche zeigt damit dieselben gerundeten Werte, das echte Minus und den Halbgeviertstrich als Leerwert.

Geprüft wird am gerenderten Kiosk: Der sichtbare Text jeder Seite darf kein `%` direkt an einer Ziffer, kein „Tsd.“, keinen Dezimalpunkt und keine Kurzeinheit („T“, „h“, „s“, „min“) enthalten. Treffer in Videotiteln und Kommentaren zählen nicht, das sind fremde Texte.

Am 30. Okt. 2026 dazugekommen:

- Der Geviertstrich `—` ist aus dem sichtbaren Kiosk-Text verschwunden (rund 200 Stellen). Er wurde nicht gegen den Halbgeviertstrich getauscht, sondern die Sätze sind umgebaut: Komma, Doppelpunkt, Punkt oder Klammer, je nach Sinn. In Code-Kommentaren steht er weiter.
- Datum und Uhrzeit für Besucher laufen über `fmtDateTime` („14. Dez. 2022, 17:00 Uhr“, Berliner Zeit, `{ time: false }` für das Datum allein). `fmtTs` bleibt die rohe UTC-Form für die Admin-Seiten. Test: `apps/web/src/lib/kioskFormat.test.ts`.
- „Komm.“ ist ausgeschrieben.
- Statistikbegriffe (Gini, Shannon-Entropie, Spearman, Perzentil) stehen nicht mehr im Kiosk-Text außer auf der Rezept-Seite, die ihre Belege bewusst zeigt. Anteile liest `lib/lorenz.ts` aus der Lorenzkurve („1 % der Kommentare hat 40 % aller Likes“).

Noch offen sind Typografie und Begriffe:

- Zwischen Zahl und ausgeschriebenem Substantiv („3 Tage“, „12 Aufrufe“) steht im Fließtext noch ein normales Leerzeichen.
- `fmtRelative` schreibt weiter „vor 3T“ und bleibt für die dichten Tabellen der Admin-Oberfläche bestehen. `formatAge` liegt in `StockGame.tsx`, `ViewDuel.tsx` und `StatusQuiz.tsx` dreifach vor.
- Die nachgestellten Protokollzeilen in `KioskSettingsSections.tsx` sind als Logtext unverändert.
- Gerade Anführungszeichen im sichtbaren Text und die Abdeckung von `tabular-nums` sind nicht geprüft.
