"use client";

import { DataTable, type Column } from "@/components/DataTable";
import type { TopWord } from "@/lib/api";
import { fmtDuration, fmtNum } from "@/lib/fmt";

export function TopWordsTable({ rows }: { rows: TopWord[] }) {
  const columns: Column<TopWord>[] = [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    {
      key: "word",
      header: "Wort",
      className: "mono",
      render: (w) => <span style={{ wordBreak: "break-all" }}>{w.word}</span>,
      sortValue: (w) => w.word,
      width: 220,
    },
    { key: "count", header: "Vorkommen", align: "right", render: (w) => fmtNum(w.count), sortValue: (w) => w.count },
    { key: "videos", header: "Videos", align: "right", className: "dim", render: (w) => w.videos, sortValue: (w) => w.videos },
    { key: "channels", header: "Kanäle", align: "right", className: "dim", render: (w) => w.channels, sortValue: (w) => w.channels },
    {
      key: "ts",
      header: "Erstes Vorkommen",
      render: (w) => (
        <a href={`https://youtu.be/${w.video_id}?t=${w.first_ts}s`} target="_blank" rel="noreferrer">
          {fmtDuration(w.first_ts)} ↗
        </a>
      ),
      sortValue: (w) => w.first_ts ?? -1,
    },
    {
      key: "video",
      header: "Video",
      render: (w) => (
        <>
          <a href={`/v/${w.video_id}`}>{w.video_title ?? w.video_id}</a>
          {w.channel_title ? <span className="dim"> · {w.channel_title}</span> : null}
        </>
      ),
      sortValue: (w) => w.video_title ?? w.video_id,
      width: 320,
    },
  ];

  return <DataTable rows={rows} columns={columns} storageKey="top-words" defaultSort={{ key: "count", dir: "desc" }} />;
}
