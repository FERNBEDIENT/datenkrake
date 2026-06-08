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
  {
    key: "aktivitaet",
    label: "Aktivität",
    // mdiClockOutline
    icon: "M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z",
  },
  {
    key: "werbung",
    label: "Werbung",
    // mdiBullhorn
    icon: "M12,8H4A2,2 0 0,0 2,10V14A2,2 0 0,0 4,16H5V20A1,1 0 0,0 6,21H8A1,1 0 0,0 9,20V16H12L17,20V4L12,8M21.5,12C21.5,13.71 20.54,15.26 19,16V8C20.53,8.75 21.5,10.3 21.5,12Z",
  },
  {
    key: "politik",
    label: "Politik",
    // mdiScaleBalance
    icon: "M12,3C10.73,3 9.6,3.8 9.18,5H3V7H4.95L2,14C1.53,16 3,17 5.5,17C8,17 9.56,16 9,14L6.05,7H9.17C9.5,7.85 10.15,8.5 11,8.83V20H2V22H22V20H13V8.82C13.85,8.5 14.5,7.85 14.82,7H17.95L15,14C14.53,16 16,17 18.5,17C21,17 22.56,16 22,14L19.05,7H21V5H14.82C14.4,3.8 13.27,3 12,3M12,5A1,1 0 0,1 13,6A1,1 0 0,1 12,7A1,1 0 0,1 11,6A1,1 0 0,1 12,5M5.5,10.25L7,14H4L5.5,10.25M18.5,10.25L20,14H17L18.5,10.25Z",
  },
  {
    key: "spiel",
    label: "Rate-Spiel",
    // mdiGamepadVariant
    icon: "M7.97,16L5,19C4.67,19.3 4.23,19.5 3.75,19.5A1.75,1.75 0 0,1 2,17.75V17.5L3,10.12C3.21,7.81 5.14,6 7.5,6H16.5C18.86,6 20.79,7.81 21,10.12L22,17.5V17.75A1.75,1.75 0 0,1 20.25,19.5C19.77,19.5 19.33,19.3 19,19L16.03,16H7.97M7,8V10H5V11H7V13H8V11H10V10H8V8H7M16.5,8A0.75,0.75 0 0,0 15.75,8.75A0.75,0.75 0 0,0 16.5,9.5A0.75,0.75 0 0,0 17.25,8.75A0.75,0.75 0 0,0 16.5,8M14.75,9.75A0.75,0.75 0 0,0 14,10.5A0.75,0.75 0 0,0 14.75,11.25A0.75,0.75 0 0,0 15.5,10.5A0.75,0.75 0 0,0 14.75,9.75M18.25,9.75A0.75,0.75 0 0,0 17.5,10.5A0.75,0.75 0 0,0 18.25,11.25A0.75,0.75 0 0,0 19,10.5A0.75,0.75 0 0,0 18.25,9.75M16.5,11.5A0.75,0.75 0 0,0 15.75,12.25A0.75,0.75 0 0,0 16.5,13A0.75,0.75 0 0,0 17.25,12.25A0.75,0.75 0 0,0 16.5,11.5Z",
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
