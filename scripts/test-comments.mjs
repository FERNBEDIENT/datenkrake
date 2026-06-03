import { fetchTopComments } from "/app/packages/yt/src/comments.ts";
const r = await fetchTopComments(process.argv[2] || "MdU2VD4wrbo", 100);

const top = r.comments.filter((c) => c.replyLevel === 0);
const replies = r.comments.filter((c) => c.replyLevel > 0);
console.log(`fetched=${r.comments.length} (top=${top.length} replies=${replies.length}) disabled=${r.commentsDisabled}`);

for (const c of top.slice(0, 6)) {
  console.log(`[${c.likeCount.toString().padStart(5)} likes, ${c.replyCount} replies${c.isHearted ? ", ❤" : ""}] ${c.authorName}: ${c.text.slice(0, 100)}`);
}

// Show a couple of threads that actually returned replies, to confirm parentId linkage.
console.log("\n--- sample replies ---");
for (const reply of replies.slice(0, 6)) {
  const parent = top.find((c) => c.id === reply.parentId);
  console.log(`  ↳ reply to ${reply.parentId} (${parent ? parent.authorName : "?"}) | ${reply.authorName}: ${reply.text.slice(0, 80)}`);
}
