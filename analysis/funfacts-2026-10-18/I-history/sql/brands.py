# Shared brand regexes and per-year title shares. Run from the repo root:
#   .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/I-history/sql/brands.py
import duckdb, re, pandas as pd, sys
DB = "data/csv-2026-10-18/datenkrake.duckdb"
BRANDS = {  # (regex, flags) ; ci = case-insensitive
 "Alexa": (r"\balexa\b", re.I),
 "Echo": (r"\bEcho\b", 0),
 "Google Home": (r"google ?home", re.I),
 "Nest": (r"google nest|nest (hub|mini|audio|cam|thermostat|protect|wifi|doorbell)", re.I),
 "HomeKit": (r"home ?kit", re.I),
 "Siri": (r"\bsiri\b", re.I),
 "Matter": (r"\bmatter\b", re.I),
 "Thread": (r"\bthread\b", re.I),
 "Zigbee": (r"zigbee", re.I),
 "Z-Wave": (r"z-?wave", re.I),
 "Philips Hue": (r"\bhue\b", re.I),
 "Shelly": (r"\bshelly", re.I),
 "Homematic": (r"homematic", re.I),
 "KNX": (r"\bknx\b", re.I),
 "Loxone": (r"loxone", re.I),
 "Home Assistant": (r"home ?assistant|#homeassistant", re.I),
 "ioBroker": (r"iobroker", re.I),
 "openHAB": (r"openhab", re.I),
 "FHEM": (r"\bfhem\b", re.I),
 "Tuya": (r"\btuya\b", re.I),
 "Aqara": (r"aqara", re.I),
 "Sonoff": (r"sonoff", re.I),
 "Tasmota": (r"tasmota", re.I),
 "ESPHome": (r"esp ?home", re.I),
 "Raspberry Pi": (r"raspberry|raspi\b", re.I),
 "Fritz": (r"fritz", re.I),
 "Tado": (r"\btado", re.I),
 "Bosch": (r"\bbosch\b", re.I),
 "Eve": (r"\bEve\b", 0),
 "Ring": (r"\bRing\b", 0),
 "ChatGPT": (r"chat ?gpt", re.I),
 "KI": (r"\bKI\b", 0),
}
def load(con=None):
    con = con or duckdb.connect(DB, read_only=True)
    return con.execute("select v.id, v.channel_id, c.title ch, v.published_at, year(v.published_at) yr, v.is_short, v.title from videos v join channels c on c.id=v.channel_id").df()
def flag(df):
    for b,(p,f) in BRANDS.items():
        df[b] = df.title.str.contains(re.compile(p, f))
    return df
if __name__ == "__main__":
    df = flag(load())
    tot = df.groupby("yr").size()
    cnt = df.groupby("yr")[list(BRANDS)].sum()
    share = cnt.div(tot, axis=0)*100
    chans = df.groupby("yr").apply(lambda g: pd.Series({b: g.loc[g[b],"channel_id"].nunique() for b in BRANDS}))
    pd.set_option("display.width",300); pd.set_option("display.max_columns",40)
    print(cnt.T.to_string()); print(share.round(1).T.to_string())
    rows=[]
    for b in BRANDS:
        s = share[b][cnt[b] >= 10]
        peak = s.idxmax() if len(s) else None
        rows.append(dict(brand=b, total=int(cnt[b].sum()), channels=int(df.loc[df[b],"channel_id"].nunique()),
            first=df.loc[df[b],"published_at"].min(), peak_year=peak, peak_share=round(s.max(),2) if len(s) else None,
            s2024=round(share.loc[2024,b],2), s2025=round(share.loc[2025,b],2), s2026=round(share.loc[2026,b],2),
            n2024=int(cnt.loc[2024,b]), n2025=int(cnt.loc[2025,b]), n2026=int(cnt.loc[2026,b]),
            ch2026=int(chans.loc[2026,b])))
    out = pd.DataFrame(rows); print(out.to_string())
    out.to_csv(sys.argv[1] if len(sys.argv)>1 else "/dev/null", index=False)
