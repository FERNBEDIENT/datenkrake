// Run from the repo root: node_modules/.bin/tsx --test apps/web/src/lib/kioskFormat.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { fmtDateTime } from "./fmt";
import { topShare } from "./lorenz";

const NBSP = " ";

test("fmtDateTime shows Berlin time in winter and in summer", () => {
  // 16:00 UTC is 17:00 in CET (winter) and 18:00 in CEST (summer)
  assert.equal(fmtDateTime("2022-12-14T16:00:33Z"), `14.${NBSP}Dez.${NBSP}2022, 17:00${NBSP}Uhr`);
  assert.equal(fmtDateTime("2026-07-04T16:00:00Z"), `4.${NBSP}Juli${NBSP}2026, 18:00${NBSP}Uhr`);
});

test("fmtDateTime rolls the date over at Berlin midnight, not UTC midnight", () => {
  assert.equal(fmtDateTime("2026-10-29T23:30:00Z", { time: false }), `30.${NBSP}Okt.${NBSP}2026`);
});

test("fmtDateTime gives the empty value for missing or broken input", () => {
  assert.equal(fmtDateTime(null), "–");
  assert.equal(fmtDateTime("kein Datum"), "–");
});

test("topShare reads the share of the top items off a Lorenz curve", () => {
  // 100 items worth 1, 2, …, 100: the top item holds 100 of 5050, the top half 3775 of 5050
  const pts = [{ p: 0, q: 0 }];
  let cum = 0;
  for (let i = 1; i <= 100; i++) {
    cum += i;
    pts.push({ p: i / 100, q: cum / 5050 });
  }
  assert.ok(Math.abs(topShare(pts, 0.01)! - 100 / 5050) < 1e-9);
  assert.ok(Math.abs(topShare(pts, 0.5)! - 3775 / 5050) < 1e-9);
  assert.equal(topShare([{ p: 0, q: 0 }], 0.1), null);
});
