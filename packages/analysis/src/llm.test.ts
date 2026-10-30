// Run from the repo root: node_modules/.bin/tsx --test packages/analysis/src/llm.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { LLM_VIDEO_SCHEMA, LLM_VIDEO_SCHEMA_PARTS } from "./llm.js";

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
