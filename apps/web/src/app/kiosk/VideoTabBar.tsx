"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { VIDEO_TABS, resolveVideoTab, videoTabHref } from "./videoTabs";

// Home-Assistant-style view tabs for a single video, rendered in the top app bar.
// The video id comes from the path; the active tab from the URL (?tab=) so the
// server page can render the matching panel.
export function VideoTabBar() {
  const id = decodeURIComponent(usePathname().slice("/kiosk/v/".length));
  const active = resolveVideoTab(useSearchParams().get("tab"));
  return (
    <nav className="k-tabs" aria-label="Video-Ansichten">
      {VIDEO_TABS.map((t) => (
        <Link
          key={t.key}
          href={videoTabHref(id, t.key)}
          className={`k-tab ${active === t.key ? "active" : ""}`}
          aria-current={active === t.key ? "page" : undefined}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={t.icon} />
          </svg>
          <span className="k-tab-label">{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}
