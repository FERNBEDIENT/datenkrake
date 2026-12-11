// Run from the repo root: node_modules/.bin/tsx --test packages/analysis/src/commenter-names.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { commenterMasker, maskLlmVideoData, nameVariants } from "./commenter-names.js";

const authors = ["@blaumeise99", "@KaffeeKalle-x9z", "@WilmaKiesel1234", "@Bäla", "@shelly", "@KnutLummerland", "@dieter77"];

test("a handle loses its @ and YouTube's random suffix in the variants", () => {
  assert.deepEqual(nameVariants("@KaffeeKalle-x9z"), ["kaffeekalle-x9z", "kaffeekalle"]);
  assert.deepEqual(nameVariants("@ab"), []);
});

test("known handles are masked with and without @", () => {
  const m = commenterMasker(authors);
  assert.equal(m("Kommentator blaumeise99 widerspricht"), "Kommentator … widerspricht");
  assert.equal(m("Kommentar von @blaumeise99: hilfreich"), "Kommentar von @…: hilfreich");
  assert.equal(m("im Kommentar von KaffeeKalle-x9z im Einsatz"), "im Kommentar von … im Einsatz");
  assert.equal(m("Ein Kommentator (KaffeeKalle) sichert"), "Ein Kommentator (…) sichert");
});

test("handles with umlauts are masked", () => {
  const m = commenterMasker(authors);
  assert.equal(m("Kommentatoren (@Bäla, @Güntherxy) bestätigen"), "Kommentatoren (@…, @…) bestätigen");
});

test("first names and split handles after a role word are masked when they belong to a commenter", () => {
  const m = commenterMasker(authors);
  assert.equal(m("Kommentator Wilma berichtet von Problemen."), "Kommentator … berichtet von Problemen.");
  assert.equal(m("Kommentator Knut Lummerland vermisst einen Test"), "Kommentator … vermisst einen Test");
  // Not a commenter of this video: stays.
  assert.equal(m("Kommentator Egon bestreitet das"), "Kommentator Egon bestreitet das");
});

test("ordinary words after a role word stay, even when a handle contains them", () => {
  const m = commenterMasker(authors);
  assert.equal(m("Nutzer die das kennen"), "Nutzer die das kennen");
  assert.equal(m("Kommentatoren Probleme mit Sonoma"), "Kommentatoren Probleme mit Sonoma");
});

test("short names are only masked after a role word or with their @", () => {
  const m = commenterMasker(["@tim"]);
  assert.equal(m("Tim Cook stellt vor, @tim fragt"), "Tim Cook stellt vor, @… fragt");
  assert.equal(m("Kommentator Tim fragt"), "Kommentator … fragt");
});

test("a handle that is also a word of the video is only masked with its @", () => {
  const m = commenterMasker(authors, "Der Shelly Plug S im Test");
  assert.equal(m("Der Shelly Plug S misst gut, sagt @shelly"), "Der Shelly Plug S misst gut, sagt @…");
  const other = commenterMasker(authors, "Ein Video über Zigbee");
  assert.equal(other("Kommentator shelly meint"), "Kommentator … meint");
});

test("unknown @handles are masked, e-mail addresses and 4K@120Hz are not", () => {
  const m = commenterMasker([]);
  assert.equal(m("Antwort an @Jürgen_W."), "Antwort an @….");
  assert.equal(m("Mail an info@firma.de, 4K@120Hz"), "Mail an info@firma.de, 4K@120Hz");
  assert.equal(m("geladen (@1:05, @1:12 laut Kommentar)"), "geladen (@1:05, @1:12 laut Kommentar)");
  assert.equal(m("Antwort @Mümmel4711, @ПримерИмя-з9д"), "Antwort @…, @…");
  assert.equal(m("schon maskiert @…"), "schon maskiert @…");
});

test("default handles and channel ids outside a link are masked", () => {
  const m = commenterMasker([]);
  assert.equal(m("MacVLAN geht (Kommentar user-ab1cd2ef3g)."), "MacVLAN geht (Kommentar …).");
  assert.equal(m("springt zurück (s-user-xy9zw8vu7t)"), "springt zurück (…)");
  assert.equal(m("user-interface und user-created Module"), "user-interface und user-created Module");
  assert.equal(m("vs. Kommentar UCbeispielBeispiel012345: LiDAR"), "vs. Kommentar …: LiDAR");
  const link = "https://www.youtube.com/channel/UCiU--5PKQOMdfMTG7dTKc7g/join";
  assert.equal(m(link), link);
});

test("a raw model dump is cut where the quoted comments start", () => {
  const m = commenterMasker([]);
  const dump = `Ein Test. {"praise": ["gut erklärt"], "standoutComments": ["@x: wörtliches Zitat"], "videoRequests": []}`;
  assert.equal(m(dump), `Ein Test. {"praise": ["gut erklärt"], …`);
});

test("the creator's description and self-promotion keep their handles", () => {
  const data = {
    summary: "Kommentator blaumeise99 lobt das Video",
    description: { links: ["Instagram @smarthomefox"] },
    selfPromo: [{ detail: "Folgt @blaumeise99" }],
    comments: { praise: ["@blaumeise99 findet es gut"] },
  };
  const out = maskLlmVideoData(data, commenterMasker(authors));
  assert.equal(out.summary, "Kommentator … lobt das Video");
  assert.deepEqual(out.description, data.description);
  assert.deepEqual(out.selfPromo, data.selfPromo);
  assert.deepEqual(out.comments.praise, ["@… findet es gut"]);
});
