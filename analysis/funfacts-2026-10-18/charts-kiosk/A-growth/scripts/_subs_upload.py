"""Subscriber gain (daily maxima from 2026-06-20) and uploads published from 2026-06-20, visible channels."""
from _common import *

def subs_and_uploads(c):
    d = daily_subs(c)
    g = d.sort_values("tag").groupby(["channel_id", "title"]).agg(start=("subs", "first"), ende=("subs", "last")).reset_index()
    g["zuwachs"] = g.ende - g.start
    g["zuwachs_pct"] = 100 * g.zuwachs / g.start
    u = c.execute(f"""select channel_id, count(*) uploads, count(*) filter (where is_short) shorts from videos
        where published_at >= timestamp '{SUB_START}' and channel_id not in {HIDDEN_SQL} group by 1""").df()
    g = g.merge(u, on="channel_id", how="left").fillna({"uploads": 0, "shorts": 0})
    g["pro_upload"] = g.zuwachs / g.uploads.where(g.uploads > 0)
    return g.drop(columns="channel_id")
