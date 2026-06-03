"use client";

import type { ReactNode } from "react";
import { DataTable, type Column } from "@/components/DataTable";
import type { CommentHit, TranscriptHit } from "@/lib/api";
import { fmtNum, fmtDuration } from "@/lib/fmt";

// Deep-link to a specific comment on YouTube (jumps to + highlights it).
function commentUrl(videoId: string, commentId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}&lc=${commentId}`;
}

// Deep-link to a specific moment in a video on YouTube.
function timestampUrl(videoId: string, startS: number): string {
  return `https://youtu.be/${videoId}?t=${Math.max(0, Math.floor(startS))}s`;
}

// Wrap every case-insensitive occurrence of `q` in a <mark>.
function highlight(text: string, q: string): ReactNode {
  if (!q) return text;
  const lo = text.toLowerCase();
  const needle = q.toLowerCase();
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < text.length) {
    const at = lo.indexOf(needle, i);
    if (at === -1) {
      out.push(text.slice(i));
      break;
    }
    if (at > i) out.push(text.slice(i, at));
    out.push(<mark key={key++}>{text.slice(at, at + needle.length)}</mark>);
    i = at + needle.length;
  }
  return out;
}

export function CommentHitsTable({ rows, query }: { rows: CommentHit[]; query: string }) {
  const columns: Column<CommentHit>[] = [
    {
      key: "author",
      header: "Nutzer",
      width: 160,
      render: (r) => (
        <span className={r.author_match ? undefined : "dim"}>
          {r.author_match ? highlight(r.author_name ?? "—", query) : r.author_name ?? "—"}
          {r.is_hearted ? " ♥" : ""}
        </span>
      ),
      sortValue: (r) => r.author_name ?? "",
    },
    {
      key: "text",
      header: "Kommentar",
      width: 460,
      render: (r) => (
        <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {r.reply_level > 0 ? <span className="dim">↳ </span> : null}
          <a
            className="jump"
            href={commentUrl(r.video_id, r.id)}
            target="_blank"
            rel="noreferrer"
            title="Zum Kommentar auf YouTube springen"
          >
            {highlight(r.text ?? "", query)}
            <span className="jump-mark"> ↗</span>
          </a>
        </span>
      ),
      sortValue: (r) => r.text ?? "",
    },
    { key: "likes", header: "Likes", align: "right", width: 80, render: (r) => fmtNum(r.like_count), sortValue: (r) => r.like_count ?? -1 },
    {
      key: "channel",
      header: "Kanal",
      className: "dim",
      width: 150,
      render: (r) => r.channel_title ?? r.channel_id,
      sortValue: (r) => r.channel_title ?? r.channel_id,
    },
    {
      key: "video",
      header: "Video",
      width: 280,
      render: (r) => <a href={`/v/${r.video_id}`}>{r.video_title ?? r.video_id}</a>,
      sortValue: (r) => r.video_title ?? r.video_id,
    },
    {
      key: "when",
      header: "Zeit",
      className: "dim",
      width: 110,
      render: (r) => r.published_time_text ?? "-",
    },
  ];
  return <DataTable rows={rows} columns={columns} storageKey="search-comments" defaultSort={{ key: "likes", dir: "desc" }} />;
}

export function TranscriptHitsTable({ rows, query }: { rows: TranscriptHit[]; query: string }) {
  const columns: Column<TranscriptHit>[] = [
    {
      key: "text",
      header: "Segment",
      width: 560,
      render: (r) => (
        <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          <a
            className="jump"
            href={timestampUrl(r.video_id, r.start_s)}
            target="_blank"
            rel="noreferrer"
            title="Zum Zeitpunkt auf YouTube springen"
          >
            {highlight(r.text, query)}
            <span className="jump-mark"> ↗</span>
          </a>
        </span>
      ),
      sortValue: (r) => r.text,
    },
    {
      key: "ts",
      header: "Timestamp",
      width: 120,
      render: (r) => (
        <a href={timestampUrl(r.video_id, r.start_s)} target="_blank" rel="noreferrer">
          {fmtDuration(r.start_s)} ↗
        </a>
      ),
      sortValue: (r) => r.start_s,
    },
    {
      key: "channel",
      header: "Kanal",
      className: "dim",
      width: 150,
      render: (r) => r.channel_title ?? r.channel_id,
      sortValue: (r) => r.channel_title ?? r.channel_id,
    },
    {
      key: "video",
      header: "Video",
      width: 280,
      render: (r) => <a href={`/v/${r.video_id}`}>{r.video_title ?? r.video_id}</a>,
      sortValue: (r) => r.video_title ?? r.video_id,
    },
    { key: "lang", header: "Spr.", className: "dim", width: 60, render: (r) => r.lang ?? "-" },
  ];
  return <DataTable rows={rows} columns={columns} storageKey="search-transcripts" defaultSort={{ key: "ts", dir: "asc" }} />;
}
