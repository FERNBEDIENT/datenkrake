# Shared helpers for the B-titles scripts. Run any script from the repo root:
#   .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/B-titles/sql/<script>.py
import re, unicodedata as ud
import duckdb, pandas as pd

DB = "data/csv-2026-10-18/datenkrake.duckdb"

def connect():
    con = duckdb.connect(DB, read_only=True)
    con.execute("SET memory_limit='3GB'")
    return con

def nfc(s):
    return ud.normalize("NFC", s).strip()

# Brands named in analysis_llm_video.data.products (>= 40 mentions, >= 3 chars), plus a few
# consumer names the LLM files under a parent brand. Channel names and ambiguous words removed.
BRANDS = ['home assistant', 'shelly', 'aqara', 'apple', 'roborock', 'dreame', 'switchbot', 'amazon',
 'philips hue', 'hue', 'ubiquiti', 'google', 'ecoflow', 'samsung', 'ecovacs', 'sonoff', 'mova', 'anker',
 'reolink', 'raspberry pi', 'avm', 'unifi', 'nuki', 'ugreen', 'dyson', 'govee', 'espressif', 'ikea', 'eufy',
 'tineco', 'bosch', 'nextcloud', 'sonos', 'openai', 'zendure', 'homematic', 'dji', 'grashüpfer',
 'microsoft', 'synology', 'mammotion', 'iobroker', 'hacs', 'proxmox', 'xiaomi', 'smlight', 'hoymiles',
 'sony', 'tuya', 'philips', 'esphome', 'node-red', 'nabu casa', 'meross', 'narwal', 'x-sense', 'tesla',
 'gardena', 'shark', 'arduino', 'seeed', 'marstek', 'bambu', 'gira', 'tado', 'tedee', 'tp-link',
 'zigbee2mqtt', 'eq-3', 'jackery', 'nvidia', 'huawei', 'dreo', 'segway', 'beelink', 'nanoleaf', 'vorwerk',
 'logitech', 'tibber', 'siemens', 'growatt', 'netatmo', 'worx', 'docker', 'victron', 'm5stack',
 'insta360', 'intel', 'anthropic', 'bluetti', 'freecad', 'nintendo', 'ecowitt', 'grafana', 'kostal',
 'apsystems', 'yale', 'ollama', 'evcc', 'garmin', 'withings', 'kärcher', 'deye', 'tasmota', 'wago',
 'fritz', 'fritzbox', 'alexa', 'iphone', 'ipad', 'macbook', 'homekit', 'temu', 'aliexpress', 'lidl',
 'aldi', 'tapo', 'chatgpt', 'claude', 'gemini']
_brand_re = re.compile(r"(?<![\w])(" + "|".join(re.escape(b) for b in BRANDS) + r")(?![\w])", re.I)
EMOJI = re.compile("[\U0001F000-\U0001FAFF☀-➿⬀-⯿]")

def features(s):
    words = re.findall(r"[A-Za-zÄÖÜäöüß]+", s)
    return {
        "chars": len(s),
        "words": len(s.split()),
        "digit": bool(re.search(r"\d", s)),
        "question": "?" in s,
        "exclaim": "!" in s,
        "caps": any(len(w) >= 3 and w.isupper() for w in words),
        "emoji": bool(EMOJI.search(s)),
        "brand": bool(_brand_re.search(s)),
        "du": bool(re.search(r"\b(du|dein|deine|deinen|deinem|deiner|dich|dir)\b", s, re.I)),
        "ich": bool(re.search(r"\bich\b", s, re.I)),
        "price": bool(re.search(r"\d\s?(€|euro\b)|€\s?\d", s, re.I)),
    }

def mention_key(s):
    """Key that ignores how an @mention is rendered (display name vs handle)."""
    return re.sub(r"[\s@_\-]", "", s.lower())

def ab_tests(con, decided_before="2026-10-03"):
    """One row per title shown in a title A/B test.

    A title A/B test = a video with two or more distinct (NFC) titles inside video_variants,
    i.e. bundles we saw in search during the same window. The audience's pick = videos.title
    (the current title) if it is one of the tested titles. decided_before: only videos
    published before this date, so the 15-day variant window (VARIANT_MAX_AGE_DAYS) is over.
    """
    vv = con.execute("""
        select vv.video_id, vt.title, vv.first_seen_at, vv.last_seen_at, vv.observation_n,
               v.title as cur, v.published_at, v.is_short, c.title as channel
        from video_variants vv
        join video_titles vt on vt.id = vv.title_id
        join videos v on v.id = vv.video_id
        join channels c on c.id = v.channel_id""").df()
    vv["nt"] = vv.title.map(nfc)
    vv["ncur"] = vv.cur.map(nfc)
    t = (vv.groupby(["video_id", "nt"])
           .agg(first=("first_seen_at", "min"), last=("last_seen_at", "max"),
                obs=("observation_n", "sum"), ncur=("ncur", "first"), pub=("published_at", "first"),
                is_short=("is_short", "first"), channel=("channel", "first"))
           .reset_index())
    t["key"] = t.nt.map(mention_key)
    t["win"] = t.nt == t.ncur
    t = t.sort_values("win", ascending=False).drop_duplicates(["video_id", "key"])  # @mention twins
    n = t.groupby("video_id").size()
    t = t[t.video_id.isin(n[n >= 2].index)].copy()
    if decided_before:
        t = t[t.pub < pd.Timestamp(decided_before)]
    has_win = t.groupby("video_id").win.transform("any")
    return t[has_win].copy()
