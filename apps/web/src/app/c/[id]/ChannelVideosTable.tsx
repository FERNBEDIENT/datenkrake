"use client";

import { DataTable, type Column } from "@/components/DataTable";
import type { VideoRow } from "@/lib/api";
import { fmtShort, fmtDuration, fmtRelative } from "@/lib/fmt";

export function ChannelVideosTable({ rows }: { rows: VideoRow[] }) {
  const columns: Column<VideoRow>[] = [
    {
      key: "title",
      header: "Titel",
      render: (v) => <a href={`/v/${v.id}`}>{v.title ?? "(kein Titel)"}</a>,
      sortValue: (v) => v.title ?? "",
      width: 360,
    },
    { key: "views", header: "Aufrufe", align: "right", render: (v) => fmtShort(v.views), sortValue: (v) => Number(v.views ?? 0) },
    { key: "duration", header: "Dauer", align: "right", className: "dim", render: (v) => fmtDuration(v.duration_s), sortValue: (v) => Number(v.duration_s ?? 0) },
    { key: "variants", header: "Var", align: "right", render: (v) => v.variant_count, sortValue: (v) => Number(v.variant_count ?? 0) },
    { key: "thumbs", header: "Thumb", align: "right", render: (v) => v.thumb_count, sortValue: (v) => Number(v.thumb_count ?? 0) },
    { key: "tier", header: "Tier", render: (v) => <span className={`tier-${v.tier}`}>{v.tier}</span>, sortValue: (v) => v.tier, width: 80 },
    {
      key: "published",
      header: "veröffentlicht",
      className: "dim",
      render: (v) => fmtRelative(v.published_at),
      sortValue: (v) => (v.published_at ? new Date(v.published_at).getTime() : 0),
      width: 130,
    },
    { key: "id", header: "ID", className: "id", render: (v) => v.id, sortValue: (v) => v.id, width: 130 },
  ];

  return <DataTable rows={rows} columns={columns} storageKey="channel-videos" defaultSort={{ key: "published", dir: "desc" }} />;
}
