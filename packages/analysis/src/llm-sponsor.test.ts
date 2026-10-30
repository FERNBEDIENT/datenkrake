import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLlmSponsorPrompt } from "./llm-sponsor.js";

test("cutting a description inside an emoji leaves no half surrogate pair", () => {
  // 399 chars, then an emoji whose two UTF-16 halves sit at index 399 and 400.
  const description = "x".repeat(399) + "😀 danach";
  const prompt = buildLlmSponsorPrompt({
    brand: "Testmarke",
    videos: [{ title: "Video", channelTitle: "Kanal", description, product: null }],
    comments: [],
  });
  // The Anthropic API rejects request bodies with lone surrogates as invalid JSON.
  const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
  assert.ok(!loneSurrogate.test(prompt), "prompt contains a lone surrogate");
  assert.ok(prompt.includes("x".repeat(399)));
});
