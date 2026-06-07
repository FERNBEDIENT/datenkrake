import type { ReactNode } from "react";
import { Roboto } from "next/font/google";
import { api, type ChannelRow } from "@/lib/api";
import { KioskShell } from "./KioskShell";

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
  let channels: ChannelRow[] = [];
  try {
    channels = (await api.channels()).channels;
  } catch {
    channels = [];
  }
  return (
    <KioskShell channels={channels} fontClass={roboto.variable}>
      {children}
    </KioskShell>
  );
}
