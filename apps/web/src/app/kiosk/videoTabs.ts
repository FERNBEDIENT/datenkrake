// Per-video view tabs, mirroring CHANNEL_TABS in channelTabs.ts and OVERVIEW_TABS
// in overviewTabs.ts. Shared by the video server page (which renders the active
// panel) and the client tab bar in the top app bar. Icons are MDI paths, the same
// set Home Assistant uses.

export type VideoTab = { key: string; label: string; icon: string };

export const VIDEO_TABS: VideoTab[] = [
  {
    key: "ueberblick",
    label: "Überblick",
    // mdiViewDashboard
    icon: "M13,3V9H21V3M13,21H21V11H13M3,21H11V15H3M3,13H11V3H3V13Z",
  },
  {
    key: "inhalt",
    label: "Inhalt",
    // mdiFileDocumentOutline
    icon: "M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z",
  },
  {
    key: "community",
    label: "Community",
    // mdiForum
    icon: "M17,12V3A1,1 0 0,0 16,2H3A1,1 0 0,0 2,3V17L6,13H16A1,1 0 0,0 17,12M21,6H19V15H6V17A1,1 0 0,0 7,18H18L22,22V7A1,1 0 0,0 21,6Z",
  },
  {
    key: "sprache",
    label: "Sprache",
    // mdiCommentQuoteOutline
    icon: "M9,22A1,1 0 0,1 8,21V18H4A2,2 0 0,1 2,16V4C2,2.89 2.9,2 4,2H20A2,2 0 0,1 22,4V16A2,2 0 0,1 20,18H13.9L10.2,21.71C10,21.9 9.75,22 9.5,22V22H9M7,13L9,9H7.5V6.5H10V9L8.5,13H7M12,13L14,9H12.5V6.5H15V9L13.5,13H12Z",
  },
  {
    key: "verlauf",
    label: "Verlauf",
    // mdiHistory
    icon: "M13.5,8H12V13L16.28,15.54L17,14.33L13.5,12.25V8M13,3A9,9 0 0,0 4,12H1L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z",
  },
];

export const DEFAULT_VIDEO_TAB = VIDEO_TABS[0]!.key;

export function resolveVideoTab(key?: string | null): string {
  return VIDEO_TABS.some((t) => t.key === key) ? key! : DEFAULT_VIDEO_TAB;
}

// First tab keeps the clean /kiosk/v/<id> URL; the rest carry ?tab=.
export function videoTabHref(id: string, key: string): string {
  return key === DEFAULT_VIDEO_TAB ? `/kiosk/v/${id}` : `/kiosk/v/${id}?tab=${key}`;
}
