// Lightweight German sentiment lexicon. NOT a full SentiWS port — just enough common
// positive/negative words to detect the overall tilt of a transcript. Score is a count
// (positive matches minus negative matches), normalized per 1k tokens.

const POSITIVE = new Set<string>([
  "gut","gute","guten","besser","beste","großartig","großartige","toll","tolle","super",
  "perfekt","perfekte","cool","geil","mega","top","klasse","einfach","schön","schöne",
  "spannend","spannende","praktisch","empfehlen","empfehle","empfehlung","liebe","lieber",
  "freude","freut","glücklich","zufrieden","mag","mögen","gefällt","gefallen","interessant",
  "begeistert","begeisterung","stark","starke","hilfreich","nützlich","beeindruckend","wow",
  "danke","dankeschön","prima","wunderbar","exzellent","ausgezeichnet","positiv","erfolg",
  "erfolgreich","gewonnen","gewinn","leicht","schnell","schneller","stabil","robust","zuverlässig",
  "smart","clever","modern","sauber","sauberer","leise","komfortabel","günstig","preiswert",
  "lecker","beliebt","fan","empfehlenswert","spaß","unterhaltsam","witzig","lustig","humor",
]);

const NEGATIVE = new Set<string>([
  "schlecht","schlechte","schlechten","schlimmer","schlimm","mies","grausam","schrecklich",
  "furchtbar","blöd","dumm","problem","probleme","fehler","fehlern","kaputt","defekt",
  "nervt","nervig","ärger","ärgerlich","enttäuscht","enttäuschend","enttäuschung",
  "wütend","sauer","frustriert","frustrierend","hass","hasse","blöd","verbessern","verbesserung",
  "bug","bugs","crash","crasht","abgestürzt","fehlgeschlagen","funktioniert nicht","funktioniert leider nicht",
  "teuer","überteuert","langsam","laut","unzuverlässig","instabil","unbequem","kompliziert",
  "schmerz","schmerzhaft","gefährlich","problematisch","schwierig","umständlich","ärgert",
  "leider","unfair","absurd","lächerlich","schwach","schwäche","mangel","mangelhaft",
  "albtraum","katastrophe","katastrophal","horror","grausig","verschwendung",
]);

export type SentimentResult = {
  positive: number;
  negative: number;
  score: number;
  normalizedScore: number;
};

export function sentiment(tokens: string[]): SentimentResult {
  let pos = 0;
  let neg = 0;
  for (const t of tokens) {
    if (POSITIVE.has(t)) pos++;
    else if (NEGATIVE.has(t)) neg++;
  }
  const score = pos - neg;
  const normalizedScore = tokens.length === 0 ? 0 : (score / tokens.length) * 1000;
  return { positive: pos, negative: neg, score, normalizedScore };
}
