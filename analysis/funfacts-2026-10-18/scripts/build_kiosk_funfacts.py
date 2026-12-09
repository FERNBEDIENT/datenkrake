"""Build the kiosk fun-facts data: facts.json with a native chart for every fact.

Usage (from the repo root):
  .venv-analysis/Scripts/python.exe -X utf8 analysis/funfacts-2026-10-18/scripts/build_kiosk_funfacts.py <web app root>

Reads charts-kiosk/charts.json + verdicts_merged.json + the chart CSVs, and for the
time-series facts recomputes finer (quarterly / half-yearly) points from the DuckDB
snapshot, always without the kiosk-hidden channels. Writes
  <web>/src/app/kiosk/funfacts/facts.json
A fact without a drawable chart is left out; the page shows native charts only.
"""
import sys, json, re, pathlib
import pandas as pd
import duckdb

WEB = pathlib.Path(sys.argv[1])
ROOT = pathlib.Path("analysis/funfacts-2026-10-18")
CK = ROOT / "charts-kiosk"
DB = "data/csv-2026-10-18/datenkrake.duckdb"
OUT_JSON = WEB / "src/app/kiosk/funfacts/facts.json"
OUT_JSON.parent.mkdir(parents=True, exist_ok=True)

THEME = {"A-growth": "Wachstum und Dynamik", "B-titles": "Titel und A/B-Tests", "C-thumbnails": "Thumbnails", "D-language": "Sprache",
         "E-sponsors": "Sponsoren und Geld", "F-replayed": "Meistgesehene Stellen", "G-rhythm": "Upload-Rhythmus", "H-durations": "Länge und Format",
         "I-history": "Kanalgeschichte", "J-comments": "Kommentare", "K-network": "Netzwerk und Publikum", "L-music-posts": "Musik, Vorschaubilder, Community-Posts",
         "M-scale": "Die Datenkrake selbst", "O-what-works": "Was innerhalb eines Kanals wirkt"}

# Sentences the gallery parse got wrong (a stray pipe in the agent's README table).
DE_OVERRIDE = {
    "D009": "Sieben von zehn „letztendlich“ in 17 Mio. Wörtern kommen von einem einzigen Kanal, nämlich Jan Pörtner, und das „letztlich“ gehört mit 78 % fast genauso exklusiv smarterkram.",
    "O017": "Innerhalb eines Kanals sagen Helligkeit, Farbe, Gesicht oder Fragezeichen im Titel nichts über die Aufrufe, nur längere Titel laufen in sieben von acht Kanälen etwas besser.",
}

HIDDEN = "(SELECT channel_id FROM kiosk_hidden_channels)"
LONG = f"NOT is_short AND channel_id NOT IN {HIDDEN}"


def short_channel(t):
    t = str(t)
    m = {"Jan Pörtner - Smart Home | Heimnetzwerk | Technik": "Jan Pörtner", "Tech:Things - Vieles Rund um Technik-Gadgets": "Tech:Things",
         "Flotomation | Flo": "Flotomation", "smarterkram | Olli": "smarterkram", "Tech_Sweety I Svetlana": "Tech_Sweety"}
    return m.get(t, t)


def holds_class(h):
    s = (h or "").lower()
    if s.startswith("yes") and not re.search(r",|weaker|smaller|narrow|different|new|fewer|partly|other|but", s): return "ok"
    if s.startswith("no") or s.startswith("weakened") or s.startswith("partly") or s.startswith("step"): return "bad"
    return "warn"


def num(v):
    try:
        f = float(v)
        return None if f != f else round(f, 4)
    except Exception:
        return None


# ---- chart builders. Each returns {kind, ylabel, fmt, scale, sort, limit, labels, series[, colors]} ----

def bars(df, x, cols, ylabel, fmt="num", scale=1, sort=True, limit=16, labels=None, colors=None, shorten=True):
    """cols: list of (column, series label). labels: optional explicit label list."""
    if labels is None:
        labels = [short_channel(v) if shorten else str(v) for v in df[x].astype(str)]
    series = [dict(label=l, values=[num(v) for v in df[c]]) for c, l in cols]
    keep = [i for i in range(len(labels)) if any(s["values"][i] is not None for s in series)]
    out = dict(kind="bars", ylabel=ylabel, fmt=fmt, scale=scale, sort=sort, limit=limit,
               labels=[labels[i] for i in keep], series=[dict(label=s["label"], values=[s["values"][i] for i in keep]) for s in series])
    if colors is not None:
        out["colors"] = [colors[i] for i in keep]
    return out


def line(df, x, cols, ylabel, fmt="num", scale=1):
    return dict(kind="line", ylabel=ylabel, fmt=fmt, scale=scale, sort=False, limit=0, labels=[str(v) for v in df[x]],
                series=[dict(label=l, values=[num(v) for v in df[c]]) for c, l in cols])


def hist(values, edges, labels, ylabel, fmt="num"):
    counts = [0] * len(labels)
    for v in values:
        if v is None or v != v: continue
        for i in range(len(labels)):
            lo, hi = edges[i], edges[i + 1]
            if lo <= v < hi:
                counts[i] += 1; break
    return dict(kind="bars", ylabel=ylabel, fmt=fmt, scale=1, sort=False, limit=len(labels), labels=labels,
                series=[dict(label=ylabel, values=counts)])


def quarter_label(y, q):
    return f"{int(y)}-Q{int(q)}"


# ---- finer time series straight from the snapshot (visible channels only) ----
con = duckdb.connect(DB, read_only=True)
con.execute("SET TimeZone='UTC'")


def q(sql):
    return con.execute(sql).df()


def quarterly_title_share(pattern_sql, ylabel, label, balanced=True, start="2015-01-01", case_sensitive=False):
    """Share of long-form titles matching a regex, per quarter; balanced = mean over channels with >= 5 uploads in the quarter."""
    fn = "regexp_matches(title, $re$" + pattern_sql + "$re$)" if case_sensitive else "regexp_matches(title, $re$" + pattern_sql + "$re$, 'i')"
    df = q(f"""
      WITH v AS (SELECT channel_id, year(published_at) y, quarter(published_at) qu, {fn} AS hit
                 FROM videos WHERE {LONG} AND published_at >= '{start}'),
      per_ch AS (SELECT channel_id, y, qu, count(*) n, avg(hit::INT) sh FROM v GROUP BY 1,2,3)
      SELECT y, qu, {'avg(sh)' if balanced else 'sum(sh*n)/sum(n)'} * 100 AS pct, count(*) channels, sum(n) videos
      FROM per_ch {'WHERE n >= 5' if balanced else ''} GROUP BY 1,2 HAVING sum(n) >= 30 ORDER BY 1,2""")
    df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
    return df


def spec_from_db(fid):
    if fid == "B069":
        a = quarterly_title_share(r"!", "", "Ausrufezeichen"); b = quarterly_title_share(r"\?", "", "Fragezeichen")
        m = a.merge(b, on="label", suffixes=("_a", "_b"))
        return line(m, "label", [("pct_a", "Ausrufezeichen"), ("pct_b", "Fragezeichen")], "Anteil der langen Videotitel (Kanalmittel je Quartal)", "pct")
    if fid == "B006":
        a = quarterly_title_share(r"\bAlexa\b", "", "Alexa")
        b = quarterly_title_share(r"\bKI\b|künstliche intelligenz|chatgpt|openai|\bllm\b|\bgemini\b|\bclaude\b", "", "KI")
        m = a.merge(b, on="label", suffixes=("_a", "_b"))
        return line(m, "label", [("pct_a", "Alexa"), ("pct_b", "KI")], "Anteil der langen Videotitel (Kanalmittel je Quartal)", "pct")
    if fid == "I100":
        a = quarterly_title_share(r"home assistant", "", "Home Assistant", balanced=False, start="2019-01-01")
        return line(a, "label", [("pct", "Home Assistant")], "Anteil der langen Videotitel je Quartal", "pct")
    if fid == "B023":
        df = q(f"""
          WITH v AS (SELECT channel_id, year(published_at) y, quarter(published_at) qu, length(title) len FROM videos
                     WHERE {LONG} AND published_at >= '2015-01-01' AND title NOT LIKE '%@%'),
          per_ch AS (SELECT channel_id, y, qu, count(*) n, avg(len) len FROM v GROUP BY 1,2,3)
          SELECT y, qu, avg(len) len FROM per_ch WHERE n >= 5 GROUP BY 1,2 ORDER BY 1,2""")
        df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
        return line(df, "label", [("len", "Zeichen")], "Titellänge in Zeichen (Kanalmittel je Quartal)", "num")
    if fid == "G015":
        df = q(f"""SELECT year(published_at) y, quarter(published_at) qu, avg((minute(published_at)=0)::INT)*100 pct, count(*) n
                   FROM videos WHERE {LONG} AND published_at >= '2015-01-01' GROUP BY 1,2 HAVING count(*) >= 30 ORDER BY 1,2""")
        df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
        return line(df, "label", [("pct", "zur vollen Stunde")], "Anteil der langen Videos, die um :00 online gehen (je Quartal)", "pct")
    if fid == "G040":
        df = q(f"""WITH v AS (SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) t FROM videos v JOIN channels c ON c.id=v.channel_id
                              WHERE c.title='CTech&Media' AND published_at >= '2013-01-01')
                   SELECT year(t) y, CASE WHEN month(t) <= 6 THEN 1 ELSE 2 END h,
                          avg((hour(t)=16 AND minute(t)=30)::INT)*100 p1630, avg((hour(t)=10 AND minute(t)=0)::INT)*100 p1000, count(*) n
                   FROM v GROUP BY 1,2 HAVING count(*) >= 8 ORDER BY 1,2""")
        df["label"] = [f"{int(a)}-H{int(b)}" for a, b in zip(df.y, df.h)]
        return line(df, "label", [("p1630", "16:30 Uhr"), ("p1000", "10:00 Uhr")], "Anteil der Uploads zur Uhrzeit (je Halbjahr)", "pct")
    if fid in ("H042", "H043"):
        ch = "SmarthomeAssistent" if fid == "H042" else "Techpool"
        df = q(f"""SELECT year(published_at) y, quarter(published_at) qu, median(duration_s)/60.0 med, count(*) n
                   FROM videos v JOIN channels c ON c.id=v.channel_id WHERE c.title='{ch}' AND NOT is_short AND duration_s IS NOT NULL
                   AND NOT (was_livestream AND duration_s >= 3600) GROUP BY 1,2 HAVING count(*) >= 5 ORDER BY 1,2""")
        df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
        return line(df, "label", [("med", "Minuten")], f"Videolänge in Minuten, Median je Quartal ({ch})", "dec1")
    if fid == "H099":
        df = q(f"""SELECT year(published_at) y, quarter(published_at) qu, median(duration_s)/60.0 med, avg((duration_s>=600)::INT)*100 p10, count(*) n
                   FROM videos WHERE {LONG} AND duration_s IS NOT NULL AND NOT (was_livestream AND duration_s >= 3600) AND published_at >= '2015-01-01'
                   GROUP BY 1,2 HAVING count(*) >= 30 ORDER BY 1,2""")
        df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
        return line(df, "label", [("med", "Minuten (Median)")], "Länge langer Videos in Minuten, Median je Quartal", "dec1")
    if fid == "I105":
        df = q(f"""SELECT year(published_at) y, quarter(published_at) qu, count(*) uploads, sum(is_short::INT) shorts
                   FROM videos WHERE channel_id NOT IN {HIDDEN} AND published_at >= '2012-01-01' AND published_at < '2026-10-01' GROUP BY 1,2 ORDER BY 1,2""")
        df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
        return line(df, "label", [("uploads", "Uploads"), ("shorts", "davon Shorts")], "Uploads je Quartal", "num")
    if fid == "M126":
        df = q(f"""SELECT year(published_at) y, quarter(published_at) qu,
                          sum((published_at < '2026-05-25 20:06')::INT) archive, sum((published_at >= '2026-05-25 20:06')::INT) win
                   FROM videos WHERE channel_id NOT IN {HIDDEN} AND published_at >= '2010-01-01' AND published_at < '2026-10-01' GROUP BY 1,2 ORDER BY 1,2""")
        df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
        return line(df, "label", [("archive", "vor dem Projektstart"), ("win", "im Beobachtungsfenster")], "Videos je Veröffentlichungsquartal", "num")
    if fid == "H149":
        df = q(f"""SELECT year(published_at) y, quarter(published_at) qu, sum(duration_s)/3600.0 h, count(*) n
                   FROM videos WHERE was_livestream AND channel_id NOT IN {HIDDEN} AND duration_s IS NOT NULL AND published_at >= '2018-01-01' AND published_at < '2022-01-01'
                   GROUP BY 1,2 ORDER BY 1,2""")
        df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
        return line(df, "label", [("h", "Stunden")], "Livestream-Stunden je Quartal, 2018 bis 2021", "num")
    if fid == "D034":
        df = q("""WITH v AS (SELECT year(v.published_at) y, CASE WHEN month(v.published_at) <= 6 THEN 1 ELSE 2 END h,
                                 (lower(a.data->>'$.opener') LIKE '%hallo und herzlich willkommen%') hit
                          FROM analysis_video a JOIN videos v ON v.id=a.video_id JOIN channels c ON c.id=v.channel_id
                          WHERE c.title='haus:automation' AND NOT v.is_short AND v.published_at >= '2017-01-01')
                  SELECT y, h, avg(hit::INT)*100 pct, count(*) n FROM v GROUP BY 1,2 HAVING count(*) >= 5 ORDER BY 1,2""")
        df["label"] = [f"{int(a)}-H{int(b)}" for a, b in zip(df.y, df.h)]
        return line(df, "label", [("pct", "Anteil")], "Videos mit „Hallo und herzlich willkommen“ am Anfang (je Halbjahr)", "pct")
    if fid == "C030":
        df = q("""SELECT year(v.published_at) y, CASE WHEN month(v.published_at) <= 6 THEN 1 ELSE 2 END h, avg((f.data->>'$.textWords')::DOUBLE) w, count(*) n
                  FROM thumbnail_features f JOIN videos v ON v.id=f.video_id JOIN channels c ON c.id=v.channel_id
                  WHERE c.title='Smartzeug' AND NOT v.is_short AND v.published_at >= '2021-07-01' GROUP BY 1,2 HAVING count(*) >= 5 ORDER BY 1,2""")
        df["label"] = [f"{int(a)}-H{int(b)}" for a, b in zip(df.y, df.h)]
        return line(df, "label", [("w", "Wörter")], "Wörter je Thumbnail bei Smartzeug (je Halbjahr)", "dec1")
    if fid == "C008":
        df = q("""SELECT year(v.published_at) y, quarter(v.published_at) qu, avg(((f.data->>'$.faces')::INT > 0)::INT)*100 pct, count(*) n
                  FROM thumbnail_features f JOIN videos v ON v.id=f.video_id JOIN channels c ON c.id=v.channel_id
                  WHERE c.title='SmartHome yourself' AND NOT v.is_short GROUP BY 1,2 HAVING count(*) >= 4 ORDER BY 1,2""")
        df["label"] = [quarter_label(a, b) for a, b in zip(df.y, df.qu)]
        return line(df, "label", [("pct", "mit Gesicht")], "Thumbnails mit Gesicht bei SmartHome yourself (je Quartal)", "pct")
    if fid == "A020":
        df = q(f"""WITH d AS (SELECT c.title, date_trunc('day', observed_at) AS d, max(subscribers) subs FROM channel_stats s JOIN channels c ON c.id=s.channel_id
                             WHERE c.title IN ('SmartHomeFox','SmarthomeAssistent','haus:automation') AND observed_at >= '2026-06-20' GROUP BY 1,2)
                   SELECT d AS tag, max(CASE WHEN title='SmartHomeFox' THEN subs END) a, max(CASE WHEN title='SmarthomeAssistent' THEN subs END) b,
                          max(CASE WHEN title='haus:automation' THEN subs END) c FROM d GROUP BY 1 ORDER BY 1""")
        df["label"] = df.tag.astype(str).str[:10]
        return line(df, "label", [("a", "SmartHomeFox"), ("b", "SmarthomeAssistent"), ("c", "haus:automation")], "Abonnenten je Tag", "num")
    return None


# ---- CSV-based specs: fid -> function(df) -> chart ----
B = lambda x, col, ylabel, fmt="num", scale=1, sort=True, limit=16: (lambda df: bars(df, x, [(col, ylabel)], ylabel, fmt, scale, sort, limit))
L = lambda x, cols, ylabel, fmt="num", scale=1: (lambda df: line(df, x, cols, ylabel, fmt, scale))
SPEC = {
    "A001": L("tag", [("aufrufe", "Aufrufe")], "Aufrufe je Tag"),
    "A002": B("title", "anteil_pct", "Anteil an allen neuen Abonnenten seit Juni", "pct"),
    "A018": lambda df: hist(df["staerkste_stunde"], list(range(1, 25)) + [1000], [str(h) for h in range(1, 24)] + ["24+"], "Videos, deren stärkste Stunde diese Stunde nach dem Upload war"),
    "A019": lambda df: bars(df, "channel", [("faktor", "Faktor")], "Halbwertszeit lange Videos geteilt durch Shorts", "dec1", sort=True),
    "A064": B("channel", "median_h", "Halbwertszeit in Stunden (Median)", "dec1"),
    "A065": B("channel", "median_min", "Minuten bis 1.000 Aufrufe (Median)", "num"),
    "A066": B("title", "pro_upload", "neue Abonnenten je Upload", "num"),
    "A067": B("title", "zuwachs_pct", "Abonnenten-Zuwachs seit Juni", "pct"),
    "A068": lambda df: bars(df, "channel", [("neue_aufrufe", "neue Aufrufe in 7 Tagen")], "Neue Aufrufe in der Woche des Schubs", "num",
                            labels=[f"{short_channel(c)} · {str(t)[:28]}" for c, t in zip(df.channel, df.title)]),
    "A131": B("title", "zuwachs_pct", "Abonnenten-Zuwachs seit Juni", "pct", sort=True, limit=30),
    "B005": L("chars", [("videos", "Videos")], "Lange Videos je Titellänge in Zeichen"),
    "B021": lambda df: bars(df, "merkmal", [("version_mit_gewann", "Version mit gewann"), ("version_ohne_gewann", "Version ohne gewann")], "Titel-Duelle, in denen nur eine Version das Merkmal hatte", "num", sort=False, limit=3, shorten=False),
    "B022": B("channel", "anteil_pct", "Anteil neuer Videos mit Titeltest", "pct"),
    "B072": lambda df: bars(df, "muster", [("titel", "Titel")], "Titel mit diesem Muster", "num", sort=True, limit=4, shorten=False),
    "C026": lambda df: bars(df.groupby("format").size().reset_index(name="n").sort_values("n", ascending=False), "format", [("n", "Paare")], "Thumbnail-Paare je Gemeinschaftsformat", "num", sort=True, limit=8, shorten=False),
    "C027": B("ch", "test_share", "Anteil neuer Videos mit Thumbnail-Test", "pct", 100),
    "C028": lambda df: bars(df, "gruppe", [("shorts_share", "Anteil Shorts")], "Anteil Shorts", "pct", 100, sort=False, limit=2, shorten=False),
    "C029": B("ch", "face_share", "Anteil Thumbnails mit Gesicht", "pct", 100),
    "C031": lambda df: bars(df.sort_values("brightness"), "ch", [("brightness", "Helligkeit")], "Mittlere Helligkeit der Thumbnails (0 bis 1), Balken in der Durchschnittsfarbe", "dec2", sort=False, limit=34, colors=list(df.sort_values("brightness").mean_hex)),
    "C075": B("ch", "woerter", "Wörter je Thumbnail", "dec1"),
    "C132": lambda df: bars(df, "art", [("ohne_text", "ohne Text")], "Thumbnails ohne Text", "pct", 100, sort=False, limit=2, shorten=False),
    "C133": B("ch", "anteil", "Thumbnails, auf denen eine Farbe dominiert", "pct", 100),
    "D009": lambda df: bars(df, "wort", [("anteil_wort_pct", "Anteil am Wort"), ("anteil_alle_woerter_pct", "Anteil an allen Wörtern")], "Anteil des Kanals", "pct", sort=False, limit=3, labels=[f"„{w}“ · {short_channel(c)}" for w, c in zip(df.wort, df.channel)]),
    "D010": B("channel", "du_anteil_pct", "Anteil „du“ an allen Du- und Ihr-Formen", "pct", limit=38),
    "D033": B("channel", "median_wpm", "Wörter pro Minute (Median)", "num"),
    "D076": B("channel", "aenderung_pct", "Sprechtempo, letztes Jahr gegen erstes Jahr", "pct"),
    "D077": lambda df: bars(df, "channel", [("pro_1000_woerter", "je 1.000 Wörter")], "Vorkommen je 1.000 Wörter", "dec1", sort=False, limit=24, labels=[f"{w} · {short_channel(c)}" for w, c in zip(df.wort, df.channel)]),
    "D078": B("channel", "ciao_pct", "Videos, die mit „Ciao“ enden", "pct"),
    "D079": B("channel", "gelaechter", "„[Gelächter]“-Markierungen in den Untertiteln", "num"),
    "D080": B("channel", "jedoch_pro_1000", "„jedoch“ je 1.000 Wörter", "dec2"),
    "D135": lambda df: bars(df.head(12), "erstes_wort", [("anteil_pct", "Anteil")], "Erstes Wort des Videos, Anteil der langen Videos", "pct", sort=True, limit=12, shorten=False),
    "D136": B("channel", "aeh_pro_1000", "„äh“ und „ähm“ je 1.000 Wörter", "dec1"),
    "D138": B("channel", "anteil_pct", "Videos, in denen der Kanalname fällt", "pct"),
    "E003": L("rel_marker", [("mean_score", "Wiederholungs-Score")], "Score relativ zum Werbe-Ende (Marker)", "dec2"),
    "E036": L("ab_pct", [("werbebloecke", "Werbeblöcke")], "Werbeblöcke nach Startposition im Video (%)", "num"),
    "E037": lambda df: bars(df.assign(h=(pd.to_datetime(df.published_at) - pd.to_datetime(df.published_at).min()).dt.total_seconds() / 3600).sort_values("h"), "channel", [("h", "Stunden")], "Stunden nach dem ersten Aqara-Video der Welle", "dec1", sort=False, limit=7),
    "E082": lambda df: bars(df.head(12), "channel", [("pct", "Rabatt")], "Höchster Rabattcode des Kanals", "pct", sort=True, limit=12),
    "E084": B("channel", "median_links", "Links je Beschreibung (Median)", "num"),
    "E140": B("pct", "videos", "Videos je Rabatt-Prozentsatz", "num", sort=False, limit=16),
    "E142": B("kanaele", "marken", "Sponsoren je Zahl der Kanäle", "num", sort=False, limit=16),
    "F012": L("von_pct", [("mean_score", "Wiederholungs-Score")], "Mittlerer Score nach Position im Video (%)", "dec2"),
    "F086": B("channel", "median_peak_pos", "Position der meistgesehenen Stelle (Median)", "pct", 100),
    "F087": lambda df: bars(df, "ch", [("andere", "andere Videos"), ("anleitung", "Anleitungen")], "Typischer Wiederholungs-Score (Median je Video)", "dec2", sort=False, limit=8),
    "F144": B("channel", "share_first30s", "Videos mit Spitze in den ersten 30 Sekunden", "pct", 100),
    "F145": L("ab", [("videos", "Videos")], "Abstand der zweiten Spitze (Anteil der Laufzeit)", "num"),
    "G013": B("wochentag", "mittlerer_anteil_pct", "Anteil der langen Videos je Wochentag", "pct", sort=False, limit=7),
    "G014": L("monat", [("lange_videos", "lange Videos"), ("shorts", "Shorts")], "Uploads je Monat", "num"),
    "G039": B("kanal", "sekunden_nach_17_uhr", "Sekunden nach 17:00 Uhr", "num", sort=False, limit=11),
    "G088": B("kanal", "sonntag_pct", "Anteil der Uploads an Sonntagen", "pct"),
    "G089": B("tage_seit_letztem_video", "abstaende", "Abstände zwischen PowerHausAI-Videos in Tagen", "num", sort=False, limit=27),
    "G090": B("kanal", "wochen", "Wochen am Stück mit Upload", "num"),
    "G091": B("kanal", "uploads", "Uploads am stärksten Tag des Kanals", "num"),
    "G094": B("kanal", "jahre", "Jahre mit einem Upload an Heiligabend", "num"),
    "G147": B("kanal", "tage", "Längste Pause zwischen zwei Videos in Tagen", "num"),
    "H016": lambda df: line(df.pivot_table(index="bin_start_s", columns="zeitraum", values="videos", aggfunc="sum").reset_index().rename(columns=lambda c: str(c)).assign(lab=lambda d: (d.bin_start_s // 60).astype(int).astype(str) + ":" + (d.bin_start_s % 60).astype(int).map("{:02d}".format)),
                            "lab", [(c, c) for c in sorted(set(df.zeitraum))], "Lange Videos je 10 Sekunden Länge", "num"),
    "H041": lambda df: bars(df, "was", [("anteil_pct", "Anteil")], "Anteil der Shorts", "pct", sort=False, limit=2, shorten=False),
    "H095": B("laenge", "videos", "Videos je exakter Länge", "num", sort=False, limit=21),
    "H096": B("kanal", "rho", "Rangkorrelation Länge zu Aufrufen", "dec2", limit=28),
    "H097": lambda df: bars(df.assign(lab=(df.bin_start_s // 60).astype(int).astype(str) + ":" + (df.bin_start_s % 60).astype(int).map("{:02d}".format)), "lab", [("videos", "Videos")], "Videos je 10 Sekunden Länge (Steuer dein Leben seit 2024)", "num", sort=False, limit=42, shorten=False),
    "H098": B("kanal", "stunden_2026", "Stunden Video 2026", "num"),
    "H150": B("sekunde", "videos", "Videos je Sekunde innerhalb der Minute", "num", sort=False, limit=60),
    "I044": lambda df: bars(df, "kanal", [("pro_mio_2024", "2024"), ("pro_mio_2026", "2026")], "„KI“ je Million gesprochener Wörter", "num", sort=True, limit=22),
    "I101": B("channel", "tage", "Längste Pause in Tagen", "num"),
    "I104": B("channel", "abos_pro_video", "Abonnenten je Video", "num", limit=39),
    "I153": B("channel", "uploads_davor", "Uploads vor dem ersten Smart-Home-Titel", "num"),
    "J004": B("title", "creator_replies_per_100_top_level", "Antworten des Kanals je 100 Zuschauer-Kommentare", "num", limit=31),
    "J050": B("title", "emoji_per_100", "Emojis je 100 Kommentare", "num"),
    "J051": B("title", "hearted_pct", "Kommentare mit Herz vom Creator", "pct", limit=31),
    "J108": B("title", "question_pct", "Kommentare mit Fragezeichen", "pct"),
    "J110": B("title", "median_pct", "Anteil der Likes bei den besten 10 % der Kommentare", "pct"),
    "J154": B("title", "commenters_per_100", "Kommentierende je 100 Kommentare", "num"),
    "J155": lambda df: bars(df, "format", [("pct_after_publish", "nach Veröffentlichung abgeschaltet"), ("pct_flagged", "als abgeschaltet markiert")], "Anteil der Videos", "pct", sort=False, limit=3, shorten=False),
    "J157": B("title", "danke_per_100", "„Danke“ je 100 Kommentare", "dec1"),
    "K052": B("title", "share_pct", "Kommentierende, die auch beim nächsten Kanal schreiben", "pct", limit=37),
    "K054": B("title", "chosen_as_nearest", "Kanäle, für die dieser Kanal der nächste Nachbar ist", "num"),
    "K115": lambda df: hist(df["shared_commenters"], [0, 1, 10, 100, 1000, 10**9], ["0", "1 bis 9", "10 bis 99", "100 bis 999", "1.000 und mehr"], "Kanal-Paare nach gemeinsamen Kommentierenden"),
    "K160": lambda df: bars(df, "title", [("maps_most_central", "Karten")], "Marken-Karten, auf denen die Marke im Zentrum steht", "num", sort=True, limit=8, shorten=False),
    "K162": B("title", "commenters_per_100_subs", "Kommentierende je 100 Abonnenten", "dec1"),
    "L056": lambda df: bars(df, "title", [("videos", "Videos")], "Videos mit diesem Song", "num", sort=True, limit=10, labels=[f"{t} · {a}" for t, a in zip(df.title, df.artist)]),
    "L057": B("channel", "median_votes", "Stimmen je Umfrage (Median)", "num"),
    "L117": B("ch", "posts", "Community-Posts in 91 Tagen", "num"),
    "L118": lambda df: bars(df, "text", [("poll_votes", "Stimmen")], "Stimmen je Umfrage", "num", sort=True, limit=10, labels=[f"{str(t)[:40]} ({short_channel(c)})" for t, c in zip(df.text, df.channel)]),
    "L120": lambda df: bars(df.assign(b=pd.cut(df.duration_s, [0, 120, 300, 900, 10**9], labels=["bis 2 Min.", "2 bis 5 Min.", "5 bis 15 Min.", "über 15 Min."])).groupby("b", observed=True).interval_s.median().reset_index(), "b", [("interval_s", "Sekunden")], "Sekunden zwischen zwei Vorschaubildern (Median)", "num", sort=False, limit=4, shorten=False),
    "L163": B("ch", "share", "Geprüfte Videos mit Musik-Angabe", "pct", 100),
    "L164": lambda df: bars(df.head(8), "title", [("channels", "Kanäle")], "Kanäle, die den Song verwenden", "num", sort=True, limit=8, labels=[f"{t} · {a}" for t, a in zip(df.head(8).title, df.head(8).artist)]),
    "M059": lambda df: bars(df, "is_short", [("pct_changed", "geändert")], "Neue Videos, deren Beschreibung nachträglich geändert wurde", "pct", sort=False, limit=2, labels=["Shorts" if s else "lange Videos" for s in df.is_short]),
    "M060": L("day", [("polls_per_video", "Abfragen")], "Abfragen je Video und Tag"),
    "M121": lambda df: hist(df["lead_days"], [0, 1, 3, 7, 14, 30, 1000], ["unter 1 Tag", "1 bis 3", "3 bis 7", "7 bis 14", "14 bis 30", "über 30 Tage"], "Videos, die wir so viele Tage vor dem Erscheinen gesehen haben"),
    "M122": lambda df: bars(df[df.more_polls].groupby("channel").size().reset_index(name="n").sort_values("n", ascending=False).head(14), "channel", [("n", "Videos")], "Videos mit mehr Abfragen als Aufrufen", "num", sort=True, limit=14),
    "M123": lambda df: line(df.pivot_table(index="month", columns="is_short", values="polls_first_24h").reset_index().rename(columns={False: "lang", True: "short"}).assign(lab=lambda d: d.month.map({6: "Juni", 7: "Juli", 8: "Aug.", 9: "Sep.", 10: "Okt."})), "lab", [("lang", "lange Videos"), ("short", "Shorts")], "Abfragen am ersten Tag (Median je Monat)", "num"),
    "M124": B("table_name", "pct_bytes", "Anteil an den Bytes des Exports", "pct", limit=8),
    "M127": B("label", "pct", "Videos mit dieser Tabelle", "pct", limit=15),
    "M128": lambda df: hist(df["chars"], [0, 500, 1000, 1500, 2000, 3000, 4000, 4999, 5001], ["bis 500", "500 bis 1.000", "1.000 bis 1.500", "1.500 bis 2.000", "2.000 bis 3.000", "3.000 bis 4.000", "4.000 bis 4.999", "genau 5.000"], "Beschreibungen je Länge in Zeichen"),
    "M167": B("channel", "diff", "Videos bei uns minus Videos laut YouTube", "num", limit=39),
    "O017": lambda df: bars(df.groupby("label").rho.median().reset_index().sort_values("rho", ascending=False), "label", [("rho", "Median über die Kanäle")], "Rangkorrelation mit den Aufrufen nach 72 Stunden, Median über 8 Kanäle", "dec2", sort=False, limit=20, shorten=False),
    "O061": B("channel", "diff_points", "Vorteil Freitag bis Sonntag in Perzentilpunkten", "dec1"),
    "O170": lambda df: bars(df[df.label.str.contains("Uhrzeit")], "channel", [("rho", "Rangkorrelation")], "Spätere Uhrzeit gegen Aufrufe nach 72 Stunden, je Kanal", "dec2", sort=True, limit=16),
    "O173": lambda df: bars(df[df.label.str.contains("weitere Uploads")], "channel", [("rho", "Rangkorrelation")], "Weitere Uploads in 72 Stunden gegen Aufrufe, je Kanal", "dec2", sort=True, limit=16),
}

rows = [r for r in json.load(open(CK / "charts.json", encoding="utf-8")) if r["chart"]]
merged = {f["id"]: f for f in json.load(open(ROOT / "verdicts_merged.json", encoding="utf-8"))}
kiosk_ok = {f["id"] for f in json.load(open(ROOT / "facts_kiosk.json", encoding="utf-8"))}
facts, skipped, from_db = [], [], 0
for r in rows:
    if r["id"] not in kiosk_ok: continue
    m = merged.get(r["id"], {})
    png = pathlib.Path(r["chart"]); slug = png.stem
    chart = spec_from_db(r["id"])
    if chart is not None:
        from_db += 1
    elif r["id"] in SPEC:
        df = pd.read_csv(png.parent.parent / f"{slug}.csv")
        chart = SPEC[r["id"]](df)
    if chart is None or not chart["labels"]:
        skipped.append(r["id"]); continue
    de = DE_OVERRIDE.get(r["id"], r["de"])
    if len(de) < 40: print("WARNING short sentence", r["id"], de)
    facts.append(dict(id=r["id"], theme=r["theme"], themeDe=THEME.get(r["theme"], r["theme"]), title=m.get("title", ""), de=de,
                      holds=holds_class(r["holds"]), score=m.get("score_final"), verdict=m.get("verdict"), chart=chart))
json.dump(facts, open(OUT_JSON, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(facts), "facts with a native chart (", from_db, "recomputed from the snapshot );", OUT_JSON.stat().st_size // 1000, "kB")
print("skipped (no chart):", skipped)
