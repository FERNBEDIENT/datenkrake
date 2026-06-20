// Quiz sub-views, mirroring OVERVIEW_TABS in overviewTabs.ts: shared by the quiz
// server page (which renders the active game) and the client tab bar in the top
// app bar. Icons are MDI paths, the same set Home Assistant uses.

export type QuizTab = { key: string; label: string; icon: string; blurb?: string };

// "Mehr Spiele" tab key — a top-bar entry that opens a list of the games in
// MORE_GAMES instead of rendering a game itself.
export const MORE_TAB_KEY = "mehr";

// Tabs rendered directly in the top app bar.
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
    key: "boerse",
    label: "Video-Börse",
    blurb: "Kaufen oder verkaufen? Wird das Video zum Dauerbrenner?",
    // mdiTrendingUp
    icon: "M16,6L18.29,8.29L13.41,13.17L9.41,9.17L2,16.59L3.41,18L9.41,12L13.41,16L19.71,9.71L22,12V6H16Z",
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
  {
    key: MORE_TAB_KEY,
    label: "Mehr Spiele",
    // mdiDotsHorizontalCircleOutline
    icon: "M12,2C17.53,2 22,6.47 22,12C22,17.53 17.53,22 12,22C6.47,22 2,17.53 2,12C2,6.47 6.47,2 12,2M12,4C7.58,4 4,7.58 4,12C4,16.42 7.58,20 12,20C16.42,20 20,16.42 20,12C20,7.58 16.42,4 12,4M7,10.5A1.5,1.5 0 0,1 8.5,12A1.5,1.5 0 0,1 7,13.5A1.5,1.5 0 0,1 5.5,12A1.5,1.5 0 0,1 7,10.5M12,10.5A1.5,1.5 0 0,1 13.5,12A1.5,1.5 0 0,1 12,13.5A1.5,1.5 0 0,1 10.5,12A1.5,1.5 0 0,1 12,10.5M17,10.5A1.5,1.5 0 0,1 18.5,12A1.5,1.5 0 0,1 17,13.5A1.5,1.5 0 0,1 15.5,12A1.5,1.5 0 0,1 17,10.5Z",
  },
];

// Games tucked behind the "Mehr Spiele" tab and listed on that view. They still
// render via ?tab=<key>; they're just not given their own top-bar entry.
export const MORE_GAMES: QuizTab[] = [
  {
    key: "sponsoren",
    label: "Sponsor-Spiegel",
    blurb: "Welche Marke war der Sponsor dieses Videos?",
    // mdiCash
    icon: "M5,6H23V18H5V6M14,9A3,3 0 0,1 17,12A3,3 0 0,1 14,15A3,3 0 0,1 11,12A3,3 0 0,1 14,9M9,8A2,2 0 0,1 7,10V14A2,2 0 0,1 9,16H19A2,2 0 0,1 21,14V10A2,2 0 0,1 19,8H9M1,10H3V20H19V22H1V10Z",
  },
  {
    key: "preise",
    label: "Preis-Alarm",
    blurb: "Schätze den Preis des Smart-Home-Produkts.",
    // mdiTagText
    icon: "M5.5,7A1.5,1.5 0 0,1 4,5.5A1.5,1.5 0 0,1 5.5,4A1.5,1.5 0 0,1 7,5.5A1.5,1.5 0 0,1 5.5,7M21.41,11.58L12.41,2.58C12.04,2.21 11.53,2 11,2H4C2.89,2 2,2.89 2,4V11C2,11.53 2.21,12.04 2.59,12.42L11.59,21.42C11.96,21.79 12.47,22 13,22C13.53,22 14.04,21.79 14.41,21.41L21.41,14.41C21.79,14.04 22,13.53 22,13C22,12.47 21.79,11.96 21.41,11.58M13,20L4,11V4H11L20,13M7.88,8.62L9.29,7.21L11.5,9.41V6.5H13.5V9.41L15.71,7.21L17.12,8.62L14.91,10.83H17.5V12.83H14.91L17.12,15.04L15.71,16.45L13,13.74V11.5",
  },
  {
    key: "kommentare",
    label: "Top-Kommentar",
    blurb: "Welcher Kommentar hat die meisten Likes gesammelt?",
    // mdiCommentMultiple
    icon: "M12,23A1,1 0 0,1 11,22V19H7A2,2 0 0,1 5,17V7A2,2 0 0,1 7,5H21A2,2 0 0,1 23,7V17A2,2 0 0,1 21,19H16.9L13.2,22.71C13,22.89 12.76,23 12.5,23H12M3,15H1V3A2,2 0 0,1 3,1H19V3H3V15Z",
  },
  {
    key: "friedhof",
    label: "Hype-Friedhof",
    blurb: "Gibt's das schon — oder ist es längst eingestellt?",
    // mdiGhost
    icon: "M12,2A9,9 0 0,0 3,11V22L6,19L9,22L12,19L15,22L18,19L21,22V11A9,9 0 0,0 12,2M9,9.75A1.25,1.25 0 0,1 10.25,11A1.25,1.25 0 0,1 9,12.25A1.25,1.25 0 0,1 7.75,11A1.25,1.25 0 0,1 9,9.75M15,9.75A1.25,1.25 0 0,1 16.25,11A1.25,1.25 0 0,1 15,12.25A1.25,1.25 0 0,1 13.75,11A1.25,1.25 0 0,1 15,9.75Z",
  },
];

const ALL_TABS: QuizTab[] = [...QUIZ_TABS, ...MORE_GAMES];

export const DEFAULT_QUIZ_TAB = QUIZ_TABS[0]!.key;

export function resolveQuizTab(key?: string | null): string {
  return ALL_TABS.some((t) => t.key === key) ? key! : DEFAULT_QUIZ_TAB;
}

// True when the active tab is one of the games behind "Mehr Spiele", so the top
// bar can keep that entry highlighted while a moved game is open.
export function isMoreGame(key: string): boolean {
  return MORE_GAMES.some((t) => t.key === key);
}

// First tab keeps the clean /kiosk/quiz URL; the rest carry ?tab=.
export function quizTabHref(key: string): string {
  return key === DEFAULT_QUIZ_TAB ? "/kiosk/quiz" : `/kiosk/quiz?tab=${key}`;
}
