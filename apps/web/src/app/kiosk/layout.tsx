import type { ReactNode } from "react";
import { Roboto } from "next/font/google";
import { type ChannelRow } from "@/lib/api";
import { visibleChannels } from "@/lib/kioskChannels";
import { KioskShell } from "./KioskShell";
import { DISPLAY_BOOT_SCRIPT } from "./kioskDisplay";
import "./touch-a-shell.css";
import "./touch-d-charts.css";
import "./touch-b-overview.css";
import "./touch-c-channel.css";
import "./touch-e-funfacts.css";
import "./touch-f-lights.css";

export const dynamic = "force-dynamic";

// Home Assistant ships Roboto as its UI font; load the same weights so the kiosk
// chrome matches the HA frontend exactly.
const roboto = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

// Public, no-auth, touch-TV kiosk. Rendered as a fixed full-screen shell that
// covers the admin chrome from the root layout, so it stands alone on a wall display.
export default async function KioskLayout({ children }: { children: ReactNode }) {
  // Channels hidden from the kiosk are dropped here, which is enough for the
  // sidebar, the header count, the account dialog and the fake-HA settings
  // sections — they all derive from this one array.
  let channels: ChannelRow[] = [];
  try {
    channels = await visibleChannels();
  } catch {
    channels = [];
  }
  return (
    <>
      {/* per-device display settings, applied before the kiosk markup paints (kioskDisplay.ts) */}
      <script dangerouslySetInnerHTML={{ __html: DISPLAY_BOOT_SCRIPT }} />
      <KioskShell channels={channels} fontClass={roboto.variable}>
        {children}
      </KioskShell>
    </>
  );
}
