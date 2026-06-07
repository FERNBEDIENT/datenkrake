// Cross-channel statistics, grouped into Home-Assistant-style view tabs that
// render in the top app bar. Shared by the server page (which renders the active
// panel) and the client tab bar (which renders the chips). Icons are MDI paths,
// the same set Home Assistant uses for its view tabs.

export type OverviewTab = { key: string; label: string; icon: string };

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
    key: "videos",
    label: "Videos",
    // mdiPlayBoxMultiple
    icon: "M16,4H22V10H20V6H16V4M2,4H8V6H4V10H2V4M20,14H22V20H16V18H20V14M4,14V18H8V20H2V14H4M10,7L15,12L10,17V7Z",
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
