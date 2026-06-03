"use client";

import { DataTable, type Column } from "@/components/DataTable";
import type { Commenter } from "@/lib/api";
import { fmtNum } from "@/lib/fmt";

export function CommentersTable({ rows, storageKey }: { rows: Commenter[]; storageKey: string }) {
  const columns: Column<Commenter>[] = [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    {
      key: "author",
      header: "Autor",
      render: (c) =>
        c.author_channel_id ? (
          <a href={`https://www.youtube.com/channel/${c.author_channel_id}`} target="_blank" rel="noreferrer">
            {c.author_name ?? c.author_channel_id}
          </a>
        ) : (
          <span>{c.author_name ?? "?"}</span>
        ),
      sortValue: (c) => c.author_name ?? "",
      width: 200,
    },
    { key: "total_comments", header: "Kommentare", align: "right", render: (c) => fmtNum(c.total_comments), sortValue: (c) => c.total_comments },
    { key: "video_count", header: "Videos", align: "right", className: "dim", render: (c) => c.video_count, sortValue: (c) => c.video_count },
    {
      key: "channel_count",
      header: "Kanäle",
      align: "right",
      render: (c) => <span style={{ color: c.channel_count > 1 ? "var(--warn)" : "var(--fg-dim)" }}>{c.channel_count}</span>,
      sortValue: (c) => c.channel_count,
    },
    { key: "total_likes", header: "Likes", align: "right", className: "dim", render: (c) => fmtNum(c.total_likes), sortValue: (c) => c.total_likes },
    { key: "hearted", header: "♥", align: "right", className: "dim", render: (c) => (c.hearted_count > 0 ? c.hearted_count : "-"), sortValue: (c) => c.hearted_count },
    {
      key: "dist",
      header: "Verteilung",
      render: (c) => (
        <span className="channel-dist">
          {c.channels.map((ch) => (
            <a key={ch.channel_id} href={`/c/${ch.channel_id}`} className="chan-chip">
              {ch.channel_title ?? ch.channel_id}
              <span className="dim"> {ch.count}</span>
            </a>
          ))}
        </span>
      ),
      width: 360,
    },
  ];

  return <DataTable rows={rows} columns={columns} storageKey={storageKey} defaultSort={{ key: "total_comments", dir: "desc" }} />;
}
