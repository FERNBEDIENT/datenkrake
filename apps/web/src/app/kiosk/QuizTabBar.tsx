"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QUIZ_TABS, resolveQuizTab, quizTabHref, isMoreGame, MORE_TAB_KEY } from "./quizTabs";

// Home-Assistant-style view tabs rendered inside the top app bar. The active tab
// is read from the URL (?tab=) so the server page can render the matching game.
export function QuizTabBar() {
  const active = resolveQuizTab(useSearchParams().get("tab"));
  return (
    <nav className="k-tabs" aria-label="Quiz-Ansichten">
      {QUIZ_TABS.map((t) => {
        // Keep "Mehr Spiele" lit while one of the games behind it is open.
        const isActive =
          active === t.key || (t.key === MORE_TAB_KEY && isMoreGame(active));
        return (
          <Link
            key={t.key}
            href={quizTabHref(t.key)}
            className={`k-tab ${isActive ? "active" : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            <span className="k-tab-label">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
