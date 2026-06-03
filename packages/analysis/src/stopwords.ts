// German stopword list. Curated from common DE NLP lists plus the YouTube-talk
// corpus this project sees. Lowercase, no umlauts removed.

export const STOPWORDS = new Set<string>([
  // articles, pronouns
  "der","die","das","den","dem","des","ein","eine","einer","eines","einem","einen",
  "ich","du","er","sie","es","wir","ihr","mich","dich","ihn","uns","euch","ihnen","sich",
  "mein","dein","sein","ihr","unser","euer","meine","deine","seine","ihre","unsere",
  "diese","dieser","dieses","diesen","jene","jener","jenes","welche","welcher","welches",
  "man","jemand","niemand","etwas","nichts","jede","jeder","jedes","alle","alles","beide",
  // copula, modals, common verbs
  "ist","sind","war","waren","bin","bist","seid","wird","werden","wurde","wurden","worden",
  "hat","haben","hatte","hatten","habe","habt","habe","gehabt",
  "kann","können","konnte","konnten","könnte","könnten","muss","müssen","musste","mussten",
  "soll","sollen","sollte","sollten","will","wollen","wollte","wollten",
  "darf","dürfen","durfte","durften","mag","mögen","mochte","mochten",
  "sei","seien","wäre","wären","wird","würde","würden","möchte","möchten",
  "tun","tut","getan","macht","machen","gemacht","gibt","geben","gab","gegeben",
  "lassen","lässt","ließ","gelassen","gehen","geht","ging","gegangen",
  "kommen","kommt","kam","gekommen","sehen","sieht","sah","gesehen",
  "wissen","weiß","wusste","gewusst","heißt","heißen","hieß","geheißen",
  // conjunctions, particles, adverbs
  "und","oder","aber","denn","weil","dass","ob","wenn","als","damit","sodass","obwohl",
  "während","bevor","nachdem","sobald","seitdem","falls","sondern","auch","schon","noch",
  "nur","nicht","kein","keine","keinen","keiner","keines","keinem","mehr","weniger",
  "doch","ja","nein","schon","eben","halt","mal","also","so","dann","jetzt","heute",
  "gestern","morgen","immer","nie","oft","manchmal","selten","wieder","gleich","bald",
  "sehr","ganz","ziemlich","etwas","wenig","viel","mehrere","ein paar","etwas","manche",
  "hier","dort","da","wo","wohin","woher","wann","wie","warum","weshalb","welche",
  // prepositions
  "in","im","an","am","auf","aus","bei","beim","durch","für","gegen","mit","nach","ohne",
  "seit","um","von","vom","vor","über","unter","zwischen","hinter","neben","zur","zum","zu",
  "ab","gen","laut","trotz","wegen","während","mittels","binnen","entlang","jenseits","diesseits",
  // common talk
  "okay","ok","ja","nein","naja","also","tja","ach","oh","äh","ähm","mhm","hm",
  "halt","eben","mal","wohl","quasi","schon","eigentlich","irgendwie","irgendwann",
  "dann","damit","dafür","darin","daran","darüber","darunter","dabei","dadurch",
  "diesem","dieses","welche","welchen","welcher","welches",
  // english bits that show up in mixed-language videos
  "the","a","an","is","are","was","were","be","been","being","have","has","had","do","does","did",
  "and","or","but","if","not","of","to","in","on","at","for","with","from","by","as","like","so",
  "this","that","these","those","you","i","we","they","he","she","it","my","your","his","her","our","their",
]);

/** Common German speech disfluencies — used both as filler-detector AND as stopwords for n-grams. */
export const FILLERS = new Set<string>([
  "äh","ähm","ah","ähh","ehm","öh","öhm","hm","hmm","halt","eben","mal","wohl","ja","so","also","quasi",
  "irgendwie","irgendwo","irgendwann","sozusagen","praktisch","im prinzip","im endeffekt",
  "naja","tja","ach","achso","echt","wirklich","eigentlich",
]);

export function isFiller(token: string): boolean {
  return FILLERS.has(token);
}

export function isStopword(token: string): boolean {
  return STOPWORDS.has(token);
}
