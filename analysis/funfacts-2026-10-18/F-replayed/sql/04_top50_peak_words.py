# The 50 highest-contrast peaks: long-form or live (not Shorts) videos with heatmap AND transcript,
# ranked by the lowest median marker score (the peak is always 1, so low median = sharp spike).
# Prints the caption text in the peak marker, then joins the hand coding in 04_top50_codes.csv.
# Run from repo root: .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/F-replayed/sql/04_top50_peak_words.py
import duckdb, pandas as pd, pathlib, sys
sys.stdout.reconfigure(encoding="utf-8")
here = pathlib.Path(__file__).parent
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET memory_limit='3GB'")
top = con.execute("""
with med as (select video_id, median(score) med from heatmap_markers group by 1),
pk as (select video_id, start_ms, marker_duration_ms, duration_ms from heatmap_markers where score = 1
       qualify row_number() over (partition by video_id order by idx) = 1),
c as (select med.video_id, med.med, pk.start_ms, pk.marker_duration_ms, pk.duration_ms
      from med join pk using (video_id) join videos v on v.id = med.video_id
      where not v.is_short and med.video_id in (select distinct video_id from transcript_segments)
      order by med.med limit 50)
select c.video_id, ch.title channel, v.title, round(c.med, 4) median_score, c.start_ms / 1000 peak_s, c.duration_ms / 1000 dur_s,
       string_agg(t.text, ' ' order by t.start_s) peak_text
from c join videos v on v.id = c.video_id join channels ch on ch.id = v.channel_id
left join transcript_segments t on t.video_id = c.video_id
     and t.start_s < (c.start_ms + c.marker_duration_ms) / 1000.0 and t.start_s + t.duration_s > c.start_ms / 1000.0
group by all order by median_score
""").df()
codes = pd.read_csv(here / "04_top50_codes.csv")
df = top.merge(codes, on="video_id", how="left")
assert df.code.notna().all() and len(df) == 50, "coding does not match the top 50"
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 200)
print(df[["video_id", "channel", "median_score", "peak_s", "dur_s", "code", "peak_text"]].to_string())
print("\ncodes, all 50:"); print(df.code.value_counts())
print("price mentioned in peak marker:", int(df.price_mentioned.sum()))
print("\nby channel:"); print(df.groupby("channel").code.value_counts().unstack(fill_value=0))
wlt = df[df.channel == "WeLoveTech"]
print("\nWeLoveTech:", len(wlt), "of 50, product_reveal", (wlt.code == "product_reveal").sum(),
      ", median peak second", wlt[wlt.code == "product_reveal"].peak_s.median())
rest = df[df.channel != "WeLoveTech"]; print("rest:", rest.code.value_counts().to_dict())
