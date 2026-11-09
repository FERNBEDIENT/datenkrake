// Per-channel view tabs, mirroring the cross-channel OVERVIEW_TABS in overviewTabs.ts.
// Shared by the channel server page (which renders the active panel) and the client
// tab bar in the top app bar. Icons are MDI paths, the same set Home Assistant uses.

export type ChannelTab = { key: string; label: string; icon: string };

// Maps (thumbnail/brand/term graphs) are gated off in prod (MAPS_ENABLED=0) to
// avoid OOM-heavy recompute, so the tab would otherwise show a permanent "wird
// noch analysiert". Hide it unless the build explicitly opts in. Inlined at build
// time, so the server page and the client tab bar agree.
const MAPS_ENABLED = process.env.NEXT_PUBLIC_MAPS_ENABLED === "1";
// Ideen calls an LLM through the API's OpenRouter key. A build for an API without
// one switches the tab off (NEXT_PUBLIC_IDEAS_ENABLED=0), or its only button ends in
// an error; prod has a key, so it is on unless told otherwise.
const IDEAS_ENABLED = process.env.NEXT_PUBLIC_IDEAS_ENABLED !== "0";

const ALL_CHANNEL_TABS: ChannelTab[] = [
  {
    key: "ueberblick",
    label: "Überblick",
    // mdiViewDashboard
    icon: "M13,3V9H21V3M13,21H21V11H13M3,21H11V15H3M3,13H11V3H3V13Z",
  },
  {
    key: "videos",
    label: "Alle Videos",
    // mdiPlayBoxMultiple
    icon: "M16,4H22V10H20V6H16V4M2,4H8V6H4V10H2V4M20,14H22V20H16V18H20V14M4,14V18H8V20H2V14H4M10,7L15,12L10,17V7Z",
  },
  {
    key: "shorts",
    label: "Shorts",
    // mdiCellphonePlay — short-form vertical video
    icon: "M19,1H9C7.89,1 7,1.89 7,3V7H9V4H19V20H9V17H7V21A2,2 0 0,0 9,23H19A2,2 0 0,0 21,21V3C21,1.89 20.1,1 19,1M7,9V11H4V13H7V15L10,12L7,9Z",
  },
  {
    key: "posts",
    label: "Posts",
    // mdiPostOutline — community posts
    icon: "M20,5V19H4V5H20M20,3H4A2,2 0 0,0 2,5V19A2,2 0 0,0 4,21H20A2,2 0 0,0 22,19V5A2,2 0 0,0 20,3M18,15H6V17H18V15M10,7H6V13H10V7M12,9H18V7H12V9M18,11H12V13H18V11Z",
  },
  {
    key: "inhalt",
    label: "Inhalt",
    // mdiPulse — the "most replayed" replay-intensity pulse
    icon: "M3,13H5.79L10.1,4.79L11.28,13.75L14.5,9.66L17.83,13H21V15H17L14.67,12.33L9.92,18.43L8.94,11.47L7,15H3V13Z",
  },
  {
    key: "rhythmus",
    label: "Upload-Rhythmus",
    // mdiCalendarClock
    icon: "M15,13H16.5V15.82L18.94,17.23L18.19,18.53L15,16.69V13M19,8H5V19H9.67C9.24,18.09 9,17.07 9,16A7,7 0 0,1 16,9C17.07,9 18.09,9.24 19,9.67V8M5,21C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3H6V1H8V3H16V1H18V3H19A2,2 0 0,1 21,5V11.1C22.24,12.36 23,14.09 23,16A7,7 0 0,1 16,23C14.09,23 12.36,22.24 11.1,21H5M16,11.15A4.85,4.85 0 0,0 11.15,16C11.15,18.68 13.32,20.85 16,20.85A4.85,4.85 0 0,0 20.85,16C20.85,13.32 18.68,11.15 16,11.15Z",
  },
  {
    key: "maps",
    label: "Maps",
    // mdiMap
    icon: "M15,19L9,16.89V5L15,7.11M20.5,3C20.44,3 20.39,3 20.34,3L15,5.1L9,3L3.36,4.9C3.15,4.97 3,5.15 3,5.38V20.5A0.5,0.5 0 0,0 3.5,21C3.55,21 3.61,21 3.66,20.97L9,18.9L15,21L20.64,19.1C20.85,19 21,18.85 21,18.62V3.5A0.5,0.5 0 0,0 20.5,3Z",
  },
  {
    key: "werbung",
    label: "Werbung",
    // mdiCash
    icon: "M5,6H23V18H5V6M14,9A3,3 0 0,1 17,12A3,3 0 0,1 14,15A3,3 0 0,1 11,12A3,3 0 0,1 14,9M9,8A2,2 0 0,1 7,10V14A2,2 0 0,1 9,16H19A2,2 0 0,1 21,14V10A2,2 0 0,1 19,8H9M1,10H3V20H19V22H1V10Z",
  },
  {
    key: "ideen",
    label: "Ideen",
    // mdiLightbulbOnOutline
    icon: "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21M12,4A5,5 0 0,1 17,9C17,11.05 15.77,12.81 14,13.58V16H10V13.58C8.23,12.81 7,11.05 7,9A5,5 0 0,1 12,4Z",
  },
];

export const CHANNEL_TABS: ChannelTab[] = ALL_CHANNEL_TABS.filter(
  (t) => (t.key !== "maps" || MAPS_ENABLED) && (t.key !== "ideen" || IDEAS_ENABLED),
);

export const DEFAULT_CHANNEL_TAB = CHANNEL_TABS[0]!.key;

export function resolveChannelTab(key?: string | null): string {
  return CHANNEL_TABS.some((t) => t.key === key) ? key! : DEFAULT_CHANNEL_TAB;
}

// First tab keeps the clean /kiosk/c/<id> URL; the rest carry ?tab=.
export function channelTabHref(id: string, key: string): string {
  return key === DEFAULT_CHANNEL_TAB ? `/kiosk/c/${id}` : `/kiosk/c/${id}?tab=${key}`;
}
