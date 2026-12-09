"""German names for every charted quantity in the coverage set.

Everything drawn is German (CHART_COVERAGE_BRIEF.md section 5) -- including the
name of the quantity itself. The snapshot's JSON blobs use English camelCase keys,
so each charted path needs a German noun, a German unit, and where it is a rate,
the two nouns the brief's per-1,000 form needs ("4 Likes pro 1.000 Aufrufe").

A separate module from `cx_metrics.py` because it is a vocabulary, not logic: it
is the file to read when you want to know what a chart will be called, and the
file to edit when a wording is wrong. Nothing here computes anything.

Format:  LABELS["<table>.<path>"] = (label, unit, rate)
  label  the German noun for the quantity, as the axis will read it
  unit   the German unit, or "" when the label already carries it
  rate   None, or (numerator noun, denominator noun, factor to reach per-1,000);
         where present the metric is drawn per 1,000 rather than as a fraction

The repeated sub-key sets (`ctas.*`, `pronouns.*`, `intents.*`, ...) are expanded
from one leaf dictionary each rather than written out forty times over, which is
also what keeps their wording consistent across the four tables that share them.
"""
from __future__ import annotations

# ------------------------------------------------------------- repeated leaf sets
CTA = {"bell": "Glocke", "like": "Daumen hoch", "link": "Link",
       "share": "Teilen", "subscribe": "Abonnieren", "comment": "Kommentieren",
       "total": "alle Aufforderungen"}
PRON = {"du": "Anrede mit du", "ich": "das Wort ich", "wir": "das Wort wir",
        "ihrPlural": "Anrede mit ihr", "siePolite": "höfliche Anrede mit Sie",
        "total": "alle Anredewörter", "duToSieRatio": "du je einmal Sie"}
INTENT = {"praise": "Lob", "gratitude": "Dank", "disappointment": "Enttäuschung",
          "purchaseIntent": "Kaufabsicht", "productInquiry": "Produktfrage",
          "howToQuestion": "Anleitungsfrage", "contentRequest": "Themenwunsch",
          "comparison": "Vergleich", "correction": "Richtigstellung",
          "affiliation": "Zugehörigkeit"}
SENT = {"score": "Stimmungspunkte", "normalizedScore": "Stimmung je 1.000 Wörter",
        "positive": "positive Wörter", "negative": "negative Wörter"}
SLEN = {"short": "kurze Sätze", "medium": "mittlere Sätze",
        "long": "lange Sätze", "veryLong": "sehr lange Sätze"}
STYLE = {"pace": "Sprechtempo-Kennzahl", "fillers": "Füllwort-Kennzahl",
         "diversity": "Wortschatz-Kennzahl", "formality": "Höflichkeits-Kennzahl",
         "englishMix": "Englisch-Kennzahl", "sentimentTilt": "Stimmungs-Kennzahl",
         "questionDensity": "Fragen-Kennzahl"}
ROT = {"old": "Wörter in den älteren Videos",
       "recent": "Wörter in den neueren Videos",
       "oldOnly": "Wörter nur in den älteren Videos",
       "recentOnly": "Wörter nur in den neueren Videos"}
PACE = {"meanWpm": "durchschnittliches Sprechtempo",
        "minWpm": "langsamste Minute", "maxWpm": "schnellste Minute",
        "stdWpm": "Schwankung des Sprechtempos"}

LABELS: dict[str, tuple] = {}


def _lab(table, path, label, unit, rate=None):
    LABELS[f"{table}.{path}"] = (label, unit, rate)


def _add(table, spec):
    for path, tup in spec.items():
        _lab(table, path, tup[0], tup[1], tup[2] if len(tup) > 2 else None)


def _build():
    # ------------------------------------------------------- analysis_video
    A = "analysis_video"
    for k, de in CTA.items():
        _lab(A, f"ctas.{k}", f"Aufforderung {de} im Gesprochenen", "Nennungen")
    for k, de in PRON.items():
        _lab(A, f"pronouns.{k}", f"{de} im Gesprochenen",
             "Verhältnis" if k == "duToSieRatio" else "Nennungen")
    for k, de in SENT.items():
        _lab(A, f"sentiment.{k}", f"Stimmung im Gesprochenen: {de}", "Punkte")
    for k, de in SLEN.items():
        _lab(A, f"sentenceLengthDistribution.{k}", de, "Sätze")
    for k, de in PACE.items():
        _lab(A, f"paceStats.{k}", de, "Wörter pro Minute")
    _add(A, {
        "wordsPerMinute": ("Sprechtempo", "Wörter pro Minute"),
        "tokenCount": ("gesprochene Wörter", "Wörter"),
        "uniqueTokens": ("verschiedene Wörter", "Wörter"),
        "typeTokenRatio": ("Wortvielfalt", "",
                           ("verschiedene Wörter", "Wörter", 1000)),
        "mtld": ("Wortschatzmaß MTLD", "Punkte"),
        "hapaxCount": ("Wörter, die nur einmal vorkommen", "Wörter"),
        "hapaxRatio": ("einmalige Wörter", "",
                       ("einmalige Wörter", "Wörter", 1000)),
        "lexicalDensity": ("Inhaltswörter", "",
                           ("Inhaltswörter", "Wörter", 1000)),
        "shannonEntropy": ("Wortstreuung", "Bit"),
        "avgWordLength": ("durchschnittliche Wortlänge", "Buchstaben"),
        "avgSentenceLengthWords": ("Wörter pro erkanntem Satz", "Wörter"),
        "sentenceCount": ("erkannte Sätze", "Sätze"),
        "segmentCount": ("Untertitelzeilen", "Zeilen"),
        "durationSeconds": ("Laufzeit laut Untertiteln", "Sekunden"),
        "fillerCount": ("Füllwörter", "Wörter"),
        "fillerRate": ("Füllwörter je 1.000 Wörter", "je 1.000 Wörter"),
        "topFillers.count": ("verschiedene Füllwörter", "Wörter"),
        "fleschGerman": ("Lesbarkeitsformel auf dem Untertiteltext", "Punkte"),
        "questionMarks": ("Fragezeichen", "Zeichen"),
        "questionTokens": ("Fragewörter", "Wörter"),
        "questionDensityPer100Sent": ("Fragen je 100 erkannte Sätze",
                                      "je 100 Sätze"),
        "loanwordsCount": ("englische Lehnwörter", "Wörter"),
        "loanwordsRatio": ("englische Lehnwörter", "",
                           ("Lehnwörter", "Wörter", 1000)),
        "loanwordsSample.count": ("verschiedene Lehnwörter", "Wörter"),
        "longCompoundCount": ("lange zusammengesetzte Wörter", "Wörter"),
        "capitalizedTotal": ("großgeschriebene Wörter", "Wörter"),
        "capitalizedUnique": ("verschiedene großgeschriebene Wörter", "Wörter"),
        "numbersSpoken": ("ausgesprochene Zahlen", "Nennungen"),
        "pricesSpoken": ("ausgesprochene Preise", "Nennungen"),
        "percentSpoken": ("ausgesprochene Prozentangaben", "Nennungen"),
        "sponsorMentionCount": ("Werbenennungen im Gesprochenen", "Nennungen"),
        "sponsorSamples.count": ("belegte Werbestellen", "Stellen"),
        "pauseStats.count": ("lange Sprechpausen", "Pausen"),
        "pauseStats.maxGapS": ("längste Sprechpause", "Sekunden"),
        "pauseStats.medianGapS": ("mittlere lange Sprechpause", "Sekunden"),
        "pauseStats.longestGaps.count": ("erfasste lange Pausen", "Pausen"),
        "tokensPerMinute.count": ("gemessene Minuten Sprechtempo", "Minuten"),
        "sentimentPerMinute.count": ("gemessene Minuten Stimmung", "Minuten"),
    })

    # ----------------------------------------------------- analysis_channel
    C = "analysis_channel"
    for k, de in CTA.items():
        _lab(C, f"ctaProfile.{k}", f"Aufforderung {de} im Kanal", "Nennungen")
    for k, de in PRON.items():
        _lab(C, f"pronounProfile.{k}", f"{de} im Kanal",
             "Verhältnis" if k == "duToSieRatio" else "Nennungen")
    for k, de in STYLE.items():
        _lab(C, f"styleFingerprint.{k}", de, "0 bis 1")
    for k, de in ROT.items():
        _lab(C, f"recentVsOldNewTokens.{k}", de, "Wörter")
    _add(C, {
        "avgWordsPerMinute": ("Sprechtempo des Kanals", "Wörter pro Minute"),
        "avgMtld": ("Wortschatzmaß des Kanals", "Punkte"),
        "avgFillerRate": ("Füllwörter des Kanals", "je 1.000 Wörter"),
        "avgFleschGerman": ("Lesbarkeitsformel, Kanalmittel", "Punkte"),
        "avgLexicalDensity": ("Inhaltswörter des Kanals", "",
                              ("Inhaltswörter", "Wörter", 1000)),
        "avgSentimentScore": ("Stimmung des Kanals", "Punkte"),
        "vocabularySize": ("Wortschatz des Kanals", "verschiedene Wörter"),
        "vocabConsistency": ("Beständigkeit des Wortschatzes", "0 bis 1"),
        "englishMixRatio": ("englische Wörter im Kanal", "",
                            ("englische Wörter", "Wörter", 1000)),
        "titleTranscriptOverlap": ("Titelwörter, die auch gesagt werden", "",
                                   ("Titelwörter", "Titelwörter", 1000)),
        "totalTokens": ("gesprochene Wörter im Kanal", "Wörter"),
        "totalDurationSeconds": ("Gesamtlaufzeit mit Untertiteln", "Sekunden"),
        "videoCount": ("ausgewertete Videos", "Videos"),
        "ctaPerVideo": ("Aufforderungen pro Video", "pro Video"),
        "questionMarksTotal": ("Fragezeichen im Kanal", "Zeichen"),
        "questionMarksPerVideo": ("Fragezeichen pro Video", "pro Video"),
        "sponsorVideoCount": ("Videos mit Werbenennung", "Videos"),
        "registerLabel": ("Anredeform des Kanals", "Kanäle"),
    })

    # ----------------------------------------------- analysis_comments_video
    V = "analysis_comments_video"
    for k, de in INTENT.items():
        _lab(V, f"intents.{k}", f"Kommentare mit {de}", "Kommentare")
        _lab(V, f"intentRates.{k}", f"Kommentare mit {de}", "je 100 Kommentare")
    for k, de in SENT.items():
        _lab(V, f"sentiment.{k}", f"Stimmung der Kommentare: {de}", "Punkte")
    _add(V, {
        "commentCount": ("abgerufene Kommentare", "Kommentare"),
        "uniqueAuthors": ("verschiedene Schreibende", "Personen"),
        "uniqueLoggedAuthorChannels": ("erfasste Kanäle der Schreibenden",
                                       "Kanäle"),
        "totalLikes": ("Likes auf Kommentaren", "Likes"),
        "totalReplies": ("Antworten auf Kommentare", "Antworten"),
        "avgLikes": ("Likes pro Kommentar", "Likes"),
        "medianLikes": ("Likes des mittleren Kommentars", "Likes"),
        "avgReplies": ("Antworten pro Kommentar", "Antworten"),
        "avgLength": ("Länge eines Kommentars", "Zeichen"),
        "medianLength": ("Länge des mittleren Kommentars", "Zeichen"),
        "heartedCount": ("vom Kanal mit Herz markiert", "Kommentare"),
        "questionCount": ("Kommentare mit Frage", "Kommentare"),
        "questionRate": ("Kommentare mit Frage", "je 100 Kommentare"),
        "positiveCount": ("positive Kommentare", "Kommentare"),
        "neutralCount": ("neutrale Kommentare", "Kommentare"),
        "negativeCount": ("negative Kommentare", "Kommentare"),
        "paretoTopDecilePctOfLikes": ("Anteil der Likes beim obersten Zehntel",
                                      "Prozent"),
        "totalTokens": ("Wörter in den Kommentaren", "Wörter"),
        "uniqueTokens": ("verschiedene Wörter in den Kommentaren", "Wörter"),
        "urlCount": ("Kommentare mit Link", "Kommentare"),
        "topEmojis.count": ("verschiedene Emojis", "Emojis"),
        "topMentions.count": ("erwähnte Kanäle", "Kanäle"),
        "topQuestions.count": ("herausgegriffene Fragen", "Kommentare"),
        "topAuthorsByCount.count": ("Vielschreibende in der Liste", "Personen"),
        "topLevelCount": ("Kommentare ohne Antwortbezug", "Kommentare"),
        "creatorReplies": ("Antworten des Kanals", "Antworten"),
        "fetchedReplies": ("abgerufene Antworten", "Antworten"),
    })

    # --------------------------------------------- analysis_comments_channel
    K = "analysis_comments_channel"
    for k, de in INTENT.items():
        _lab(K, f"intentsTotal.{k}", f"Kommentare mit {de} im Kanal", "Kommentare")
        _lab(K, f"intentsRatePer100.{k}", f"Kommentare mit {de} im Kanal",
             "je 100 Kommentare")
    _add(K, {
        "totalComments": ("abgerufene Kommentare im Kanal", "Kommentare"),
        "uniqueCommenters": ("verschiedene Schreibende im Kanal", "Personen"),
        "avgCommentsPerVideo": ("Kommentare pro Video", "Kommentare"),
        "videosWithComments": ("Videos mit Kommentaren", "Videos"),
        "videoCount": ("Videos im Kanal", "Videos"),
        "totalLikes": ("Likes auf Kommentaren im Kanal", "Likes"),
        "heartedCount": ("mit Herz markierte Kommentare", "Kommentare"),
        "creatorReplies": ("Antworten des Kanals", "Antworten"),
        "fetchedReplies": ("abgerufene Antworten", "Antworten"),
        "questionRate": ("Kommentare mit Frage", "je 100 Kommentare"),
        "positivePct": ("positive Kommentare", "Prozent"),
        "negativePct": ("negative Kommentare", "Prozent"),
        "superfanCount": ("Dauergäste in den Kommentaren", "Personen"),
        "superfanMinVideos": ("Videos, ab denen jemand Dauergast heißt", "Videos"),
        "topSuperfans.count": ("Dauergäste in der Liste", "Personen"),
    })

    # --------------------------------------------------- analysis_llm_video
    L = "analysis_llm_video"
    _add(L, {
        "topics.count": ("erkannte Themen", "Themen"),
        "tags.count": ("vergebene Schlagwörter", "Schlagwörter"),
        "keyTakeaways.count": ("Kernaussagen", "Aussagen"),
        "notableClaims.count": ("auffällige Behauptungen", "Behauptungen"),
        "products.count": ("genannte Produkte", "Produkte"),
        "brandSignals.count": ("erkannte Marken", "Marken"),
        "adSegments.count": ("erkannte Werbeblöcke", "Blöcke"),
        "selfPromo.count": ("Eigenwerbung im Video", "Nennungen"),
        "discounts.count": ("Rabattcodes", "Codes"),
        "summary.len": ("Länge der Zusammenfassung", "Zeichen"),
        "targetAudience.len": ("Länge der Zielgruppenbeschreibung", "Zeichen"),
        "videoTone.len": ("Länge der Tonfallbeschreibung", "Zeichen"),
        "comments.overallSentiment": ("eingeordnete Stimmung der Kommentare",
                                      "Videos"),
        "comments.praise.count": ("herausgegriffene Lobpunkte", "Punkte"),
        "comments.criticism.count": ("herausgegriffene Kritikpunkte", "Punkte"),
        "comments.themes.count": ("Themen in den Kommentaren", "Themen"),
        "comments.commonQuestions.count": ("häufige Fragen", "Fragen"),
        "comments.videoRequests.count": ("Videowünsche", "Wünsche"),
        "comments.standoutComments.count": ("herausgegriffene Kommentare",
                                            "Kommentare"),
        "crossSource.contradictions.count": ("gefundene Widersprüche",
                                             "Widersprüche"),
        "crossSource.unansweredQuestions.count": ("unbeantwortete Fragen", "Fragen"),
        "description.links.count": ("Links in der Videobeschreibung", "Links"),
        "description.sponsors.count": ("Werbepartner in der Beschreibung",
                                       "Partner"),
        "description.callsToAction.count": ("Aufforderungen in der Beschreibung",
                                            "Aufforderungen"),
        "description.affiliateOrDiscountCodes.count": (
            "Partner- und Rabattcodes in der Beschreibung", "Codes"),
        "creatorStyle.humorDensity": ("eingeordnete Humormenge", "0 bis 5"),
        "creatorStyle.catchphrases.count": ("erkannte Standardsprüche", "Sprüche"),
        "creatorStyle.politicalLean": ("eingeordnete politische Richtung", "Videos"),
        "creatorStyle.politicalTopics.count": ("politische Themen", "Themen"),
        "videoStats.contentType": ("eingeordnete Videoart", "Videos"),
        "videoStats.hasSponsor": ("Video mit Werbepartner", "Videos"),
        "videoStats.hasPolitics": ("Video mit politischem Thema", "Videos"),
        "videoStats.sponsorCount": ("Werbepartner im Video", "Partner"),
        "videoStats.productCount": ("Produkte im Video", "Produkte"),
        "videoStats.commercialIntent": ("eingeordnete Werbeabsicht", "0 bis 5"),
        "videoStats.aiSentiment": ("eingeordnete Haltung zu KI", "-2 bis +2"),
        "videoStats.smartHomeSentiment": ("eingeordnete Haltung zum Smart Home",
                                          "-2 bis +2"),
    })

    # ------------------------------------------------- analysis_llm_sponsor
    S = "analysis_llm_sponsor"
    _add(S, {
        "overallScore": ("Gesamtnote des Modells für die Marke", "Punkte"),
        "community.netRecommendation": ("Empfehlung durch die Kommentare",
                                        "Punkte"),
        "community.trustLevel": ("eingeordnetes Vertrauen", "0 bis 5"),
        "community.skepticismLevel": ("eingeordnete Skepsis", "0 bis 5"),
        "community.controversy": ("Marke wird kontrovers diskutiert", "Marken"),
        "community.overallReception": ("eingeordnete Aufnahme in den Kommentaren",
                                       "Marken"),
        "community.priceSentiment": ("eingeordnete Haltung zum Preis", "Marken"),
        "community.praise.count": ("Lobpunkte", "Punkte"),
        "community.complaints.count": ("Beschwerdepunkte", "Punkte"),
        "community.qualityIssues.count": ("genannte Qualitätsprobleme", "Punkte"),
        "community.commonQuestions.count": ("häufige Fragen zur Marke", "Fragen"),
        "community.competitorsMentioned.count": ("genannte Wettbewerber", "Marken"),
        "community.controversyNote.len": ("Länge der Kontroversnotiz", "Zeichen"),
        "community.standoutComments.count": ("herausgegriffene Kommentare",
                                             "Kommentare"),
        "creator.stance": ("eingeordnete Haltung des Kanals", "Marken"),
        "creator.disclosureQuality": ("eingeordnete Werbekennzeichnung", "Marken"),
        "creator.typicalPlacement": ("üblicher Platz der Werbung im Video",
                                     "Marken"),
        "creator.recurringSponsor": ("wiederkehrender Werbepartner", "Marken"),
        "creator.claimsMade.count": ("Werbeversprechen", "Versprechen"),
        "creator.promotedProducts.count": ("beworbene Produkte", "Produkte"),
        "creator.adReadStyle.len": ("Länge der Werbestilbeschreibung", "Zeichen"),
        "summary.len": ("Länge der Zusammenfassung", "Zeichen"),
        "verdict.len": ("Länge des Fazits", "Zeichen"),
        "audienceVsCreator.len": ("Länge des Vergleichstexts", "Zeichen"),
        "pickedPositiveComments.count": ("ausgewählte positive Kommentare",
                                         "Kommentare"),
        "pickedNegativeComments.count": ("ausgewählte negative Kommentare",
                                         "Kommentare"),
        "negativeCommentRefs.count": ("Verweise auf negative Kommentare",
                                      "Verweise"),
    })

    # -------------------------------------------------- thumbnail_features
    T = "thumbnail_features"
    _add(T, {
        "brightness": ("Helligkeit des Vorschaubilds", "0 bis 255"),
        "saturation": ("Farbsättigung des Vorschaubilds", "0 bis 255"),
        "contrast": ("Kontrast des Vorschaubilds", "Punkte"),
        "colorfulness": ("Farbigkeit des Vorschaubilds", "Punkte"),
        "busyness": ("Unruhe im Vorschaubild", "Punkte"),
        "warmRatio": ("warme Farben im Vorschaubild", "",
                      ("warme Bildpunkte", "Bildpunkte", 1000)),
        "textCoverage": ("Textfläche im Vorschaubild", "",
                         ("Bildpunkte mit Text", "Bildpunkte", 1000)),
        "textWords": ("Wörter im Vorschaubild", "Wörter"),
        "faces": ("erkannte Gesichter im Vorschaubild", "Gesichter"),
        "biggestFaceFrac": ("Fläche des größten Gesichts", "",
                            ("Bildpunkte im Gesicht", "Bildpunkte", 1000)),
        "width": ("Breite des Vorschaubilds", "Bildpunkte"),
        "height": ("Höhe des Vorschaubilds", "Bildpunkte"),
    })


_build()

# The ranked-string keys worth a "top 10" chart, with their German name. A blob
# holds far more string lists than are worth drawing (every `topBigrams`,
# `hapaxSample`, `longestWords`); these are the ones whose row labels a reader can
# actually read, and the rest are recorded in the census as skipped.
STRING_LABELS = {
    "analysis_video.topUnigrams": ("häufigste gesprochene Wörter", "Nennungen"),
    "analysis_video.topBigrams": ("häufigste Wortpaare", "Nennungen"),
    "analysis_video.topTrigrams": ("häufigste Dreiwortfolgen", "Nennungen"),
    "analysis_video.topQuadgrams": ("häufigste Vierwortfolgen", "Nennungen"),
    "analysis_video.topFillers": ("häufigste Füllwörter", "Nennungen"),
    "analysis_video.topCapitalized": ("häufigste großgeschriebene Wörter",
                                      "Nennungen"),
    "analysis_video.catchphrases": ("häufigste Standardsprüche", "Nennungen"),
    "analysis_video.loanwordsSample": ("häufigste englische Lehnwörter",
                                       "Nennungen"),
    "analysis_video.longestWords": ("längste Wörter", "Buchstaben"),
    "analysis_video.coOccurrencePairs": ("Wörter, die zusammen vorkommen",
                                         "Nennungen"),
    "analysis_channel.brandTokens": ("Kennwörter der Kanäle", "Nennungen"),
    "analysis_channel.brandPhrases": ("Kennsätze der Kanäle", "Nennungen"),
    "analysis_channel.fillerProfile": ("Füllwörter der Kanäle", "Nennungen"),
    "analysis_channel.topCapitalizedEntities": ("häufigste Eigennamen",
                                                "Nennungen"),
    "analysis_channel.topChannelCoOccurrence": ("Wörter, die zusammen vorkommen",
                                                "Nennungen"),
    "analysis_comments_video.topUnigrams": ("häufigste Wörter in Kommentaren",
                                            "Nennungen"),
    "analysis_comments_video.topBigrams": ("häufigste Wortpaare in Kommentaren",
                                           "Nennungen"),
    "analysis_comments_video.topEmojis": ("häufigste Emojis", "Nennungen"),
    "analysis_comments_video.topEntities": ("häufigste Eigennamen in Kommentaren",
                                            "Nennungen"),
    "analysis_comments_video.topMentions": ("häufigste erwähnte Kanäle",
                                            "Nennungen"),
    "analysis_comments_channel.topEmojis": ("häufigste Emojis im Kanal",
                                            "Nennungen"),
    "analysis_comments_channel.topEntities": ("häufigste Eigennamen im Kanal",
                                              "Nennungen"),
    "analysis_comments_channel.topBrandPhrases": ("häufigste Markensätze",
                                                  "Nennungen"),
    "analysis_comments_channel.topMentions": ("häufigste erwähnte Kanäle",
                                              "Nennungen"),
    "analysis_llm_video.topics": ("häufigste erkannte Themen", "Videos"),
    "analysis_llm_video.tags": ("häufigste Schlagwörter", "Videos"),
    "analysis_llm_video.products": ("häufigste genannte Produkte", "Videos"),
    "analysis_llm_video.brandSignals": ("häufigste erkannte Marken", "Videos"),
    "analysis_llm_video.creatorStyle.politicalTopics": (
        "häufigste politische Themen", "Videos"),
    "analysis_llm_video.description.sponsors": ("häufigste Werbepartner",
                                                "Videos"),
    "analysis_llm_sponsor.creator.promotedProducts": ("häufigste beworbene Produkte",
                                                      "Marken"),
    "analysis_llm_sponsor.community.competitorsMentioned": (
        "häufigste genannte Wettbewerber", "Marken"),
    "thumbnail_features.dominant": ("häufigste Hauptfarben der Vorschaubilder",
                                    "Vorschaubilder"),
}

# The numeric-list keys drawn as a mean shape over the normalised runtime.
PROFILE_LABELS = {
    "analysis_video.tokensPerMinute": ("Sprechtempo im Verlauf des Videos",
                                       "Wörter pro Minute"),
    "analysis_video.sentimentPerMinute": ("Stimmung im Verlauf des Videos",
                                          "Punkte je 1.000 Wörter"),
}


def label_for(table: str, path: str):
    """(label, unit, rate) for a path, or None when no German name was written."""
    return LABELS.get(f"{table}.{path}")


# =========================================== German for the pipeline's own words
# Several categorical columns hold English enum values written by the collector or
# by the language model ("mid-roll", "news-roundup", "very-informal-du"). The set
# is drawn for German readers, so those are translated at fetch time, before the
# census counts them -- what the census says is distinct is what a reader sees.
#
# Where the model drifted between languages for the same meaning ("clear" and
# "klar", "none" and "keine"), both map to the same German word and the two
# categories MERGE. That is a correction of a pipeline inconsistency, not a
# smoothing of data, and COVERAGE.md names every pair that merged. Values with no
# entry here are drawn unchanged rather than guessed at.

_SENTI = {"positive": "positiv", "very positive": "sehr positiv",
          "negative": "negativ", "very negative": "sehr negativ",
          "neutral": "neutral", "mixed": "gemischt"}

VALUES_DE: dict[str, dict] = {
    "analysis_channel.registerLabel": {
        "very-informal-du": "durchweg du", "informal-du": "meist du",
        "mixed": "gemischt", "formal-sie": "durchweg Sie"},
    "analysis_llm_video.comments.overallSentiment": dict(_SENTI),
    "analysis_llm_video.creatorStyle.politicalLean": {
        "none": "keine", "keine": "keine", "left-leaning": "links",
        "right-leaning": "rechts", "libertarian": "libertär",
        "centrist": "Mitte", "mixed": "gemischt", "green": "grün"},
    "analysis_llm_video.videoStats.contentType": {
        "review": "Test", "tutorial": "Anleitung",
        "news-roundup": "Nachrichtenüberblick", "vlog": "Vlog",
        "opinion": "Meinung", "interview": "Interview",
        "unboxing": "Auspacken", "other": "anderes",
        "comparison": "Vergleich", "livestream": "Livestream"},
    "analysis_llm_sponsor.community.overallReception": dict(_SENTI),
    "analysis_llm_sponsor.community.priceSentiment": {
        "not-discussed": "nicht besprochen", "fair": "angemessen",
        "mixed": "gemischt", "too-expensive": "zu teuer", "teuer": "zu teuer",
        "overpriced": "überteuert", "cheap": "günstig", "": "ohne Angabe"},
    "analysis_llm_sponsor.creator.disclosureQuality": {
        "clear": "klar", "klar": "klar", "none": "keine", "keine": "keine",
        "vague": "unklar", "partial": "teilweise"},
    "analysis_llm_sponsor.creator.stance": {
        "neutral": "neutral", "favorable": "positiv", "critical": "kritisch",
        "mixed": "gemischt"},
    "analysis_llm_sponsor.creator.typicalPlacement": {
        "mid-roll": "in der Mitte", "pre-roll": "am Anfang",
        "post-roll": "am Ende", "integrated": "eingebaut",
        "unknown": "unbekannt", "mixed": "gemischt"},
    "video_ad_segments.category": {
        "sponsor": "Werbepartner", "interaction": "Interaktionsaufruf",
        "selfpromo": "Eigenwerbung", "intro": "Vorspann", "outro": "Abspann"},
    "video_ad_segments.source": {
        "transcript": "aus dem Untertiteltext", "sponsorblock": "aus SponsorBlock"},
    "analysis_network.family": {
        "brands": "Marken", "thumbnails": "Vorschaubilder",
        "transcript_terms": "Wörter aus Untertiteln", "keywords": "Schlagwörter",
        "channels": "Kanäle", "commenters": "Kommentierende"},
    "kiosk_scores.game": {
        "boerse": "Börse", "aufrufe": "Aufrufe", "varianten": "Varianten",
        "verbindungen": "Verbindungen", "sponsoren": "Sponsoren",
        "kanal": "Kanal", "preise": "Preise", "friedhof": "Friedhof"},
}
VALUES_DE["kiosk_seen.game"] = VALUES_DE["kiosk_scores.game"]


def de_values(table: str, path: str, s):
    """Translate a categorical column's values into German, where a map exists."""
    m = VALUES_DE.get(f"{table}.{path}")
    if not m:
        return s
    return s.map(lambda v: m.get(v, v) if isinstance(v, str) else v)


def merged_by_translation() -> dict[str, list]:
    """Which English/German duplicates collapse into one category, for COVERAGE.md."""
    out = {}
    for key, m in VALUES_DE.items():
        seen = {}
        for src, de in m.items():
            seen.setdefault(de, []).append(src)
        merged = {de: srcs for de, srcs in seen.items() if len(srcs) > 1}
        if merged:
            out[key] = merged
    return out


# ------------------------------------------------------- emoji, in German words
# The two `topEmojis` metrics would label their rows with the emoji themselves,
# and the set's font (DejaVu Sans, per dk.SIMPLE_STYLE) has no glyph for any of
# them -- every row came out as an empty box. Switching the whole set to an
# emoji font is not an option: the aesthetic rules ban emoji on these figures,
# and a colour emoji font would not render in the Agg backend anyway.
#
# So the rows are named in German instead. That is a relabelling, not a change to
# the data: the counts are the counts of those characters. The skin-tone variants
# are listed separately rather than folded into the plain sign, because the
# pipeline counted them separately and merging them would change a number.
#
# Anything outside this map keeps the raw character, and `emoji_unmapped()` lists
# what that would be so a new emoji in the data shows up as a task rather than as
# a box on a chart.
EMOJI_DE = {
    "\U0001f44d": "Daumen hoch",
    "\U0001f44d\U0001f3fb": "Daumen hoch (hell)",
    "\U0001f44d\U0001f3fc": "Daumen hoch (mittelhell)",
    "\U0001f602": "Lachtränen",
    "\U0001f605": "Lachen mit kaltem Schweiß",
    "\U0001f60a": "Lächeln mit lachenden Augen",
    "\U0001f609": "Zwinkern",
    "\U0001f499": "blaues Herz",
    "\U0001f642": "leichtes Lächeln",
    "\U0001f44b": "winkende Hand",
    "\U0001f923": "Wälzen vor Lachen",
    "\U0001f601": "Grinsen mit lachenden Augen",
    "\u2764": "rotes Herz",
    "\U0001f389": "Partytröte",
    "\U0001f914": "nachdenkliches Gesicht",
    "\U0001f600": "Grinsen",
    "\U0001fae6": "Herz aus Händen",
    "\U0001f604": "Lachen mit offenem Mund",
    "\U0001f64c": "jubelnde Hände",
    "\U0001f44c": "Okay-Zeichen",
    "\U0001f525": "Feuer",
}


def de_emoji(s):
    """Name each emoji in German. Unmapped characters are passed through."""
    return s.map(lambda v: EMOJI_DE.get(v, v) if isinstance(v, str) else v)


def emoji_unmapped(values) -> list:
    """Emoji in the data that have no German name yet -- these would draw as boxes."""
    return sorted({v for v in values
                   if isinstance(v, str) and v not in EMOJI_DE
                   and any(ord(c) > 0x2000 for c in v)})
