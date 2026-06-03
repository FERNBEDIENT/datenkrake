"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import type { ChannelRow } from "@/lib/api";
import { fmtShort } from "@/lib/fmt";

// Stable per-channel accent colour so the dot in the sidebar matches nothing in
// particular but gives each channel a recognisable swatch.
function dot(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return `hsl(${h}, 45%, 60%)`;
}

function Clock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const tick = () =>
      setNow(
        new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }),
      );
    tick();
    const t = setInterval(tick, 10_000);
    return () => clearInterval(t);
  }, []);
  return <span className="k-clock">{now}</span>;
}

export function KioskShell({
  channels,
  children,
}: {
  channels: ChannelRow[];
  children: ReactNode;
}) {
  const path = usePathname();
  const isHome = path === "/kiosk";
  const isMe = path === "/kiosk/me";
  const isWords = path === "/kiosk/woerter";
  const activeChannel = path.startsWith("/kiosk/c/") ? decodeURIComponent(path.slice("/kiosk/c/".length)) : null;

  return (
    <div className="kiosk">
      <aside className="k-side">
        <div className="k-brand">
          <Link href="/kiosk" className="k-brand-name">datenkrake</Link>
          <span className="k-brand-sub">Smart-Home auf YouTube</span>
          <Clock />
        </div>

        <nav className="k-nav">
          <Link href="/kiosk" className={`k-nav-item ${isHome ? "active" : ""}`}>
            <span className="k-ico">◎</span> Überblick
          </Link>
          <Link href="/kiosk/me" className={`k-nav-item accent ${isMe ? "active" : ""}`}>
            <span className="k-ico">✦</span> Finde dich selbst
          </Link>
          <Link href="/kiosk/woerter" className={`k-nav-item accent ${isWords ? "active" : ""}`}>
            <span className="k-ico">⌕</span> Finde ein Wort
          </Link>
        </nav>

        <div className="k-side-label">Kanäle ({channels.length})</div>
        <div className="k-chan-list">
          {channels.map((c) => (
            <Link
              key={c.id}
              href={`/kiosk/c/${c.id}`}
              className={`k-chan ${activeChannel === c.id ? "active" : ""}`}
            >
              <span className="k-chan-dot" style={{ background: dot(c.id) }} />
              <span className="k-chan-name">{c.title ?? c.handle ?? c.id}</span>
              <span className="k-chan-subs">{fmtShort(c.subscribers)}</span>
            </Link>
          ))}
        </div>
      </aside>

      <main className="k-main">{children}</main>
    </div>
  );
}
