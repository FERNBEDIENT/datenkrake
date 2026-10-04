# NAKO – Namenskonvention für den Datenkrake-Kiosk

Stand: 4. Okt. 2026 · gilt für `apps/web/src/app/kiosk/` und `apps/web/src/components/Kiosk*.tsx`

Dieses Dokument legt fest, wie Zahlen, Einheiten, Satzzeichen und Begriffe im Kiosk geschrieben werden. Es ist ein reines Regelwerk: Der Bestand wird damit nicht geändert, die bekannten Abweichungen stehen in Abschnitt 9.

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

Der Ablauf ist: Betrag runden, Klasse wählen, formatieren. Der Code ist eine Vorlage für eine spätere Umsetzung in `apps/web/src/lib/fmt.ts` und ersetzt dort `fmtShort`.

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
  if (r < 1e7) return vz + dez(r / 1e6) + " Mio.";
  if (r < 1e9) return vz + ganz(r / 1e6) + " Mio.";
  if (r < 1e10) return vz + dez(r / 1e9) + " Mrd.";
  return vz + ganz(r / 1e9) + " Mrd.";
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

## 9. Bekannte Abweichungen im Bestand

Gezählt am 4. Okt. 2026 auf Commit `e017d28` in `apps/web/src/app/kiosk/` und `apps/web/src/components/Kiosk*.tsx`. Die Zahlen sind Zeilentreffer aus `grep` und als Größenordnung zu lesen. Die Stellen bleiben vorerst unverändert und sind die Aufgabenliste für eine spätere Migration.

**Zahlenformat**

- `fmtShort` in `lib/fmt.ts:10` schreibt „1,2 Tsd.“, „12 Tsd.“ und „1,0 Mio.“ und rundet nicht vor der Klassenwahl. Der Kiosk nutzt die Funktion an rund 115 Stellen.
- `shortViews` in `StockGame.tsx:60` schreibt immer eine Nachkommastelle („12,3 Tsd.“, „12,0 Mio.“).
- `fmtViews` in `VideoChanges.tsx:41` schreibt zwei Nachkommastellen („37,42 Tsd.“), damit sich Start- und Endwert im Chart unterscheiden. Nach Abschnitt 3 gehört dort der exakte Wert hin.
- Ein „k“ als Tausender-Suffix kommt im sichtbaren Text nicht vor, nur in Bezeichnern (`likesPer1k`) und Kommentaren.
- Drei eigene `Intl.NumberFormat`-Instanzen für exakte Zahlen (`StockGame.tsx:51`, `ViewDuel.tsx:22`, `CommentQuiz.tsx:21`) statt `fmtNum`.

**Prozent, Minus, Leerzeichen**

- Prozent ohne Leerzeichen auf rund 67 Zeilen (meist `toFixed(0)}%`), mit normalem Leerzeichen auf 15 Zeilen, mit U+202F nirgends.
- `fmtShort` setzt den Bindestrich als Minus (`lib/fmt.ts:14`), `fmtNum` und `fmtDec` übernehmen ihn aus `toLocaleString`. Das echte Minus steht bisher auf 17 Zeilen, teils von Hand ersetzt (`c/[id]/page.tsx:340`).
- Geschützte Leerzeichen zwischen Zahl und Einheit fehlen durchgehend; es gibt drei `&nbsp;`.

**Einheiten und Zeit**

- `fmtRelative` in `lib/fmt.ts:42` schreibt „vor 3T“, „vor 5m“ und „vor 2Mo“ (fünf Aufrufstellen im Kiosk). `formatAge` in `StockGame.tsx`, `ViewDuel.tsx` und `StatusQuiz.tsx` schreibt bereits aus, liegt aber dreifach vor.
- „T“ für Tage in `ChannelRhythm.tsx:187`, `page.tsx:763` und `rezept/page.tsx:266`, `:836`, `:971`.
- Datum mit führender Null („04. Okt. 2026“) in `c/[id]/page.tsx:181`, `ChannelBarcode.tsx:41`, `ChannelRhythm.tsx:160` und `:225`, `v/[id]/page.tsx:350`. `VideoChanges.tsx:19` ist bereits richtig.
- `fmtHl` in `HalfLifePanel.tsx:23` zeigt auch ab 10 eine Nachkommastelle („12,5 Std.“).

**Typografie**

- Der Geviertstrich `—` steht als Gedankenstrich auf rund 240 Zeilen mit sichtbarem Text (allein 60 in `rezept/page.tsx`), der Halbgeviertstrich mit Leerzeichen auf 12.
- Leerwert: `"—"` auf 33 Zeilen, `"–"` auf 10; alle Formatierer in `lib/fmt.ts` geben `"-"` zurück.
- Drei Punkte kommen im sichtbaren Text nicht vor: Von 121 Treffern für `...` sind 119 Spread-Operatoren und 2 Kommentare. Das Zeichen `…` steht bereits auf 21 Zeilen.
- Ein Bindestrich als Gedankenstrich wurde im sichtbaren Text nicht gefunden.
- `tabular-nums` ist in den Kiosk-Stylesheets schon verbreitet (83 Treffer). Ob alle Kacheln und Tabellen abgedeckt sind, ist nicht geprüft.

**Begriffe**

- „Views“ steht einmal im sichtbaren Text: `page.tsx:265` („auf 1.000 Views“).
