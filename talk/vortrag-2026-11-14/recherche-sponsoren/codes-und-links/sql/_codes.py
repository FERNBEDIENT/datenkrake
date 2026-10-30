"""Discount-code extraction from description text, shared by 10_codes.py and others.

A code is the token right after a code keyword (Code, Rabattcode, Gutscheincode, Coupon code,
Promo code, Discount code, Aktionscode ...) or right before "als (Rabatt)code". URLs are cut
out of the line first, so ?code=... parameters and "Code: https://gist..." do not count.
A token counts only if it contains a digit, or is written in capitals (4+ characters), or
contains the channel's own name (ALIASES). That drops "Code-Schnipsel", "Code findest du" etc.
"""
import re

ALIASES = {  # lowercase, alphanumerics only; parts of the channel or host name used in codes
    "achnina": ["achnina", "ach"], "alex_kly": ["alkly", "alexkly"],
    "alles_automatisch": ["allesautomatisch", "aat", "allau"],
    "ctech_media": ["ctech"], "flotomation": ["flotomation"],
    "jan_poertner": ["janpoertner", "janpörtner", "janp"],
    "marc_testet": ["marctestet", "marcniemann", "marc", "testet", "marctetet"],
    "meine_smarte_welt": ["meinedigitalewelt", "meinesmartewelt"],
    "simon42": ["simon"], "smart_dome": ["smartdome"], "smart_home_more": ["smarthomemore", "smarthome_more"],
    "smart_home_nerd": ["martinssh", "smarthomenerd"], "smart_live": ["smartlive"],
    "smarterkram": ["smarterkram"], "smarthome_yourself": ["smarthomeyourself", "danielsch"],
    "smarthomeassistent": ["smarthomeassistent", "smartassist", "florian", "sha"],
    "smarthomefox": ["fox", "shf"], "smartrev": ["smartrev"], "smartzeug": ["smartzeug"],
    "spiel_und_zeug": ["spielundzeug", "spiel", "zeug", "suz", "andreas"],
    "stecker_checker": ["stecker", "steckerchecker"], "steuer_dein_leben": ["steuerdeinleben"],
    "t_flow": ["tflow", "tsh"], "tech_sweety": ["techsweety"], "technik_inside": ["technikinside", "technik", "inside"],
    "techpool": ["techpool"], "tristan": ["tristan", "tris", "trik"], "verdrahtet": ["verdrahtet", "verdra", "stefan"],
}

URL = re.compile(r'https?://\S+|\b[\w.-]+\.(?:de|com|to|ly|net|io|org|eu|at|ch|shop|cool|me)/\S*', re.I)
KW = r'(?:rabatt|gutschein|coupon|discount|promo(?:tion)?|voucher|aktions)?[- ]?codes?'
PAT1 = re.compile(r'(?i)(?<![\w-])' + KW + r'\b(?:\s*(?:lautet|ist|:|=|für\s+\d+\s*%?\s*(?:rabatt)?\s*:?|\(?\d+\s*%\s*\)?:?))?'
                  r'[^A-Za-z0-9\n]{0,10}([A-Za-z0-9][A-Za-z0-9_\-]{2,24})')
PAT2 = re.compile(r'(?i)([A-Za-z0-9][A-Za-z0-9_\-]{2,24})["“”„\'»«]?\s+als\s+(?:rabatt-?|gutschein-?)?code')
CAPS_NOT_CODES = {"HTTPS", "YAML", "JSON", "ESPHOME", "SNIPPETS", "GITHUB", "HACS", "MQTT", "NFC", "WLAN",
                  "AMAZON", "RABATT", "EXTRA", "CODE", "OFF", "NUR", "FÜR", "BEI", "AUF"}
PCT = re.compile(r'(\d{1,2}(?:[.,]\d)?)\s?(?:%|prozent|percent)', re.I)


def norm(s):
    return re.sub(r'[^a-z0-9äöü]', '', s.lower())


def own_alias(key, token):
    t = norm(token)
    return any(a in t for a in ALIASES.get(key, []))


def is_code(key, tok):
    if norm(tok) in {"", "0"}:
        return False
    if tok.upper() in CAPS_NOT_CODES:
        return False
    if re.search(r'\d', tok):
        return not re.fullmatch(r'\d{1,2}', tok)  # "Code 10" alone is not a code
    if tok.isupper() and len(tok) >= 4:
        return True
    return own_alias(key, tok)


def codes_in(key, text):
    """Yield (code_as_written, line) for every code found in text."""
    for ln in text.splitlines():
        clean = URL.sub(" ", ln)
        seen = set()
        for m in list(PAT1.finditer(clean)) + list(PAT2.finditer(clean)):
            tok = m.group(1).strip("-_")
            if tok.upper() in seen or not is_code(key, tok):
                continue
            seen.add(tok.upper())
            yield tok, ln.strip()


def kind(key, tok):
    """name = contains the channel's own name; random = looks generated (no name, 6+ chars,
    capitals and digits only, no vowel run of a word); other = everything else (BONUS10, SAVE5 ...)."""
    if own_alias(key, tok):
        return "name"
    t = tok.upper()
    if re.fullmatch(r'[A-Z0-9]{6,14}', t) and tok == t:
        letters = re.sub(r'[^A-Z]', '', t)
        # a word-like code (SMARTHOME40, EUFYCLEAN) has few letter-digit switches and readable letters
        switches = len(re.findall(r'(?<=[A-Z])(?=\d)|(?<=\d)(?=[A-Z])', t))
        if switches >= 2 or not re.search(r'[AEIOU]{1}[A-Z]{0,2}[AEIOU]|SMART|HOME|SWITCH|EUFY|SAVE|SALE|PRO|OFF', letters):
            return "random"
    return "other"
