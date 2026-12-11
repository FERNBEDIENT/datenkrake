// Run from the repo root: node_modules/.bin/tsx --test packages/analysis/src/llm.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { LLM_VIDEO_SCHEMA, LLM_VIDEO_SCHEMA_PARTS, buildLlmVideoPrompt } from "./llm.js";
import { buildLlmSponsorPrompt } from "./llm-sponsor.js";

test("the schema parts cover every field of the video schema exactly once", () => {
  const fromParts = LLM_VIDEO_SCHEMA_PARTS.flatMap((p) => p.required).sort();
  assert.deepEqual(fromParts, [...LLM_VIDEO_SCHEMA.required].sort());
  for (const part of LLM_VIDEO_SCHEMA_PARTS) {
    assert.deepEqual(Object.keys(part.properties).sort(), [...part.required].sort());
  }
});

test("products, tags and brandSignals land in the same part", () => {
  const partOf = (key: string) => LLM_VIDEO_SCHEMA_PARTS.findIndex((p) => p.required.includes(key as never));
  assert.equal(partOf("tags"), partOf("products"));
  assert.equal(partOf("brandSignals"), partOf("products"));
});

test("the prompts carry the comments without their authors' names", () => {
  const video = buildLlmVideoPrompt({
    title: "T", description: "", transcript: "", transcriptNote: "none",
    comments: [
      { authorName: "@blaumeise99", text: "Super Video", likeCount: 3, replyCount: 0, replyLevel: 0, authorIsCreator: false, isHearted: true },
      { authorName: "@simon42", text: "Danke", likeCount: 1, replyCount: 0, replyLevel: 1, authorIsCreator: true, isHearted: false },
    ],
  });
  assert.match(video, /Super Video/);
  assert.match(video, /\[CREATOR\]: Danke/);
  assert.doesNotMatch(video, /blaumeise99|simon42/);
  const sponsor = buildLlmSponsorPrompt({
    brand: "Anker", videos: [],
    comments: [{ author: "@blaumeise99", text: "Anker ist gut", likes: 2, channelTitle: "simon42", videoId: "v" }],
  });
  assert.match(sponsor, /Anker ist gut/);
  assert.doesNotMatch(sponsor, /blaumeise99/);
});
