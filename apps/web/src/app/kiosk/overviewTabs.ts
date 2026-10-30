// Cross-channel statistics, grouped into Home-Assistant-style view tabs that
// render in the top app bar. Shared by the server page (which renders the active
// panel) and the client tab bar (which renders the chips). Icons are MDI paths,
// the same set Home Assistant uses for its view tabs.

export type OverviewTab = { key: string; label: string; icon: string };

// Visual-first order: the broad, eye-catching views lead; the statty ones trail.
// "Trends" merged into "Wörter"; "Politik" dropped; cross-channel "Werbung" moved
// in from the sidebar so the sidebar can stay minimal.
export const OVERVIEW_TABS: OverviewTab[] = [
  {
    key: "ueberblick",
    label: "Überblick",
    // mdiViewDashboard
    icon: "M13,3V9H21V3M13,21H21V11H13M3,21H11V15H3M3,13H11V3H3V13Z",
  },
  {
    key: "kanaele",
    label: "Kanäle",
    // mdiYoutube
    icon: "M10,15L15.19,12L10,9V15M21.56,7.17C21.69,7.64 21.78,8.27 21.84,9.07C21.91,9.87 21.94,10.56 21.94,11.16L22,12C22,14.19 21.84,15.8 21.56,16.83C21.31,17.73 20.73,18.31 19.83,18.56C19.36,18.69 18.5,18.78 17.18,18.84C15.88,18.91 14.69,18.94 13.59,18.94L12,19C7.81,19 5.2,18.84 4.17,18.56C3.27,18.31 2.69,17.73 2.44,16.83C2.31,16.36 2.22,15.73 2.16,14.93C2.09,14.13 2.06,13.44 2.06,12.84L2,12C2,9.81 2.16,8.2 2.44,7.17C2.69,6.27 3.27,5.69 4.17,5.44C4.64,5.31 5.5,5.22 6.82,5.16C8.12,5.09 9.31,5.06 10.41,5.06L12,5C16.19,5 18.8,5.16 19.83,5.44C20.73,5.69 21.31,6.27 21.56,7.17Z",
  },
  {
    key: "videos",
    label: "Videos",
    // mdiPlayBoxMultiple
    icon: "M16,4H22V10H20V6H16V4M2,4H8V6H4V10H2V4M20,14H22V20H16V18H20V14M4,14V18H8V20H2V14H4M10,7L15,12L10,17V7Z",
  },
  {
    key: "werbung",
    label: "Werbung",
    // mdiCash
    icon: "M5,6H23V18H5V6M14,9A3,3 0 0,1 17,12A3,3 0 0,1 14,15A3,3 0 0,1 11,12A3,3 0 0,1 14,9M9,8A2,2 0 0,1 7,10V14A2,2 0 0,1 9,16H19A2,2 0 0,1 21,14V10A2,2 0 0,1 19,8H9M1,10H3V20H19V22H1V10Z",
  },
  {
    key: "community",
    label: "Community",
    // mdiForum
    icon: "M17,12V3A1,1 0 0,0 16,2H3A1,1 0 0,0 2,3V17L6,13H16A1,1 0 0,0 17,12M21,6H19V15H6V17A1,1 0 0,0 7,18H18L22,22V7A1,1 0 0,0 21,6Z",
  },
  {
    key: "woerter",
    label: "Wörter",
    // mdiText
    icon: "M21,6V8H3V6H21M3,18H12V16H3V18M3,13H21V11H3V13Z",
  },
  {
    key: "sprache",
    label: "Sprache",
    // mdiMicrophone
    icon: "M12,2A3,3 0 0,1 15,5V11A3,3 0 0,1 12,14A3,3 0 0,1 9,11V5A3,3 0 0,1 12,2M19,11C19,14.53 16.39,17.44 13,17.93V21H11V17.93C7.61,17.44 5,14.53 5,11H7A5,5 0 0,0 12,16A5,5 0 0,0 17,11H19Z",
  },
  {
    key: "aktivitaet",
    label: "Aktivität",
    // mdiClockOutline
    icon: "M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z",
  },
  {
    key: "halbwertszeit",
    label: "Halbwertszeit",
    // mdiTimerSand
    icon: "M6,2H18V8H18V8L14,12L18,16V16H18V22H6V16H6V16L10,12L6,8V8H6V2M16,16.5L12,12.5L8,16.5V20H16V16.5M12,11.5L16,7.5V4H8V7.5L12,11.5Z",
  },
];

export const DEFAULT_TAB = OVERVIEW_TABS[0]!.key;

export function resolveTab(key?: string | null): string {
  return OVERVIEW_TABS.some((t) => t.key === key) ? key! : DEFAULT_TAB;
}

// First tab keeps the clean /kiosk URL; the rest carry ?tab=.
export function tabHref(key: string): string {
  return key === DEFAULT_TAB ? "/kiosk" : `/kiosk?tab=${key}`;
}

// The Wörter tab opened on the keyword trends for a term, for chips that name a
// product or brand elsewhere in the kiosk.
export function trendsHref(term: string): string {
  return `/kiosk?tab=woerter&kw=${encodeURIComponent(term)}`;
}
