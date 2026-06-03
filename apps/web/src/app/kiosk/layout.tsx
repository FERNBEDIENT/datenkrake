import type { ReactNode } from "react";
import { api, type ChannelRow } from "@/lib/api";
import { KioskShell } from "./KioskShell";

export const dynamic = "force-dynamic";

// Public, no-auth, touch-TV kiosk. Rendered as a fixed full-screen shell that
// covers the admin chrome from the root layout, so it stands alone on a wall display.
export default async function KioskLayout({ children }: { children: ReactNode }) {
  let channels: ChannelRow[] = [];
  try {
    channels = (await api.channels()).channels;
  } catch {
    channels = [];
  }
  return <KioskShell channels={channels}>{children}</KioskShell>;
}
