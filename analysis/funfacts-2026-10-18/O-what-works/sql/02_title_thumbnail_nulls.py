"""Candidate 02: within a channel, none of the title or thumbnail features
predicts views at 72 h. Per-channel Spearman sign counts plus a pooled
within-channel Spearman with a within-cell permutation p-value."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample, per_channel, summarise
from pooled import pooled_within
import pandas as pd

FEATS = ["title_len","has_number","has_question","has_exclam","has_caps_word","has_emoji",
         "has_face","face_frac","text_words","brightness","saturation","colorfulness","n_desc72"]
if __name__ == "__main__":
    oc = sys.argv[1] if len(sys.argv) > 1 else "views_pct"
    b = sample(False, 20)
    s = summarise(per_channel(b, oc))
    s = s[s.feature.isin(FEATS)].copy()
    pw = pd.DataFrame([dict(feature=f, **pooled_within(b, f, oc)) for f in FEATS])
    s = s.merge(pw, on="feature")
    pd.set_option("display.width", 250)
    print(s[["feature","channels","pos","neg","consistent","median_rho","rho","p","n"]].round(3).to_string(index=False))
