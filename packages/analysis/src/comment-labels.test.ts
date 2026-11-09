import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCommentLabelChunks, parseCommentLabels, type CommentLabelInput } from "./comment-labels.js";

const video = { channelTitle: "Kanal", title: "Video", summary: "Es geht um Zigbee." };

function c(id: string, opts: Partial<CommentLabelInput> = {}): CommentLabelInput {
  return { id, parentId: null, replyLevel: 0, authorIsCreator: false, isHearted: false, likeCount: 0, text: `Text ${id}`, ...opts };
}
const reply = (id: string, parentId: string, opts: Partial<CommentLabelInput> = {}) =>
  c(id, { parentId, replyLevel: 1, ...opts });

test("every viewer comment is numbered exactly once, creator comments never", () => {
  const comments = [
    c("a", { likeCount: 5 }),
    reply("a1", "a", { authorIsCreator: true }),
    reply("a2", "a"),
    c("b"),
    c("empty", { text: "   " }),
    c("own", { authorIsCreator: true }),
    reply("own1", "own"),
  ];
  for (const max of [1, 2, 3, 100]) {
    const chunks = buildCommentLabelChunks(video, comments, { maxComments: max });
    const ids = chunks.flatMap((ch) => ch.ids).sort();
    assert.deepEqual(ids, ["a", "a2", "b", "own1"], `maxComments=${max}`);
    for (const ch of chunks) assert.ok(ch.ids.length <= max);
  }
});

test("a thread that fits stays in one chunk with the creator reply as context", () => {
  const comments = [c("x", { likeCount: 1 }), c("q", { likeCount: 9 }), reply("q1", "q", { authorIsCreator: true }), reply("q2", "q")];
  const chunks = buildCommentLabelChunks(video, comments, { maxComments: 2 });
  const withQ = chunks.find((ch) => ch.ids.includes("q"))!;
  assert.deepEqual(withQ.ids, ["q", "q2"]);
  assert.match(withQ.prompt, /\n {2}↳ C \[0👍\] Text q1\n/);
});

test("a thread longer than a chunk repeats its first comment as context in the next one", () => {
  const comments = [c("t"), reply("r1", "t"), reply("r2", "t"), reply("r3", "t")];
  const chunks = buildCommentLabelChunks(video, comments, { maxComments: 2 });
  assert.deepEqual(chunks.map((ch) => ch.ids), [["t", "r1"], ["r2", "r3"]]);
  assert.match(chunks[1]!.prompt, /# KOMMENTARE\nK \[0👍\] Text t\n {2}↳ #1 /);
});

test("with `only`, just the new comments are numbered and the rest of their thread is context", () => {
  const comments = [c("old", { likeCount: 9 }), reply("new1", "old"), reply("old2", "old"), c("done")];
  const chunks = buildCommentLabelChunks(video, comments, { only: new Set(["new1"]) });
  assert.deepEqual(chunks.map((ch) => ch.ids), [["new1"]]);
  assert.match(chunks[0]!.prompt, /# KOMMENTARE\nK \[9👍\] Text old\n {2}↳ #1 \[0👍\] Text new1\n {2}↳ K \[0👍\] Text old2$/);
  assert.equal(buildCommentLabelChunks(video, comments, { only: new Set() }).length, 0);
});

test("cutting a long comment inside an emoji leaves no half surrogate pair", () => {
  const text = "x".repeat(1199) + "😀 und mehr";
  const [chunk] = buildCommentLabelChunks(video, [c("long", { text })]);
  const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
  assert.ok(!lone.test(chunk!.prompt));
});

test("parsing maps numbers back to ids, drops unknown and repeated numbers, reports skipped comments", () => {
  const [chunk] = buildCommentLabelChunks(video, [c("a", { likeCount: 3 }), c("b", { likeCount: 2 }), c("d", { likeCount: 1 })]);
  const { labels, missing } = parseCommentLabels(chunk!, {
    labels: [
      { n: 1, k: ["question", "nonsense"], s: 5, t: 0 },
      { n: 1, k: ["praise"], s: 2, t: 0 },
      { n: 2, k: ["praise"], s: 1, t: 0, a: "open", ts: [225, -3] },
      { n: 9, k: ["spam"], s: 0, t: 0 },
    ],
  });
  assert.deepEqual([...labels.keys()], ["a", "b"]);
  assert.deepEqual(labels.get("a")!.kinds, ["question"]);
  assert.equal(labels.get("a")!.sentiment, 2);
  assert.equal(labels.get("a")!.answered, "open");
  assert.equal(labels.get("b")!.answered, null);
  assert.deepEqual(labels.get("b")!.times, [225]);
  assert.deepEqual(missing, ["d"]);
});
