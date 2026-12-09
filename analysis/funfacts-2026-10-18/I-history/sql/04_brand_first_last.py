# First and last title per brand, channels per brand, and Alexa 2017 by channel.
import sys, warnings; warnings.filterwarnings("ignore")
sys.path.insert(0, "analysis/funfacts-2026-10-18/I-history/sql")
from brands import *
df = flag(load())
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 70)
rows = []
for b in BRANDS:
    d = df[df[b]].sort_values("published_at")
    rows.append(dict(brand=b, n=len(d), first=d.published_at.iloc[0].date(), first_ch=d.ch.iloc[0], first_id=d.id.iloc[0],
                     last=d.published_at.iloc[-1].date(), last_ch=d.ch.iloc[-1], last_id=d.id.iloc[-1], last_title=d.title.iloc[-1][:60]))
print(pd.DataFrame(rows).to_string(index=False))
for b in ["Alexa", "FHEM", "Homematic", "openHAB"]:
    print(b, df[df[b]].groupby(["yr", "ch"]).size().sort_values(ascending=False).head(6).to_dict())
a17 = df[df.yr == 2017]
print("2017 Alexa share", a17.Alexa.mean(), "excl SmarthomeAssistent", a17[a17.ch != "SmarthomeAssistent"].Alexa.mean(), "channels", a17[a17.Alexa].ch.nunique(), "of", a17.ch.nunique())
a26 = df[df.yr == 2026]; print("2026 Alexa", a26.Alexa.sum(), len(a26), a26.Alexa.mean())
