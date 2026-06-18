import { api } from "@/lib/api";
import { SponsorSettings } from "./SponsorSettings";

export const dynamic = "force-dynamic";

// Settings page: pick which whitelisted brands the kiosk "Wer sponsert das Video?"
// quiz may use — both as the correct answer and as decoys. The brand list itself
// lives in code (apps/api/src/sponsors-config.ts); this only toggles them on/off.
export default async function SponsorSettingsPage() {
  const { sponsors } = await api.sponsorConfig();
  const active = sponsors.filter((s) => s.enabled).length;

  return (
    <>
      <div className="page-head">
        <h1>Quiz-Sponsoren</h1>
        <span className="sub">
          {active} von {sponsors.length} Marken aktiv · steuert das Sponsor-Quiz im Kiosk
        </span>
      </div>

      {sponsors.length === 0 ? (
        <p className="empty">Keine Sponsoren in der Whitelist.</p>
      ) : (
        <SponsorSettings initial={sponsors} />
      )}
    </>
  );
}
