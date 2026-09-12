"""F2 task 6 -- video_music: recurring credited tracks/artists.

Tiny table (253 rows) with a severe, documented capture bias: a row is written only
when YouTube credits >=1 song AND poll-stats happened to touch that video's /next
payload while the credit was showing. This is not "how many videos have music" --
it is "how many videos we happened to sample that also had a credited song". Kept
deliberately small; no inferential statistics forced onto n=253.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import pandas as pd

HERE = Path(__file__).resolve().parents[1]
DATA = HERE / "data"


def main():
    vm = dk.load("video_music")
    vids = dk.load("videos", columns=["id", "channel_id"])
    ch = dk.channel_map()

    rows = []
    for vid, raw in vm[["video_id", "tracks"]].itertuples(index=False):
        tracks = json.loads(raw) if isinstance(raw, str) else raw
        for t in tracks:
            rows.append({"video_id": vid, "title": t.get("title"), "artist": t.get("artist"),
                         "album": t.get("album"), "track_video_id": t.get("videoId")})
    tr = pd.DataFrame(rows)
    tr = tr.merge(vids, left_on="video_id", right_on="id", how="left").drop(columns=["id"])
    tr = tr.merge(ch[["id", "handle"]], left_on="channel_id", right_on="id", how="left")

    n_videos = vm["video_id"].nunique()
    n_track_rows = len(tr)
    n_channels_with_music = tr["channel_id"].nunique()
    print(f"video_music: {n_videos} videos credit >=1 track ({n_track_rows} track-credit rows), "
          f"across {n_channels_with_music} of 47 channels")

    tr["artist_clean"] = tr["artist"].fillna("").str.strip()
    tr["title_clean"] = tr["title"].fillna("").str.strip()

    by_track = (tr.groupby(["title_clean", "artist_clean"])
                .agg(videos=("video_id", "nunique"), channels=("channel_id", "nunique"))
                .sort_values(["videos", "channels"], ascending=False))
    recurring_tracks = by_track[by_track["videos"] > 1]
    print(f"tracks appearing on >1 video: {len(recurring_tracks)} of {len(by_track)} distinct (title,artist) pairs")
    print(recurring_tracks.head(15).to_string())

    by_artist = (tr[tr.artist_clean != ""].groupby("artist_clean")
                 .agg(videos=("video_id", "nunique"), channels=("channel_id", "nunique"), tracks=("title_clean", "nunique"))
                 .sort_values("videos", ascending=False))
    recurring_artists = by_artist[by_artist["videos"] > 1]
    print(f"artists appearing on >1 video: {len(recurring_artists)} of {len(by_artist)} distinct artists")
    print(recurring_artists.head(15).to_string())

    cross_channel_tracks = recurring_tracks[recurring_tracks["channels"] > 1]
    print(f"tracks recurring ACROSS channels (not just repeated by one channel): {len(cross_channel_tracks)}")
    print(cross_channel_tracks.head(10).to_string())

    by_track.to_csv(DATA / "music_track_recurrence.csv")
    by_artist.to_csv(DATA / "music_artist_recurrence.csv")

    # small bar figure: top artists by distinct video count (n is tiny -- labelled as such)
    top = by_artist.head(12)
    if len(top):
        f, ax = dk.fig(8, 5)
        ax.barh(top.index[::-1], top["videos"][::-1], color=dk.SERIES[0])
        ax.set_xlabel("videos crediting this artist")
        ax.set_title(f"Most-credited music artists across tracked videos (n={n_videos} videos with a credit)")
        f.subplots_adjust(bottom=0.14, left=0.22)
        dk.save(f, "f2_music_top_artists",
                "Most-recurring credited music artists in video_music (small-N, capture-biased)",
                tables="video_music", script="global/F2-media/scripts/80_04_music.py",
                n=n_videos, date_range="2026-05-25..2026-09-12", level="global", scope="",
                note="video_music is written only when YouTube credits a song AND our poll happened to "
                     "catch it -- this is sampled coverage, not a census of music usage.")
        print("saved f2_music_top_artists.png")


if __name__ == "__main__":
    main()
