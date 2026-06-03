"use client";

import { DataTable, type Column } from "@/components/DataTable";
import { fmtNum, fmtShort } from "@/lib/fmt";
import type { CommentStats, CommentScored } from "@/lib/api";

type Author = CommentStats["authors"]["topAuthors"][number];
type Channel = CommentStats["perChannel"][number];
type Word = CommentStats["topWords"][number];
type Bigram = CommentStats["topBigrams"][number];
type Comment = CommentStats["topLikedComments"][number];

function pct(x: number, d = 1) {
  return `${(x * 100).toFixed(d)}%`;
}

export function TopAuthorsTable({ rows }: { rows: Author[] }) {
  const cols: Column<Author>[] = [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    {
      key: "name",
      header: "Autor",
      render: (a) => (
        <a href={`https://www.youtube.com/channel/${a.authorChannelId}`} target="_blank" rel="noreferrer">
          {a.authorName ?? a.authorChannelId}
        </a>
      ),
      sortValue: (a) => a.authorName ?? "",
      width: 220,
    },
    { key: "comments", header: "Kommentare", align: "right", render: (a) => fmtNum(a.comments), sortValue: (a) => a.comments },
    { key: "channels", header: "Kanäle", align: "right", className: "dim", render: (a) => a.channels, sortValue: (a) => a.channels },
    { key: "likes", header: "Likes", align: "right", className: "dim", render: (a) => fmtNum(a.totalLikes), sortValue: (a) => a.totalLikes },
    { key: "hearted", header: "♥", align: "right", className: "dim", render: (a) => (a.hearted > 0 ? a.hearted : "-"), sortValue: (a) => a.hearted },
  ];
  return <DataTable rows={rows} columns={cols} storageKey="cmt-top-authors" defaultSort={{ key: "comments", dir: "desc" }} />;
}

export function PerChannelTable({ rows }: { rows: Channel[] }) {
  const cols: Column<Channel>[] = [
    {
      key: "title",
      header: "Kanal",
      render: (c) => <a href={`/c/${c.channelId}`}>{c.title ?? c.channelId}</a>,
      sortValue: (c) => c.title ?? c.channelId,
      width: 240,
    },
    { key: "comments", header: "Kommentare", align: "right", render: (c) => fmtNum(c.comments), sortValue: (c) => c.comments },
    { key: "authors", header: "Autoren", align: "right", className: "dim", render: (c) => fmtNum(c.uniqueAuthors), sortValue: (c) => c.uniqueAuthors },
    { key: "likes", header: "Likes", align: "right", className: "dim", render: (c) => fmtNum(c.totalLikes), sortValue: (c) => c.totalLikes },
    { key: "avgLike", header: "ø Likes/Kommentar", align: "right", render: (c) => c.avgLike.toFixed(2), sortValue: (c) => c.avgLike },
    { key: "hearted", header: "♥ %", align: "right", className: "dim", render: (c) => `${c.heartedPct.toFixed(1)}%`, sortValue: (c) => c.heartedPct },
    { key: "questions", header: "Fragen %", align: "right", className: "dim", render: (c) => `${c.questionPct.toFixed(1)}%`, sortValue: (c) => c.questionPct },
  ];
  return <DataTable rows={rows} columns={cols} storageKey="cmt-per-channel" defaultSort={{ key: "comments", dir: "desc" }} initialRows={30} />;
}

export function CrossChannelTable({
  rows,
}: {
  rows: Array<{ channelsFollowed: number; authors: number; share: number }>;
}) {
  const cols: Column<typeof rows[number]>[] = [
    { key: "ch", header: "kommentiert in N Kanälen", align: "right", render: (r) => r.channelsFollowed, sortValue: (r) => r.channelsFollowed },
    { key: "authors", header: "Autoren", align: "right", render: (r) => fmtNum(r.authors), sortValue: (r) => r.authors },
    { key: "share", header: "Anteil", align: "right", className: "dim", render: (r) => pct(r.share), sortValue: (r) => r.share },
    {
      key: "bar",
      header: "Verteilung",
      render: (r) => (
        <div className="bar" style={{ width: 200 }}>
          <div className="fill" style={{ width: `${(r.share * 100).toFixed(2)}%` }} />
        </div>
      ),
    },
  ];
  return <DataTable rows={rows} columns={cols} storageKey="cmt-cross-channel" defaultSort={{ key: "ch", dir: "asc" }} />;
}

export function WordsTable({ rows, storageKey, label }: { rows: Word[]; storageKey: string; label: string }) {
  const max = rows[0]?.total ?? 1;
  const cols: Column<Word>[] = [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    { key: "word", header: label, className: "mono", render: (w) => w.word, sortValue: (w) => w.word, width: 260 },
    { key: "total", header: "Vorkommen", align: "right", render: (w) => fmtNum(w.total), sortValue: (w) => w.total },
    { key: "videos", header: "Videos", align: "right", className: "dim", render: (w) => fmtNum(w.videos), sortValue: (w) => w.videos },
    {
      key: "bar",
      header: "Häufigkeit",
      render: (w) => (
        <div className="bar" style={{ width: 200 }}>
          <div className="fill" style={{ width: `${(w.total / max) * 100}%` }} />
        </div>
      ),
    },
  ];
  return <DataTable rows={rows} columns={cols} storageKey={storageKey} defaultSort={{ key: "total", dir: "desc" }} initialRows={30} />;
}

export function BigramsTable({ rows, storageKey, label }: { rows: Bigram[]; storageKey: string; label: string }) {
  const max = rows[0]?.total ?? 1;
  const cols: Column<Bigram>[] = [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    { key: "phrase", header: label, className: "mono", render: (w) => w.phrase, sortValue: (w) => w.phrase, width: 320 },
    { key: "total", header: "Vorkommen", align: "right", render: (w) => fmtNum(w.total), sortValue: (w) => w.total },
    { key: "videos", header: "Videos", align: "right", className: "dim", render: (w) => fmtNum(w.videos), sortValue: (w) => w.videos },
    {
      key: "bar",
      header: "Häufigkeit",
      render: (w) => (
        <div className="bar" style={{ width: 200 }}>
          <div className="fill" style={{ width: `${(w.total / max) * 100}%` }} />
        </div>
      ),
    },
  ];
  return <DataTable rows={rows} columns={cols} storageKey={storageKey} defaultSort={{ key: "total", dir: "desc" }} initialRows={30} />;
}

export function TopLikedCommentsTable({ rows }: { rows: Comment[] }) {
  const cols: Column<Comment>[] = [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    { key: "likes", header: "Likes", align: "right", render: (c) => fmtShort(c.likes), sortValue: (c) => c.likes },
    { key: "replies", header: "Antworten", align: "right", className: "dim", render: (c) => fmtNum(c.replies), sortValue: (c) => c.replies },
    {
      key: "hearted",
      header: "♥",
      align: "right",
      className: "dim",
      render: (c) => (c.isHearted ? "♥" : "-"),
      sortValue: (c) => (c.isHearted ? 1 : 0),
    },
    {
      key: "author",
      header: "Autor",
      className: "dim",
      render: (c) => c.authorName ?? "(anon)",
      sortValue: (c) => c.authorName ?? "",
      width: 160,
    },
    {
      key: "video",
      header: "Video",
      render: (c) => <a href={`/v/${c.videoId}`}>{c.videoTitle ?? c.videoId}</a>,
      sortValue: (c) => c.videoTitle ?? c.videoId,
      width: 280,
    },
    {
      key: "channel",
      header: "Kanal",
      className: "dim",
      render: (c) => <a href={`/c/${c.channelId}`}>{c.channelTitle ?? c.channelId}</a>,
      sortValue: (c) => c.channelTitle ?? c.channelId,
      width: 180,
    },
    {
      key: "text",
      header: "Text",
      render: (c) => <span style={{ whiteSpace: "pre-wrap" }}>{c.text}</span>,
      sortValue: (c) => c.text,
      width: 480,
    },
  ];
  return <DataTable rows={rows} columns={cols} storageKey="cmt-top-liked" defaultSort={{ key: "likes", dir: "desc" }} initialRows={15} />;
}

export function RankedSentimentTable({
  rows,
  mood,
  storageKey,
}: {
  rows: CommentScored[];
  mood: "positive" | "negative";
  storageKey: string;
}) {
  const sign = mood === "positive" ? "+" : "−";
  const cols: Column<CommentScored>[] = [
    { key: "rank", header: "#", className: "dim", width: 56, render: (_r, i) => i + 1 },
    {
      key: "score",
      header: mood === "positive" ? "Pos.-Treffer" : "Neg.-Treffer",
      align: "right",
      render: (c) => `${sign}${Math.abs(c.sentScore)}`,
      sortValue: (c) => (mood === "positive" ? c.sentScore : -c.sentScore),
    },
    {
      key: "pn",
      header: "+/−",
      align: "right",
      className: "dim",
      render: (c) => `${c.positive}/${c.negative}`,
      sortValue: (c) => c.positive + c.negative,
    },
    { key: "likes", header: "Likes", align: "right", render: (c) => fmtShort(c.likes), sortValue: (c) => c.likes },
    {
      key: "author",
      header: "Autor",
      className: "dim",
      render: (c) => c.authorName ?? "(anon)",
      sortValue: (c) => c.authorName ?? "",
      width: 140,
    },
    {
      key: "video",
      header: "Video",
      render: (c) => <a href={`/v/${c.videoId}`}>{c.videoTitle ?? c.videoId}</a>,
      sortValue: (c) => c.videoTitle ?? c.videoId,
      width: 240,
    },
    {
      key: "text",
      header: "Kommentar",
      render: (c) => <span style={{ whiteSpace: "pre-wrap" }}>{c.text}</span>,
      sortValue: (c) => c.text,
      width: 480,
    },
  ];
  return (
    <DataTable
      rows={rows}
      columns={cols}
      storageKey={storageKey}
      defaultSort={{ key: "score", dir: "desc" }}
      initialRows={15}
    />
  );
}
