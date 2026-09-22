import { api } from "@/lib/api";
import { KioskChannelSettings } from "./KioskChannelSettings";

export const dynamic = "force-dynamic";

// Settings page: pick which tracked channels the public kiosk shows. Built for the
// venue monitors — a channel switched off here disappears from the kiosk sidebar,
// from every per-channel chart and leaderboard, from all games, and its own kiosk
// pages 404. The dashboard itself keeps listing every channel; only the kiosk is
// filtered. Aggregate totals (Gesamt-Views, Wort-Maps, Kommentar-Korpus) still
// include hidden channels — their name just never appears.
export default async function KioskChannelSettingsPage() {
  const { channels } = await api.kioskChannelConfig();
  const visible = channels.filter((c) => c.visible).length;

  return (
    <>
      <div className="page-head">
        <h1>Kiosk-Kanäle</h1>
        <span className="sub">
          {visible} von {channels.length} Kanälen im Kiosk sichtbar · Änderungen erscheinen auf den
          Monitoren innerhalb von ~10 Minuten
        </span>
      </div>

      {channels.length === 0 ? (
        <p className="empty">Noch keine Kanäle erfasst.</p>
      ) : (
        <KioskChannelSettings initial={channels} />
      )}
    </>
  );
}
