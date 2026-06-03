"use client";

import { DataTable, type Column } from "@/components/DataTable";
import type { LongWord } from "@/lib/api";
import { fmtDuration } from "@/lib/fmt";

export function LongestWordsTable({ rows }: { rows: LongWord[] }) {
  const columns: Column<LongWord>[] = [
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
      key: "ts",
      header: "Timestamp",
      render: (w) =>
        w.first_ts != null ? (
          <a href={`https://youtu.be/${w.video_id}?t=${w.first_ts}s`} target="_blank" rel="noreferrer">
            {fmtDuration(w.first_ts)} ↗
          </a>
        ) : (
          <span className="dim">-</span>
        ),
      sortValue: (w) => w.first_ts ?? -1,
    },
  ];

  return <DataTable rows={rows} columns={columns} storageKey="longest-words" defaultSort={{ key: "len", dir: "desc" }} />;
}
