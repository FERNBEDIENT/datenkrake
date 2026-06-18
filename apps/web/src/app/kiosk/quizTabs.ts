// Quiz sub-views, mirroring OVERVIEW_TABS in overviewTabs.ts: shared by the quiz
// server page (which renders the active game) and the client tab bar in the top
// app bar. Icons are MDI paths, the same set Home Assistant uses.

export type QuizTab = { key: string; label: string; icon: string };

export const QUIZ_TABS: QuizTab[] = [
  {
    key: "varianten",
    label: "Varianten-Duell",
    // mdiImageMultiple
    icon: "M22,16V4A2,2 0 0,0 20,2H8A2,2 0 0,0 6,4V16A2,2 0 0,0 8,18H20A2,2 0 0,0 22,16M11,12L13.03,14.71L16,11L20,16H8M2,6V20A2,2 0 0,0 4,22H18V20H4V6H2Z",
  },
  {
    key: "aufrufe",
    label: "Höher oder Tiefer",
    // mdiSwapVertical
    icon: "M9,3L5,7H8V14H10V7H13L9,3M16,17V10H14V17H11L15,21L19,17H16Z",
  },
  {
    key: "sponsoren",
    label: "Sponsor-Spiegel",
    // mdiCash
    icon: "M5,6H23V18H5V6M14,9A3,3 0 0,1 17,12A3,3 0 0,1 14,15A3,3 0 0,1 11,12A3,3 0 0,1 14,9M9,8A2,2 0 0,1 7,10V14A2,2 0 0,1 9,16H19A2,2 0 0,1 21,14V10A2,2 0 0,1 19,8H9M1,10H3V20H19V22H1V10Z",
  },
];

export const DEFAULT_QUIZ_TAB = QUIZ_TABS[0]!.key;

export function resolveQuizTab(key?: string | null): string {
  return QUIZ_TABS.some((t) => t.key === key) ? key! : DEFAULT_QUIZ_TAB;
}

// First tab keeps the clean /kiosk/quiz URL; the rest carry ?tab=.
export function quizTabHref(key: string): string {
  return key === DEFAULT_QUIZ_TAB ? "/kiosk/quiz" : `/kiosk/quiz?tab=${key}`;
}
