// Per-channel view tabs, mirroring the cross-channel OVERVIEW_TABS in overviewTabs.ts.
// Shared by the channel server page (which renders the active panel) and the client
// tab bar in the top app bar. Icons are MDI paths, the same set Home Assistant uses.

export type ChannelTab = { key: string; label: string; icon: string };

export const CHANNEL_TABS: ChannelTab[] = [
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

export const DEFAULT_CHANNEL_TAB = CHANNEL_TABS[0]!.key;

export function resolveChannelTab(key?: string | null): string {
  return CHANNEL_TABS.some((t) => t.key === key) ? key! : DEFAULT_CHANNEL_TAB;
}

// First tab keeps the clean /kiosk/c/<id> URL; the rest carry ?tab=.
export function channelTabHref(id: string, key: string): string {
  return key === DEFAULT_CHANNEL_TAB ? `/kiosk/c/${id}` : `/kiosk/c/${id}?tab=${key}`;
}
