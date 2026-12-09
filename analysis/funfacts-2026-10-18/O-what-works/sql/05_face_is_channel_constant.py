"""Candidate 05: face on the thumbnail is a channel constant, not a per-video
choice. Share of eligible long-form uploads (same sample as the scan) whose
thumbnail_features.faces > 0, per channel; plus the same over every long-form
video of all 47 channels with thumbnail_features (whole history)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample
import duckdb, pandas as pd

if __name__ == "__main__":
    b = sample(False, 20)
    fc = b.groupby("channel").agg(n=("id", "size"), face_share=("has_face", "mean")).sort_values("face_share")
    print(fc.round(3).to_string())
    fixed = ((fc.face_share >= 0.9) | (fc.face_share <= 0.1)).sum()
    print(f"channels with >=90% the same face status: {fixed} of {len(fc)}")
    c = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
    h = c.execute("""
      select ch.title channel, count(*) n,
             avg(case when (t.data->>'$.faces')::INT > 0 then 1 else 0 end) face_share
      from videos v join thumbnail_features t on t.video_id = v.id join channels ch on ch.id = v.channel_id
      where not coalesce(v.is_short, false) and v.published_at >= timestamp '2025-10-18'
      group by 1 having count(*) >= 20 order by face_share""").df()
    fixed_h = ((h.face_share >= 0.9) | (h.face_share <= 0.1)).sum()
    print(h.round(3).to_string(index=False))
    print(f"last 12 months, channels with >=20 long-form thumbnails: {fixed_h} of {len(h)} are >=90% one way")
