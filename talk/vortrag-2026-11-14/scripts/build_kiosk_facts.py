"""Turn talk findings (deck/data/deck-data.json) into kiosk content.

    python -X utf8 talk/vortrag-2026-11-14/scripts/build_kiosk_facts.py

Writes
    apps/web/src/app/kiosk/funfacts/vortrag.json   fun facts in the format of facts.json (ids V01 ...)
    apps/web/src/lib/kioskSteckbrief.json          per channel: the talk's facts about that channel

Every sentence is built here from the numbers, so a new deck-data.json (the final snapshot on
12.11.) only needs a rerun. Only the 39 kiosk channels are in deck-data.json; the kiosk still
filters channels hidden later by title (fun facts) or by visibility (channel pages). Numbers
follow kiosk_nako.md (fmtNum, fmtShort, fmtRate, fmtPct in apps/web/src/lib/fmt.ts).
"""
import datetime as dt
import json
import math
import pathlib
import statistics

HERE = pathlib.Path(__file__).resolve().parent
TALK = HERE.parent
ROOT = TALK.parents[1]
DATA = json.loads((TALK / "deck/data/deck-data.json").read_text(encoding="utf-8"))
OUT_FACTS = ROOT / "apps/web/src/app/kiosk/funfacts/vortrag.json"
OUT_STECKBRIEF = ROOT / "apps/web/src/lib/kioskSteckbrief.json"
OUT_CHARTS = ROOT / "apps/web/src/lib/kioskTalkCharts.json"

F = DATA["facts"]
CH = DATA["channels"]
NBSP, NNBSP = " ", " "
MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]
MONTHS_LONG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September",
               "Oktober", "November", "Dezember"]
DOW = {1: "Montag", 2: "Dienstag", 3: "Mittwoch", 4: "Donnerstag", 5: "Freitag", 6: "Samstag", 7: "Sonntag"}
STAND = DATA["meta"]["snapshot_label"]


# ---------- numbers as in apps/web/src/lib/fmt.ts ----------
def _group(n):
    return f"{n:,}".replace(",", ".")


def num(v):
    return ("−" if v < 0 else "") + _group(abs(round(v)))


def _fixed(v, d):
    return f"{abs(v):,.{d}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def short(v):
    a = abs(v)
    for below, step in [(1e3, 1), (1e5, 100), (1e6, 1e3), (1e7, 1e5), (1e9, 1e6), (1e10, 1e8), (math.inf, 1e9)]:
        if a >= below:
            continue
        r = round(a / step) * step
        if r < below:
            a = r
            break
        a = r
    if a < 1e6:
        s = _group(int(round(a)))
    elif a < 1e7:
        s = _fixed(a / 1e6, 1).rstrip("0").rstrip(",") + NBSP + "Mio."
    elif a < 1e9:
        s = _group(int(round(a / 1e6))) + NBSP + "Mio."
    else:
        s = _fixed(a / 1e9, 1).rstrip("0").rstrip(",") + NBSP + "Mrd."
    return ("−" if v < 0 else "") + s


def rate(v):
    return _fixed(v, 1) if round(abs(v) * 10) / 10 < 10 else short(v)


def pct(share):
    p = share * 100
    return _fixed(p, 1 if round(abs(p) * 10) / 10 < 10 else 0) + NNBSP + "%"


def quote(w):
    return f"„{w}“"


def date_long(iso):
    d = dt.date.fromisoformat(iso[:10])
    return f"{d.day}. {MONTHS_LONG[d.month - 1]} {d.year}"


def date_short(iso):
    d = dt.date.fromisoformat(iso[:10])
    return f"{d.day}. {MONTHS[d.month - 1]} {d.year}"


def title(key):
    return CH[key]["title"]


def times_word(r):
    """2,1 -> 'gut doppelt so oft'; else '3,5-mal so oft' (as in the deck)."""
    words = {2: "doppelt", 3: "dreimal", 4: "viermal", 5: "fünfmal"}
    n = round(r)
    if n in words and abs(r - n) < 0.25:
        pre = "" if abs(r - n) <= 0.05 else ("gut " if r > n else "fast ")
        return pre + words[n]
    return rate(r) + "-mal"


# ---------- fun facts ----------
def chart(kind, ylabel, labels, series, fmt="num", sort=False, limit=0, scale=1):
    return {"kind": kind, "ylabel": ylabel, "fmt": fmt, "scale": scale, "sort": sort, "limit": limit,
            "labels": labels, "series": [{"label": l, "values": v} for l, v in series]}


facts = []


def fact(theme, de, ch):
    facts.append({"id": f"V{len(facts) + 1:02d}", "theme": "V-talk", "themeDe": theme, "title": de[:80],
                  "de": de, "holds": "ok", "score": None, "verdict": None, "chart": ch})


# 1 "einfach"
f = F["einfach"]
rows = f["rows"]
fact("Sprache",
     f"In {pct(f['values']['share'])} aller Videos mit Transkript fällt das Wort „einfach“, "
     f"öfter als jedes andere Wort, wenn man Füll- und Stoppwörter weglässt.",
     chart("bars", "Anteil der Videos, in denen das Wort fällt", [quote(r["word"]) for r in rows],
           [("Anteil", [r["share"] * 100 for r in rows])], fmt="pct"))

# 2 Bibles
v = F["kapitel-sprache"]["values"]
fact("Sprache",
     f"In den Transkripten der Szene stecken {short(v['words'])} gesprochene Wörter, so viele wie in "
     f"{num(v['bibles'])} Bibeln.",
     chart("bars", "Wörter", ["Transkripte der Szene", "Lutherbibel 1912"],
           [("Wörter", [v["words"], v["bible_words"]])]))

# 3 speaking pace
f = F["tempo"]
v = f["values"]
ratio = v["fastest_wpm"] / v["slowest_wpm"]
fact("Sprache",
     f"{title(v['fastest'])} redet mit {num(v['fastest_wpm'])} Wörtern pro Minute "
     f"{times_word(ratio)} so schnell wie {title(v['slowest'])} mit {num(v['slowest_wpm'])}.",
     chart("bars", "Gesprochene Wörter pro Minute", [title(r["ch"]) for r in f["rows"]],
           [("Wörter pro Minute", [r["wpm"] for r in f["rows"]])], sort=True, limit=12))

# 4 "KI"
s = [r for r in F["ki"]["series"] if r["words_per_ki"]]
first = next(r for r in s if r["ki"] >= 5)
last = s[-1]
fact("Sprache",
     f"{first['year']} fiel „KI“ einmal in {short(first['words_per_ki'])} gesprochenen Wörtern, "
     f"{last['year']} schon einmal in {short(last['words_per_ki'])}.",
     chart("line", "„KI“ je 100.000 gesprochene Wörter", [str(r["year"]) for r in F["ki"]["series"]],
           [("„KI“", [r["ki_per_100k"] for r in F["ki"]["series"]])], fmt="dec1"))

# 5 Christmas: the middle of the per-season medians, seasons with at least three channels
seasons = [r for r in F["saison"]["series"] if r["channels"] >= 3]


def to_eve(day):
    d = dt.date.fromisoformat(day)
    return (dt.date(d.year, 12, 24) - d).days


mid = sorted(seasons, key=lambda r: to_eve(r["median_day"]))[len(seasons) // 2]
md = dt.date.fromisoformat(mid["median_day"])
fact("Upload-Rhythmus",
     f"Das typische Weihnachtsvideo der Szene erscheint um den {md.day}. {MONTHS_LONG[md.month - 1]}, "
     f"gut zwei Wochen vor Heiligabend." if 14 <= to_eve(mid["median_day"]) <= 17 else
     f"Das typische Weihnachtsvideo der Szene erscheint um den {md.day}. {MONTHS_LONG[md.month - 1]}.",
     chart("bars", "Tage vor Heiligabend, mittleres Weihnachtsvideo je Saison",
           [str(r["season"]) for r in seasons], [("Tage", [to_eve(r["median_day"]) for r in seasons])]))

# 6 the monthly update race (all 39 channels, releases with at least two channels)
w = F["rennen"]["winners_all"]
total = sum(r["wins"] for r in w)
fact("Upload-Rhythmus",
     f"Beim monatlichen Home-Assistant-Update war {title(w[0]['ch'])} bei {num(w[0]['wins'])} von "
     f"{num(total)} Releases als Erster mit einem Video online, {title(w[1]['ch'])} bei {num(w[1]['wins'])}.",
     chart("bars", "Releases, bei denen der Kanal zuerst online war", [title(r["ch"]) for r in w],
           [("Releases", [r["wins"] for r in w])], sort=True))

# 7 polls of a rounded subscriber count
f = F["abfragen"]
v = f["values"]
ha = next(r for r in f["rows"] if r["ch"] == "haus_automation")
fact("Die Datenkrake selbst",
     f"Die Datenkrake hat die Abozahl von haus:automation {num(ha['polls'])}-mal abgefragt, "
     f"{'einmal' if ha['changes'] == 1 else num(ha['changes']) + '-mal'} hat sie sich geändert: "
     f"YouTube zeigt große Abozahlen auf drei Stellen gerundet.",
     chart("bars", "Abfragen, bei denen sich die angezeigte Abozahl geändert hat",
           [title(r["ch"]) for r in f["rows"]], [("Änderungen", [r["changes"] for r in f["rows"]])],
           sort=True, limit=12))

# 8 title words with an owner
r0 = next(r for r in F["sowie"]["rows"] if r["word"] == "sowie")
rows = F["sowie"]["rows"]
fact("Titel und A/B-Tests",
     f"Von {num(r0['total'])} Titeln der Szene mit dem Wort „sowie“ sind {num(r0['count'])} von {title(r0['ch'])}.",
     chart("bars", "Anteil der Titel mit dem Wort, die von diesem Kanal sind",
           [f"{title(r['ch'])} · {r['word']}" for r in rows], [("Anteil", [r["share"] * 100 for r in rows])],
           fmt="pct", sort=True))

# 9 signature emoji: each channel's most over-represented emoji
sig = [r for r in F["emoji"]["signature"] if r["rank"] == 1]
best = max((r for r in sig if r["count"] > r["others_upper"]), key=lambda r: r["count"])
fact("Kommentare",
     f"Unter den Videos von {title(best['ch'])} steht {best['emoji']} {num(best['count'])}-mal in den Kommentaren, "
     f"öfter als bei allen anderen Kanälen zusammen.",
     chart("bars", f"So oft steht {best['emoji']} in den Kommentaren",
           [title(best["ch"]), "alle anderen Kanäle zusammen, höchstens"],
           [("Anzahl", [best["count"], best["others_upper"]])]))

# 10 longest word
f = F["laengste-woerter"]
v = f["values"]
fact("Sprache",
     f"Das längste Wort, das in der Szene je gesagt wurde, hat {num(v['record_len'])} Buchstaben: "
     f"„{v['record_word']}“, bei {title(v['record_ch'])}.",
     chart("bars", "Buchstaben im längsten gesagten Wort", [title(r["ch"]) for r in f["rows"]],
           [("Buchstaben", [r["len"] for r in f["rows"]])], sort=True, limit=12))

# 11 the Gastspiel in the videos
f = F["hof"]
v = f["values"]
fact("Kanalgeschichte",
     f"Das Gastspiel kam schon in {num(v['gastspiel_videos'])} Videos von {num(v['gastspiel_channels'])} Kanälen vor, "
     f"{num(v['gastspiel_videos_spiel_und_zeug'])} davon bei Spiel und Zeug.",
     chart("bars", "Videos, in denen „Gastspiel“ vorkommt (Titel, Beschreibung oder gesprochen)",
           [title(r["ch"]) for r in f["rows"]], [("Videos", [r["videos"] for r in f["rows"]])], sort=True))

# 12 weekly streaks
rows = sorted(F["serie"]["rows"], key=lambda r: -r["longest_weeks"])
rec = rows[0]
run = max(F["serie"]["rows"], key=lambda r: r["running_weeks"] or 0)
fact("Upload-Rhythmus",
     f"{title(rec['ch'])} hat {num(rec['longest_weeks'])} Wochen am Stück jede Woche etwas hochgeladen. "
     f"Die längste Serie, die noch läuft, hat {title(run['ch'])} mit {num(run['running_weeks'])} Wochen.",
     chart("bars", "Längste Serie: Wochen in Folge mit mindestens einem Upload", [title(r["ch"]) for r in rows],
           [("Wochen", [r["longest_weeks"] for r in rows])], sort=True, limit=12))

# 13 Sunday
f = F["sonntag"]
v = f["values"]
fact("Upload-Rhythmus",
     f"Sonntag ist Smart-Home-Tag: Am Sonntag erscheinen {rate(v['sunday_per_monday'])}-mal so viele lange Videos "
     f"wie am Montag.",
     chart("bars", "Lange Videos nach Wochentag der Veröffentlichung", [DOW[r["dow"]] for r in f["series"]],
           [("Videos", [r["videos"] for r in f["series"]])]))

# 14 Shorts overtake
f = F["shorts"]
v = f["values"]
ser = [r for r in f["series"] if r["year"] >= 2017]
fact("Länge und Format",
     f"{ser[-1]['year']} kommen zum ersten Mal mehr Shorts als lange Videos: {num(v['shorts_this_year'])} gegen "
     f"{num(v['long_this_year'])} bis {STAND}." if v["shorts_this_year"] > v["long_this_year"] else
     f"{ser[-1]['year']} kamen bisher {num(v['shorts_this_year'])} Shorts und {num(v['long_this_year'])} lange Videos.",
     chart("line", "Uploads je Jahr, heute noch öffentlich", [str(r["year"]) for r in ser],
           [("Shorts", [r["shorts"] for r in ser]), ("lange Videos", [r["long"] for r in ser])]))

# 15 words with an owner in speech
rows = F["besitzer"]["soft_owners"]
o = rows[0]
fact("Sprache",
     f"{pct(o['share'])} aller „{o['word']}“ der Szene sagt {title(o['ch'])}.",
     chart("bars", "Anteil des Kanals an allen Nennungen des Worts", [f"{title(r['ch'])} · {r['word']}" for r in rows],
           [("Anteil", [r["share"] * 100 for r in rows])], fmt="pct", sort=True))

# 16 "Ciao" at the end, which hardly anyone watches
f = F["ciao"]
v = f["values"]
curve = f["series_peak"]
end = curve[-1]["mean_rel_peak"]
fact("Meistgesehene Stellen",
     f"Fast jedes zweite Video endet mit „Ciao“ oder „Tschüss“, aber am Ende liegt YouTubes „Meistgesehen“-Kurve "
     f"im Schnitt nur noch bei {pct(end)} ihrer höchsten Stelle." if 0.45 <= v["ciao_or_tschuess_share"] < 0.5 else
     f"{pct(v['ciao_or_tschuess_share'])} der Videos enden mit „Ciao“ oder „Tschüss“, aber am Ende liegt YouTubes "
     f"„Meistgesehen“-Kurve im Schnitt nur noch bei {pct(end)} ihrer höchsten Stelle.",
     chart("line", "„Meistgesehen“-Kurve, relativ zur höchsten Stelle des Videos, gemittelt",
           [f"{round(r['segment'])}{NNBSP}%" for r in curve], [("Kurve", [r["mean_rel_peak"] * 100 for r in curve])],
           fmt="pct"))

# 17 thanks against disappointment
f = F["danke"]
v = f["values"]
rows = f["rows"]
fact("Kommentare",
     f"In den Kommentarspalten steht {times_word(v['gratitude_per_disappointment'])} so oft Dank wie Enttäuschung: "
     f"{num(v['gratitude'])} zu {num(v['disappointment'])} Treffer.",
     chart("bars", "Treffer je 100 Kommentare", [r["label"] for r in rows],
           [("je 100 Kommentare", [r["per_100_comments"] for r in rows])], fmt="dec1"))

# The context line under each chart: what was counted, filters, n. The page adds "Stand …".
NOTES = {
    "V01": f"Anteil der {num(F['einfach']['n'])} Videos mit Transkript, in denen das Wort fällt; ohne die Füll- und Stoppwörter der Kiosk-Liste.",
    "V02": "Alle Transkripte, meist automatische Untertitel. Lutherbibel von 1912 mit 66 Büchern, mit derselben Regel gezählt.",
    "V03": f"Mittel je Kanal über {num(F['tempo']['n'])} Videos mit Transkript.",
    "V04": "„KI“ auch in Wörtern wie „KI-Assistent“, dazu „künstliche Intelligenz“, ohne Fehltreffer wie „KiKa“; nach Upload-Jahr.",
    "V05": "Titel mit „Weihnacht“, „Christmas“, „Advent“ oder „Nikolaus“; Saisons mit Videos von mindestens drei Kanälen; der Satz nimmt die mittlere Saison.",
    "V06": f"Erstes Video mit der Versionsnummer im Titel, Shorts und Beta zählen mit; nur Releases mit Videos von mindestens zwei Kanälen, Dez. 2021 bis Okt. 2026.",
    "V07": "Jede Abfrage der angezeigten Abozahl seit Ende Mai 2026. Unter 1.000 Abos zeigt YouTube die genaue Zahl, darüber springt sie in großen Schritten.",
    "V08": "Aktuelle Titel aller Kanäle im Kiosk, Groß- und Kleinschreibung egal.",
    "V09": "Aus den 15 häufigsten Emoji je Kommentarspalte, Hauttöne zusammengefasst, Antworten der Creator zählen mit. „Öfter als alle anderen zusammen“ gilt auch gegen die höchste Zahl, die deren Listen zulassen.",
    "V10": "Je Kanal das längste Wort ohne Bindestrich und Ziffern, so wie es im automatischen Transkript steht, Hörfehler inklusive.",
    "V11": f"Titel, Beschreibung oder gesprochener Text, ohne Kommentare, seit {date_short(F['hof']['values']['gastspiel_first_mention'])}.",
    "V12": "Wochen von Montag bis Sonntag in Berliner Zeit mit mindestens einem heute öffentlichen Upload, Shorts zählen mit.",
    "V13": f"Lange Videos ohne Shorts, Wochentag der Veröffentlichung in Berliner Zeit, alle Jahre; n = {num(F['sonntag']['n'])}.",
    "V14": "Nur Videos, die heute noch öffentlich sind.",
    "V15": "Gesprochene Wörter in allen Transkripten der Kanäle im Kiosk.",
    "V16": f"Je Video relativ zu seiner meistgesehenen Stelle, gemittelt über {num(F['ciao']['values']['heatmap_videos'])} lange Videos; das ist keine Zuschauerzahl. Waagrecht: Position im Video.",
    "V17": "Schlagwortsuche in allen gesammelten Kommentaren, ein Kommentar kann mehrere Treffer haben; Antworten der Creator zählen mit.",
}
assert set(NOTES) == {f["id"] for f in facts}, sorted(set(NOTES) ^ {f["id"] for f in facts})
for fct in facts:
    fct["note"] = NOTES[fct["id"]]
    fct["stand"] = STAND

# The big value on the overview tile, and which six facts the overview shows, in this order.
BIG = {
    "V01": pct(F["einfach"]["values"]["share"]),
    "V02": f"{num(F['kapitel-sprache']['values']['bibles'])} Bibeln",
    "V05": f"{md.day}. {MONTHS_LONG[md.month - 1]}",
    "V06": f"{num(w[0]['wins'])} von {num(total)}",
    "V07": f"{num(ha['polls'])}-mal",
    "V09": best["emoji"],
    "V11": f"{num(F['hof']['values']['gastspiel_videos'])} Videos",
    "V13": f"{rate(F['sonntag']['values']['sunday_per_monday'])}-mal",
}
HIGHLIGHT = ["V11", "V09", "V01", "V13", "V07", "V02"]
for fct in facts:
    if fct["id"] in BIG:
        fct["big"] = BIG[fct["id"]]
    if fct["id"] in HIGHLIGHT:
        fct["highlight"] = HIGHLIGHT.index(fct["id"]) + 1

OUT_FACTS.write_text(json.dumps(facts, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{OUT_FACTS.relative_to(ROOT)}: {len(facts)} facts")


# ---------- Steckbrief: per channel ----------
def by(fid, key="rows"):
    return {r["ch"]: r for r in (F[fid].get(key) or []) if r.get("ch")}


tempo = sorted(F["tempo"]["rows"], key=lambda r: -r["wpm"])
tempo_rank = {r["ch"]: i + 1 for i, r in enumerate(tempo)}
tempo_median = statistics.median(r["wpm"] for r in tempo)
filler = {r["ch"]: r for r in F["fuellwoerter"]["robust"] if r["word"] and r["ratio"] >= 1.5}
longest = by("laengste-woerter")
owner = {r["ch"]: r for r in F["sowie"]["rows"]}
emoji = {r["ch"]: r for r in F["emoji"]["signature"] if r["rank"] == 1}
day = by("sonntag")
hour = by("uhrzeit")
streak = by("serie")
faces = by("gesichter")
face_scene = F["gesichter"]["values"]["face_share_long"]
hearts = by("herzen")
heart_scene = F["herzen"]["values"]["heart_share_others_scene"]
firsts = by("erste-videos")
polls = by("abfragen")
year = F["uhrzeit"]["values"]["year"]


def hhmm(h):
    m = round(h * 60) % (24 * 60)
    return f"{m // 60:02d}:{m % 60:02d}{NBSP}Uhr"


steckbrief = {}
for key, c in CH.items():
    rows = []
    if key in emoji:
        e = emoji[key]
        rows.append({"icon": "emoji", "name": "Typisches Emoji in den Kommentaren", "state": e["emoji"],
                     "secondary": f"{num(e['count'])}-mal, {rate(e['lift'])}-mal so häufig wie im Schnitt der Szene"})
    if key in tempo_rank:
        t = next(r for r in tempo if r["ch"] == key)
        rows.append({"icon": "speed", "name": "Sprechtempo", "state": f"{num(t['wpm'])} Wörter pro Minute",
                     "secondary": f"Platz {tempo_rank[key]} von {len(tempo)}, die Szene liegt im Mittel bei {num(tempo_median)}"})
    if key in filler:
        r = filler[key]
        rows.append({"icon": "filler", "name": "Auffälligstes Füllwort", "state": quote(r["word"]),
                     "secondary": f"{rate(r['ratio'])}-mal so oft wie in der Szene"})
    if key in longest:
        r = longest[key]
        rows.append({"icon": "word", "name": "Längstes gesagtes Wort", "state": f"{num(r['len'])} Buchstaben",
                     "secondary": quote(r["word"])})
    if key in owner:
        r = owner[key]
        rows.append({"icon": "title", "name": "Titelwort, das fast nur ihr benutzt", "state": quote(r["word"]),
                     "secondary": f"{num(r['count'])} von {num(r['total'])} Titeln der Szene mit diesem Wort"})
    if key in day:
        r = day[key]
        rows.append({"icon": "calendar", "name": "Häufigster Upload-Tag", "state": DOW[r["top_dow"]],
                     "secondary": f"{pct(r['top_share'])} der langen Videos seit 2025"})
    if key in hour:
        r = hour[key]
        rows.append({"icon": "clock", "name": "Upload-Uhrzeit im Schnitt", "state": hhmm(r["mean_hour"]),
                     "secondary": f"über {num(r['uploads'])} Uploads {year}"})
    if key in streak and streak[key]["longest_weeks"] >= 4:
        r = streak[key]
        running = r["running_weeks"] or 0
        if running >= 4 and running == r["longest_weeks"]:
            sec = f"läuft seit {date_short(r['running_since'])}, die längste Serie des Kanals"
            state = f"{num(running)} Wochen"
        elif running >= 4:
            state = f"{num(running)} Wochen"
            sec = f"läuft seit {date_short(r['running_since'])}, Rekord {num(r['longest_weeks'])} Wochen"
        else:
            state = f"{num(r['longest_weeks'])} Wochen"
            sec = f"Rekord, von {date_short(r['longest_from'])} bis {date_short(r['longest_to'])}"
        rows.append({"icon": "streak", "name": "Jede Woche ein Upload, in Folge", "state": state, "secondary": sec})
    if key in faces:
        r = faces[key]
        rows.append({"icon": "face", "name": "Gesicht auf dem Thumbnail", "state": pct(r["face_share"]),
                     "secondary": f"von {num(r['thumbnails'])} Thumbnails, in der Szene {pct(face_scene)}"})
    if key in hearts:
        r = hearts[key]
        rows.append({"icon": "heart", "name": "Kommentare anderer mit Herz vom Creator", "state": pct(r["heart_share_others"]),
                     "secondary": f"von {num(r['comments_others'])} Kommentaren, in der Szene {pct(heart_scene)}"})
    if key in firsts:
        r = firsts[key]
        rows.append({"icon": "first", "name": "Ältestes öffentliches Video", "state": date_short(r["first_date"]),
                     "secondary": r["title"], "video": r["video_id"]})
    if key in polls:
        r = polls[key]
        ch_txt = "nie" if r["changes"] == 0 else ("einmal" if r["changes"] == 1 else f"{num(r['changes'])}-mal")
        rows.append({"icon": "poll", "name": "Abozahl abgefragt", "state": f"{num(r['polls'])}-mal",
                     "secondary": f"seit {date_short(r['since'])}, {ch_txt} hat sie sich geändert"})
    if rows:
        steckbrief[c["id"]] = rows

OUT_STECKBRIEF.write_text(json.dumps({"stand": STAND, "channels": steckbrief}, ensure_ascii=False, indent=1) + "\n",
                          encoding="utf-8")
print(f"{OUT_STECKBRIEF.relative_to(ROOT)}: {len(steckbrief)} channels")

# ---------- charts for kiosk tabs ----------
f = F["acht-minuten"]
v = f["values"]
eight = {
    "headline": f"Knapp über 8 Minuten gibt es {times_word(v['ratio'])} so viele Videos wie knapp darunter",
    "note": (f"Lange Videos seit 2022 zwischen 6:00 und 10:00 Minuten in 10-Sekunden-Schritten, Premieren und "
             f"Livestreams eingeschlossen; n = {num(f['n'])}. 8:00 bis 8:29: {num(v['from_8_00_to_8_29'])} Videos, "
             f"7:30 bis 7:59: {num(v['from_7_30_to_7_59'])}. Ab 8 Minuten erlaubt YouTube Werbung mitten im Video. "
             f"Bis 2019 gab es die Kante nicht ({rate(v['ratio_bis_2019'])}-mal so viele). Stand {STAND}."),
    "threshold_s": v["midroll_threshold_s"],
    "bins": [{"s": r["bin_s"], "n": r["ab_2022"]} for r in f["series"]],
}
OUT_CHARTS.write_text(json.dumps({"stand": STAND, "eightMinutes": eight}, ensure_ascii=False, indent=1) + "\n",
                      encoding="utf-8")
print(f"{OUT_CHARTS.relative_to(ROOT)}: eightMinutes {len(eight['bins'])} bins")
for fct in facts:
    print(fct["id"], fct["de"])
