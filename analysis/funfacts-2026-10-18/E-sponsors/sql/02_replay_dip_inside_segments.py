# Mean "most replayed" score inside SponsorBlock segments vs. the 60 s just before and after
# (excluding any other SponsorBlock segment). One ratio per video and category, then medians.
# Also: within-video comparison of interaction (like/subscribe reminders) vs sponsor segments.
# Run from repo root: .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/E-sponsors/sql/02_replay_dip_inside_segments.py
import duckdb, numpy as np, pandas as pd
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
seg = con.execute("""select a.video_id, a.category, a.start_ms, a.end_ms, c.title ch
  from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
  where source='sponsorblock'""").df()
hm = con.execute("""select video_id, start_ms, marker_duration_ms, score from heatmap_markers
  where video_id in (select video_id from ad_segments where source='sponsorblock')""").df()
hm['mid'] = hm.start_ms + hm.marker_duration_ms / 2
rows = []
for vid, g in hm.groupby('video_id'):
    s = seg[seg.video_id == vid]
    anyseg = np.zeros(len(g), bool)
    for r in s.itertuples():
        anyseg |= ((g.mid >= r.start_ms) & (g.mid < r.end_ms)).values
    for cat, ss in s.groupby('category'):
        inside = np.zeros(len(g), bool); near = np.zeros(len(g), bool)
        for r in ss.itertuples():
            inside |= ((g.mid >= r.start_ms) & (g.mid < r.end_ms)).values
            near |= (((g.mid >= r.start_ms - 60000) & (g.mid < r.start_ms)) | ((g.mid >= r.end_ms) & (g.mid < r.end_ms + 60000))).values
        near &= ~anyseg
        if inside.sum() == 0 or near.sum() == 0:
            continue
        rows.append(dict(video_id=vid, cat=cat, ch=ss.ch.iloc[0], s_in=g.score.values[inside].mean(),
                         s_near=g.score.values[near].mean(), s_out=g.score.values[~anyseg].mean()))
r = pd.DataFrame(rows)
r['ratio_near'] = r.s_in / r.s_near
r['ratio_out'] = r.s_in / r.s_out
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 20)
print("== per category: median ratio inside / 60 s around, share of videos below 1")
print(r.groupby('cat').agg(n_videos=('video_id', 'count'), median_ratio_near=('ratio_near', 'median'),
      median_ratio_rest_of_video=('ratio_out', 'median'), share_below_1=('ratio_near', lambda x: (x < 1).mean())).round(3))
print("== sponsor, per channel")
print(r[r.cat == 'sponsor'].groupby('ch').agg(n_videos=('video_id', 'count'), median_ratio_near=('ratio_near', 'median'),
      share_below_1=('ratio_near', lambda x: (x < 1).mean())).round(3))
p = r.pivot_table(index='video_id', columns='cat', values='ratio_near').dropna(subset=['sponsor', 'interaction'])
print("== videos with both a sponsor and an interaction segment:", len(p))
print("median ratio sponsor", round(p.sponsor.median(), 3), "interaction", round(p.interaction.median(), 3),
      "interaction deeper in", int((p.interaction < p.sponsor).sum()), "of", len(p))
