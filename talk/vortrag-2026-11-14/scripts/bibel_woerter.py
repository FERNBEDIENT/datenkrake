"""Count the words of the Luther Bible 1912 the way the transcripts are counted.

    curl -sSLO https://ebible.org/Scriptures/deu1912_vpl.zip
    python -I talk/vortrag-2026-11-14/scripts/bibel_woerter.py deu1912_vpl.zip

The text is public domain (eBible.org, "Lutherbibel 1912", 66 books, no Apocrypha, one verse
per line: "GEN 1:1 Am Anfang schuf Gott Himmel und Erde."). The word rule is the one in
packages/analysis/src/tokenize.ts, which gives tokenCount for every transcript. On 30.10.2026
this printed 696962; scripts/sql/kapitel-sprache.sql uses that number.
"""
import re, sys, zipfile

WORD = re.compile(r"[a-zäöüß][a-zäöüß0-9'\-]*", re.I)  # tokenize.ts: WORD_RE on lowercased text
VERSE = re.compile(r"^\S+ \d+:\d+ (.*)$")

text = zipfile.ZipFile(sys.argv[1]).read("deu1912_vpl.txt").decode("utf-8")
words = sum(len(WORD.findall(m.group(1).lower())) for m in map(VERSE.match, text.splitlines()) if m)
print(words)
