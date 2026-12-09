# What the audience's pick has that the losing A/B titles do not. Pairs = (winner, each loser).
import sys, pandas as pd; sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, ab_tests, features
con = connect()
t = ab_tests(con)
F = pd.DataFrame([features(s) for s in t.nt], index=t.index)
t = pd.concat([t, F], axis=1)
w = t[t.win].set_index("video_id")
l = t[~t.win]
pairs = l.join(w, on="video_id", rsuffix="_w")
print("tests", t.video_id.nunique(), "pairs", len(pairs), "channels", t.channel.nunique())
print("winner shorter (chars):", round((pairs.chars_w < pairs.chars).mean(), 3),
      "longer:", round((pairs.chars_w > pairs.chars).mean(), 3), "equal:", round((pairs.chars_w == pairs.chars).mean(), 3))
print("median chars winner", w.chars.median(), "loser", l.chars.median(), "| mean", round(w.chars.mean(), 1), round(l.chars.mean(), 1))
for f in ["digit", "question", "exclaim", "caps", "emoji", "brand", "du", "ich", "price"]:
    only_w = int((pairs[f + "_w"] & ~pairs[f]).sum()); only_l = int((~pairs[f + "_w"] & pairs[f]).sum())
    print(f"{f:9s} differs in {only_w+only_l:4d} pairs: winner-only {only_w:3d}, loser-only {only_l:3d}  share winner-only {only_w/max(1,only_w+only_l):.2f}")
k = t.groupby("video_id").size()
shortest = t.loc[t.groupby("video_id").chars.idxmin()]
print("winner is the shortest title in", int(shortest.win.sum()), "of", len(k), "tests; chance", round((1 / k).sum(), 1))
longest = t.loc[t.groupby("video_id").chars.idxmax()]
print("winner is the longest title in", int(longest.win.sum()), "of", len(k), "tests")
first = t.loc[t.groupby("video_id")["first"].idxmin()]
print("winner = first-seen title in", int(first.win.sum()), "of", len(k))
# second angle: one vote per test. Among tests mixed on a feature, how often the winner has it,
# against the share expected if the audience picked at random among the tested titles.
for f in ["question", "digit", "exclaim", "caps", "brand", "du", "emoji"]:
    gt = t.groupby("video_id")[f].agg(["sum", "size"])
    mixed = gt[(gt["sum"] > 0) & (gt["sum"] < gt["size"])].index
    obs = int(w.loc[mixed, f].sum()); exp = (gt.loc[mixed, "sum"] / gt.loc[mixed, "size"]).sum()
    print(f"per-test {f:9s}: mixed tests {len(mixed):3d}, winner has it {obs:3d}, expected at random {exp:5.1f}")
print("titles per test", k.value_counts().sort_index().to_dict())
print(pairs.groupby("channel").size().sort_values(ascending=False).head(5).to_dict())
