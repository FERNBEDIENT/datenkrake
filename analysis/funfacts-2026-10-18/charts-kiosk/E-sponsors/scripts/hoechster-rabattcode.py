"""E082, kiosk edition. Highest percentage per visible channel among the discount-code entries
of description.affiliateOrDiscountCodes (LLM subset). An entry counts when it names a code,
coupon or Gutschein ('kein Code' excluded); percentages from 'über 90 % Rabatt' on a trial
device and price comparisons are therefore not codes. Raw descriptions are checked for
Internxt + 87 % as in the explorer's sql/05_internxt_87.sql."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/E-sponsors/scripts")
from _common import *

c = db()
df = c.execute(f"""
select a.video_id, ch.title channel, (v.channel_id in {HIDDEN_SQL}) hidden,
       (a.data->'$.description.affiliateOrDiscountCodes')::varchar codes
from analysis_llm_video a join videos v on v.id = a.video_id join channels ch on ch.id = v.channel_id""").df()
rows = []
for r in df.itertuples():
    if not isinstance(r.codes, str):
        continue
    for x in json.loads(r.codes):
        if not re.search(r"code|coupon|gutschein", x, re.I) or re.search(r"kein(en)? code", x, re.I):
            continue
        for m in re.finditer(r"(\d{1,3}(?:[.,]\d+)?)\s*(%|prozent)", x, re.I):
            p = float(m.group(1).replace(",", "."))
            if p < 100:
                rows.append((r.video_id, r.channel, r.hidden, p, x))
p = pd.DataFrame(rows, columns=["video_id", "channel", "hidden", "pct", "entry"])
print("all 47 max:", p.pct.max(), p[p.pct == p.pct.max()].channel.nunique(), "channels")
v = p[~p.hidden]
top = v.sort_values("pct", ascending=False).drop_duplicates("channel")
print(top.head(6)[["channel", "pct", "entry"]].to_string())
raw = c.execute(f"""
with d as (select video_id, arg_max(description, last_seen_at) descr from video_descriptions group by 1)
select ch.title channel, count(*) n from d join videos v on v.id = d.video_id join channels ch on ch.id = v.channel_id
where lower(descr) like '%internxt%' and regexp_matches(descr, '8[57] ?%') and {VIS} group by 1""").df()
print("raw descriptions, visible, Internxt 85/87 %:"); print(raw)

t = top.head(15).iloc[::-1]
f, ax = fig()
cols = [COLORS["accent"] if ch == "simon42" else COLORS["muted"] for ch in t.channel]
ax.barh([short_channel(ch) for ch in t.channel], t.pct, color=cols)
ax.set_xlim(0, 100); pct_axis(ax.xaxis)
ax.set_xlabel("höchster Rabatt eines Codes in der Videobeschreibung")
hbar_style(ax)

def annotate(fig_):
    for i, (ch, pc) in enumerate(zip(t.channel, t.pct)):
        if ch in ("simon42", "verdrahtet"):
            ax.text(pc + 1, i, f"{fmt_pct(pc, 0)}, Internxt Cloud-Speicher", va="center", fontsize=13)
    ax.set_xlim(0, 125); ax.set_xticks(range(0, 101, 20))

save(f, THEME, "hoechster-rabattcode", "Der großzügigste Rabattcode",
     f"Höchster Prozent-Rabatt, der in der Videobeschreibung an einen Code gebunden ist, je Kanal, die 15 Kanäle mit dem höchsten Wert. "
     f"Nur Videos mit KI-Auswertung ({(~df.hidden).sum():,} Videos)".replace(",", ".") +
     ". Die beiden Spitzenwerte gelten für Cloud-Speicher von Internxt.",
     annotate=annotate, data=top[["channel", "pct", "video_id", "entry"]])
