import { test } from "node:test";
import assert from "node:assert/strict";
import {
  badgeDistribution,
  scoreCommentSignals,
  emptyKindCounts,
  MAX_BADGES,
  type CommentSignalCounts,
} from "./comment-signals.js";

function counts(over: Partial<Omit<CommentSignalCounts, "kinds">> & { kinds?: Partial<CommentSignalCounts["kinds"]> } = {}): CommentSignalCounts {
  const { kinds, ...rest } = over;
  return {
    labelled: 40,
    questions: 4,
    openQuestions: 1,
    answeredByCreator: 2,
    answeredByCommunity: 1,
    positive: 10,
    negative: 2,
    rude: 0,
    hate: 0,
    ...rest,
    kinds: { ...emptyKindCounts(), question: 4, praise: 8, info: 2, ...kinds },
  };
}

// 100 ordinary videos, so ranks are well defined.
const ordinary = Array.from({ length: 100 }, () => counts());

test("a video with far more open questions than the rest gets a strong open-questions badge", () => {
  const odd = counts({ questions: 20, openQuestions: 18, kinds: { question: 20 } });
  const { badges } = scoreCommentSignals(odd, badgeDistribution([...ordinary, odd]));
  const b = badges.find((x) => x.key === "open-questions");
  assert.ok(b, JSON.stringify(badges));
  assert.equal(b.level, 2);
});

test("an ordinary video gets no badges, and a shared zero never ranks high", () => {
  const { badges, scores } = scoreCommentSignals(counts(), badgeDistribution(ordinary));
  assert.deepEqual(badges, []);
  assert.equal(scores.rough?.value, 0);
  assert.ok(scores.rough!.rank <= 0.5);
});

test("one rude comment is not enough for the rough-tone badge, two are", () => {
  const one = counts({ rude: 1 });
  const two = counts({ rude: 2 });
  const dist = badgeDistribution([...ordinary, one, two]);
  assert.ok(!scoreCommentSignals(one, dist).badges.some((b) => b.key === "rough"));
  assert.ok(scoreCommentSignals(two, dist).badges.some((b) => b.key === "rough"));
});

test("videos with too few comments get no badges", () => {
  const tiny = counts({ labelled: 5, questions: 5, openQuestions: 5, kinds: { question: 5 } });
  const r = scoreCommentSignals(tiny, badgeDistribution([...ordinary, tiny]));
  assert.deepEqual(r.badges, []);
  assert.deepEqual(r.scores, {});
});

test("at most MAX_BADGES badges, most unusual first", () => {
  const busy = counts({
    questions: 20,
    openQuestions: 15,
    answeredByCreator: 5,
    positive: 15,
    negative: 15,
    rude: 4,
    kinds: { question: 20, correction: 6, info: 12, experience: 9, problem: 8, request: 7, purchase: 6, joke: 6, spam: 4 },
  });
  const { badges } = scoreCommentSignals(busy, badgeDistribution([...ordinary, busy]));
  assert.equal(badges.length, MAX_BADGES);
  for (let i = 1; i < badges.length; i++) assert.ok(badges[i - 1]!.rank >= badges[i]!.rank);
});
