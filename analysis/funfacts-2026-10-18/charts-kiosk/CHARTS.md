# Datenkrake, Diagramme für den Kiosk

Jedes Diagramm ohne die acht im Kiosk ausgeblendeten Kanäle, Zahlen neu berechnet (Stand 2026-10-18 22:08 UTC). Zwei Varianten je Bild: `mit-hinweisen/` (mit Anmerkungen) und `ohne-hinweise/`; die Daten liegen als CSV daneben, das Skript in `scripts/`. Titel, Beschreibung und Quelle stehen in den PNG-Metadaten, nicht im Bild.

## Wachstum und Dynamik

### A001

Ein Video von Alex Kly über dynamische Stromtarife stand am 24. August bei 2.254 Aufrufen, einen Monat später bei 724.629, und in dieser Zeit kamen genau fünf Likes dazu.

![A001](A-growth/mit-hinweisen/aufrufe-ohne-likes.png)

Zahl (alle 47 Kanäle): 2.254 → 724.629 views, 92 → 97 likes · Zahl (Kiosk, 39 Kanäle): 2.254 → 724.629 views, 92 → 97 likes · gilt noch: yes, unchanged · Two stacked panels instead of a dual axis; 24 Aug marked, series shown on both sides. Last poll 24 Sept (cool tier).

### A002

Spiel und Zeug ist der größte Kanal, aber seit Juni ging ein Drittel aller neuen Abonnenten an simon42 und nur 7 % an Spiel und Zeug.

![A002](A-growth/mit-hinweisen/wer-die-abonnenten-bekommt.png)

Zahl (alle 47 Kanäle): 38,4 % of 372.548 new subscribers to one channel · Zahl (Kiosk, 39 Kanäle): simon42 61.000 of 182.749 net new subscribers = 33 %; Spiel und Zeug 12.000 = 7 % · gilt noch: no: the overtake is by a hidden channel; Spiel und Zeug is the biggest visible channel on every day. Drawn instead: who gets the new subscribers · SmartHomeFox 52.800 (29 %) second.

### A018

Die stärkste Stunde eines neuen Videos ist meistens nicht die erste nach dem Upload, sondern ungefähr die achte.

![A018](A-growth/mit-hinweisen/staerkste-stunde.png)

Zahl (alle 47 Kanäle): median best hour 8 (pre) / 9 (post); first hour best 21 % pre, 1 of 74 post · Zahl (Kiosk, 39 Kanäle): median 8. hour (pre, n 90) / 7. hour (post, n 39); first hour best 16 of 90 pre, 1 of 39 post · gilt noch: yes · Premieres kept (Streams-tab entries under one hour), long streams dropped; both sides of 24 Aug drawn.

### A019

Bei jedem Kanal, der beides macht, sind Shorts schneller durch als lange Videos: Im Mittel brauchen die langen Videos 2,5-mal so lange, bis die Hälfte ihrer Aufrufe aus dem ersten Monat da ist.

![A019](A-growth/mit-hinweisen/shorts-schneller-durch.png)

Zahl (alle 47 Kanäle): 9 of 9 channels, median ratio 2,6 · Zahl (Kiosk, 39 Kanäle): 5 of 5 channels, median ratio 2,5 (1,7 to 3,9) · gilt noch: yes, fewer channels · Pre 24 Aug 4 of 4 (ratio 2,8); post only one channel qualifies, so "jeder" rests mostly on the pre side.

### A020

SmartHomeFox ist seit Juni von Platz fünf auf Platz drei gestiegen und hat dabei SmarthomeAssistent und haus:automation überholt.

![A020](A-growth/mit-hinweisen/smarthomefox-platz-drei.png)

Zahl (alle 47 Kanäle): simon42 208.000 → 269.000, fifth → third · Zahl (Kiosk, 39 Kanäle): SmartHomeFox fifth → third, passed SmarthomeAssistent on 22 Jul and haus:automation on 14 Oct · gilt noch: no: both overtakes are of hidden channels; simon42 was second among the visible channels all along. Drawn instead: SmartHomeFox from fifth to third · simon42 still grew 208.000 → 269.000 (+29 %).

### A064

Bei Marc testet... ist die Hälfte der Aufrufe aus dem ersten Monat nach 17 Stunden da, bei SmarthomeAssistent dauert das gut vier Tage.

![A064](A-growth/mit-hinweisen/halbwertszeit-kanaele.png)

Zahl (alle 47 Kanäle): Marc testet... 16,8 h vs 124 h (slowest) · Zahl (Kiosk, 39 Kanäle): Marc testet... 16,8 h (n 18) vs SmarthomeAssistent 97 h (n 30), slowest of 17 channels · gilt noch: yes, other slowest channel · Sides pooled (half-life is a ratio within a video); SmarthomeAssistent slowest pre (115 h) and among the slowest post (65 h); per-side medians in the CSV.

### A065

Ein neues Video von Spiel und Zeug hat im Mittel nach 19 Minuten die ersten 1.000 Aufrufe, bei T-Flow Smart Home dauert das 16 Stunden.

![A065](A-growth/mit-hinweisen/erste-tausend-aufrufe.png)

Zahl (alle 47 Kanäle): 19,1 min vs about 25 h · Zahl (Kiosk, 39 Kanäle): Spiel und Zeug 19,1 min (n 13) vs T-Flow Smart Home 16:01 h (n 15); fastest video 12,7 min (4JKOQbgOlig) · gilt noch: yes, other slowest channel · Spiel und Zeug 19,1 min pre, 19,6 min post.

### A066

simon42 hat seit Juni mit 46 Uploads 61.000 Abonnenten dazugewonnen, SmarthomeAssistent mit 137 Uploads nur 3.000.

![A066](A-growth/mit-hinweisen/abonnenten-pro-upload.png)

Zahl (alle 47 Kanäle): simon42 1.326 vs 4 per upload · Zahl (Kiosk, 39 Kanäle): simon42 1.326 per upload (61.000 with 46 uploads) vs SmarthomeAssistent 22 (3.000 with 137 uploads) · gilt noch: yes, other comparison channel · Contrast is the visible channel with the most uploads; lowest positive value is Smart Dome (6), but that rests on one rounding step.

### A067

SmartHomeFox hatte im Juni 86.200 Abonnenten, hat am 11. Juli die 100.000 geknackt und steht jetzt bei 139.000.

![A067](A-growth/mit-hinweisen/relativer-zuwachs.png)

Zahl (alle 47 Kanäle): 85.600 → 139.000, +62 %, 100.000 on 11 Jul · Zahl (Kiosk, 39 Kanäle): 86.200 → 139.000, +61 %, 100.000 first read 11 Jul 11:54 UTC · gilt noch: yes · Biggest relative gain of the 26 visible channels with at least 10.000 subscribers on 20 Jun.

### A068

Sieben Videos haben Wochen nach dem Upload plötzlich zusammen fast 800.000 Aufrufe bekommen, aber nur 42 Likes, und fünf davon handeln von Stromspeichern oder Stromtarifen.

![A068](A-growth/mit-hinweisen/stille-spaetzuender.png)

Zahl (alle 47 Kanäle): 9 videos, 846.604 views, 53 likes, 6 of 9 on batteries or tariffs · Zahl (Kiosk, 39 Kanäle): 7 videos, 794.948 views, 42 likes, 5 of 7 on batteries or tariffs; the other 5 late surges got 1.902 likes on 191.136 views · gilt noch: yes, smaller · Four silent surges before 24 Aug, three after; window start dates are on the axis.

### A131

Steuer dein Leben hat seit Juni 75 Videos hochgeladen und trotzdem 500 Abonnenten verloren.

![A131](A-growth/mit-hinweisen/steuer-dein-leben-schrumpft.png)

Zahl (alle 47 Kanäle): 39.000 → 38.500 with 75 uploads · Zahl (Kiosk, 39 Kanäle): 39.000 → 38.500 with 75 uploads (62 Shorts), only shrinking channel with ≥ 10 uploads · gilt noch: yes, unchanged · Bars limited to channels with at least 1.000 subscribers on 20 Jun.

## Titel und A/B-Tests

### B005

Die häufigste Titellänge bei langen Videos ist genau 100 Zeichen, also das Maximum, das YouTube zulässt, wenn auch nur knapp vor 67 Zeichen.

![B005](B-titles/mit-hinweisen/hundert-zeichen-wand.png)

Zahl (alle 47 Kanäle): 340 long-form titles at 100 characters, 298 at 99; 32 of 47 channels · Zahl (Kiosk, 39 Kanäle): 229 at 100, 227 at 67 (next best); 26 of 39 channels · gilt noch: yes, narrowly · 79 of the 229 are smartrev; without smartrev 100 drops to 150 and 67 leads. Titles with "@" left out

### B006

2017 stand vor allem bei SmarthomeAssistent ständig Alexa im Titel, dieses Jahr nur noch in fünf Titeln, und KI steht inzwischen in 60 Titeln von 25 Kanälen.

![B006](B-titles/mit-hinweisen/ki-statt-alexa.png)

Zahl (alle 47 Kanäle): Alexa 2017: 38 titles (10,1 %); 2026: 7 titles, 7 channels; KI 2026: 158 titles (7,9 %), 31 channels · Zahl (Kiosk, 39 Kanäle): Alexa 2017: 38 titles (12,2 %, channel-balanced 10,7 %); 2026: 5 titles, 5 channels; KI 2026: 60 titles (4,4 %, balanced 3,9 %), 25 channels · gilt noch: yes, KI side smaller · 29 of the 38 Alexa titles in 2017 are SmarthomeAssistent; balanced lines cross in 2024 (pooled 2023)

### B021

In 115 Titel-Duellen, in denen nur eine Version ein Fragezeichen hatte, hat das Publikum 57-mal die Frage gewählt und 58-mal die ohne, das ist reiner Zufall.

![B021](B-titles/mit-hinweisen/kein-titelrezept.png)

Zahl (alle 47 Kanäle): question mark 76:74, digit 45:49, exclamation 61:53 (279 tests, 529 pairs, 33 channels) · Zahl (Kiosk, 39 Kanäle): question mark 57:58, digit 40:48, exclamation 52:39 (224 tests, 426 pairs, 27 channels) · gilt noch: yes · 52:39 for exclamation marks is not significant either (p about 0,2)

### B022

Mehr als jedes dritte neue lange Video läuft mit mehreren Titeln gleichzeitig, bei CTech&Media waren es seit Juni 15 von 16.

![B022](B-titles/mit-hinweisen/titeltests-je-kanal.png)

Zahl (alle 47 Kanäle): 247 of 819 (30,2 %); 12 of 44 channels never · Zahl (Kiosk, 39 Kanäle): 196 of 538 (36,4 %); 11 of 38 channels never; CTech&Media 15 of 16 · gilt noch: yes, stronger · long-form published 1.6. to 2.10.2026; chart shows channels with at least 5 uploads

### B023

Ein Videotitel war 2015 im Schnitt 47 Zeichen lang, heute sind es 67, aber seit 2021 wachsen die Titel nicht mehr.

![B023](B-titles/mit-hinweisen/titelwachstum-gestoppt.png)

Zahl (alle 47 Kanäle): 37,3 characters (2010) to 69,2 (2026) · Zahl (Kiosk, 39 Kanäle): balanced 47 (2015) to 66 (2021) to 67 (2026); within channel +9,3 to 2021, then −2,9 · gilt noch: partly: plateau yes, "almost doubled" no · before 2015 the kiosk corpus has one or two channels, so the line starts in 2015

### B069

2015 hatte kaum ein Titel ein Ausrufezeichen, 2025 schon zwei von fünf, und das liegt nicht nur an neuen Kanälen, sondern die alten schreiben selbst so.

![B069](B-titles/mit-hinweisen/ausrufezeichen.png)

Zahl (alle 47 Kanäle): 0,7 % (2010) to 32,4 % (2025); within channel +26,6 pp · Zahl (Kiosk, 39 Kanäle): balanced 2,7 % (2015) to 40,3 % (2025), 33,2 % (2026); within channel +19,4 pp, 6 of 8 old channels rose · gilt noch: yes · question marks 2,7 % to 24,3 % (2026)

### B072

Der typische YouTube-Titel „Ich habe X getestet“ kommt in fast 13.800 Videos nur sechsmal vor, hier heißt es fast immer nüchtern „im Test“.

![B072](B-titles/mit-hinweisen/ich-habe-getestet.png)

Zahl (alle 47 Kanäle): 6 vs 1.112 "im Test" (35 channels) · Zahl (Kiosk, 39 Kanäle): 6 vs 888 "im Test" (28 channels) · gilt noch: yes · all six are on kiosk channels

## Thumbnails

### C008

Bis März 2020 war bei SmartHome yourself nur auf jedem neunten Thumbnail ein Gesicht zu sehen, danach auf fast neun von zehn.

![C008](C-thumbnails/mit-hinweisen/gesicht-ab-maerz-2020.png)

Zahl (alle 47 Kanäle): 14,9 % → 91,5 % (headline channel is hidden) · Zahl (Kiosk, 39 Kanäle): SmartHome yourself: 11 % (7 of 64) → 89 % (221 of 249), split 8. März 2020 · gilt noch: yes, with a visible channel · The face-switch scan rerun on visible channels puts SmartHome yourself first (jump 0,12 → 1,00 over 60 uploads). The line also shows the share falling back to about 50 % in 2025–2026. The detector does not know whose face it is.

### C026

Wenn zwei Kanäle fast dasselbe Thumbnail haben, steckt in mehr als neun von zehn Fällen ein gemeinsamer Podcast oder der Community-Showcase dahinter.

![C026](C-thumbnails/mit-hinweisen/gleiches-thumbnail-gemeinsame-show.png)

Zahl (alle 47 Kanäle): 137 of 141 pairs (verifier: 149 pairs) · Zahl (Kiosk, 39 Kanäle): 137 of 139 pairs: Smart Home Squad 60, Smart Home Podcast 2018 30, Community-Showcase 24, TechTumult 23, other 2 · gilt noch: yes · Formats assigned by title (showcase) and channel pair; the two leftovers checked by hand. The verifier's 149 used a looser filter, so the sentence keeps "mehr als neun von zehn".

### C027

CTech&Media lässt bei 19 von 20 neuen Videos mehrere Thumbnails gegeneinander antreten, SmarthomeAssistent hat das bei 60 neuen Videos kein einziges Mal gemacht.

![C027](C-thumbnails/mit-hinweisen/thumbnail-tests-je-kanal.png)

Zahl (alle 47 Kanäle): 19 of 20 vs 0 of 73 (comparison channel hidden) · Zahl (Kiosk, 39 Kanäle): CTech&Media 19 of 20 vs SmarthomeAssistent 0 of 60; 27 channels with ≥ 8 long uploads since 25 May · gilt noch: yes

### C028

Fast zwei Drittel der angeblich doppelten Thumbnails sind Shorts, weil die Bildsuche dort oft nur einen hellen Streifen zwischen zwei schwarzen Balken sieht, und deshalb sehen 49 Shorts von 15 Kanälen für sie gleich aus.

![C028](C-thumbnails/mit-hinweisen/doppelte-thumbnails-sind-shorts.png)

Zahl (alle 47 Kanäle): 72 % Shorts among 2.037 duplicates vs 39 %; hash 1818181818181818: 70 videos, 18 channels · Zahl (Kiosk, 39 Kanäle): 63 % (608 of 967) vs 33 % (4.075 of 12.491); hash 1818181818181818: 49 Shorts, 15 channels · gilt noch: yes, a bit weaker · Duplicates counted among visible videos only.

### C029

Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Aber Einfach auf 5 %, und über alle Thumbnails gerechnet auf knapp sechs von zehn.

![C029](C-thumbnails/mit-hinweisen/gesicht-je-kanal.png)

Zahl (alle 47 Kanäle): T-Flow 97,9 %, Aber Einfach 5,0 %; all thumbnails 53 % · Zahl (Kiosk, 39 Kanäle): T-Flow 97,9 % (185 of 189), Aber Einfach 5,0 % (8 of 161); all thumbnails 59 % · gilt noch: yes · Bars are long-form, the reference line is all thumbnails incl. Shorts, labelled so.

### C030

Smartzeug hatte 2022 im Schnitt 21 Wörter auf dem Thumbnail, 2026 sind es noch 4.

![C030](C-thumbnails/mit-hinweisen/smartzeug-weniger-text.png)

Zahl (alle 47 Kanäle): 20,7 → 4,1 words (2022 → 2026) · Zahl (Kiosk, 39 Kanäle): same (no hidden channel involved) · gilt noch: yes · 2026 has a few 1280 px thumbnails; at 360 px only it is 20,6 → 4,2.

### C031

Der Kanal mit den dunkelsten Thumbnails ist Tech_Sweety, der mit den hellsten verdrahtet, und dazwischen liegt der Faktor zweieinhalb.

![C031](C-thumbnails/mit-hinweisen/thumbnail-farben.png)

Zahl (alle 47 Kanäle): brightness 0,25 vs 0,62 (factor 2,5) · Zahl (Kiosk, 39 Kanäle): same: Tech_Sweety 0,25, verdrahtet 0,62 (factor 2,5); 34 channels · gilt noch: yes · Redrawn as a swatch grid (mean colour per channel, dark to bright), not the old channel × year strip. The warmest-channel clause named a hidden channel and is dropped; the Smart-Live drift is not drawn.

### C075

Aber Einfach schreibt im Schnitt 18 Wörter aufs Thumbnail, SmarthomeAssistent kommt mit einem aus und lässt zwei von drei Thumbnails ganz ohne Text.

![C075](C-thumbnails/mit-hinweisen/woerter-je-kanal.png)

Zahl (alle 47 Kanäle): 19,0 words (top channel hidden) vs SmarthomeAssistent 1,1 words, 65 % without text · Zahl (Kiosk, 39 Kanäle): Aber Einfach 18,2 words, 1,2 % without text vs SmarthomeAssistent 1,1 words, 65 % without text · gilt noch: yes, with a new top channel

### C132

Auf Shorts-Thumbnails steht kaum Text: 60 % haben gar keinen, bei langen Videos sind es 30 %.

![C132](C-thumbnails/mit-hinweisen/shorts-ohne-text.png)

Zahl (alle 47 Kanäle): no text 55 % vs 28 %; text area 2,3 % vs 16,1 % · Zahl (Kiosk, 39 Kanäle): no text 60 % vs 30 %; text area 2,2 % vs 16 % · gilt noch: yes · Face clause dropped (verifier: pooled face shares are channel mix).

### C133

Auf etwa jedem fünfzehnten Thumbnail nimmt eine einzige Farbe mehr als die Hälfte der Fläche ein, bei Meine smarte Welt sogar auf mehr als jedem zweiten.

![C133](C-thumbnails/mit-hinweisen/eine-farbe-dominiert.png)

Zahl (alle 47 Kanäle): 9,2 % (1.870 of 20.297); Meine smarte Welt 55 % · Zahl (Kiosk, 39 Kanäle): 6,7 % (834 of 12.491), long-form 4,9 %; Meine smarte Welt 55 % (40 of 73) · gilt noch: yes, smaller · The old record image belongs to a hidden channel; the visible record is a Meine smarte Welt thumbnail at 89 %.

## Sprache

### D009

Sieben von zehn „letztendlich“ in 17 Mio. Wörtern sagt ein einziger Mann, nämlich Jan Pörtner, und das „letztlich“ gehört mit 78 % fast genauso exklusiv Olli von smarterkram.

![D009](D-language/mit-hinweisen/ein-wort-ein-besitzer.png)

Zahl (alle 47 Kanäle): letztendlich: Jan Pörtner 1.223 of 1.854 (66 %) with 2,2 % of words; letztlich: smarterkram 366 of 526 (70 %); offenbar: Spiel und Zeug 507 of 711 (71 %) · Zahl (Kiosk, 39 Kanäle): letztendlich 1.223 of 1.753 (70 %) with 3,0 % of words; letztlich 366 of 469 (78 %) with 2,1 %; offenbar 507 of 525 (97 %) with 6,0 % · gilt noch: yes, stronger · schlussendlich (Tristans Smartes Heim, 53 %) left out of the chart

### D010

Alles Automatisch sagt fast nur „du“, technik inside spricht fast immer „euch“ an, und gesiezt wird praktisch nie: 803 Mal „Ihnen“ gegen 36.500 Mal „euch“.

![D010](D-language/mit-hinweisen/du-oder-ihr.png)

Zahl (alle 47 Kanäle): most-ihr channel 0,7 % du; Alles Automatisch 98,5 % du; "Ihnen" 1.034 vs "euch" 54.584 · Zahl (Kiosk, 39 Kanäle): most-ihr channel now technik inside 4,7 % du (57 du- vs 1.161 ihr-forms); Alles Automatisch 98,5 % du (21.539 vs 317); "Ihnen" 803 vs "euch" 36.538 · gilt noch: yes, redrawn without the plural extreme · 38 channels with at least 20.000 words; technik inside has only 211.000 words, Tech_Sweety (5,1 %) is close behind

### D033

Bei Techpool kommen in einer Minute 213 Wörter, bei Meine smarte Welt nur 98, also redet Techpool mehr als doppelt so schnell.

![D033](D-language/mit-hinweisen/doppelt-so-schnell.png)

Zahl (alle 47 Kanäle): Techpool 213 vs Meine smarte Welt 98 wpm · Zahl (Kiosk, 39 Kanäle): Techpool 213 vs Meine smarte Welt 98 wpm (spoken minutes 213 vs 97); next fastest Jan Pörtner 208 · gilt noch: yes, unchanged · 37 channels with at least 20 long videos

### D034

Acht Jahre lang begann fast jedes Video von haus:automation mit „Hallo und herzlich willkommen“, und seit 2025 kommt das nur noch in zwei von 44 Videos vor.

![D034](D-language/mit-hinweisen/hallo-und-herzlich-willkommen-weg.png)

Zahl (alle 47 Kanäle): 359 of 419 (86 %) 2017–2024 vs 2 of 44 since 2025 · Zahl (Kiosk, 39 Kanäle): same: 359 of 419 vs 2 of 44 (2026: 0 of 22) · gilt noch: yes, unchanged · chart per year 2017–2026

### D076

20 von 21 Kanälen reden heute schneller als am Anfang, im Mittel um 15 %, und Spiel und Zeug ist von 122 auf 170 Wörter pro Minute gekommen.

![D076](D-language/mit-hinweisen/alle-reden-schneller.png)

Zahl (alle 47 Kanäle): 25 of 27 faster, median +15,0 %; example +46,5 % (hidden channel) · Zahl (Kiosk, 39 Kanäle): 20 of 21 faster, one flat (Smart Home Nerd ±0), median +15,0 %; Spiel und Zeug 122 → 170 (+39 %), Techpool 177 → 217 (+23 %) · gilt noch: yes, a bit clearer (stays WEAKENED: ASR change over the years not ruled out) · example channel replaced; auto captions only

### D077

Bei verdrahtet ist jedes 95. Wort ein „halt“, und bei smartrev ist jedes 82. Wort ein „natürlich“.

![D077](D-language/mit-hinweisen/halt-und-natuerlich.png)

Zahl (alle 47 Kanäle): verdrahtet "halt" 10,5 per 1.000 vs rest 2,0; smartrev "natürlich" 12,2 vs 3,7 · Zahl (Kiosk, 39 Kanäle): verdrahtet "halt" 10,5 vs rest 1,8 (every 95th word); smartrev "natürlich" 12,2 vs 3,5 (every 82nd word) · gilt noch: yes · two panels, top 12 channels each, dotted line = all other channels

### D078

Die Smart-Home-Szene verabschiedet sich am liebsten auf Italienisch: „Ciao“ fällt am Ende von 2.200 Videos, „Tschüss“ nur in 509.

![D078](D-language/mit-hinweisen/ciao-statt-tschuess.png)

Zahl (alle 47 Kanäle): last word "Ciao" 1.892 (22 %) vs "Tschüss" 522 (6 %); anywhere in the closer 1,5x · Zahl (Kiosk, 39 Kanäle): last word "Ciao" 1.785 of 5.378 (33 %) vs "Tschüss" 351 (6,5 %); anywhere in the closer 2.162 vs 509 (4,2x), "Ciao" in 31 channels · gilt noch: yes, stronger · the biggest Tschüss camp was hidden; camps still visible (Marc testet... 116 of 125 Tschüss, Techpool 264 of 382 Ciao)

### D079

Mehr als die Hälfte aller Lacher, die YouTube in unseren 8.000 Transkripten markiert, kommt aus den 33 Folgen der SmartHütte.

![D079](D-language/mit-hinweisen/lachen-in-der-smarthuette.png)

Zahl (alle 47 Kanäle): 1.100 of 2.322 "[Gelächter]" (47 %), 14,2 per hour · Zahl (Kiosk, 39 Kanäle): 1.100 of 2.169 (51 %), 14,2 per hour, in 22 of 33 videos · gilt noch: yes, stronger · top 12 channels

### D080

Smart Home Nerd sagt „jedoch“ 74 Mal so oft wie alle anderen und kein einziges „äh“, das klingt eher nach Schriftdeutsch als nach Plaudern.

![D080](D-language/mit-hinweisen/schriftdeutsch.png)

Zahl (alle 47 Kanäle): "jedoch" 2,27 vs 0,03 per 1.000 (75x), "zudem" 43x, 0 "äh" · Zahl (Kiosk, 39 Kanäle): "jedoch" 2,27 vs 0,031 per 1.000 (74x); "zudem" 1,30 vs 0,024 (55x); 0 "äh" in 45.286 words · gilt noch: yes · zero "äh" is not unique (Meine smarte Welt and one tiny channel also 0)

### D135

Jedes vierte lange Video fängt mit „Hallo“ an, fast dreimal so oft wie mit „Hey“.

![D135](D-language/mit-hinweisen/hallo-zum-anfang.png)

Zahl (alle 47 Kanäle): "Hallo" first word in 3.043 (35 %); "Hallo und herzlich willkommen zu einem" in 670 videos, 12 channels · Zahl (Kiosk, 39 Kanäle): "Hallo" first word in 1.331 of 5.378 (25 %), 26 channels, "Hey" 8,5 %; the line "... zu einem" in 214 videos, 8 channels, no longer the most repeated line ("... zu diesem" 235, 6 channels) · gilt noch: partly: "Hallo" is still the top opener by far, but a quarter, not a third · the repeated-line half of the fact is dropped

### D136

Bei SmartHütte ist jedes 76. Wort ein „äh“, bei Marc testet... jedes 79., und bei SmartHomeFox kommen auf 449.000 Wörter nur 97.

![D136](D-language/mit-hinweisen/aehm-meister.png)

Zahl (alle 47 Kanäle): SmartHütte 13,18 per 1.000 (every 76th–77th word), Marc testet... 12,61 (every 79th), lowest 1 in 135.000 words · Zahl (Kiosk, 39 Kanäle): SmartHütte 13,18 (every 76th word), Marc testet... 12,61 (every 79th); lowest now SmartHomeFox, 97 in 448.833 words (every 4.600th) · gilt noch: yes (the "one äh" extreme was hidden) · 29 channels with at least 100.000 words

### D138

Alles Automatisch nennt in 186 von 187 Videos den eigenen Kanalnamen, Techpool nur in 45 von 383.

![D138](D-language/mit-hinweisen/eigener-kanalname.png)

Zahl (alle 47 Kanäle): Alles Automatisch 186 of 187, Stecker Checker 136 of 143, contrast channel 4 of 527 · Zahl (Kiosk, 39 Kanäle): Alles Automatisch 186 of 187 (99,5 %), Stecker Checker 136 of 143, lowest checked channel Techpool 45 of 383 (12 %) · gilt noch: yes, the contrast changes · 9 of the 11 hand-checked channels remain

## Sponsoren und Geld

### E003

Bei 48 von 127 Videos mit markierter Werbung ist die meistgesehene Stelle genau das Ende der Werbung, also der Punkt, an dem die Leute nach dem Vorspulen landen, zufällig wären es drei.

![E003](E-sponsors/mit-hinweisen/werbeende-replay.png)

Zahl (alle 47 Kanäle): 117 of 244 videos (48 %), chance 5,4 · Zahl (Kiosk, 39 Kanäle): 48 of 127 videos (38 %), chance 3,0; aligned curve 150 segments: 0,14 during the read, 0,58 at its end · gilt noch: yes, weaker, now one channel · Settled definition (end marker or the next). Spiel und Zeug is 46 of 109; the other visible channels add 2 of 18. Curve redrawn from visible segments only.

### E036

Die markierte Werbung beginnt im Mittel nach sechs Minuten, also nach knapp einem Drittel des Videos, und nur etwa jeder neunte Werbeblock kommt gleich am Anfang.

![E036](E-sponsors/mit-hinweisen/werbung-mitten-im-video.png)

Zahl (alle 47 Kanäle): early channel 78,1 % in the first 10 %, Spiel und Zeug 8,3 %, median 361 s; all 285 segments 41,8 % early · Zahl (Kiosk, 39 Kanäle): 156 segments: 11,5 % in the first 10 %, median start 6:01 min, 30 % into the video; Spiel und Zeug 133 of them · gilt noch: no, the early-ad half of the contrast is a hidden channel; drawn what is true now · Mostly Spiel und Zeug; small bump of reads in the last 5 %.

### E037

Zu den Prime Deal Days im Oktober hatten mindestens sieben Kanäle innerhalb von drei Tagen Aqara-Werbung in der Videobeschreibung.

![E037](E-sponsors/mit-hinweisen/aqara-welle.png)

Zahl (alle 47 Kanäle): at least 7 channels in 2 days 17 h · Zahl (Kiosk, 39 Kanäle): same: 7 channels, 4. Okt. 21:10 to 7. Okt. 13:49 UTC · gilt noch: yes, unchanged · Six from the LLM subset, haus:automation from the raw description. No hidden channel involved.

### E082

Der großzügigste Rabattcode im Datensatz bringt 87 % auf Cloud-Speicher von Internxt, bei simon42, und verdrahtet kommt mit 85 % für denselben Anbieter knapp dahinter.

![E082](E-sponsors/mit-hinweisen/hoechster-rabattcode.png)

Zahl (alle 47 Kanäle): 87 % Internxt, 3 channels, 12 descriptions · Zahl (Kiosk, 39 Kanäle): 87 % Internxt at simon42 (6 descriptions); verdrahtet 85 % for Internxt in the LLM code field · gilt noch: yes as record, but one channel instead of three · Only entries that name a code, coupon or Gutschein; "über 90 %" on a Refoss trial device is not a code.

### E084

Bei Jan Pörtner stehen in einer Videobeschreibung im Mittel 56 Links, beim Rekordvideo sind es 79, während eine typische Beschreibung zehn hat.

![E084](E-sponsors/mit-hinweisen/links-pro-beschreibung.png)

Zahl (alle 47 Kanäle): median 56 links (n 191), record 79; all descriptions median 6 · Zahl (Kiosk, 39 Kanäle): median 56 (n 191), record 79 (elPoCEJrubI); all 12.751 visible descriptions median 10 · gilt noch: yes · Overall median rises from 6 to 10 because hidden channels had short descriptions.

### E140

Der typische Rabattcode bringt 10 %, das steht in Beschreibungen und wird im Video gesagt öfter als jede andere Zahl.

![E140](E-sponsors/mit-hinweisen/zehn-prozent-rabatt.png)

Zahl (alle 47 Kanäle): 263 of 702 videos (22 channels); spoken 66 vs 40 for 20 % · Zahl (Kiosk, 39 Kanäle): 227 of 471 videos (48 %, 18 channels); spoken 54 vs 36 for 20 % · gilt noch: yes · Descriptions: LLM subset only.

### E142

Fast drei von vier Sponsoren tauchen nur bei einem einzigen Kanal auf, SwitchBot dagegen bei 15 Kanälen.

![E142](E-sponsors/mit-hinweisen/sponsoren-ein-kanal.png)

Zahl (alle 47 Kanäle): 416 of 562 brands (74 %); Ugreen, SwitchBot 16 channels · Zahl (Kiosk, 39 Kanäle): 275 of 379 brands (73 %); SwitchBot 15, Ugreen 13 channels · gilt noch: yes · Amazon (affiliate store) left out. LLM subset, 1.284 visible videos with a sponsor.

## Meistgesehene Stellen

### F012

Die letzten fünf Prozent eines Videos werden nur ein Drittel so oft angesehen wie der Rest im Schnitt, und nur bei 2,6 % der Videos liegt die meistgesehene Stelle im letzten Zehntel.

![F012](F-replayed/mit-hinweisen/durchschnittskurve.png)

Zahl (alle 47 Kanäle): n 1.827: last 5 % 0,084 vs mean 0,227 (0,37), middle 0,268; peak in last 10 %: 44 (2,4 %) · Zahl (Kiosk, 39 Kanäle): n 1.287: last 5 % 0,082 vs mean 0,229 (0,36), middle 0,275; peak in last 10 %: 34 (2,6 %) · gilt noch: yes · Verifier had n 1.833 with a slightly different long-form filter; same values.

### F086

Bei Spiel und Zeug liegt die meistgesehene Stelle im Mittel nach einem Drittel des Videos, bei Alex Kly erst nach drei Fünfteln.

![F086](F-replayed/mit-hinweisen/spitze-je-kanal.png)

Zahl (alle 47 Kanäle): overall 0,405; extremes 0,125 and 0,165 (hidden) to 0,595 (hidden) and 0,605 (Alex Kly) · Zahl (Kiosk, 39 Kanäle): overall 0,435; Spiel und Zeug 0,335 (n 429), technik inside 0,325; Alex Kly 0,605 (n 13) · gilt noch: weakened: the spread is narrower, both named extremes were hidden · achNina sits at 0,005 (n 15) because 73 % of its peaks are the very first marker; labelled in the chart, not used in the sentence.

### F087

Anleitungen werden gleichmäßiger angeschaut: Bei sechs von acht Kanälen liegt eine typische Stelle einer Anleitung näher an der Spitze als bei den anderen Videos desselben Kanals.

![F087](F-replayed/mit-hinweisen/anleitungen-gleichmaessiger.png)

Zahl (alle 47 Kanäle): median score 0,26 vs 0,16, markers above 0,5: 18 % vs 7 %, FE +0,038 (n 175 vs 1.652) · Zahl (Kiosk, 39 Kanäle): 0,27 vs 0,17, 18 % vs 7 %, FE +0,042, p < 0,001 (n 119 vs 1.168); flatter in 6 of 8 channels · gilt noch: yes · Chart shows the within-channel comparison (channels with at least 5 videos in each group).

### F144

Bei Spiel und Zeug ist bei fast jedem dritten Video der Anfang die meistgesehene Stelle, bei simon42 nur bei 3 von 135.

![F144](F-replayed/mit-hinweisen/anfang-als-spitze.png)

Zahl (alle 47 Kanäle): 310 of 1.827 (17,0 %), 239 of them marker 0; Spiel und Zeug 32,5 %, simon42 3 of 135 · Zahl (Kiosk, 39 Kanäle): 208 of 1.287 (16,2 %), 200 of them marker 0; Spiel und Zeug 139 of 429 (32,4 %), simon42 3 of 135 · gilt noch: yes · achNina is higher (12 of 15) but small.

### F145

Jedes vierte Video hat zwei fast gleich beliebte Stellen, und die liegen im Mittel gut fünf Minuten auseinander.

![F145](F-replayed/mit-hinweisen/zweite-spitze.png)

Zahl (alle 47 Kanäle): n 1.827: second peak ≥ 0,9 in 23,3 %, gap median 272 s, near-equal pairs 289 s · Zahl (Kiosk, 39 Kanäle): n 1.287: ≥ 0,9 in 24,9 %, gap median 299 s, near-equal pairs 313 s; second before main 46 % · gilt noch: yes, slightly stronger

## Upload-Rhythmus

### G013

Am Montag erscheinen die wenigsten langen Videos: im Schnitt nur 7 % pro Kanal, am Freitag 22 % und am Sonntag sogar 23 %.

![G013](G-rhythm/mit-hinweisen/montag-ist-tot.png)

Zahl (alle 47 Kanäle): Mo 7,9 %, Fr 21,9 %, So 21,7 % (channel mean); 32 of 38 channels below 1/7 on Monday · Zahl (Kiosk, 39 Kanäle): Mo 7,1 %, Fr 21,8 %, So 22,5 %; 26 of 30 channels below 1/7 · gilt noch: yes · channels with ≥ 50 long videos, zero-filled weekday grid

### G014

Die Kanäle laden dieses Jahr 18 % mehr hoch als im Vorjahr, bei den langen Videos sind es sogar 3 % weniger, das ganze Plus kommt von den Shorts.

![G014](G-rhythm/mit-hinweisen/shorts-statt-lange-videos.png)

Zahl (alle 47 Kanäle): 1.1.–18.10.: 3.549 → 5.772 uploads (+63 %), long 1.901 → 1.991 (+5 %) · Zahl (Kiosk, 39 Kanäle): 2.388 → 2.822 (+18 %), long 1.403 → 1.366 (−3 %), Shorts 985 → 1.456 (+48 %) · gilt noch: yes, but much smaller · Shorts first above half in Sep. 2025 (54 %), 72 % in Sep. 2026; the Sep. 2026 spike is the IFA (G091)

### G015

2015 ging nur jedes zehnte lange Video zur vollen Stunde online, 2024 fast jedes zweite.

![G015](G-rhythm/mit-hinweisen/volle-stunde.png)

Zahl (alle 47 Kanäle): 1,6 % (2011) → 46,6 % (2024) · Zahl (Kiosk, 39 Kanäle): 9,9 % (2015) → 47,4 % (2024); 38,9 % in 2026 · gilt noch: yes, start year moves · visible channels have only 4 long videos in 2011; chart shows years with ≥ 100 long videos; channel mean 2024: 50,7 % (24 channels)

### G039

Am 9. September 2024 um Punkt 17 Uhr sind zehn Kanäle innerhalb von 44 Sekunden mit ihrem Beitrag zum selben Gemeinschaftsprojekt online gegangen.

![G039](G-rhythm/mit-hinweisen/zehn-kanaele-eine-minute.png)

Zahl (alle 47 Kanäle): 10 channels in 44 s (11 channels in the minute) · Zahl (Kiosk, 39 Kanäle): 10 channels in 44 s (10 in the minute) · gilt noch: yes · the 11th channel in that minute was a hidden channel's unrelated Short; 2023 edition not drawn

### G040

CTech&Media hat von 2013 bis 2023 fast jedes zweite Video um Punkt halb fünf veröffentlicht und kommt heute fast nur noch sonntags um Punkt zehn.

![G040](G-rhythm/mit-hinweisen/ctech-sonntag-zehn-uhr.png)

Zahl (alle 47 Kanäle): 255 of 528 at 16:30 (2013–2023); 35 of 41 at 10:00, 40 of 41 on Sunday (2026) · Zahl (Kiosk, 39 Kanäle): same · gilt noch: yes (channel visible) · verifier: "on Wednesdays" dropped

### G088

Bei Steuer dein Leben erscheint fast jedes zweite Video an einem Sonntag, bei Stecker Checker dagegen nur 4 von 189.

![G088](G-rhythm/mit-hinweisen/sonntagskanaele.png)

Zahl (alle 47 Kanäle): Steuer dein Leben 43,3 % vs lowest 1,8 % (9 of 487), 37 channels · Zahl (Kiosk, 39 Kanäle): Steuer dein Leben 43,3 % (264 of 610) vs Stecker Checker 2,1 % (4 of 189), 30 channels · gilt noch: yes, other channel at the low end · channels with ≥ 100 videos

### G089

PowerHausAI hat 27 von 28 Videos an einem Sonntag veröffentlicht, und meistens liegen genau 14 Tage dazwischen.

![G089](G-rhythm/mit-hinweisen/powerhausai-14-tage.png)

Zahl (alle 47 Kanäle): 27 of 28 on Sunday, 24 of 27 gaps = 14 days · Zahl (Kiosk, 39 Kanäle): same · gilt noch: yes (channel visible)

### G090

SmarthomeAssistent hat seit Januar 2023 keine einzige Woche ohne neues Video gehabt, das sind 196 Wochen am Stück.

![G090](G-rhythm/mit-hinweisen/wochen-am-stueck.png)

Zahl (alle 47 Kanäle): 196 weeks alive (SmarthomeAssistent); 215 ended (Steuer dein Leben) · Zahl (Kiosk, 39 Kanäle): same · gilt noch: yes · chart: the ten longest streaks still running on 18.10.2026

### G091

Jan Pörtner hat am 7. September 2026 von der IFA aus 63 Shorts an einem einzigen Tag hochgeladen.

![G091](G-rhythm/mit-hinweisen/ifa-63-shorts.png)

Zahl (alle 47 Kanäle): 63 Shorts; busiest day of the corpus 98 uploads · Zahl (Kiosk, 39 Kanäle): 63 Shorts; busiest day 83 uploads · gilt noch: yes · chart: each channel's best day, top ten

### G094

SmartHome yourself hat in sechs verschiedenen Jahren an Heiligabend ein Video veröffentlicht, so oft wie kein anderer Kanal.

![G094](G-rhythm/mit-hinweisen/heiligabend.png)

Zahl (alle 47 Kanäle): SmartHome yourself 6 years; next 5 years; 57 Christmas Eve uploads · Zahl (Kiosk, 39 Kanäle): SmartHome yourself 6 years (2017–2021, 2025); Steuer dein Leben 5; 37 Christmas Eve uploads · gilt noch: yes · "meistens zur Mittagszeit" left out, not rechecked

### G147

Bei Tristans Smartes Heim liegen fast dreizehn Jahre zwischen dem ersten und dem zweiten Video.

![G147](G-rhythm/mit-hinweisen/dreizehn-jahre-pause.png)

Zahl (alle 47 Kanäle): 4.698 days (Tristans Smartes Heim) · Zahl (Kiosk, 39 Kanäle): same; runners-up Richard Polzer 1.617, achNina 1.475 days · gilt noch: yes · achNina is 1.475 by UTC date difference (1.476 in the verifier note)

## Länge und Format

### H016

Seit 2022 gibt es fast doppelt so viele Videos, die knapp über acht Minuten lang sind, wie solche knapp darunter, denn ab acht Minuten darf Werbung mitten ins Video.

![H016](H-durations/mit-hinweisen/acht-minuten-grenze.png)

Zahl (alle 47 Kanäle): since 2022: 288 at 8:00–8:29 vs 157 at 7:30–7:59; before 2020: 128 below, 107 above · Zahl (Kiosk, 39 Kanäle): since 2022: 182 vs 102 (1,8×); before 2020: 58 below, 48 above; 15 of 26 channels more above, 4 more below · gilt noch: yes · premieres kept; channel count uses channels with ≥ 4 videos in 7:30–8:29 since 2022 (all 47 on that rule: 20 of 31 vs 4)

### H041

Fast jedes dritte Video ist ein Short, aber selbst wenn jeder Short die erlaubte Höchstlänge hätte, kämen sie nur auf 6 % der gesamten Sendezeit.

![H041](H-durations/mit-hinweisen/shorts-sendezeit.png)

Zahl (alle 47 Kanäle): 35,3 % of uploads, ≤ 8,5 % of airtime · Zahl (Kiosk, 39 Kanäle): 30,3 % of uploads (4.178 of 13.791), ≤ 5,9 % of airtime (≤ 170 of about 2.900 hours) · gilt noch: yes · upper bound: 60 s per Short before 15.10.2024, 180 s after

### H042

SmarthomeAssistent hat 2016 mit Zwei-Minuten-Clips angefangen und macht heute Videos von 22 Minuten, also elfmal so lang.

![H042](H-durations/mit-hinweisen/smarthomeassistent-elfmal-laenger.png)

Zahl (alle 47 Kanäle): first 50: 2,0 min, last 50: 22,0 min (10,96×) · Zahl (Kiosk, 39 Kanäle): same · gilt noch: yes (channel visible) · chart: yearly median, years with ≥ 10 videos; SmartHomeFox grew 11,7× but only since 2022, so "ten-year history" stays the qualifier

### H043

Techpool hat 2020 mit Podcast-Folgen von über einer Stunde angefangen und macht heute Videos von knapp 13 Minuten.

![H043](H-durations/mit-hinweisen/techpool-vom-podcast-zum-video.png)

Zahl (alle 47 Kanäle): first 50: 78,5 min, last 50: 12,7 min (0,16×) · Zahl (Kiosk, 39 Kanäle): same; still the only channel with ≥ 100 long videos that got clearly shorter · gilt noch: yes (channel visible)

### H095

Genau acht Minuten lang sind nur zehn Videos, acht Minuten und eine oder zwei Sekunden dagegen 32, also knapp über der Grenze, ab der Werbung mitten im Video erlaubt ist.

![H095](H-durations/mit-hinweisen/acht-null-eins.png)

Zahl (alle 47 Kanäle): 8:00 exactly 11, 8:01/8:02 50 (24 + 26); 8:02 most common exact length · Zahl (Kiosk, 39 Kanäle): 8:00 exactly 10, 8:01/8:02 32 (19 + 13) from 15 channels; 8:01 ties 14:15 as most common length (19 each) · gilt noch: step yes, superlative no · premieres kept

### H096

In fast allen Kanälen gilt: Je länger das Video, desto mehr Aufrufe, und bei keinem Kanal ist es deutlich umgekehrt.

![H096](H-durations/mit-hinweisen/laenger-mehr-aufrufe.png)

Zahl (alle 47 Kanäle): positive in 34 of 35 channels, median rho 0,20 · Zahl (Kiosk, 39 Kanäle): positive in 27 of 28 channels (16 significant, none significantly negative), median rho 0,20; partial for age positive in 27 · gilt noch: yes · views 15.–22.6.2026, long videos 2023 to März 2026, channels with ≥ 30 videos

### H097

Steuer dein Leben hat seit 2024 fünfzehn Videos mit gut acht Minuten veröffentlicht und kein einziges mit siebeneinhalb bis acht Minuten.

![H097](H-durations/mit-hinweisen/steuer-dein-leben-acht-minuten.png)

Zahl (alle 47 Kanäle): 15 at 8:00–8:29, 0 at 7:30–7:59, 9 in 8:00–8:05 (n 160) · Zahl (Kiosk, 39 Kanäle): same · gilt noch: yes (channel visible)

### H098

SmartHütte hat dieses Jahr nur 38 Livestreams veröffentlicht und kommt damit auf mehr als doppelt so viele Stunden Video wie jeder andere Kanal.

![H098](H-durations/mit-hinweisen/smarthuette-stunden.png)

Zahl (alle 47 Kanäle): 91,4 h from 38 streams vs next 57,9 h · Zahl (Kiosk, 39 Kanäle): 91,4 h vs next SmarthomeAssistent 41,7 h from 282 videos · gilt noch: yes, gap grows

### H099

Ein typisches langes Video dauerte 2015 gut vier Minuten und heute über fünfzehn, und vier von fünf sind inzwischen länger als zehn Minuten.

![H099](H-durations/mit-hinweisen/videos-werden-laenger.png)

Zahl (alle 47 Kanäle): 3,1 min (2010) → 15,0 min (2026), ≥ 10 min 9,7 % (2015) → 77,7 %; within channel ×1,26 · Zahl (Kiosk, 39 Kanäle): 4,4 min (2015) → 15,6 min (2026), ≥ 10 min 12 % → 81 %; within channel ×1,21, 12 of 13 longer, all 13 with a higher 10-min share · gilt noch: yes, start year moves · visible channels have fewer than 100 long videos per year before 2015; premieres kept, streams ≥ 1 h out (all 47 on that rule: 3,1 → 14,3 min)

### H149

Im Corona-Jahr 2020 waren die Kanäle fast siebenmal so lange live wie im Jahr davor, danach ging es sofort wieder zurück.

![H149](H-durations/mit-hinweisen/corona-livestreams.png)

Zahl (alle 47 Kanäle): 33 h (2019), 155 h (2020), 42 h (2021) · Zahl (Kiosk, 39 Kanäle): 14 h (2019), 95 h (2020), 26 h (2021) · gilt noch: yes · 2025 and 2026 are higher than 2020 because the Streams tab now holds many premieres and SmartHütte streams; the sentence only compares 2019 to 2021

### H150

Videos, die auf die Sekunde genau eine volle Minute lang sind, gibt es nicht öfter als per Zufall.

![H150](H-durations/mit-hinweisen/keine-volle-minute.png)

Zahl (alle 47 Kanäle): 209 on a full minute vs 209,2 by chance; 8:00 exactly 9 vs 15,6 neighbours · Zahl (Kiosk, 39 Kanäle): 140 vs 131,8 by chance (1,06×); 8:00 exactly 8 vs 8,9 neighbours · gilt noch: yes (null) · long videos 2:00–60:00, no livestreams; the 8:00 overshoot is told by H095

## Kanalgeschichte

### I044

2021 fiel in den Videos ungefähr alle 110.000 Wörter einmal das Wort KI, 2026 schon alle 2.800 Wörter, und bei jedem der 22 Kanäle, die wir vergleichen können, häufiger als 2024.

![I044](I-history/mit-hinweisen/ki-in-jedem-kanal.png)

Zahl (alle 47 Kanäle): 8 per million words (2021) to 562 (2026), every 1.778 words; 28 of 28 channels up, median 49 to 433 · Zahl (Kiosk, 39 Kanäle): 9 per million (2021, every 109.000 words) to 362 (2026, every 2.764 words); 22 of 22 channels up, median 41 to 361 · gilt noch: yes, smaller · chart shows the per-channel 2024 vs 2026 part; channels with ≥ 20.000 words in both years

### I100

Home Assistant stand 2024 in mehr als jedem dritten Videotitel, seitdem geht es zurück, und 11 von 14 Kanälen, die stark darauf gesetzt haben, schreiben es 2026 seltener in den Titel.

![I100](I-history/mit-hinweisen/home-assistant-gipfel.png)

Zahl (alle 47 Kanäle): long-form share 26,1 % (2024) to 20,7 % (2026); 11 of 14 channels lower; spoken 1.098 to 822 per million · Zahl (Kiosk, 39 Kanäle): pooled 35,7 % to 29,7 %, balanced 38 % to 31 %; 11 of 14 channels lower; spoken 1.361 to 1.062 per million · gilt noch: yes, higher level · 2026 to 18.10.

### I101

Bei Tristans Smartes Heim liegen zwischen dem ersten und dem zweiten Video fast 13 Jahre, erst ein Eee PC aus 2008, dann Home Assistant.

![I101](I-history/mit-hinweisen/laengste-funkstille.png)

Zahl (alle 47 Kanäle): 4.698 days (next 1.617, 1.475) · Zahl (Kiosk, 39 Kanäle): 4.698 days (next 1.617, 1.475) · gilt noch: yes, unchanged · top 12 channels drawn

### I104

SmartHütte hat 38 Videos mit zusammen 91 Stunden Laufzeit, aber nur 18 Abonnenten, bei simon42 kommen auf jedes Video 671 Abonnenten.

![I104](I-history/mit-hinweisen/abonnenten-pro-video.png)

Zahl (alle 47 Kanäle): SmartHütte 18 subscribers, 38 videos (0,5 per video); simon42 670,8 per video · Zahl (Kiosk, 39 Kanäle): same · gilt noch: yes, unchanged · log scale

### I105

Die Hälfte aller Videos im Datensatz ist jünger als September 2024, und allein 2026 kamen mehr Uploads dazu als von 2008 bis 2020 zusammen.

![I105](I-history/mit-hinweisen/junger-datensatz.png)

Zahl (alle 47 Kanäle): median 7.9.2024; 2026: 5.772 uploads vs 5.187 (2008–2020); 680 h vs 597 h (2008–2019) · Zahl (Kiosk, 39 Kanäle): median 3.9.2024; 2026: 2.822 uploads vs 2.312 (2008–2020); 500 h vs 288 h (2008–2019) · gilt noch: yes · rests on Shorts: long-form only 1.366 (2026) vs 2.269 (2008–2020)

### I152

Über Matter haben die Kanäle schon im Dezember 2019 geredet, nur hieß es da noch Smarthome-Allianz oder Projekt CHIP, den ersten Titel mit Matter gab es im Mai 2021 bei Spiel und Zeug.

![I152](I-history/mit-hinweisen/matter-vor-matter.png)

Zahl (alle 47 Kanäle): first talk 24.12.2019, first name 1.3.2020, first Matter title 15.5.2021 (440 days after the name) · Zahl (Kiosk, 39 Kanäle): same: 507 days from first talk, 439 days from first name to first title; 10 videos name the predecessor, 3 channels · gilt noch: yes, unchanged · 24.12.2019 hit ("neue Allianz") was checked by hand; the rest by name regex on transcripts

### I153

Nur 19 von 39 Kanälen haben mit Smart Home angefangen, SmartHomeFox zum Beispiel hat zwei Jahre lang vor allem Staubsauger getestet.

![I153](I-history/mit-hinweisen/erst-andere-themen.png)

Zahl (alle 47 Kanäle): 20 of 47 started with smart home; SmartHomeFox 178 uploads before · Zahl (Kiosk, 39 Kanäle): 19 of 39 started with smart home; SmartHomeFox 178 uploads before, 176 of 965 titles about vacuums · gilt noch: yes · CTech&Media had more uploads before (249) but over six years

## Kommentare

### J004

Unter den Videos von Smartzeug hat der Kanal selbst fast 9.700 Mal geantwortet, auf 6.800 Kommentare von Zuschauern, das sind 142 Antworten auf 100 Kommentare, bei achNina sind es 4.

![J004](J-comments/mit-hinweisen/kanal-antwortet-selbst.png)

Zahl (alle 47 Kanäle): 173 Antworten je 100 Zuschauer-Kommentare beim Spitzenreiter (ausgeblendet), 4,2 am unteren Ende; 9 Kanäle ≥ 100 · Zahl (Kiosk, 39 Kanäle): Smartzeug 141,6 (9.673 Antworten auf 6.830 Kommentare), achNina 4,5; 8 von 31 Kanälen ≥ 100 · gilt noch: yes, new leader · Recomputed ranking: Smartzeug, Tech_Sweety (117,8), Alex Kly (107,8) lead; simon42 (93,2) and smart home & more (91,0) are 12th and 14th, not among the leaders.

### J050

Unter den Videos von Smartzeug und simon42 stehen auf 100 Kommentare rund 68 Emojis, bei Meine smarte Welt nur 6.

![J050](J-comments/mit-hinweisen/emojis-je-kommentar.png)

Zahl (alle 47 Kanäle): 👍 häufigstes Emoji auf 20 von 47; 💙 zu 97 % bei simon42; 68 vs 5,9 Emojis je 100 Kommentare · Zahl (Kiosk, 39 Kanäle): 👍 auf 16 von 39 (17 mit Hautton-Variante); 💙 11.481 von 11.825 (97,1 %) bei simon42; Smartzeug 68,1 und simon42 67,6 vs Meine smarte Welt 6,3 · gilt noch: yes · Chart shows the density part; the chart font cannot draw emojis, so the 👍/💙 tally stays in the text. simon42's own replies are 40 % of its comments, the 💙 is probably his.

### J051

Bei Smartzeug und Flotomation bekommt fast jeder zweite Kommentar ein Herz vom Creator, bei SmartHomeFox nur etwa jeder 150.

![J051](J-comments/mit-hinweisen/herz-vom-creator.png)

Zahl (alle 47 Kanäle): Smartzeug 48,6 %, Flotomation 49,5 %, Schlusslicht 0,4 % (ausgeblendet) · Zahl (Kiosk, 39 Kanäle): Flotomation 49,5 %, Smartzeug 48,6 %, SmartHomeFox 0,7 % (1 von 147) · gilt noch: yes, new low end · Flotomation has only 1.349 collected comments; both are accented.

### J108

Unter den Videos von Smart-Live ist jeder dritte Kommentar eine Frage, beim typischen Kanal ist es jeder vierte.

![J108](J-comments/mit-hinweisen/fragen-anteil.png)

Zahl (alle 47 Kanäle): 33,8 % Fragen (ausgeblendet); Anleitungsfragen 7,5 je 100, 3,2-mal der Median (2,36) · Zahl (Kiosk, 39 Kanäle): Smart-Live 33,4 % Fragen, Median 25,8 %; Anleitungsfragen 4,3 je 100, 1,8-mal der Median (2,41) · gilt noch: partly, new subject · Question share holds at the same size; the how-to gap shrinks from 3,2x to 1,8x, so the sentence drops it. Creator replies sit in every denominator.

### J110

Bei einem typischen Kanal bekommen die besten zehn Prozent der Kommentare gut die Hälfte aller Kommentar-Likes, bei Spiel und Zeug sogar 87 %.

![J110](J-comments/mit-hinweisen/like-konzentration.png)

Zahl (alle 47 Kanäle): 68,1 % (Median über 469 Videos); Spiel und Zeug 87,0, Steuer dein Leben 26,3 · Zahl (Kiosk, 39 Kanäle): 68,2 % über 452 Videos, Median der 25 Kanäle 54 %; Spiel und Zeug 87,0, Steuer dein Leben 26,3 · gilt noch: yes · analysis_comments_video is the stale May/June subset. Chart shows the 9 channels with at least 10 videos of 50+ comments.

### J154

Bei Smart Home Nerd schreiben die meisten Leute nur einen Kommentar, bei Marc testet... schreibt jeder Kommentierende im Schnitt fast drei.

![J154](J-comments/mit-hinweisen/kommentierende-je-kommentar.png)

Zahl (alle 47 Kanäle): 74,1 vs 31,9 Kommentierende je 100 Kommentare (beide ausgeblendet) · Zahl (Kiosk, 39 Kanäle): Smart Home Nerd 77,6 (1,3 Kommentare pro Person), Marc testet... 34,3 (2,9 pro Person) · gilt noch: yes, both ends new · Same spread as before; Smart Home Nerd has only 1.080 collected comments.

### J155

Von 299 Videos mit abgeschalteten Kommentaren waren 94 in Wahrheit nur noch nicht online, als wir nachgesehen haben.

![J155](J-comments/mit-hinweisen/kommentare-aus.png)

Zahl (alle 47 Kanäle): 140 von 425; Livestreams 3,6 %, Videos 1,2 %, Shorts 0,7 % · Zahl (Kiosk, 39 Kanäle): 94 von 299 (31 %); Livestreams und Premieren 4,2 %, Videos 1,3 %, Shorts 1,0 % · gilt noch: yes

### J157

Nur etwa jeder 350. Kommentar korrigiert den Creator, „Danke“ kommt 67-mal häufiger vor.

![J157](J-comments/mit-hinweisen/korrekturen-selten.png)

Zahl (alle 47 Kanäle): 0,29 je 100 (jeder 349.), „Danke“ 57-mal häufiger; kein Kanal über 0,43 · Zahl (Kiosk, 39 Kanäle): 0,28 je 100 (jeder 354.), „Danke“ 19 je 100, 67-mal häufiger; höchster Kanal 0,43 (smart home & more) · gilt noch: yes

## Netzwerk und Publikum

### K052

Spiel und Zeug ist mit 417.000 Abonnenten der größte Kanal im Kiosk, aber selbst beim nächstverwandten Kanal, SmarthomeAssistent, kommentieren nur 7 % seiner Kommentierenden ebenfalls.

![K052](K-network/mit-hinweisen/publikum-ueberschneidung.png)

Zahl (alle 47 Kanäle): größter Kanal (437.000 Abonnenten, ausgeblendet): 4,3 % beim nächstverwandten Kanal; T-Flow Smart Home 60,5 % bei simon42 · Zahl (Kiosk, 39 Kanäle): größter Kanal Spiel und Zeug (417.000): 7,1 % (4.115 von 57.706) bei SmarthomeAssistent, niedrigster Wert; T-Flow Smart Home 60,5 % (838 von 1.384) bei simon42 · gilt noch: yes, new subject · Chart shows channels with at least 100 commenters (37). The share is for the best single partner, not any other channel.

### K054

Für neun der 39 Kanäle ist Steuer dein Leben der Kanal mit dem ähnlichsten Kommentar-Publikum, obwohl er nur 38.500 Abonnenten hat.

![K054](K-network/mit-hinweisen/naechster-nachbar.png)

Zahl (alle 47 Kanäle): 9 von 47, nächster 4 (T-Flow Smart Home), 6 gegenseitige Paare · Zahl (Kiosk, 39 Kanäle): 9 von 39, nächster 4 (T-Flow Smart Home), 5 gegenseitige Paare · gilt noch: yes · The three biggest kiosk channels have 3,6 to 10,8 times its subscribers.

### K115

Von allen möglichen Kanal-Paaren teilen sich 93 % mindestens einen Kommentierenden, ohne die zwei kleinsten Kanäle sind es sogar 99 %.

![K115](K-network/mit-hinweisen/kanalpaare-verbunden.png)

Zahl (alle 47 Kanäle): 94,3 % (1.019 / 1.081); ohne die zwei kleinsten 99,1 % · Zahl (Kiosk, 39 Kanäle): 93,4 % (692 / 741); ohne SmartHütte und FERNBEDIENT 98,9 % (659 / 666) · gilt noch: yes · Lower-triangle matrix, empty pairs framed in red; 564 pairs share 10 or more.

### K160

Home Assistant taucht auf 38 von 39 Marken-Karten auf und ist bei 27 Kanälen die Marke, um die sich alles dreht.

![K160](K-network/mit-hinweisen/marken-zentrum.png)

Zahl (alle 47 Kanäle): 44 von 47 Karten; Mittelpunkt auf 29 von 46 · Zahl (Kiosk, 39 Kanäle): 38 von 39 Karten (nur FERNBEDIENT ohne); allein vorn auf 27 von 38, Alexa 3 · gilt noch: yes · Per-channel maps are recomputable by dropping the hidden channels' maps. Two maps have a tie for first place and are not counted; the original query broke ties arbitrarily.

### K162

Bei Marc testet... kommt auf dreieinhalb Abonnenten ein Mensch, der schon mal kommentiert hat, bei Smart Dome nur auf achtzig.

![K162](K-network/mit-hinweisen/kommentierende-je-abonnent.png)

Zahl (alle 47 Kanäle): 0,36 je Abonnent beim Spitzenreiter (ausgeblendet); Smart Dome 0,012 · Zahl (Kiosk, 39 Kanäle): Marc testet... 0,285 (7.097 bei 24.900); Smart Dome 0,0124 (178 bei 14.300) · gilt noch: yes, new top · Subscriber counts are rounded by YouTube.

## Musik, Vorschaubilder, Community-Posts

### L056

Der meistgenutzte Song im ganzen Datensatz heißt „Charm“ und läuft nur bei T-Flow Smart Home, dort aber in 38 von 45 langen Videos seit Ende April.

![L056](L-music-posts/mit-hinweisen/charm-meistgenutzter-song.png)

Zahl (alle 47 Kanäle): 38 of 45 T-Flow long-form videos; 38 of 264 credited videos (14 %) · Zahl (Kiosk, 39 Kanäle): 38 of 45; 38 of 222 credited videos (17 %) · gilt noch: yes · Covered subset = polled since 25.06.2026.

### L057

Eine Umfrage im Community-Tab bekommt im Mittel gut 20-mal so viele Stimmen wie Likes, und das gilt ausnahmslos für alle 100 Umfragen mit Like-Zahl.

![L057](L-music-posts/mit-hinweisen/umfragen-stimmen-gegen-likes.png)

Zahl (alle 47 Kanäle): 116 of 116 polls, median 20,5 votes per like · Zahl (Kiosk, 39 Kanäle): 100 of 100 polls with a like count (115 polls), median 21,6 votes per like · gilt noch: yes · Dot plot of median likes vs median votes per channel, 18 channels with ≥ 2 polls with likes, log axis.

### L117

In den letzten drei Monaten kamen auf 965 Uploads gerade einmal 46 Community-Posts.

![L117](L-music-posts/mit-hinweisen/posts-gegen-uploads.png)

Zahl (alle 47 Kanäle): 49 posts vs 2.059 uploads (42 per post) · Zahl (Kiosk, 39 Kanäle): 46 posts vs 965 uploads (21 per post), 381 of them long; 18 of 39 channels posted · gilt noch: yes · Per-channel dot plot, uploads vs posts, 91 days to 18.10.2026.

### L118

Die drittbeliebteste Umfrage im ganzen Datensatz fragt nach der Schuhgröße, und über 5.300 Leute haben bei Spiel und Zeug brav abgestimmt.

![L118](L-music-posts/mit-hinweisen/schuhgroessen-umfrage.png)

Zahl (alle 47 Kanäle): 5.339 votes, rank 3 of 136 polls · Zahl (Kiosk, 39 Kanäle): 5.339 votes, rank 3 of 115 polls · gilt noch: yes · Top 10 polls by votes; emoji stripped from the poll texts in the labels.

### L120

Wenn man über die Zeitleiste fährt, sieht man bei Videos bis zwei Minuten jede Sekunde ein Vorschaubild, bei allem über 15 Minuten nur noch alle zehn Sekunden.

![L120](L-music-posts/mit-hinweisen/vorschaubilder-takt.png)

Zahl (alle 47 Kanäle): 1/2/5/10 s steps; 1.396 videos, 197.930 frames · Zahl (Kiosk, 39 Kanäle): same steps; 984 videos, 138.720 frames; 5 s up to 900 s, 10 s from 901 s · gilt noch: yes · Without the hidden channels the 5 s / 10 s boundary is exactly 15 minutes, no overlap zone.

### L163

haus:automation hat 123 Videos, die wir auf Musik geprüft haben, und kein einziges davon nennt einen Song.

![L163](L-music-posts/mit-hinweisen/kanaele-ohne-musik.png)

Zahl (alle 47 Kanäle): 1 of 2.334 and 2 of 1.015 (both channels hidden); haus:automation 0 of 123 · Zahl (Kiosk, 39 Kanäle): haus:automation 0 of 123; Jan Pörtner 1 of 291; 6 channels with ≥ 40 checked videos have none · gilt noch: yes, with a visible channel · Share of checked videos with a credit, channels with ≥ 40 checked videos.

### L164

Es gibt genau einen Song, den sich die Smart-Home-Szene teilt: „Friendships“ von Pascal Letoublon läuft in Shorts von sechs verschiedenen Kanälen.

![L164](L-music-posts/mit-hinweisen/friendships-geteilter-song.png)

Zahl (alle 47 Kanäle): 6 channels, 11 Shorts; 4 of 161 tracks on ≥ 2 channels · Zahl (Kiosk, 39 Kanäle): 6 channels, 11 Shorts; 3 of 132 tracks on ≥ 2 channels · gilt noch: yes

## Die Datenkrake selbst

### M059

Fast jedes dritte neue lange Video bekommt nach der Veröffentlichung noch eine neue Beschreibung, und bei jeder dritten Änderung kommt ein Link dazu.

![M059](M-scale/mit-hinweisen/beschreibung-nachgebessert.png)

Zahl (alle 47 Kanäle): 26,9 % (255 of 949) long-form, Shorts 1,2 %; 34,5 % of first edits add a link · Zahl (Kiosk, 39 Kanäle): 31,4 % (197 of 628) long-form, Shorts 0,8 % (6 of 738); 34,0 % add a link; median first edit 7,0 h after publishing (12,9 h counting only edits after release) · gilt noch: yes, stronger · Without Alles Automatisch 26,8 % (155 of 578).

### M060

Im Juli haben wir jedes Video im Schnitt siebenmal am Tag abgefragt, im Oktober nicht einmal mehr viermal.

![M060](M-scale/mit-hinweisen/abfragen-pro-video.png)

Zahl (alle 47 Kanäle): 7,0 (July) to 3,7 (October) polls per video per day · Zahl (Kiosk, 39 Kanäle): same chart; kiosk videos alone: 7,1 to 3,8 · gilt noch: yes (collector, all 47 channels) · Line without the dual axis of the old figure; ramp-up before 09.06. and the blackout left out.

### M121

Ein Video von Alles Automatisch haben wir 56 Tage lang 795-mal abgefragt, bevor es überhaupt erschienen ist, und es hatte die ganze Zeit null Aufrufe.

![M121](M-scale/mit-hinweisen/vor-dem-erscheinen-abgefragt.png)

Zahl (alle 47 Kanäle): 151 seen early, 129 at zero views, 50.499 polls; record 56,1 days, 795 polls · Zahl (Kiosk, 39 Kanäle): 102 seen early, 83 at zero views, 27.882 polls; record unchanged (Alles Automatisch, 3oMev9BNcYA, 56,1 days, 795 polls) · gilt noch: yes · Median lead 1,5 days; the record is the far tail.

### M122

Bei 500 Videos haben wir öfter nachgeschaut, als Menschen sie angesehen haben, zum Beispiel 1.222 Abfragen gegen 98 Aufrufe bei einem Test von Smart Dome.

![M122](M-scale/mit-hinweisen/oefter-abgefragt-als-angesehen.png)

Zahl (alle 47 Kanäle): 1.123 of 23.210 (4,8 %) · Zahl (Kiosk, 39 Kanäle): 500 of 13.791 (3,6 %); example y2ETEYAS62M 1.222 polls vs 98 views · gilt noch: yes · Log-log scatter, diagonal = as many polls as views.

### M123

Ein neues langes Video fragen wir am ersten Tag rund 130-mal ab, einen neuen Short nur fünfmal.

![M123](M-scale/mit-hinweisen/erster-tag-lang-gegen-short.png)

Zahl (alle 47 Kanäle): long-form 131 polls (gap 9,1 min), Shorts 5 (291 min); June 217 polls (5,4 min) · Zahl (Kiosk, 39 Kanäle): long-form 130 polls (gap 9,1 min, 256 videos), Shorts 5 (289 min, 443 videos); June 221 polls (5,4 min) · gilt noch: yes · Monthly lines, June to October.

### M124

Die Datenkrake besteht zu fast 80 % aus Aufruf-Zählungen, aber den meisten Speicher brauchen die Untertitel: 23.207 Zeilen, ein gutes Drittel aller Daten.

![M124](M-scale/mit-hinweisen/zeilen-gegen-bytes.png)

Zahl (alle 47 Kanäle): 6.297.579 rows, 966 MB; video_stats 78,6 % of rows; transcripts 0,4 % of rows, 35,9 % of bytes · Zahl (Kiosk, 39 Kanäle): same (whole export) · gilt noch: yes (export, all 47 channels) · Top six tables plus the other 17.

### M126

Fast neun von zehn Videos in der Datenkrake sind älter als das Projekt selbst, das älteste stammt vom 21. Februar 2008.

![M126](M-scale/mit-hinweisen/aelter-als-das-projekt.png)

Zahl (alle 47 Kanäle): 19.914 of 23.210 (85,8 %) archive; oldest 02.01.2008 · Zahl (Kiosk, 39 Kanäle): 12.293 of 13.791 (89,1 %) archive; oldest "EEE Pc Touchscreen Kalibrierung & Tests" by Tristans Smartes Heim (vvME8t9jKos), 21.02.2008 · gilt noch: yes · Flagged only_hidden for its oldest video; the archive share is general, so it is drawn with the new oldest video.

### M127

Für kein einziges Video haben wir wirklich alles; am nächsten dran sind 87 Videos, denen nur die Musikliste fehlt.

![M127](M-scale/mit-hinweisen/abdeckung-je-tabelle.png)

Zahl (alle 47 Kanäle): 0 with 15/15, 88 with 14/15; transcript 57,4 %, LLM 21,9 %, heatmap 8,8 %, storyboard 6,9 % · Zahl (Kiosk, 39 Kanäle): 0 with 15/15, 87 with 14/15 (all missing only the music list); transcript 58,1 %, LLM 26,1 %, heatmap 10,6 %, storyboard 8,2 %, ad segments 4,5 %, music 1,6 % · gilt noch: yes · Flagged only_hidden for its example video; the coverage fact is general, the example is dropped.

### M128

Nur zwei Videobeschreibungen reizen YouTubes Grenze von 5.000 Zeichen voll aus, die Hälfte ist kürzer als 1.600 Zeichen.

![M128](M-scale/mit-hinweisen/beschreibungslaenge.png)

Zahl (alle 47 Kanäle): 7 at 5.000 characters (5 from one hidden channel); median 1.102 · Zahl (Kiosk, 39 Kanäle): 2 at 5.000 (Smartzeug, SmartHütte); median 1.592 of 13.313 versions · gilt noch: weakened: the cap is now a rarity · Step histogram with the cap line; the hidden channel that held five of seven is gone.

### M167

Von den 39 Kanälen haben wir praktisch jedes Video, das sie je veröffentlicht haben, bei 25 Kanälen stimmt die Zahl auf das Video genau.

![M167](M-scale/mit-hinweisen/fast-jedes-video.png)

Zahl (alle 47 Kanäle): 23.210 held vs 23.177 listed; 45 of 47 complete or more, 28 exact · Zahl (Kiosk, 39 Kanäle): 13.791 held vs 13.765 listed; 38 of 39 complete or more, 25 exact; only T-Flow Smart Home short (−6) · gilt noch: yes · Dot plot of held minus listed per channel.

## Was innerhalb eines Kanals wirkt

### O017

0,077

![O017](O-what-works/mit-hinweisen/merkmale-im-eigenen-kanal.png)

Zahl (alle 47 Kanäle): title length 9+/5− of 14 channels, pooled rho −0,006; best pooled \ · Zahl (Kiosk, 39 Kanäle): rho\ · gilt noch: partly: 11 of 13 features stay null, title length no longer does · title length 7+/1− of 8, pooled +0,15 (p 0,03); exclamation mark 6+/2−, pooled +0,12 (p 0,04); question mark 2+/4−, pooled 0,00; brightness 4+/4−, pooled +0,04

### O061

Wer freitags bis sonntags hochlädt, landet im eigenen Kanal im Schnitt elf Prozentpunkte weiter oben als mit einem Upload von Montag bis Donnerstag, und das in allen acht Kanälen.

![O061](O-what-works/mit-hinweisen/wochenende-im-eigenen-kanal.png)

Zahl (alle 47 Kanäle): 12 for / 1 against / 1 zero of 14; median +12 points; FE +0,095 (p 0,008) · Zahl (Kiosk, 39 Kanäle): 8 of 8 channels for; median +11 points; FE +0,083 (p 0,0003) · gilt noch: yes, stronger · Carried by uploads before 24.08. (8 of 8, median +19 points); after 24.08. only 2 of 5 channels, median −1,5 points. Also a row in the dot plot.

### O170

Im eigenen Kanal ist es fast egal, ob ein Video vormittags oder am späten Nachmittag online geht.

![O170](O-what-works/mit-hinweisen/merkmale-im-eigenen-kanal.png)

Zahl (alle 47 Kanäle): 11 for / 3 against; pooled rho −0,125 (p 0,007); before 12: 56th percentile, from 16: 50th · Zahl (Kiosk, 39 Kanäle): 5 for (earlier better) / 3 against; median rho −0,04; pooled −0,04 (p 0,52); FE +0,1 points per hour (p 0,89); before 12: 53,5, from 16: 51,7 · gilt noch: no · No own chart; the null is visible as the hour row in the dot plot.

### O173

Ein Short kurz nach dem Video nimmt ihm im eigenen Kanal keine Aufrufe weg.

![O173](O-what-works/mit-hinweisen/merkmale-im-eigenen-kanal.png)

Zahl (alle 47 Kanäle): gap 8+/6−, pooled +0,009; next-72 h uploads 6+/7−, pooled −0,014; Shorts 4+/6−, pooled 0,000 · Zahl (Kiosk, 39 Kanäle): gap 7+/1−, pooled +0,16 (p 0,01); next-72 h uploads 5+/3−, pooled −0,01; Shorts in next 72 h 2+/3−, pooled −0,03; median gap 3,3 days · gilt noch: partly: the break no longer is null, uploads after still are · The "a longer break does not help" half is gone in the kiosk sample (with 16 channels: 9+/7−, pooled +0,09), so the sentence keeps only the second half.

## Ohne Diagramm

| id | Thema | warum |
|---|---|---|
| B024 | B-titles | single number, no chart |
| B025 | B-titles | see list below |
| C007 | C-thumbnails | see below |
| C073 | C-thumbnails | Single number, see below. |
| C074 | C-thumbnails | see below |
| D032 | D-language | see list below |
| D081 | D-language | single number, no chart; numbers from scripts/zahlen-ohne-diagramm.py |
| E083 | E-sponsors | Not chartable for the kiosk. |
| F038 | F-replayed | Not chartable for the kiosk. |
| F085 | F-replayed | Not chartable for the kiosk. |
| G092 | G-rhythm | not chartable, see below |
| G093 | G-rhythm | not chartable, see below |
| I045 | I-history | see list below |
| I046 | I-history | see list below |
| I102 | I-history | single date, no chart |
| I103 | I-history | see list below |
| I106 | I-history | single date, no chart |
| I107 | I-history | see list below |
| J047 | J-comments | Single number; the per-channel view is J004's chart. |
| J109 | J-comments | Single number; per-channel superfan counts use different thresholds and do not compare as bars (Niels Maseberg's 32 rest on a threshold of 2 videos). |
| J111 | J-comments | See "Not chartable". |
| K053 | K-network | Tag vs spoken recounted from transcript_segments. "Most frequent term" comes from the global transcript_terms map and is not recomputable; two numbers, no chart. |
| K112 | K-network | Keyword map. |
| K113 | K-network | Keyword map. |
| K114 | K-network | Keyword map. |
| K158 | K-network | Keyword map. |
| K161 | K-network | Keyword map. |
| L116 | L-music-posts | see below |
| L165 | L-music-posts | see below |
| M058 | M-scale | The hidden channels carry a quarter of the long-form hours; without them the corpus is shorter than the watch time. |
| M125 | M-scale | Single number, no chart. |
| M166 | M-scale | A story about two videos, a chart would add nothing. |
| O062 | O-what-works | not chartable, see below |