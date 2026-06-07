"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { OVERVIEW_TABS, resolveTab, tabHref } from "./overviewTabs";

// Home-Assistant-style view tabs rendered inside the top app bar. The active tab
// is read from the URL (?tab=) so the server page can render the matching panel.
export function OverviewTabBar() {
  const active = resolveTab(useSearchParams().get("tab"));
  return (
    <nav className="k-tabs" aria-label="Statistik-Ansichten">
      {OVERVIEW_TABS.map((t) => (
        <Link
          key={t.key}
          href={tabHref(t.key)}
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
