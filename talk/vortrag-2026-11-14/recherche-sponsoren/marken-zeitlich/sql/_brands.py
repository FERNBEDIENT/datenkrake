"""Brand normalisation and sponsor detection shared by the .py queries in this folder.

Definitions (the same for every brand):

- LLM candidate: the brand appears in analysis_llm_video as description.sponsors,
  adSegments[].sponsor (isOwnProduct false) or discounts[].brand with a non-empty code.
  Used only to choose brands and to normalise names.
- Werbezeile (deterministic, the unit we count): a line of any stored description version
  that names the brand and carries one of
    code:       a creator code (Code/Gutschein/Rabatt... followed by a token of 4+ characters
                that is all capitals or mixes letters and digits: TFLOW5, Simon42)
    werbung:    a disclosure word (Werbung, Werbehinweis, Anzeige, gesponsert, Sponsor,
                Kooperation, "Zusammenarbeit mit", "Partnerschaft mit", "präsentiert von",
                "unterstützt von/durch", "Dank ... Unterstützung")
    testgeraet: loan wording only ("zur Verfügung gestellt", Bereitstellung, Testgerät,
                Leihgabe, "zum Testen geschickt")
  The strongest kind per video and brand wins (code > werbung > testgeraet). Lines that are
  affiliate disclaimers (Affiliate, Partnerlink, Provision, Amazon-Partner, "mit *") do not
  count unless they carry a code. A plain affiliate link list is NOT a Werbezeile.
- Sprechwerbung (deterministic, transcript): the brand is said within 20 s of
  "Sponsor", "gesponsert", "Werbung", "Kooperation", "in Zusammenarbeit mit",
  "wird unterstützt/präsentiert von", "für die Unterstützung", "Rabattcode", "Gutscheincode",
  "mit dem Code" or "zur Verfügung gestellt". Segment-level, so it has false positives;
  every named case is read by hand.
"""
import re

# store / affiliate programmes and non-brands: not counted as sponsors
EXCLUDE = {"amazon", "udemy", "", "aliexpress", "gearbest", "media markt", "mediamarkt", "saturn",
           "ebay", "otto", "youtube", "keine", "none", "unbekannt", "geizhals", "idealo",
           "banggood", "tradingshenzhen", "e-partner", "testsieger tv", "nextsmarthome",
           "kanalmitglieder", "patreon", "steady", "paypal", "buymeacoffee", "home assistant"}

ALIAS = {
    "der grashüpfer": "grashüpfer", "grashuepfer": "grashüpfer",
    "anker solix": "anker", "ankersolix": "anker", "anker solix (solarbank)": "anker",
    "soundcore": "anker", "nebula": "anker",
    "remind.me": "remindme", "remind me": "remindme",
    "ubiquiti": "unifi", "unifi-produkte": "unifi", "ui": "unifi",
    "testsieger tv - reviews": "testsieger tv",
    "e-partner webshop": "e-partner", "e-partner-webshop": "e-partner",
    "nabu casa": "home assistant cloud", "home assistant cloud (nabu casa)": "home assistant cloud",
    "philips": "philips hue", "hue": "philips hue",
    "ecoflow deutschland": "ecoflow", "eco flow": "ecoflow",
    "x sense": "x-sense", "xsense": "x-sense",
    "energieleser": "stromleser",
    "aqara smart home": "aqara",
    "switchbot ": "switchbot", "switch bot": "switchbot",
    "dreame technology": "dreame", "dreametech": "dreame",
    "homematicip": "homematic ip", "homematic": "homematic ip", "eq-3": "homematic ip",
    "tp-link tapo": "tapo", "tp-link": "tapo",
    "ugreen nexode": "ugreen",
    "reolink deutschland": "reolink",
    "eufy security": "eufy", "eufy (anker)": "eufy",
    "seeed": "seeed studio", "seeedstudio": "seeed studio",
    "sonoff (itead)": "sonoff", "itead": "sonoff",
    "zendure deutschland": "zendure",
    "shelly group": "shelly", "allterco": "shelly",
}


def norm(raw):
    if raw is None:
        return ""
    s = str(raw).strip().strip('"').lower()
    s = re.split(r"\s*\(|\s+[–-]\s+|:\s|,\s|\s/\s|\s+\+\s+|\s+bei\s+|\s+über\s+", s)[0].strip()
    s = re.sub(r"^(der|die|das)\s+", "", s)
    s = re.sub(r"[-\s]?(produkte|shop|store|online-?shop|webshop|gmbh|official|offiziell)$", "", s).strip()
    s = ALIAS.get(s, s)
    if s.startswith("amazon"):
        return "amazon"
    return s


# regex per counted brand, used on descriptions and transcripts (lower-case text)
BRAND_RX = {
    "aqara": r"\baqara|\bakara\b",
    "switchbot": r"switch ?bot",
    "roborock": r"robo ?rock",
    "ecoflow": r"eco ?flow",
    "reolink": r"reo ?link",
    "dreame": r"\bdreame",
    "ugreen": r"\bu ?green\b|\bugreen",
    "mova": r"\bmova\b",
    "anker": r"\banker\b|\bsolix\b|soundcore",
    "sonoff": r"\bsonoff",
    "ecovacs": r"ecovacs|\bdeebot",
    "shelly": r"\bshelly",
    "tineco": r"\btineco",
    "zendure": r"zendure",
    "mammotion": r"mammotion|\bluba\b|\byuka\b",
    "nuki": r"\bnuki\b",
    "govee": r"\bgovee",
    "meross": r"\bmeross",
    "dreo": r"\bdreo\b",
    "eufy": r"\beufy",
    "x-sense": r"x-? ?sense",
    "jackery": r"jackery",
    "smlight": r"smlight|\bslzb",
    "geekom": r"geekom",
    "flexispot": r"flexi ?spot",
    "solakon": r"solakon",
    "narwal": r"\bnarwal",
    "navimow": r"navimow",
    "anthbot": r"anthbot",
    "tedee": r"\btedee",
    "refoss": r"\brefoss",
    "internxt": r"internxt",
    "tibber": r"\btibber",
    "epidemic sound": r"epidemic ?sound",
    "sevdesk": r"sev ?desk",
    "pcbway": r"pcb ?way",
    "grashüpfer": r"grash(ü|ue)pfer",
    "unifi": r"\bunifi\b|ubiquiti",
    "eve": r"\beve (systems|home|energy|motion|door|thermo|weather|aqua|room|outdoor|cam|light ?strip|flare|play)|\beve-",
    "insta360": r"insta ?360",
    "nous": r"\bnous\b",
    "dji": r"\bdji\b",
    "tado": r"\btado",
    "bosch": r"\bbosch\b",
    "homematic ip": r"homematic",
    "philips hue": r"philips hue|\bhue bridge|\bhue\b",
    "withings": r"withings",
    "stromleser": r"stromleser|energieleser",
    "dyson": r"\bdyson",
    "shark": r"\bshark\b",
    "holy": r"\bholy\b",
    "tapo": r"\btapo\b",
    "synology": r"synology",
    "bluetti": r"bluetti",
    "elecrow": r"elecrow",
    "seeed studio": r"seeed",
    "torras": r"\btorras",
    "esr": r"\besr\b",
    "logitech": r"logitech",
    "benq": r"\benq\b|\bbenq\b",
    "gira": r"\bgira\b",
    "nordvpn": r"nord ?vpn",
    "incogni": r"incogni",
    "hellofresh": r"hello ?fresh",
    "blinkist": r"blinkist",
    "udemy": r"\budemy",
    "setapp": r"setapp",
    "homey": r"\bhomey\b",
    "ezviz": r"\bezviz",
    "yuma": r"\byuma\b",
    "hitpaw": r"hitpaw",
    "zemismart": r"zemismart",
    "ledvance": r"ledvance",
    "remindme": r"remind ?\.? ?me",
    "fundle": r"\bfundle",
    "emma": r"\bemma\b",
    "segway": r"segway",
    "ring": r"\bring (video|kamera|doorbell|alarm|t[üu]rklingel|stick up|spotlight)",
    "netatmo": r"netatmo",
    "aiper": r"\baiper",
    "dreo": r"\bdreo\b",
    "wiz": r"\bwiz\b",
    "nanoleaf": r"nanoleaf",
    "lidl": r"\blidl\b",
    "ikea": r"\bikea\b",
    "welock": r"\bwelock",
    "iometer": r"iometer",
    "avm": r"\bavm\b|fritz ?!? ?box",
    "senvolon": r"senvolon",
    "midea": r"\bmidea",
    "yale": r"\byale\b",
    "wago": r"\bwago\b",
    "ninja": r"\bninja (kitchen|foodi|creami|airfryer|luftfritteuse|speedi|double)|ninjakitchen",
    "netgear": r"netgear",
    "vorwerk": r"vorwerk|thermomix|kobold",
    "gardena": r"gardena",
    "levoit": r"levoit",
    "sigenergy": r"sigenergy|\bsigen\b",
    "allpowers": r"allpowers",
    "ecowitt": r"ecowitt",
    "lymow": r"lymow",
    "xiaomi": r"xiaomi",
    "samsung": r"samsung",
    "obsbot": r"obsbot",
    "ulanzi": r"ulanzi",
    "gl.inet": r"gl\.?inet",
    "m5stack": r"m5 ?stack",
}

DISCLOSE_RX = re.compile(
    # "Anzeige" only as a label ("Anzeige |", "(Anzeige)", "#anzeige"); in tech text it means display
    r"werbung|werbehinweis|werbe-hinweis|\(anzeige\)|anzeige\s*[|:]|#anzeige|^\W*anzeige\b"
    r"|gesponsert|\bsponsor|kooperation"
    r"|zusammenarbeit mit|partnerschaft mit|bezahlte partnerschaft|präsentiert von"
    r"|unterstützt (von|durch)|(dank|danke)\b.{0,80}unterstützung|#ad\b")
LOAN_RX = re.compile(
    r"zur verfügung gestellt|bereitgestellt|bereitstellung|testgerät|leihgabe|leihgerät"
    r"|zum test(en)? (geschickt|erhalten|bekommen|zugeschickt)|kostenlos (erhalten|bekommen|zur verfügung)"
    r"|(hat|haben) mir .{0,60}(geschickt|zugeschickt|überlassen)")
AFFIL_RX = re.compile(r"affiliate|partnerlink|partner-link|provision|amazon-partner|amazon partner"
                      r"|als amazon|mit \* gekennzeichnet|mit \*|sternchen|\(\*\)"
                      # a gear-list line with an Amazon link and "Werbung" is an affiliate link
                      r"|amzn\.|amazon\.de/|link\.amazon|a\.co/")
CODE_RX = re.compile(r"(code|gutschein\w*|rabatt\w*)[^\w\n]{0,8}([A-Za-z0-9]{4,})", re.I)


def has_code(line):
    for m in CODE_RX.finditer(line):
        tok = m.group(2)
        # creator codes: all capitals (TFLOW5, SIMONPBDD) or letters with digits (Simon42)
        if (any(c.isdigit() for c in tok) and any(c.isalpha() for c in tok)) or tok.isupper():
            return True
    return False


RANK = {"code": 3, "werbung": 2, "testgeraet": 1}


def line_hits(text, brands, with_line=False):
    """Return {brand: kind} (or {brand: (kind, line)} with with_line) for brands named in a
    Werbezeile of one description text.
    kind: 'code' (line has a creator code), 'werbung' (disclosure word), 'testgeraet'
    (loan wording only). The strongest kind over all lines wins."""
    out = {}
    for line in text.splitlines():
        # "unbezahlte Werbung" (shown without payment) is not a sponsor signal
        # nor are "#werbungwegenmarkennennung", "#werbungselbstgekauft", "unbeauftragte Werbung"
        # or a joke like "schon wieder nur Werbung"
        l = re.sub(r"#?(unbezahlte|unbeauftragte) ?werbung|#?werbung ?(wegen|aufgrund|durch|da) ?"
                   r"(markennennung|marken ?nennung|namensnennung|verlinkung)|#?werbung ?selbst ?gekauft"
                   r"|nur werbung", "", line.lower())
        code = has_code(line)
        disc = bool(DISCLOSE_RX.search(l)) and not re.search(
            r"wie die werbung|werbung (es|das) (verspricht|darstellt)", l)
        loan = bool(LOAN_RX.search(l))
        if not (disc or code or loan):
            continue
        if not code and AFFIL_RX.search(l):
            # an affiliate disclaimer that also says "Werbung": not a sponsor line
            continue
        kind = "code" if code else "werbung" if disc else "testgeraet"
        for b in brands:
            if re.search(BRAND_RX[b], l):
                if RANK[kind] > RANK.get(out.get(b, (None,))[0], 0):
                    out[b] = (kind, line.strip())
    return out if with_line else {b: k for b, (k, _) in out.items()}


SPOKEN_RX = (r"sponsor|gesponsert|werbung|kooperation|in zusammenarbeit mit"
             r"|(wird|werden) (unterstützt|präsentiert) (von|durch)|für die unterstützung"
             r"|rabattcode|gutscheincode|mit dem code|rabatt code|zur verfügung gestellt")
