"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CHANNEL_TABS, resolveChannelTab, channelTabHref } from "./channelTabs";

// Home-Assistant-style view tabs for a single channel, rendered in the top app bar.
// The channel id comes from the path; the active tab from the URL (?tab=) so the
// server page can render the matching panel. Below the channel page (the fans
// roster and a fan's page) the tabs lead back to the channel and none is active.
export function ChannelTabBar() {
  const parts = usePathname().split("/");
  const id = decodeURIComponent(parts[3] ?? "");
  const tab = resolveChannelTab(useSearchParams().get("tab"));
  const active = parts.length === 4 ? tab : null;
  return (
    <nav className="k-tabs" aria-label="Kanal-Ansichten">
      {CHANNEL_TABS.map((t) => (
        <Link
          key={t.key}
          href={channelTabHref(id, t.key)}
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
