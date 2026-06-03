"use client";

import { DataTable, type Column } from "@/components/DataTable";
import type { LongCommentWord } from "@/lib/api";

export function LongestCommentWordsTable({ rows }: { rows: LongCommentWord[] }) {
  const columns: Column<LongCommentWord>[] = [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    {
      key: "word",
      header: "Wort",
      className: "mono",
      render: (w) => <span style={{ wordBreak: "break-all" }}>{w.word}</span>,
      sortValue: (w) => w.word,
      width: 320,
    },
    { key: "len", header: "Zchn", align: "right", render: (w) => w.len, sortValue: (w) => w.len },
    { key: "count", header: "Anz", align: "right", className: "dim", render: (w) => w.count, sortValue: (w) => w.count },
    {
      key: "channel",
      header: "Kanal",
      className: "dim",
      render: (w) => w.channel_title ?? w.channel_id,
      sortValue: (w) => w.channel_title ?? w.channel_id,
      width: 180,
    },
    {
      key: "video",
      header: "Video",
      render: (w) => <a href={`/v/${w.video_id}`}>{w.video_title ?? w.video_id}</a>,
      sortValue: (w) => w.video_title ?? w.video_id,
      width: 320,
    },
    {
      key: "comment",
      header: "Kommentar",
      render: (w) => (
        <a
          href={`https://www.youtube.com/watch?v=${w.video_id}&lc=${w.comment_id}`}
          target="_blank"
          rel="noreferrer"
          title="Originalkommentar auf YouTube öffnen"
        >
          öffnen ↗
        </a>
      ),
      width: 110,
    },
  ];

  return (
    <DataTable rows={rows} columns={columns} storageKey="longest-comment-words" defaultSort={{ key: "len", dir: "desc" }} />
  );
}
