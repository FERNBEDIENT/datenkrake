// Broad "important word" extractor for the keyword map. Unlike the transcript-term
// tokenizer (capitalized German nouns only), this keeps the full vocabulary the user
// cares about: proper nouns (Microsoft, Nadella), acronyms (CEO, NPU), product names
// with symbols (Copilot+, C++, C#), alphanumeric model names (RTX4090, ESP32),
// version numbers (Windows "11") and longer lowercase content words (installiert).
// Stop-/filler words and short noise are dropped.

import { STOPWORDS, FILLERS } from "./stopwords.js";

// Capitalized sentence-openers and channel-talk that look like content words but
// aren't, plus URL/markup fragments that show up in comments. Lowercase keys.
export const KEYWORD_STOP = new Set<string>([
  // capitalized function words / fillers (German nouns are capitalized, so the broad
  // tokenizer would otherwise keep these when they open a sentence)
  "dann", "hier", "also", "wenn", "aber", "auch", "noch", "schon", "jetzt", "heute", "diese", "dieser",
  "dieses", "diesem", "diesen", "mein", "dein", "sein", "ganze", "ganz", "fall", "punkt",
  "kanal", "kanäle", "beispiel", "moment", "stelle", "grund", "weise", "teil",
  "thema", "frage", "fragen", "sachen", "dinge", "leute", "jungs", "vielen", "dank", "danke",
  "servus", "hallo", "tschüss", "okay", "nein", "naja", "natürlich", "einfach", "eigentlich",
  "wirklich", "vielleicht", "warum", "weil", "dass", "oder", "aber", "klar", "super", "guten",
  "morgen", "abend", "willkommen", "übrigens", "genau", "richtig", "quasi", "sobald", "damit",
  "deshalb", "deswegen", "trotzdem", "allerdings", "sodass", "wobei", "nachdem", "während",
  "bevor", "obwohl", "sowie", "sowas", "etwas", "jemand", "niemand", "wieder", "immer", "gerade",
  "sogar", "bereits", "außerdem", "jedoch", "zudem", "ebenfalls", "weiterhin", "dennoch", "hingegen",
  "nämlich", "somit", "daher", "folglich", "schließlich", "letztlich", "übrigens", "generell",
  "ziemlich", "wenig", "viele", "mehr", "weniger", "gibt", "gibts", "geht", "kommt", "macht",
  "schön", "toll", "geil", "leider", "bitte", "gern", "gerne", "sehr", "mega", "voll",
  "abonniert", "abonnieren", "kommentar", "kommentare", "kommentiert", "like", "likes", "liken",
  // common generic verbs (and their frequent inflections) — high-frequency glue words
  // that would otherwise dominate the map and bridge every topic together
  "gemacht", "gesehen", "gesagt", "gefunden", "gedacht", "gehabt", "geben", "gegeben", "sehen",
  "sieht", "schauen", "schaut", "schau", "gucken", "guckt", "guck", "finde", "findet", "finden",
  "glaube", "glaubt", "glauben", "denke", "denkt", "denken", "meine", "meint", "meinen", "weiss",
  "wissen", "brauche", "braucht", "brauchen", "nutze", "nutzt", "nutzen", "benutzen", "benutzt",
  "verwende", "verwendet", "verwenden", "funktioniert", "funktionieren", "läuft", "laufen", "passt",
  "passen", "bleibt", "bleiben", "steht", "stehen", "liegt", "liegen", "sagen", "sagt", "zeigen",
  "zeigt", "kaufen", "gekauft", "kauft", "bekommen", "bekommt", "kriegen", "kriegt", "wollte",
  "wollten", "haben", "hatte", "hatten", "konnte", "können", "müssen", "musste", "sollte",
  "machst", "gehen", "kommen", "gemeint", "gehört", "gehören", "braucht's", "gibts",
  // common generic adjectives / adverbs / quantifiers
  "schnell", "schneller", "langsam", "besser", "beste", "besten", "schlecht", "schlechter",
  "gute", "guter", "gutes", "cool", "krass", "schöne", "schönen", "schöner",
  "groß", "große", "großen", "großer", "größer", "klein", "kleine", "kleiner", "kleinen",
  "lange", "langen", "kurz", "kurze", "neue", "neuen", "neuer", "neues", "alte", "alten", "alter",
  "vieles", "meisten", "meiste", "wenige", "wenigen", "ganzen", "gesamte", "gesamten", "richtige",
  "falsch", "falsche", "wichtig", "wichtige", "wichtigste", "möglich", "mögliche", "nötig",
  "sicher", "sicherlich", "bestimmt", "wahrscheinlich", "anscheinend", "überhaupt", "sowieso",
  "deswegen", "darum", "endlich", "jemals", "niemals", "selten", "öfter", "manchmal", "ständig",
  "momentan", "derzeit", "damals", "früher", "später", "danach", "davor", "vorher", "nachher",
  "zuerst", "zuletzt", "insgesamt", "ungefähr", "circa", "etwa", "fast", "knapp", "mindestens",
  "höchstens", "maximal", "minimal", "komplett", "völlig", "total", "absolut", "besonders",
  "speziell", "normalerweise", "grundsätzlich", "prinzipiell", "hoffentlich", "definitiv",
  "wieso", "wozu", "weswegen", "solche", "solcher", "solches", "beides", "diverse", "verschiedene",
  "verschiedenen", "einige", "einigen", "manchen", "mehrere", "irgendein", "irgendwelche",
  // generic nouns / chat
  "themen", "sache", "ding", "dingen", "gründe", "antwort", "antworten", "problem", "probleme",
  "freue", "freut", "freuen", "grüße", "gruß", "liebe", "lieben", "meinung", "ansicht", "freunde",
  "community", "content", "creator", "leuten", "person", "personen", "stück", "paar", "menge",
  // 2nd-person/aux verb forms + connectives that survived (seen in the real corpus)
  "hast", "hattest", "kannst", "könnt", "könntest", "willst", "musst", "sollst", "darfst", "wirst",
  "weiter", "weitere", "weiteren", "weiterer", "weiteres", "dazu", "daran", "darauf", "dabei",
  "anderen", "andere", "anderem", "anderer", "anderes", "werde", "werd", "geworden",
  "deinen", "deine", "deinem", "deiner", "deines", "meinen", "meinem", "meines",
  "tatsächlich", "hoffe", "hoffen", "bekomme", "bekommst", "wisst", "schreibt", "schreib",
  "lasst", "lasst", "guckt", "schaut", "macht's", "gehts", "kommt's",
  // generic quantity / time nouns
  "zeit", "zeiten", "jahr", "jahre", "jahren", "monat", "monate", "monaten", "woche", "wochen",
  "tag", "tage", "tagen", "stunde", "stunden", "minute", "minuten", "zwei", "drei", "vier", "fünf",
  "sechs", "sieben", "acht", "neun", "zehn", "euro", "prozent", "recht", "idee", "ideen", "spaß",
  "links", "link", "preis", "preise", "stelle", "stellen", "direkt", "oben", "unten", "mach", "machs",
  "geld", "arbeit", "arbeiten", "allen", "angezeigt", "anzeigen", "gleiche", "gleichen", "vg", "lg",
  "mfg", "grad", "stück", "mal's", "drauf", "rein", "raus", "los",
  // YouTube/description CTA + affiliate/boilerplate fragments
  "shop", "shoplinks", "zweitkanal", "kapitel", "kapiteln", "newsletter", "infobox", "rabatt",
  "rabattcode", "gutschein", "werbung", "anzeige", "affiliate", "instagram", "twitter", "facebook",
  "tiktok", "discord", "linkedin", "patreon", "paypal", "abo", "abos", "mitglied", "mitglieder",
  "support", "unterstützen", "unterstützung", "glocke", "benachrichtigung", "feedback", "abonniere",
  "amzn", "asin", "linkcode", "ascsubtag", "creativeasin", "utf8", "encoding", "feed", "feeds",
  "feedburner", "rss", "blog", "podcast", "kurse", "online-kurse", "homepage", "webseite", "website",
  // url / markup fragments
  "http", "https", "www", "com", "watch", "youtube", "youtu", "html", "href", "amp", "nbsp", "quot",
  "usw", "etc", "bzw", "ggf", "z.b", "u.a", "d.h", "smarthome", "smart",
]);

// One token: starts with a letter/number, body may contain letters/numbers/apostrophes/
// dots/hyphens, with an optional trailing "+", "++" or "#" so Copilot+, C++ and C# survive.
const TOKEN_RE = /[\p{L}\p{N}][\p{L}\p{N}'’.\-]*(?:\+\+?|#)?/gu;

const HAS_LETTER = /\p{L}/u;
const HAS_DIGIT = /\p{N}/u;
const STARTS_UPPER = /^\p{Lu}/u;

function isImportant(raw: string, key: string): boolean {
  const base = key.replace(/[+#]+$/u, "");
  if (!base) return false;
  // URLs / domains / affiliate fragments: a dot between word characters (e.g.
  // feeds.feedburner.com, discord.gg, www.linkedin.com). Version numbers like "2.1"
  // have no letter, so they survive.
  if (key.includes(".") && HAS_LETTER.test(key)) return false;
  if (STOPWORDS.has(key) || STOPWORDS.has(base)) return false;
  if (FILLERS.has(key) || FILLERS.has(base)) return false;
  if (KEYWORD_STOP.has(key) || KEYWORD_STOP.has(base)) return false;

  const hasLetter = HAS_LETTER.test(raw);
  const hasDigit = HAS_DIGIT.test(raw);
  const hasSym = /[+#]/u.test(raw);

  // product / language names carrying a symbol: Copilot+, C++, C#
  if (hasSym && base.length >= 1) return true;
  // acronyms: all-caps letters, 2–6 chars (CEO, NPU, USB, HDR, HDMI)
  if (hasLetter && !hasDigit && raw === raw.toUpperCase() && raw.length >= 2 && raw.length <= 6) return true;
  // alphanumeric model names: rtx4090, esp32, hm310
  if (hasLetter && hasDigit) return raw.length >= 3;
  // bare numbers: keep 2–4 digits (versions / years: 11, 2024, 4090); drop the rest
  if (!hasLetter && hasDigit) return raw.length >= 2 && raw.length <= 4;
  // capitalized word — German noun or proper noun: Windows, Praxis, Produktqualität
  if (STARTS_UPPER.test(raw) && base.length >= 4) return true;
  // lowercase content word: installiert, akku, wifi — short domain terms in comments are
  // lowercase, so keep >=4; the stoplist + document-frequency band remove the generics.
  return base.length >= 4;
}

/**
 * Distinct important tokens in a piece of text, as `lowercaseKey -> displaySurface`
 * (the surface is the first-seen capitalization). One entry per distinct token so a
 * caller can treat the text as a document and count term presence, not raw frequency.
 */
export function extractKeywords(text: string): Map<string, string> {
  const out = new Map<string, string>();
  if (!text) return out;
  const matches = text.match(TOKEN_RE);
  if (!matches) return out;
  for (const m of matches) {
    // trim leading/trailing dots, hyphens, apostrophes (keep trailing +/# from the regex)
    const raw = m.replace(/^[.\-'’]+/u, "").replace(/[.\-'’]+$/u, "");
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (out.has(key)) continue;
    if (!isImportant(raw, key)) continue;
    out.set(key, raw);
  }
  return out;
}
