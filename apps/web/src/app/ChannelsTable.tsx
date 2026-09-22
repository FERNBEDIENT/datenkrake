"use client";

import { DataTable, type Column } from "@/components/DataTable";
import type { ChannelRow } from "@/lib/api";
import { fmtNum, fmtShort } from "@/lib/fmt";

export function ChannelsTable({ rows }: { rows: ChannelRow[] }) {
  const columns: Column<ChannelRow>[] = [
    {
      key: "title",
      header: "Kanal",
      // Channels hidden from the kiosk stay listed here — this dashboard is the
      // full view; the badge just says they won't show up on the venue monitors.
      render: (c) => (
        <>
          <a href={`/c/${c.id}`}>{c.title ?? "(unbekannt)"}</a>
          {c.hidden && (
            <span className="chan-hidden" title="Wird im Kiosk nicht angezeigt">
              nicht im Kiosk
            </span>
          )}
        </>
      ),
      sortValue: (c) => c.title ?? "",
      width: 280,
    },
    {
      key: "handle",
      header: "Handle",
      className: "dim",
      render: (c) => c.handle ?? "-",
      sortValue: (c) => c.handle ?? "",
      width: 180,
    },
    {
      key: "subscribers",
      header: "Abos",
      align: "right",
      render: (c) => fmtShort(c.subscribers),
      sortValue: (c) => Number(c.subscribers ?? 0),
    },
    {
      key: "video_count",
      header: "Videos",
      align: "right",
      className: "dim",
      render: (c) => fmtShort(c.video_count),
      sortValue: (c) => Number(c.video_count ?? 0),
    },
    {
      key: "tracked_videos",
      header: "erfasst",
      align: "right",
      render: (c) => fmtNum(c.tracked_videos),
      sortValue: (c) => Number(c.tracked_videos ?? 0),
    },
    {
      key: "id",
      header: "ID",
      className: "id",
      render: (c) => c.id,
      sortValue: (c) => c.id,
      width: 220,
    },
  ];

  return <DataTable rows={rows} columns={columns} storageKey="channels" defaultSort={{ key: "subscribers", dir: "desc" }} />;
}
