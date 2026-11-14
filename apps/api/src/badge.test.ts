// Run from the repo root: npx tsx --test apps/api/src/badge.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { badgeId, badgeLink } from "./badge.js";

test("a badge link and its bare id are the same player", () => {
  assert.equal(badgeId("rath.li/d/0001"), "0001");
  assert.equal(badgeId("0001"), "0001");
  assert.equal(badgeId(badgeLink("0042")), "0042");
});

test("scheme, host case and a trailing slash don't matter", () => {
  assert.equal(badgeId("https://rath.li/d/0001"), "0001");
  assert.equal(badgeId("http://RATH.LI/d/0001/"), "0001");
});

test("leading zeros and letters in the id are kept", () => {
  assert.equal(badgeId("rath.li/d/00001"), "00001");
  assert.equal(badgeId("rath.li/d/DK-0001"), "DK-0001");
});

test("anything else stays as scanned", () => {
  for (const code of ["DK-0001", "rath.li/0001", "rath.li/d/", "rath.li/d/1/2", "rath.li/d/1?x=2", "evil.rath.li/d/1", "xrath.li/d/1"]) {
    assert.equal(badgeId(code), code);
  }
});
