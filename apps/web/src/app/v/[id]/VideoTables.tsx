"use client";

import { DataTable, type Column } from "@/components/DataTable";
import type { Title, Stat } from "@/lib/api";
import { fmtTs, fmtNum } from "@/lib/fmt";

export function TitleHistoryTable({ rows }: { rows: Title[] }) {
  const columns: Column<Title>[] = [
    { key: "title", header: "Titel", render: (t) => t.title, sortValue: (t) => t.title, width: 420 },
    { key: "canonical", header: "kanonisch", className: "dim", render: (t) => (t.isCanonical ? "ja" : "-"), sortValue: (t) => (t.isCanonical ? 1 : 0) },
    { key: "obs", header: "Beob.", align: "right", render: (t) => t.observationN, sortValue: (t) => t.observationN },
    { key: "first", header: "zuerst gesehen", className: "dim", render: (t) => fmtTs(t.firstSeenAt), sortValue: (t) => new Date(t.firstSeenAt).getTime() },
    { key: "last", header: "zuletzt gesehen", className: "dim", render: (t) => fmtTs(t.lastSeenAt), sortValue: (t) => new Date(t.lastSeenAt).getTime() },
  ];
  return <DataTable rows={rows} columns={columns} storageKey="video-titles" defaultSort={{ key: "last", dir: "desc" }} initialRows={100} />;
}

export function ViewHistoryTable({ rows }: { rows: Stat[] }) {
  const columns: Column<Stat>[] = [
    { key: "observed", header: "beobachtet", className: "dim", render: (s) => fmtTs(s.observedAt), sortValue: (s) => new Date(s.observedAt).getTime() },
    { key: "views", header: "Aufrufe", align: "right", render: (s) => fmtNum(s.views), sortValue: (s) => Number(s.views ?? 0) },
  ];
  return <DataTable rows={rows} columns={columns} storageKey="video-views" defaultSort={{ key: "observed", dir: "desc" }} initialRows={50} />;
}
