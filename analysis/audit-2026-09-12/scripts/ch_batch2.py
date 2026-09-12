"""Batch 2 of 4: per-channel audit reports for 12 channels.

TippsTestsNews haus_automation verdrahtet Smartzeug smartlivenet smartrev
appgefahren alles-automatisch abereinfach Flotomation carstensworld smarthuette

Writes analysis/audit-2026-09-12/channels/<slug>/README.md for each, using the
shared `ch_common.channel_pack()` for every number and figure the spec
requires, plus this script's own hand-verified per-channel narrative for
section 7 (anomalies) and the German Kurzfassung.

Also corrects a data-quality issue found while writing this batch: the
`subscribers` column in data-snapshot/channel_features.csv is built in
00_recon.py as `channel_stats.sort_values("observed_at").groupby(...).last()`.
channel_stats has a small number of rows per channel with observed_at = NULL
(20 for smarthuette, 859 total across the snapshot). pandas sorts NaT to the
END of ascending sort_values by default, so `.last()` sometimes returns one of
those NULL-timestamp rows instead of the truly most recent observation. This
script recomputes the true latest (and peak) subscriber count per channel
directly from channel_stats with NaT rows dropped, and reports BOTH numbers
where they differ. See BATCH2_NOTES.md for the full write-up; ch_common.py and
channel_features.csv are left untouched per the brief (shared, do not edit).

Run: .venv-analysis/Scripts/python.exe analysis/audit-2026-09-12/scripts/ch_batch2.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402
from ch_common import load_corpus, channel_pack, BLACKOUT, WINDOW  # noqa: E402

SCRIPT = "scripts/ch_batch2.py"
SLUGS = ["TippsTestsNews", "haus_automation", "verdrahtet", "Smartzeug", "smartlivenet",
         "smartrev", "appgefahren", "alles-automatisch", "abereinfach", "Flotomation",
         "carstensworld", "smarthuette"]
OUTROOT = dk.AUDIT / "channels"
FIGREL = "../../figures"

FIGURE_TITLES = {
    "archive": "Uploads per month, full archive",
    "duration": "Video-duration distribution",
    "viewtail": "View tail (CCDF, log-log) and Lorenz curve",
    "growth": "View trajectories of the most-sampled videos",
    "velocity": "View-rate distribution and median decay shape",
    "cadence": "Publishing weekday x hour heatmap",
    "engagement": "Engagement ratios vs views (like-rate, comment-rate)",
    "edits": "Title/description/thumbnail edit history",
}
FIGURE_ORDER = ["archive", "duration", "viewtail", "growth", "velocity", "cadence",
                "engagement", "edits"]


# ------------------------------------------------------------- formatting aids

def n0(x):
    if x is None or (isinstance(x, float) and not np.isfinite(x)):
        return "n/a"
    return f"{x:,.0f}"


def n1(x):
    if x is None or (isinstance(x, float) and not np.isfinite(x)):
        return "n/a"
    return f"{x:,.1f}"


def pct(x, nd=1):
    if x is None or (isinstance(x, float) and not np.isfinite(x)):
        return "n/a"
    return f"{x*100:.{nd}f}%"


def ratio4(x):
    if x is None or (isinstance(x, float) and not np.isfinite(x)):
        return "n/a"
    return f"{x:.4f}"


def fig_md(slug, key):
    title = FIGURE_TITLES[key]
    return f"![{title}]({FIGREL}/ch_{slug}_{key}.png)\n\n*{title}.*"


def gate_md(pack, key):
    return f"*{pack['gates'][key]}*"


def true_subscribers(cs, channel_id):
    """Latest and peak subscriber count from channel_stats, NaT rows dropped."""
    g = cs[(cs["channel_id"] == channel_id) & cs["observed_at"].notna()].sort_values("observed_at")
    if not len(g):
        return np.nan, np.nan, np.nan
    return float(g["subscribers"].iloc[-1]), float(g["subscribers"].max()), float(g["subscribers"].min())


def gaps_overlapping(gaps, tracked_since, obs_max):
    g = gaps.copy()
    return g[(g["end"] >= tracked_since) & (g["start"] <= obs_max)]


def outlier_table(outliers, n=8):
    if not len(outliers):
        return "No within-channel robust-z outliers cleared |z| >= 3.5 (or the gate below applied)."
    rows = outliers.head(n)
    lines = ["| video_id | title | views | metric | value | z |",
             "|---|---|---:|---|---:|---:|"]
    for _, r in rows.iterrows():
        title = str(r["title"]).replace("|", "\\|") if pd.notna(r["title"]) else "(no title observed)"
        lines.append(f"| `{r['video_id']}` | {title} | {n0(r['views'])} | {r['metric']} | "
                      f"{ratio4(r['value'])} | {r['z']:.2f} |")
    return "\n".join(lines)


# ------------------------------------------------------------------ narrative
# Hand-verified per-channel content for sections 5/6/7/8. Every claim here was
# checked against the snapshot while writing this batch (see the agent's final
# report / BATCH2_NOTES.md for the queries). Not derivable mechanically from
# channel_pack, which is why it lives here rather than in ch_common.

NARRATIVE = {

"TippsTestsNews": {
"edits_extra": (
"371 of 2,143 videos (17.3%) carry a NULL `duration_s`, above this channel's "
"own reported rate only because Shorts (42.9% of the catalog) frequently have "
"no duration badge in the discovery source and duration is imputed from a "
"different pass; see the caveat in `apps/worker/src/jobs/discover-channel.ts` "
"that Shorts \"carry no duration badge, so the duration heuristic can't catch "
"them\"."
),
"anomalies": [
("high", "The two loudest like-rate outliers (`TEST - Aimtel Super Charge # "
 "KFZ Ladegerät #aimtel`, z=52.3, and `TEST - Anker Zolo Powerbank 30Watt "
 "MagSafe #anker #ankerpowerbank`, z=48.1) are sponsored/affiliate product "
 "spots with modest view counts (619 and 6,402). Their like-rate (31-34%) is "
 "20-60x the channel median (0.58%). Innocent explanation: these are "
 "hashtag-tagged short reviews aimed at a narrow, already-engaged product "
 "audience rather than the channel's broad Shorts-driven reach -- a small "
 "absolute like count on a small view count produces an outsized ratio. "
 "There is no accompanying view-count spike (the PLAN.md §E3 \"bought-view "
 "signature\" needs a spike *and* a collapsing ratio; here views are low and "
 "the ratio is high, the opposite pattern), so this does not fit that "
 "screen."),
("high", "Several archived `Star Citizen` let's-play videos sit at the top of "
 "the like-rate outlier table purely because they have single- or "
 "double-digit view counts (`Star Citizen - BUG - STARC-80288...` has 8 "
 "views; 1 like against 8 views is a 12.5% \"like rate\" that means nothing "
 "on its own -- exactly the small-N artefact flagged in the audit brief). "
 "These are also evidence the channel's content identity changed over time: "
 "the archive holds Star Citizen gameplay from before the tech/gadget-review "
 "format that defines the channel today, and that old content now draws "
 "essentially no traffic."),
("medium", "Comments fetched (11,079) across 2,143 videos looks low next to "
 "the 395,000-subscriber true count, but `comments_meta` shows every single "
 "video was attempted (2,143 of 2,143 have a row) and only 10 have comments "
 "disabled -- this is not a fetch-coverage gap, the collector tried "
 "everywhere. The per-video median really is 0 fetched comments (75th "
 "percentile 2), well under the corpus median of 6. The channel's 42.9% "
 "Shorts share is a plausible confound: Shorts structurally draw far fewer "
 "comments per view than long-form video on this platform. `[speculative]` "
 "on how much of the gap that explains -- no within-channel Shorts-vs-long "
 "comparison was run here."),
],
"kurz": (
"Tipps, Tests & News ist mit 2.143 Videos der mit Abstand aktivste Kanal in "
"dieser Stichprobe (rund 33 Uploads pro Woche), fast die Hälfte davon Shorts. "
"Die auffälligsten \"Ausreißer\" bei den Like-Raten sind entweder sehr kurze "
"Produkttests mit wenigen hundert Aufrufen oder alte Star-Citizen-Let's-Plays "
"mit nur einstelligen Aufrufzahlen -- beides Fälle, in denen schon ein "
"einziger Like die Quote nach oben reißt, kein Hinweis auf gekaufte "
"Interaktion. Auffällig ist außerdem, dass die im Datensatz mitgelieferte "
"Abonnentenzahl (308.000) veraltet ist: die tatsächlich letzte gemessene "
"Zahl liegt bei 395.000, ein Fehler in der Auswertungspipeline, kein "
"Rückgang beim Kanal selbst."
),
},

"haus_automation": {
"edits_extra": "",
"anomalies": [
("high", "The single largest comment-rate outlier (`3 Bücher, 3 Gewinner - "
 "Gewinnspiel - elektor.de`, z=104.2) is an explicit giveaway (\"Gewinnspiel\") "
 "co-run with electronics publisher elektor.de. Giveaways that require a "
 "comment to enter mechanically inflate comment-per-view ratios; this is the "
 "textbook innocent explanation and applies to nearly every top outlier on "
 "this channel."),
("medium", "`Danke 2018` and `Danke für 2017` are simultaneously top like-rate "
 "and comment-rate outliers -- year-end thank-you posts to the community, a "
 "normal audience-love pattern for an established channel (136,000 true "
 "subscribers), not manipulation."),
("low", "The `Smart Home Podcast` episodes and the `Eure Fragen` (\"your "
 "questions\") series form a visible mid-tier cluster in the comment-rate "
 "outlier table. Both formats are direct audience Q&A, which structurally "
 "invites more comments per view than a straight review video -- consistent "
 "with format, not a data-quality concern."),
],
"kurz": (
"haus:automation ist einer der größeren und etabliertesten Kanäle in dieser "
"Stichprobe. Die auffälligsten Kommentarraten hängen fast ausnahmslos an "
"Gewinnspielen und Jahresrückblicken -- beides Formate, die bewusst zum "
"Kommentieren auffordern, kein verdächtiges Muster."
),
},

"verdrahtet": {
"edits_extra": (
"34 of the 37 retitled videos are archive uploads (published before tracking "
"began on 2026-05-25), so their true publish-to-edit lag is unobservable by "
"construction -- only 1 title change on a post-tracking video has a "
"measurable lag, and it is 0.014 days (about 20 minutes), too small a sample "
"to characterise this channel's editing rhythm."
),
"anomalies": [
("high", "Outliers are dominated by giveaways (`elektor Gewinnspiel! IoT "
 "Buch und Arduino Starter Set!`, z=55.4; `Gewinnspiel zu Weihnachten`, "
 "z=23.2; `GEWINNSPIEL!`, z=12.8) and a channel-membership call to action "
 "(`Werde verdrahtet Kanalmitglied!`, z=10.7) plus a subscriber-milestone "
 "post (`10.000 !!!! DANKE!!!!`, z=7.9). All are comment-rate outliers with a "
 "structural, innocent driver: contest entry, a membership pitch, and a "
 "celebration post all explicitly ask viewers to engage."),
("low", "37 of 694 videos (5.3%) show more than one title observation, on "
 "the higher end for this batch, but almost all of it is unmeasurable "
 "archive backfill rather than active editing (see edits note above)."),
],
"kurz": (
"Bei verdrahtet sind praktisch alle auffälligen Kommentarraten auf "
"Gewinnspiele, einen Mitglied-werden-Aufruf oder ein Abonnenten-Jubiläum "
"zurückzuführen -- also genau die Videos, bei denen ein Kommentar aktiv "
"gefordert wird."
),
},

"Smartzeug": {
"edits_extra": "",
"anomalies": [
("high", "The outlier table is a near-complete list of community/celebration "
 "posts: a 1,000-subscriber giveaway (`Smartzeug-Kanal 1000 Abo Special & "
 "Gewinnspiel`, z=19.4), a charity-donation vlog (`Ich spende Spiele und "
 "Möbel an das Jugend- und Familienzentrum (JUFAZ)`, z=14.4), two "
 "year-in-review recaps, and a powerbank giveaway (`Smartzeug Verlosung 3x "
 "Anker Powerbanks`, z=8.8). Consistent giveaway/community-post pattern, high "
 "confidence this is normal audience behaviour rather than anything "
 "suspicious."),
("low", "27 of 294 videos (9.2%) show more than one title, the highest "
 "multi-title share of the size_30k_100k channels in this batch, split "
 "almost evenly between plain re-edits (17) and A/B-rotated videos that also "
 "picked up a title change (10). The lag distribution has 0 measurable "
 "points (`edit_median_lag_days` is NaN) -- every retitled video here is an "
 "archive video, so publish-to-edit lag cannot be computed at all for this "
 "channel."),
],
"kurz": (
"Bei Smartzeug drehen sich die auffälligsten Kommentar-Videos um "
"Gewinnspiele, einen Spenden-Vlog und Jahresrückblicke -- ein Kanal mit "
"sichtbar aktiver Community, kein Anomaliebefund."
),
},

"smartlivenet": {
"edits_extra": "",
"anomalies": [
("high", "This channel visibly throws a party at every subscriber "
 "milestone: five of the top outliers are separate milestone giveaways -- "
 "`1000 Abonnenten Danke schön und Gewinnspiel!` (z=151.1, the single "
 "highest comment-rate z in this batch), `5000 Abo Gewinnspiel mit fetten "
 "Preisen!!!`, `2000 Abo Verlosung...`, `10.000 Abonnenten - ...persönliche "
 "Dankeschön...`, and the drawing follow-up `Auslosung GewinnerIn anlässlich "
 "des Gewinnspiels zu den 1000 Abonnenten`. High confidence this is a "
 "channel tradition (a giveaway at 1k/2k/5k/10k subscribers), not "
 "manipulation -- it is a kiosk-worthy fact on its own."),
("medium", "Livestream share is 27.4% (114 of 416 videos), the second "
 "highest in this batch after carstensworld and smarthuette. This inflates "
 "the duration-NULL rate (18.3%, in line with the missing-livestream-share) "
 "and means the `growth`/`velocity` figures mix upload trajectories with "
 "livestream-VOD trajectories, which typically front-load most of their "
 "views during the live broadcast itself -- before our polling can catch "
 "the rise. `[speculative]`: no separate livestream-vs-upload decay curve "
 "was fit for this report."),
],
"kurz": (
"Smart-Live feiert sichtbar jeden Abonnenten-Meilenstein mit einem eigenen "
"Gewinnspiel-Video -- 1.000, 2.000, 5.000 und 10.000 Abonnenten haben jeweils "
"ein eigenes Dankeschön- und Verlosungsvideo bekommen, gut erkennbar an den "
"höchsten Kommentarraten des ganzen Kanals. Über ein Viertel der Videos sind "
"aufgezeichnete Livestreams, was Dauer- und Aufrufstatistiken gegenüber "
"reinen Upload-Kanälen verzerrt."
),
},

"smartrev": {
"edits_extra": "",
"anomalies": [
("high", "Weekly news round-ups and giveaways dominate the comment-rate "
 "outliers (`News KW50: ...Mega-Gewinn...`, z=62.3; `...#gewinnspiel...`, "
 "z=42.1; `Verlosung 20k Special...`, z=26.0; `10k Special - Roomtour und "
 "Gewinnspiel`, z=16.9; `Givaway [sic] + im Test der Zemismart...`, z=11.0; "
 "`Tint...günstig bei Aldi + Gewinnspiel`, z=10.6) -- the same giveaway "
 "pattern seen across most of this batch."),
("medium", "One outlier is not a giveaway: `Kurzes Statement was los ist | "
 "Bin ich verschollen? Geht's mir gut?` (\"quick statement on what's going "
 "on, have I disappeared, am I okay?\", z=10.5) is a personal check-in video "
 "after an apparent posting gap. Direct-to-camera \"where have I been\" "
 "videos reliably draw concerned comments from a channel's regulars -- a "
 "distinct, equally innocent driver from the giveaway pattern, worth calling "
 "out separately since it is not contest-related."),
],
"kurz": (
"Bei smartrev treiben vor allem wöchentliche News-Formate mit "
"Gewinnspiel-Aktionen die Kommentarrate nach oben. Ein Ausreißer ist ein "
"persönliches Lebenszeichen-Video nach einer Pause -- auch das ein normales, "
"nicht verdächtiges Muster."
),
},

"appgefahren": {
"edits_extra": "",
"anomalies": [
("medium", "Three of the twelve loudest comment-rate outliers explicitly "
 "carry the `Hueblog` name (`Das große Weihnachts-Gewinnspiel von "
 "Hueblog.de`, z=108.2; `Die große Hueblog-Geburtstagsparty mit Gewinnspiel`, "
 "z=71.2; `Hueblog Weihnachtsgruß mit Gewinnspiel`, z=25.7), alongside "
 "appgefahren's own advent-calendar giveaway (`Preise für mehr als 10.000€ "
 "im appgefahren Adventskalender`, z=176.5, the single largest z of any "
 "video in this batch). This suggests appgefahren's YouTube channel carries "
 "content for more than one editorial brand (a general app-news identity "
 "plus a Philips-Hue-focused sub-brand). `[speculative]` on the exact "
 "publisher relationship -- this report only observes the naming pattern in "
 "the data, not an organisational chart."),
("medium", "appgefahren has 1,998 videos against 16,800 true subscribers "
 "(ratio 0.119). Checked against all 47 channels: this is the 4th-highest "
 "video-count-to-subscriber ratio in the whole corpus, behind smarthuette, "
 "pixeledi and the 12-video FERN.BEDIENT -- so it is not literally the "
 "corpus maximum, but among channels with more than 500 videos it is by far "
 "the most extreme. The driver is publishing frequency (5.5 uploads/week "
 "sustained across the whole tracked window) and a short median runtime "
 "(293s, under 5 minutes) rather than a Shorts-dominant catalog -- Shorts "
 "are only 21.7% of the archive."),
("low", "TEST-branded product reviews with small view counts (`Dreo "
 "AC515S/AC516S | TEST...`, 2,027 views; `Amegat Powerbank PBQ1020 | TEST...`, "
 "502 views) inflate comment-rate ratios the same way as on TippsTestsNews -- "
 "a small-N artefact, not a signal."),
],
"kurz": (
"appgefahren veröffentlicht fast 2.000 Videos bei nur rund 16.800 "
"Abonnenten -- damit gehört der Kanal zu den vier Kanälen mit dem höchsten "
"Verhältnis von Videoanzahl zu Abonnentenzahl im gesamten Datensatz, und mit "
"Abstand zum aktivsten unter den größeren Kanälen (rund 5,5 Uploads pro "
"Woche). Mehrere Gewinnspiel-Videos tragen den Namen \"Hueblog\" -- ein "
"Hinweis, dass unter diesem einen YouTube-Kanal offenbar mehr als eine "
"redaktionelle Marke läuft."
),
},

"alles-automatisch": {
"edits_extra": (
"The description-edit count (284 of 427 videos, 66.5%) is a striking "
"outlier against every other channel in this batch (next highest: "
"TippsTestsNews at 0.6%). Checked directly: 265 of those 284 \"second "
"description\" events land on exactly two consecutive days, 2026-06-10 "
"(85 videos) and 2026-06-11 (180 videos) -- clearly one coordinated event, "
"not per-video editing spread over time. A before/after text diff on a "
"sample confirms the description content genuinely changed (not a "
"collector re-normalisation artefact): the new versions insert links to a "
"companion website, e.g. `https://alles-automatisch.de/videos/...`. High "
"confidence this was a deliberate, channel-wide bulk rewrite -- most likely "
"tied to the launch of (or a relaunch of links to) alles-automatisch.de, "
"touching the majority of the back catalog in a two-day operation."
),
"anomalies": [
("high", "See the edits note: a two-day, 265-video description rewrite on "
 "2026-06-10/11 that added links to alles-automatisch.de. This is the "
 "single most distinctive editorial-behaviour finding in this batch."),
("high", "Comment-rate outliers are giveaway- and milestone-driven, as on "
 "most channels here: `Wir haben die 10.000 Abonnenten geknackt!` (z=59.6, "
 "also a like-rate outlier at z=9.3), `Refoss & IOmeter "
 "Gewinnspiel-Auslosung`, `Home Assistant Green Verlosung: Gewinnerziehung`, "
 "`...riesige Verlosung...`. Consistent with this channel's `sponsor_some` "
 "group membership and heavy Gewinnspiel/Verlosung title vocabulary."),
("low", "Livestream share is 31.4% (134 of 427 videos) and duration_s is "
 "NULL for 31.6% of the catalog -- the two track closely, consistent with "
 "livestreams being harder to duration-tag than uploads rather than a "
 "separate collector problem. Gini (0.544) is on the lower end for this "
 "batch, i.e. views are comparatively evenly spread across videos rather "
 "than concentrated in a few hits -- plausible given the high share of "
 "recurring livestream content, though this was not formally tested against "
 "the other channels' Gini values."),
],
"kurz": (
"Bei Alles Automatisch wurden am 10./11. Juni 2026 innerhalb von zwei Tagen "
"die Beschreibungstexte von 265 der 427 Videos umgeschrieben -- die neuen "
"Texte verlinken auf die Website alles-automatisch.de. Das ist mit Abstand "
"die auffälligste Redaktions-Aktion in dieser Kanalgruppe und spricht für "
"einen bewussten, koordinierten Relaunch, nicht für einzelne Bearbeitungen "
"über die Zeit verteilt. Die Kommentar-Ausreißer folgen sonst dem "
"Gewinnspiel-Muster, das auf vielen Kanälen in diesem Datensatz zu sehen ist."
),
},

"abereinfach": {
"edits_extra": "One of the cleanest editorial histories in this batch: only "
"2 of 210 videos (1.0%) show more than one title observation, and 0 show "
"more than one description. Both retitles are on archive videos, so lag is "
"unmeasurable.",
"anomalies": [
("low", "Like-rate outliers are single-product explainer videos (Warema "
 "Matter Xeenos, Wago Home Module, Feller Matter Thermostat) with modest "
 "view counts (150-2,344) and z between 5.8 and 9.5 -- a normal small-N "
 "pattern for a size_3k_10k channel, not extreme by this batch's standards."),
("medium", "Five videos (`Sunrichner LED Controller...`, `Shelly 2 PM "
 "Gen4...`, `Neue Shelly Geräte...`, `Hände weg von billig "
 "Wechselrichtern...`, `Schweizer Shelly Zwischenstecker...`) all show "
 "reply_rate = 0.000 at an identical z of -5.429. This is a robust-z floor "
 "artefact, not five independent anomalies: most comment threads on this "
 "channel get zero creator/community replies, so the median-absolute-"
 "deviation score treats every zero-reply video as equally far below the "
 "(small, non-zero) typical reply rate. It reads as five outliers in the "
 "table but is really one structural fact -- replies are rare here -- "
 "restated five times."),
],
"kurz": (
"Aber Einfach hat die sauberste Bearbeitungshistorie in dieser Gruppe -- so "
"gut wie keine nachträglichen Titel- oder Beschreibungsänderungen. Die "
"\"Ausreißer\" bei den Antwortraten sind kein echtes Muster, sondern ein "
"Rechenartefakt: die meisten Kommentar-Threads bekommen schlicht keine "
"Antwort, das wird von der Statistik mehrfach als \"auffällig\" gezählt."
),
},

"Flotomation": {
"edits_extra": "",
"anomalies": [
("high", "Duration is NULL for 87.1% of this channel's videos -- almost "
 "exactly its Shorts share (87.4%). This is not a channel-specific data "
 "problem: `discover-channel.ts` notes explicitly that \"Shorts never appear "
 "in the Videos tab\" and are found via a separate Shorts shelf that "
 "\"carr[ies] no duration badge, so the duration heuristic can't catch "
 "them.\" A Shorts-dominant channel like this one will structurally have a "
 "high duration-NULL rate by design, not by collector failure."),
("low", "Comment-rate outliers are small-view-count community/lifestyle "
 "posts (`AppleTV Benachrichtigungen`, 207 views; `Mit dem Travel Router "
 "nach Center Parcs`, 238 views) with no giveaway theme, unlike most of the "
 "other channels in this batch -- a genuinely different content style, "
 "worth noting as a contrast rather than an anomaly."),
("low", "Sample density (392 samples/video) is the highest in this batch "
 "despite a modest 310-video catalog, driven by an unusually warm-heavy "
 "tier mix (274 of 310 videos, 88%, sit in the `warm` tier rather than "
 "`cold`) -- plausible for a Shorts-heavy channel whose short-form catalog "
 "stays within the platform's more actively-polled recency window for "
 "longer relative to its total video count than a long-form channel's does. "
 "`[speculative]`, no direct tier-vs-format test was run."),
],
"kurz": (
"Flotomation ist mit 87% Shorts der am stärksten auf Kurzformate "
"ausgerichtete Kanal in dieser Gruppe. Dass bei 87% der Videos keine Dauer "
"erfasst ist, hängt direkt damit zusammen: Shorts werden technisch anders "
"entdeckt als normale Videos und liefern dabei keine Längenangabe -- kein "
"Fehler der Datenerfassung, sondern eine Eigenschaft der Quelle."
),
},

"carstensworld": {
"edits_extra": "Despite being one of the smallest channels in this batch "
"(54 videos), carstensworld clears every minimum-N gate in the spec -- no "
"figure is gated out, unlike smarthuette at a similar video count.",
"anomalies": [
("medium", "11 of 54 videos (20.4%) were A/B-rotated by YouTube, the "
 "highest rotation share by proportion in this batch, while the creator's "
 "own manual retitling (outside rotation) is 0 -- every observed title "
 "change on this channel is YouTube serving variant bundles, not the "
 "creator editing anything."),
("low", "Comment-rate outliers are Matter/Zigbee/Home-Assistant explainer "
 "videos with small view counts (146-544) -- ordinary small-N sensitivity "
 "for a 1,250-to-2,280-subscriber channel, nothing giveaway-driven here."),
("low", "Four videos (`Wird Matter jetzt endlich...`, `Dieses Home "
 "Assistant Dashboard...`, `Home Assistant Batterie Modul...`, and one more) "
 "share an identical reply_rate z of -5.396 -- the same MAD-floor artefact "
 "described for abereinfach: zero replies is the norm here, not four "
 "separate anomalies."),
],
"kurz": (
"Carsten's world ist ein kleiner, schnell wachsender Kanal (die "
"Abonnentenzahl hat sich im Beobachtungszeitraum mehr als verdoppelt, von "
"864 auf 2.280). Auffällig ist, dass gut ein Fünftel der Videos von YouTube "
"mit wechselnden Titel-/Thumbnail-Varianten getestet wurde -- der Kanalbetreiber "
"selbst hat dagegen keinen einzigen Titel nachträglich manuell geändert."
),
},

"smarthuette": {
"edits_extra": "",
"anomalies": [
("medium", "All 37 tracked videos are flagged `was_livestream` and none is "
 "a Short. Per `apps/worker/src/jobs/discover-channel.ts`, that flag is set "
 "only for videos found via the channel's separate \"Streams\" tab, and it "
 "is one-way (\"Only ever promote to livestream; a later Videos-tab sighting "
 "must not clear a flag\"). Checked whether this looks like a discovery gap "
 "or a real streams-only channel: publish dates span 2026-02-24 through "
 "2026-09-02, including four videos published after tracking began "
 "(07-11, 07-29, 08-09, 09-02) that were *also* found exclusively via the "
 "Streams tab, across several independent rediscovery passes spanning "
 "roughly four months. A discovery bug would have to fail specifically and "
 "repeatedly for this one channel's Videos tab over that whole period; the "
 "more parsimonious read is that SmartHütte genuinely only publishes ended "
 "livestreams and never uploads a separate \"video\". Medium-high "
 "confidence, not provable from the snapshot alone since `api_calls` is "
 "empty and there is no discovery-run log to inspect directly."),
("speculative", "The channel's earliest 26 videos (all pre-tracking, "
 "presumably onboarding archive backfill) have `published_at` timestamps "
 "seconds apart -- 2026-02-24 11:32:39 through 11:34:37, roughly one every "
 "4 seconds. Twenty-six independent livestreams starting 4 seconds apart is "
 "implausible; more likely this is an artefact of how `published_at` gets "
 "backfilled for archive Streams-tab items during onboarding (each row "
 "stamped near its own processing time during a sequential API scan rather "
 "than carrying the stream's real original air date). This is a hypothesis "
 "about the archive-backfill code path, not a claim about the creator, and "
 "is worth a follow-up look at `discover-channel.ts`'s archive-backfill "
 "path rather than treated as settled here."),
("high", "The task brief for this batch described this channel as having "
 "\"17 subscribers at peak but only 14 at the latest observation\" -- "
 "checked directly against `channel_stats` and that framing does not hold "
 "up. Sorting the channel's 23,149 `channel_stats` rows by `observed_at` and "
 "dropping the 20 rows where that timestamp is NULL, the true latest "
 "observation (2026-09-12, the snapshot's own export time) is 17 "
 "subscribers -- identical to the peak. There was no subscriber loss. The "
 "\"14\" comes from `channel_features.csv`, which computes latest "
 "subscribers as `channel_stats.sort_values(\"observed_at\").groupby(...)"
 ".last()`; pandas sorts NaT to the end of an ascending sort, so `.last()` "
 "picks up one of the 20 NULL-timestamp rows instead of the true latest "
 "reading. This is a pipeline artefact, not a rounding-step subscriber "
 "reversal, and it is not unique to this channel -- see BATCH2_NOTES.md, it "
 "reproduces on all 12 channels in this batch with the CSV understating "
 "true-latest subscribers by 1-29%."),
],
"kurz": (
"SmartHütte ist der kleinste und am dünnsten belegte Kanal in dieser Gruppe: "
"37 Videos, alle als aufgezeichnete Livestreams markiert, nur 17 Abonnenten "
"und ein einziger Kommentar im gesamten Datensatz. Die im Rohdatensatz "
"vermerkte Zahl von 14 Abonnenten \"zuletzt\" gegenüber 17 \"im Höchststand\" "
"ist kein echter Rückgang, sondern ein Fehler in der Auswertungspipeline -- "
"die tatsächlich letzte gemessene Zahl liegt ebenfalls bei 17. Dass der "
"Kanal ausschließlich über die YouTube-\"Livestreams\"-Ansicht gefunden "
"wurde und nie über die normale Video-Liste, spricht eher dafür, dass hier "
"wirklich nur gestreamt und nie klassisch hochgeladen wird, als für einen "
"Fehler bei der Datenerfassung."
),
},

}


# ------------------------------------------------------------------- render

def render(slug, pack, cs, gaps, corpus):
    s = pack["stats"]
    handle = s["handle"]
    title = s["title"]
    cid = s["channel_id"]
    tracked_since = s["tracked_since"]
    nar = NARRATIVE[slug]

    subs_csv = s["subscribers"]
    subs_true, subs_peak, subs_min = true_subscribers(cs, cid)
    subs_note = ""
    if np.isfinite(subs_true) and np.isfinite(subs_csv) and subs_true != subs_csv:
        subs_note = (f" (channel_features.csv reports {n0(subs_csv)} -- stale; see "
                      f"§7 / BATCH2_NOTES.md for why)")

    out = []
    out.append(f"# {handle}\n")
    out.append(f"*{title}*\n")

    # ---------------------------------------------------------- 1. Identity
    out.append("## 1. Identity\n")
    out.append("| field | value |")
    out.append("|---|---|")
    out.append(f"| handle | `{handle}` |")
    out.append(f"| title | {title} |")
    out.append(f"| channel id | `{cid}` |")
    out.append(f"| tracked since | {tracked_since:%Y-%m-%d %H:%M} UTC (cohort `{s['cohort']}`) |")
    for dim in ["grp_size", "grp_format", "grp_cadence", "grp_livestream", "grp_sponsor"]:
        out.append(f"| {dim} | `{s['groups'][dim]}` |")
    out.append(f"| subscribers (latest observed, {dk.EXPORT_TS[:10]}) | "
                f"{n0(subs_true) if np.isfinite(subs_true) else n0(subs_csv)}{subs_note} |")
    out.append(f"| subscribers (peak observed in window) | {n0(subs_peak)} |")
    out.append(f"| videos tracked | {n0(s['videos'])} |")
    out.append(f"| shorts | {n0(s['shorts'])} ({pct(s['shorts_share'])}) |")
    out.append(f"| livestreams (`was_livestream`) | {n0(s['livestreams'])} ({pct(s['livestream_share'])}) |")
    out.append(f"| uploads/week (in-window) | {n1(s['uploads_per_week'])} |")
    out.append("")
    out.append("**Structural caveats that apply to every channel in this audit:** "
                "`channels.country` and `channels.created_at` are NULL for all 47 "
                "tracked channels -- no geography or channel-age grouping is possible. "
                "Archive videos (published before this channel's tracking start above) "
                "were backfilled at onboarding, so `videos.first_seen_at` is the date "
                "we discovered the video, not when it was published -- growth was never "
                "observed for that part of the catalog.\n")

    # ---------------------------------------------------- 2. Corpus shape
    out.append("## 2. Corpus shape\n")
    out.append("### Publication timeline\n")
    if pack["figures"]["archive"] is not None:
        out.append(fig_md(slug, "archive"))
    else:
        out.append(gate_md(pack, "archive"))
    out.append("")
    out.append("### Duration distribution\n")
    out.append(f"This channel's `duration_s` NULL rate: {pct(s['duration_null_rate'])} "
                f"(corpus-wide: 32.5%).\n")
    if pack["figures"]["duration"] is not None:
        out.append(fig_md(slug, "duration"))
    else:
        out.append(gate_md(pack, "duration"))
    out.append("")
    out.append("### View tail and concentration\n")
    out.append(f"Gini coefficient of latest observed views: "
                f"{n1(s['gini_views']*100) if np.isfinite(s['gini_views']) else 'n/a'}"
                f"{'%' if np.isfinite(s['gini_views']) else ''} "
                f"(n={n0(s['n_videos_with_views'])} videos with >0 views). "
                f"Median views (latest observed): {n0(s['median_views'])}.\n")
    if pack["figures"]["viewtail"] is not None:
        out.append(fig_md(slug, "viewtail"))
    else:
        out.append(gate_md(pack, "viewtail"))
    out.append("")

    # ------------------------------------------------- 3. Growth & dynamics
    out.append("## 3. Growth and dynamics\n")
    out.append("### View trajectories, most-sampled videos\n")
    out.append("Rule: the 12 videos with the most `video_stats` samples for this channel, "
                "gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).\n")
    if pack["figures"]["growth"] is not None:
        out.append(fig_md(slug, "growth"))
        out.append("")
        out.append("*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this "
                    "and several other channels in this batch): the panel title (video id + sample "
                    "count) for every row below the first collides with the x-axis tick labels of "
                    "the row above it -- the grid does not reserve enough vertical space between "
                    "rows. The titles and tick numbers are still individually legible on close "
                    "inspection, but this is a real, reproducible layout defect in the shared "
                    "helper, not specific to this channel's data. See BATCH2_NOTES.md.*")
    else:
        out.append(gate_md(pack, "growth"))
    out.append("")
    out.append("### View velocity and decay shape\n")
    if pack["figures"]["velocity"] is not None:
        out.append(fig_md(slug, "velocity"))
    else:
        out.append(gate_md(pack, "velocity"))
    out.append("")
    out.append("### Publishing cadence\n")
    if pack["figures"]["cadence"] is not None:
        out.append(fig_md(slug, "cadence"))
    else:
        out.append(gate_md(pack, "cadence"))
    out.append("")

    # ------------------------------------------------------- 4. Engagement
    out.append("## 4. Engagement\n")
    out.append(f"This channel's median like-rate: {ratio4(s['like_rate_median'])} "
                f"(corpus median {ratio4(s['corpus_like_rate_median'])}). Median comment-rate "
                f"(fetched comment rows / views -- our fetch coverage, not YouTube's counter): "
                f"{ratio4(s['cmt_rate_median'])} (corpus median {ratio4(s['corpus_cmt_rate_median'])}).\n")
    if pack["figures"]["engagement"] is not None:
        out.append(fig_md(slug, "engagement"))
    else:
        out.append(gate_md(pack, "engagement"))
    out.append("")
    out.append("### Within-channel robust-z outliers (|z| >= 3.5)\n")
    for col in ["like_rate", "cmt_rate", "reply_rate"]:
        gk = f"outlier_{col}"
        if gk in pack["gates"]:
            out.append(f"- `{col}`: {gate_md(pack, gk)}")
    out.append("")
    out.append(outlier_table(pack["outliers"]))
    out.append("")

    # ---------------------------------------------------- 5. Editorial behaviour
    out.append("## 5. Editorial behaviour\n")
    out.append(f"{n0(s['edit_multi_title'])} of {n0(s['videos'])} videos "
                f"({pct(s['edit_multi_title']/max(s['videos'],1))}) show more than one title "
                f"observation. Of those, {n0(s['edit_edited_not_ab'])} were retitled outside any "
                f"A/B rotation and {n0(s['edit_retitled_while_ab'])} were retitled while YouTube "
                f"was also rotating variant bundles for the video (`video_variants` shows "
                f"{n0(s['edit_ab_rotated'])} videos under rotation in total) -- a rotation is "
                f"YouTube serving different title/thumbnail bundles per request, not the creator "
                f"editing anything, and the two are kept separate throughout this report.\n")
    out.append(f"{n0(s['edit_multi_desc'])} videos show more than one description, "
                f"{n0(s['edit_multi_thumb'])} show more than one thumbnail phash.\n")
    if s["edit_n_title_changes_with_lag"] > 0:
        out.append(f"Publish-to-edit lag (post-tracking uploads only, n="
                    f"{n0(s['edit_n_title_changes_with_lag'])}): median "
                    f"{n1(s['edit_median_lag_days'])} days. "
                    f"{n0(s['edit_archive_edits_lag_unobservable'])} further retitled videos are "
                    f"archive uploads whose edit lag cannot be measured, because our first title "
                    f"observation is the onboarding backfill rather than the publication.\n")
    else:
        out.append(f"No post-tracking title change has a measurable publish-to-edit lag "
                    f"(n=0); all {n0(s['edit_archive_edits_lag_unobservable'])} retitled videos "
                    f"in this channel's data are archive uploads whose true edit timing is "
                    f"unobservable by construction.\n")
    if nar["edits_extra"]:
        out.append(nar["edits_extra"] + "\n")
    out.append(fig_md(slug, "edits"))
    out.append("")

    # ---------------------------------------------------- 6. Data quality
    out.append("## 6. Data quality for this channel\n")
    out.append("| metric | value |")
    out.append("|---|---|")
    out.append(f"| days with samples / days in tracked window | {n0(s['days_with_samples'])} / "
                f"{n0(s['days_in_window'])} ({pct(s['day_coverage'])}) |")
    out.append(f"| `video_stats` samples | {n0(s['stats_samples'])} ({n1(s['samples_per_video'])} per video) |")
    out.append(f"| tier composition | {s['tier_counts']} |")
    out.append(f"| `likes` NULL rate | {pct(s['likes_null_rate'])} |")
    out.append(f"| comments fetched (our coverage) | {n0(s['comments_fetched'])} |")
    out.append(f"| videos with comments disabled | {n0(s['comments_disabled'])} |")
    out.append("")
    obs_max = corpus.vs_small["observed_at"].max()
    ov = gaps_overlapping(gaps, tracked_since, obs_max)
    blackout_hits = (tracked_since <= BLACKOUT[1])
    out.append(f"**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) "
                f"{'overlaps' if blackout_hits else 'does not overlap'} this channel's tracked "
                f"window.** Any velocity, growth or cadence reading inside that window is masked "
                f"out of the `growth`/`velocity` figures above; day-coverage and sample counts "
                f"above are not blackout-adjusted.\n")
    out.append(f"{len(ov)} further flagged low-coverage runs from `coverage_gaps.csv` fall "
                f"inside this channel's tracked window (gaps are collector-wide, not "
                f"per-channel, so this counts runs whose window overlaps the channel's own "
                f"tracked period). The largest of these besides the August blackout: "
                + (", ".join(f"{r.hours}h on {pd.Timestamp(r.start):%Y-%m-%d}"
                              for r in ov.sort_values("hours", ascending=False).head(3).itertuples())
                   if len(ov) else "none.") + "\n")

    # ------------------------------------------------- 7. Anomalies
    out.append("## 7. Anomalies and open questions\n")
    if nar["anomalies"]:
        for conf, text in nar["anomalies"]:
            out.append(f"- **[{conf}]** {text}\n")
    else:
        out.append("No anomaly survived the within-channel robust-z screen at |z| >= 3.5, and "
                    "nothing else stood out while preparing this report.\n")

    # ------------------------------------------------- 8. Kurzfassung
    out.append("## 8. Kurzfassung\n")
    out.append(nar["kurz"] + "\n")

    return "\n".join(out) + "\n"


def main():
    corpus = load_corpus()
    cs = dk.load("channel_stats", columns=["channel_id", "observed_at", "subscribers"])
    gaps = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                        parse_dates=["start", "end"])
    gaps["start"] = gaps["start"].dt.tz_convert("UTC") if gaps["start"].dt.tz is not None \
        else gaps["start"].dt.tz_localize("UTC")
    gaps["end"] = gaps["end"].dt.tz_convert("UTC") if gaps["end"].dt.tz is not None \
        else gaps["end"].dt.tz_localize("UTC")

    for slug in SLUGS:
        print("writing", slug)
        pack = channel_pack(slug, corpus, script=SCRIPT)
        md = render(slug, pack, cs, gaps, corpus)
        outdir = OUTROOT / slug
        outdir.mkdir(parents=True, exist_ok=True)
        (outdir / "README.md").write_text(md, encoding="utf-8")
    print("done:", len(SLUGS), "reports")


if __name__ == "__main__":
    main()
