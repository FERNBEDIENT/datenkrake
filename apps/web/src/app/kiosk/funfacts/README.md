# Fun facts page

`/kiosk/funfacts` shows one verified fact at a time. A tap on the button picks the next one
from a shuffled deck, so nothing repeats until every fact was shown. Each fact is shown the
way it lands best: as a chart the page draws from the fact's data (`chart` in `facts.json`),
else as the finished chart image, else as the sentence alone. `?id=G013` opens one fact.

`facts.json` and `public/kiosk/funfacts/img/*.webp` (under `/kiosk/` because the kiosk nginx vhost proxies only that prefix, `/_next/` and `/thumbs/`) are build artefacts of the fun-facts mining in
`analysis/funfacts-2026-10-18/` (gitignored, see its README):

```sh
.venv-analysis/Scripts/python.exe -X utf8 analysis/funfacts-2026-10-18/scripts/build_kiosk_funfacts.py apps/web
```

The facts are the kiosk edition: every number was recomputed without the eight channels
`kiosk_channel_config` hid on 2026-10-03, and verified by an independent pass. Channels
hidden since then are filtered at request time by title (`page.tsx`), so the page follows
the current setting without a rebuild. Numbers follow `kiosk_nako.md`.
