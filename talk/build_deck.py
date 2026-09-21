"""Build the FERNBEDIENT talk template and the first version of the CCC deck.

Outputs (next to this file, in ./out):

  FERNBEDIENT-Vorlage.potx   master + layouts + theme swatches, for starting new decks
  CCC-Talk-v1.pptx           the first version of the talk, ready to edit together

The talk is the Datenkrake database audit of 2026-09-12: 5.8 million rows, 47 German
smart-home channels, looking for fraud and finding our own bugs instead.

Usage:  .venv-analysis/Scripts/python talk/build_deck.py
"""
from __future__ import annotations

from pathlib import Path

from pptx import Presentation

import deck_lib as D

OUT = D.HERE / "out"
OUT.mkdir(exist_ok=True)


def new_presentation():
    prs = Presentation()
    prs.slide_width, prs.slide_height = D.W, D.H
    D.restyle_masters(prs)
    return prs


# --------------------------------------------------------------- the template

def build_template():
    """An empty deck carrying only the CI: master, layouts, theme swatches."""
    prs = new_presentation()
    s = D.s_title(
        prs,
        "Vorlage",
        "FERNBEDIENT\nVortragsvorlage",
        "16:9 · dunkel · JetBrains Mono · untere 10 % bleiben frei für den c3voc-Bauchbinden-Bereich",
        "Farben und Schrift kommen aus talk/tokens.json. Die Akzentfarbe #cfb88c ist "
        "ausschliesslich Layout-Farbe und niemals eine Datenfarbe.",
    )
    D.notes(s, "Diese Datei ist die Vorlage, nicht der Vortrag. Neue Folien erben "
               "Hintergrund, Schrift und Farbpalette vom Folienmaster.")

    D.s_section(prs, 2, "Layouts", "Was in der Vorlage steckt",
                "Titel · Kapitel · Aufzählung · Aussage · Kennzahl · Abbildung")

    D.s_bullets(prs, 3, "Verfügbare Bausteine", [
        ("Titel — ", "Auftakt mit Kicker, Titel, Unterzeile und Metazeile"),
        ("Kapitel — ", "Nummer, Überschrift, optionaler Einleitungssatz"),
        ("Aufzählung — ", "höchstens fünf Punkte, sonst wird die Folie zur Textwand"),
        ("Aussage — ", "ein Satz gross gesetzt, für den Kernsatz eines Kapitels"),
        ("Kennzahl — ", "eine Zahl gross, Beschriftung darunter"),
        ("Abbildung — ", "Bild plus Herkunftszeile aus manifest.csv"),
    ], section="Vorlage")

    D.s_stat(prs, 4, "#cfb88c", "Die Akzentfarbe",
             "Foliennummern, Kapitelmarken, Hervorhebungen. Niemals in einem Diagramm — "
             "sonst liest das Publikum ein hervorgehobenes Wort als Datenreihe.",
             section="Vorlage")

    D.s_statement(prs, 5,
                  "Die Datenfarben gehören den Daten.",
                  "Akzent 1–6 im Farbwähler sind exakt die sechs Reihenfarben der "
                  "Abbildungen. Wer im Editor ein Diagramm baut, ist damit automatisch "
                  "im Corporate Design.",
                  section="Vorlage")

    path = OUT / "FERNBEDIENT-Vorlage.pptx"
    prs.save(str(path))
    D.apply_theme_to(path)
    potx = OUT / "FERNBEDIENT-Vorlage.potx"
    D.to_potx(path, potx)
    path.unlink()
    return potx


# ------------------------------------------------------------------- the talk

def build_talk():
    prs = new_presentation()
    n = 0

    def nxt():
        nonlocal n
        n += 1
        return n

    # --- Auftakt -------------------------------------------------------------
    s = D.s_title(
        prs,
        "Datenkrake · Audit 2026-09-12",
        "Wir haben 5,8 Millionen\nZeilen nach Betrug durchsucht",
        "Gefunden haben wir drei Bugs in unserem eigenen Sammler.",
        "47 deutsche Smart-Home-YouTube-Kanäle · 22.410 Videos · 110 Tage Beobachtung\n"
        "FERNBEDIENT · Stand 12. September 2026",
    )
    D.notes(s, "Aufschlag: Wir sind mit einer Betrugshypothese reingegangen und mit einem "
               "Bugreport über uns selbst rausgekommen. Genau das ist der Vortrag.")
    nxt()

    D.s_bullets(prs, nxt(), "Worum es geht", [
        ("Datenkrake — ", "ein Crawler, der 47 deutsche Smart-Home-Kanäle beobachtet"),
        ("Alle 5 Minuten — ", "für frische Videos; einmal täglich für alte"),
        ("Seit 110 Tagen — ", "durchgehend, mit einer grossen Ausnahme"),
        ("Die Frage — ", "kauft in dieser Nische jemand Views, Likes oder Kommentare?"),
    ], section="Einleitung")

    D.s_stat(prs, nxt(), "5.793.356", "Zeilen in 31 Tabellen",
             "22.410 Videos, 47 Kanäle, drei Aggregationsebenen, sieben Analysefamilien. "
             "Der ganze Datenbestand, nicht eine Stichprobe.",
             section="Einleitung")

    # --- Kapitel 1: die Suche ------------------------------------------------
    D.s_section(prs, nxt(), "Kapitel 1", "Was wir gesucht haben",
                "Gekaufte Views, Engagement-Farmen, Bot-Kommentare — die üblichen Verdächtigen.")

    D.s_bullets(prs, nxt(), "Die Verdachtsmomente", [
        "Views, die über Nacht springen",
        "Abonnentenzahlen, die rückwärts laufen",
        "Kommentar-Salven zu unmöglichen Uhrzeiten",
        "Ziffernverteilungen, die Benfords Gesetz verletzen",
        "Thumbnails, die verdächtig gut funktionieren",
    ], section="Die Suche")

    s = D.s_figure(prs, nxt(), "Erste Ziffer der Abonnentenzahlen je Kanal",
                   "a_channel_first_digit_smallmult",
                   note="Sieht nach Manipulation aus.",
                   section="Die Suche")
    D.notes(s, "Hier die Falle aufbauen: Das sieht falsch aus. Ist es aber nicht — "
               "YouTube rundet Abonnentenzahlen auf drei signifikante Stellen. "
               "Ziffernebene ist damit per Konstruktion kaputt. Auflösung erst später.")

    # --- Kapitel 2: das Ergebnis ---------------------------------------------
    D.s_section(prs, nxt(), "Kapitel 2", "Was wir gefunden haben")

    s = D.s_statement(prs, nxt(),
                      "Nichts.",
                      "Kein Hinweis auf Betrug, gekaufte Views, Engagement-Farmen oder "
                      "Bot-Aktivität — nirgends im gesamten Korpus.",
                      section="Das Ergebnis")
    D.notes(s, "Pause machen. Das ist die Schlagzeile und sie ist unbefriedigend — "
               "genau darum ist sie ehrlich.")

    D.s_bullets(prs, nxt(), "Was stattdessen dahintersteckte", [
        ("Rundung — ", "YouTube rundet Abos auf ~3 signifikante Stellen"),
        ("Nachvalidierung — ", "YouTube zieht kurz nach Upload selbst Views ab"),
        ("Unser Sammler — ", "Ausfälle, Fehlmessungen, ein Parser-Bug"),
        ("Arithmetik — ", "alles wächst mit dem Alter, also korreliert alles mit allem"),
    ], section="Das Ergebnis")

    # --- Kapitel 3: unsere Bugs ----------------------------------------------
    D.s_section(prs, nxt(), "Kapitel 3", "Drei Bugs, alle bei uns",
                "Die bestbelegten und überraschendsten Funde lagen auf unserer Seite der Leitung.")

    D.s_stat(prs, nxt(), "0", "Zeilen in api_calls",
             "Die Telemetrie-Tabelle des Sammlers ist im Schema deklariert und wurde in der "
             "gesamten Projektgeschichte nie beschrieben. Jede Aussage über unsere eigene "
             "Verfügbarkeit ist deshalb ein Zeitstempel-Proxy.",
             section="Unsere Bugs", color=D.CRITICAL)

    s = D.s_statement(prs, nxt(),
                      'parseInt(d.viewCount ?? "0", 10)',
                      "Fehlt das Feld im Payload, wird daraus eine harte 0 statt NULL. "
                      "Eine 0 in video_stats.views heisst seitdem entweder "
                      "»niemand hat geschaut« oder »wir konnten es nicht lesen«.",
                      section="Unsere Bugs")
    D.notes(s, "apps/worker/src/jobs/poll-stats.ts Zeile 18. Zwei Zeilen darunter macht "
               "dieselbe Datei es beim /next-Fehler richtig und schreibt likes: null.")

    D.s_bullets(prs, nxt(), "Woran der Bug aufgeflogen ist", [
        ("94 Videos — ", "melden bei jeder Messung 0 Views, über 12.819 Messungen"),
        ("73 davon — ", "haben gleichzeitig positive Likes"),
        ("Unmöglich — ", "ein Video mit null Views kann keine Likes haben"),
        ("91 von 94 — ", "haben deaktivierte Kommentare: zugriffsbeschränkt"),
        ("Der Fix — ", "vier Zeilen"),
    ], section="Unsere Bugs")

    D.s_figure(prs, nxt(), "Die 94 Videos mit dauerhaft null Views",
               "fx_zero_views_bug",
               note="Die Likes verraten den Parser.",
               section="Unsere Bugs")

    D.s_figure(prs, nxt(), "Rückwärtslaufende Zähler, nach Ursache zerlegt",
               "b_decrements_waterfall",
               note="Fast alles ist Rundung und Nachvalidierung.",
               section="Unsere Bugs")

    # --- Kapitel 4: wie Daten lügen ------------------------------------------
    D.s_section(prs, nxt(), "Kapitel 4", "Wie diese Daten einen anlügen",
                "Das eigentlich Wertvolle: eine Vorführung, wie leicht man hier "
                "zu einer selbstbewusst falschen Antwort kommt.")

    D.s_stat(prs, nxt(), "ρ = 0,314", "Helle Thumbnails bekommen mehr Views",
             "Spearman-Korrelation über den gesamten Korpus. Ein klares, "
             "verkaufbares Ergebnis — und die Grundlage für eine Empfehlung, "
             "die komplett falsch gewesen wäre.",
             section="Wie Daten lügen", color=D.SERIES[0])

    s = D.s_stat(prs, nxt(), "ρ = 0,016", "Nach Kontrolle für Alter und Kanal",
                 "Die Helligkeit ist über die Jahre gestiegen, ältere Videos hatten länger "
                 "Zeit, Views zu sammeln. Beide Grössen messen das Veröffentlichungsdatum.",
                 section="Wie Daten lügen", color=D.GOOD)
    D.notes(s, "q = 0,077, überlebt die BH-FDR-Korrektur nicht. Der Effekt ist weg.")

    D.s_figure(prs, nxt(), "Korrelationen vor und nach Kontrolle",
               "d_forest_partial_collapse",
               note="Der Zusammenbruch ist fast vollständig.",
               section="Wie Daten lügen")

    D.s_bullets(prs, nxt(), "Warum das kein Methodenfehler ist", [
        ("Gegenprobe — ", "ρ(Views, Likes) fällt nur von 0,874 auf 0,842"),
        ("Weil — ", "dieser Zusammenhang mechanisch ist, nicht konfundiert"),
        ("Ein Verfahren — ", "das alles plattmacht, wäre kaputt. Dieses macht es nicht"),
        ("Ehrlicher Mittelfall — ", "Videolänge halbiert sich auf 0,161, bleibt aber real"),
    ], section="Wie Daten lügen")

    s = D.s_statement(prs, nxt(),
                      "Titel ändern ruiniert dein Video.\nMinus 70 Prozent.",
                      "Bis man mit gleichaltrigen Videos vergleicht, die niemand angefasst hat. "
                      "Dann bleiben −10 Prozent, das Konfidenzintervall kreuzt die Null, n = 48.",
                      section="Wie Daten lügen")
    D.notes(s, "Und der Rest-Confounder bleibt offen: Leute ändern Titel, WEIL das Video "
               "schlecht läuft. Umgekehrte Kausalität. 48 Paare trennen das nicht.")

    # --- Kapitel 5: Grenzen --------------------------------------------------
    D.s_section(prs, nxt(), "Kapitel 5", "Was die Daten nicht können",
                "Vier Eigenschaften entscheiden, welche Fragen überhaupt beantwortbar sind.")

    D.s_stat(prs, nxt(), "89 %", "der Videos wurden nie beim Wachsen beobachtet",
             "20.041 von 22.410 Videos sind älter als unsere Beobachtung. Für sie haben wir "
             "einen aktuellen Zählerstand und keine Ahnung, wie er zustande kam. "
             "Das Archiv ist 18 Jahre tief, das Fenster 110 Tage schmal.",
             section="Grenzen")

    D.s_stat(prs, nxt(), "207 Stunden", "Komplettausfall des Sammlers",
             "7. bis 15. August 2026: 214 Messungen gegen eine Grundlast von 1.567 pro Stunde. "
             "In jedem Geschwindigkeits- und Changepoint-Test hier maskiert.",
             section="Grenzen", color=D.CRITICAL)

    D.s_figure(prs, nxt(), "Der Ausfall im Stundenraster",
               "g_blackout_detail",
               note="Nicht wegzudiskutieren, nur zu maskieren.",
               section="Grenzen")

    D.s_bullets(prs, nxt(), "Vier Fragen, die wir nicht beantworten können", [
        ("api_calls ist leer — ", "»unser Ausfall oder deren Verhalten?« nie direkt"),
        ("Keine Kommentar-Zeitstempel — ", "nur relative Strings, Bot-Timing untestbar"),
        ("Kommentarzähler nie erhoben — ", "jede Zahl ist unsere eigene Abdeckung"),
        ("Kanal-Gesamtviews nie erhoben — ", "der klassische Divergenz-Check fällt aus"),
    ], section="Grenzen")

    # --- Kapitel 6: Methode --------------------------------------------------
    D.s_section(prs, nxt(), "Kapitel 6", "Warum wir uns selbst glauben")

    D.s_bullets(prs, nxt(), "Was den Unterschied gemacht hat", [
        ("Präregistrierung — ", "der Analyseplan stand vor der ersten Abfrage"),
        ("Abweichungen protokolliert — ", "jede, mit Begründung"),
        ("Negativkontrollen — ", "Likes als Gegenprobe zu jeder Kontrollrechnung"),
        ("Nullergebnisse dokumentiert — ", "damit niemand dieselbe Sackgasse zweimal läuft"),
        ("Eigene Fehler notiert — ", "Bugs im Audit-Werkzeug stehen mit im Bericht"),
    ], section="Methode")

    s = D.s_statement(prs, nxt(),
                      "Ein solides Nullergebnis steht über\neinem schwachen Positivbefund.",
                      "So ist die Fundliste sortiert: Belegstärke mal Überraschung. "
                      "Deshalb steht unser eigener Sammler ganz oben.",
                      section="Methode")
    D.notes(s, "Das ist die Kernaussage des Vortrags. Hier langsam sprechen.")

    # --- Schluss -------------------------------------------------------------
    D.s_section(prs, nxt(), "Fazit", "Zum Mitnehmen")

    D.s_bullets(prs, nxt(), "Drei Dinge", [
        ("Erstens — ", "in einem Korpus, wo alles mit dem Alter wächst, ist eine "
                       "rohe Korrelation fast nichts wert"),
        ("Zweitens — ", "wer keine Telemetrie schreibt, kann eigene Ausfälle nie "
                        "von fremdem Verhalten trennen"),
        ("Drittens — ", "die auffälligsten Muster in einer grossen Datenbank stammen "
                        "meistens aus der eigenen Pipeline"),
    ], section="Fazit")

    s = D.s_title(
        prs,
        "Danke",
        "Fragen?",
        "Der vollständige Audit-Bericht, alle 554 Abbildungen und jede Abfrage sind offen.",
        "FERNBEDIENT · datenkrake.gastspiel.rath.li\n"
        "Snapshot 2026-09-12 13:44:47 UTC — jede Zahl im Vortrag stammt daraus.",
    )
    D.notes(s, "Für die Fragerunde bereithalten: Warum 47 Kanäle? Wie ist der Sammler "
               "rechtlich aufgestellt? Was passiert mit den drei Bugs?")
    nxt()

    path = OUT / "CCC-Talk-v1.pptx"
    prs.save(str(path))
    D.apply_theme_to(path)
    return path, n


if __name__ == "__main__":
    tmpl = build_template()
    talk, count = build_talk()
    print("Vorlage:  {}  ({:.0f} KB)".format(tmpl.name, tmpl.stat().st_size / 1024))
    print("Vortrag:  {}  ({:.1f} MB, {} Folien)".format(
        talk.name, talk.stat().st_size / 1024 / 1024, count))
