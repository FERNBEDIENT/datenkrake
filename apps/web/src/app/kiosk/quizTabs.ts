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
  {
    key: "kanal",
    label: "Wessen Kanal?",
    // mdiAccountQuestion
    icon: "M10,4A4,4 0 0,1 14,8A4,4 0 0,1 10,12A4,4 0 0,1 6,8A4,4 0 0,1 10,4M10,6A2,2 0 0,0 8,8A2,2 0 0,0 10,10A2,2 0 0,0 12,8A2,2 0 0,0 10,6M10,13C7.33,13 2,14.33 2,17V20H11.09C11.03,19.67 11,19.34 11,19C11,18.71 11.03,18.43 11.05,18.15H3.5V17C3.5,16.18 6.31,14.75 9.74,14.5C10.27,13.85 10.93,13.31 11.69,12.91C11.13,12.79 10.56,12.74 10,12.74V13M17,12C14.79,12 13,13.79 13,16C13,18.21 14.79,20 17,20C19.21,20 21,18.21 21,16C21,13.79 19.21,12 17,12M17,14.5A1.5,1.5 0 0,1 18.5,16C18.5,16.82 17.85,17.27 17.5,17.5C17.16,17.72 17,18 17,18.4H16C16,17.5 16.5,17.13 16.79,16.91C17.13,16.69 17.25,16.5 17.25,16.25A0.75,0.75 0 0,0 16.5,15.5A0.75,0.75 0 0,0 15.75,16.25H14.75A2.25,2.25 0 0,1 17,14M16.5,19V20H17.5V19H16.5Z",
  },
  {
    key: "verbindungen",
    label: "Verbindungen",
    // mdiViewGrid
    icon: "M3,11H11V3H3M3,21H11V13H3M13,21H21V13H13M13,3V11H21V3",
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
