# D081 (no chart, single number): spoken words and transcript hours without the kiosk-hidden channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *

con = db()
words = int(con.execute(f"""
  select count(*) filter (where w <> '') from (select {TOK} as w from transcript_segments s join videos v on v.id = s.video_id
  where v.channel_id not in {HIDDEN_SQL})""").fetchone()[0])
videos, hours = con.execute(f"""select count(*), sum((a.data->>'$.durationSeconds')::double) / 3600
  from analysis_video a join videos v on v.id = a.video_id where v.channel_id not in {HIDDEN_SQL}""").fetchone()
print(f"words {words}, transcripts {videos}, hours {hours:.0f}, days {hours / 24:.1f}, war-and-peace copies {words / 587287:.1f}")
