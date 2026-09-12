"""Shared helpers for the channel-groups family (prefix 40_).

Not a runnable deliverable script itself -- imported by 40_..44_*.py. Keeps the
feature engineering identical across the topic/network/cluster scripts instead
of drifting between three copies.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
import dk  # noqa: E402

GROUPS_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = GROUPS_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

RNG_SEED = 20260912  # fixed seed for every stochastic step in this family

# A compact German (+ a few English loanwords common in this corpus) stopword
# list. sklearn ships no German list; this is hand-built for the smart-home/
# tech-review domain rather than pulled from an uninstalled NLP package.
DE_STOPWORDS = set("""
der die das und ist in zu den dem ein eine einen einem einer mit ich auf für
von im am an als es sich auch nicht so wie war wird werden wurde wurden hat
haben hatte kann können konnte muss müssen musste soll sollen sollte will
wollen wollte des dass ob nur noch schon mal ganz sehr mehr also dann jetzt
hier da wenn aber oder doch was wer wo wie warum weil damit nach vor über
unter zwischen bei bis durch gegen ohne um während seit trotz wegen euch euer
eure ihr ihre ihrer ihren ihrem sein seine seiner seinen seinem ihm ihn ihnen
mir mich dir dich uns unser unsere man einfach heute mein meine meinem
meinen dieser diese dieses diesem diesen jede jeden jedem jeder jedes alle
alles allem allen kein keine keinen keinem keiner einer einem eins zwei drei
vier fünf sechs sieben acht neun zehn gibt gibt's ja nein bisschen bisschen
video kanal heute mal echt richtig eigentlich genau also halt quasi klar
so einfach mega super krass cool okay ok yeah hey hallo leute willkommen
schön gut gute guten guter thema thumbnail titel link beschreibung
""".split())

TOKEN_RE = re.compile(r"[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß\-]{2,}")


def tokenize(text: str) -> list[str]:
    return [t.lower() for t in TOKEN_RE.findall(text) if t.lower() not in DE_STOPWORDS]


def channel_features_base() -> pd.DataFrame:
    """The recon feature table, indexed by channel_id."""
    f = pd.read_csv(dk.AUDIT / "data-snapshot" / "channel_features.csv")
    for c in ("tracked_since", "first_publish", "last_publish"):
        f[c] = pd.to_datetime(f[c], utc=True, errors="coerce")
    return f


def a_priori_dims() -> list[str]:
    return ["grp_size", "grp_format", "grp_cadence", "grp_livestream",
            "grp_sponsor", "grp_cohort"]


def long_groups_frame(feat: pd.DataFrame, col: str, dim_name: str) -> pd.DataFrame:
    return pd.DataFrame({
        "channel_id": feat["channel_id"], "handle": feat["handle"],
        "slug": feat["slug"], "dimension": dim_name, "group": feat[col],
    })
