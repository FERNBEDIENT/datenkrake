"use client";

import { DataTable, type Column } from "@/components/DataTable";
import type { Change } from "@/lib/api";
import { fmtRelative } from "@/lib/fmt";

function detailFor(kind: "title" | "thumbnail", detail: string): string {
  if (kind === "title") return detail;
  return detail.replace(/\\/g, "/").split("/").slice(-2).join("/");
}

export function ChangesTable({ rows, storageKey }: { rows: Change[]; storageKey: string }) {
  const columns: Column<Change>[] = [
    {
      key: "when",
      header: "Wann",
      className: "when",
      render: (c) => fmtRelative(c.first_seen_at),
      sortValue: (c) => new Date(c.first_seen_at).getTime(),
      width: 110,
    },
    {
      key: "kind",
      header: "Art",
      className: "kind",
      render: (c) => (c.kind === "title" ? "Titel" : "Thumbnail"),
      sortValue: (c) => c.kind,
      width: 110,
    },
    {
      key: "channel",
      header: "Kanal",
      className: "chan",
      render: (c) => c.channel_title ?? c.channel_id,
      sortValue: (c) => c.channel_title ?? c.channel_id,
      width: 180,
    },
    {
      key: "video",
      header: "Video",
      render: (c) => <a href={`/v/${c.video_id}`}>{c.video_id}</a>,
      sortValue: (c) => c.video_id,
      width: 140,
    },
    {
      key: "detail",
      header: "Detail",
      className: "what",
      render: (c) => detailFor(c.kind, c.detail),
      sortValue: (c) => c.detail,
    },
  ];

  return <DataTable rows={rows} columns={columns} storageKey={storageKey} defaultSort={{ key: "when", dir: "desc" }} />;
}
