"use client";

import type { ReactNode } from "react";
import { DataTable, type Column } from "@/components/DataTable";
import type { Alliteration } from "@/lib/api";
import { fmtDuration } from "@/lib/fmt";

// Emphasise the shared leading letter of each word so the alliteration pops.
function emphasize(phrase: string): ReactNode {
  return phrase.split(/(\s+)/).map((part, i) =>
    /\s+/.test(part) || part.length === 0 ? (
      part
    ) : (
      <span key={i}>
        <b>{part[0]}</b>
        {part.slice(1)}
      </span>
    ),
  );
}

function baseColumns(): Column<Alliteration>[] {
  return [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    {
      key: "letter",
      header: "Laut",
      align: "right",
      width: 64,
      render: (r) => <span className="mono">{r.letter}</span>,
      sortValue: (r) => r.letter,
    },
    {
      key: "phrase",
      header: "Phrase",
      width: 420,
      render: (r) => <span style={{ wordBreak: "break-word" }}>{emphasize(r.phrase)}</span>,
      sortValue: (r) => r.phrase,
    },
    {
      key: "degree",
      header: "Wörter",
      align: "right",
      width: 84,
      render: (r) => r.degree,
      sortValue: (r) => r.degree,
    },
    {
      key: "channel",
      header: "Kanal",
      className: "dim",
      width: 160,
      render: (r) => r.channel_title ?? r.channel_id,
      sortValue: (r) => r.channel_title ?? r.channel_id,
    },
    {
      key: "video",
      header: "Video",
      width: 300,
      render: (r) => <a href={`/v/${r.video_id}`}>{r.video_title ?? r.video_id}</a>,
      sortValue: (r) => r.video_title ?? r.video_id,
    },
  ];
}

export function TitleAlliterationsTable({ rows }: { rows: Alliteration[] }) {
  return (
    <DataTable
      rows={rows}
      columns={baseColumns()}
      storageKey="allit-titles"
      defaultSort={{ key: "degree", dir: "desc" }}
    />
  );
}

export function CommentAlliterationsTable({ rows }: { rows: Alliteration[] }) {
  return (
    <DataTable
      rows={rows}
      columns={baseColumns()}
      storageKey="allit-comments"
      defaultSort={{ key: "degree", dir: "desc" }}
    />
  );
}

export function TranscriptAlliterationsTable({ rows }: { rows: Alliteration[] }) {
  const columns: Column<Alliteration>[] = [
    ...baseColumns(),
    {
      key: "ts",
      header: "Timestamp",
      width: 120,
      render: (r) =>
        r.first_ts != null ? (
          <a href={`https://youtu.be/${r.video_id}?t=${r.first_ts}s`} target="_blank" rel="noreferrer">
            {fmtDuration(r.first_ts)} ↗
          </a>
        ) : (
          <span className="dim">-</span>
        ),
      sortValue: (r) => r.first_ts ?? -1,
    },
  ];
  return <DataTable rows={rows} columns={columns} storageKey="allit-transcripts" defaultSort={{ key: "degree", dir: "desc" }} />;
}
