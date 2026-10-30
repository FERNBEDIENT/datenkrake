import Link from "next/link";
import type { UploadRhythm, UploadRhythmChannel } from "@/lib/api";
import { UploadCompare } from "./uploads/UploadCompare";
import { RegularityTable } from "./uploads/RegularityTable";
import { chanColor, fmtClock, DOW_FULL } from "./uploads/rhythm";
import { fmtRate, fmtPct, NBSP } from "@/lib/fmt";

// Cross-channel upload-rhythm leaderboard, extracted from the old /kiosk/uploads
// route so it can fold into the Overview "Aktivität" tab. Presentation only — the
// caller fetches api.uploadRhythm() and passes the response.

// Pick the channel that maximises `key` among eligible channels (ties broken by
// upload count, so a thinly-sampled channel never edges out a well-tracked one).
function leader(
  rows: UploadRhythmChannel[],
  key: (c: UploadRhythmChannel) => number,
): UploadRhythmChannel | null {
  let best: UploadRhythmChannel | null = null;
  let bestV = -Infinity;
  for (const c of rows) {
    const v = key(c);
    if (v > bestV || (v === bestV && best && c.n > best.n)) {
      best = c;
      bestV = v;
    }
  }
  return best;
}

function Winner({
  category,
  channel,
  metric,
  context,
}: {
  category: string;
  channel: UploadRhythmChannel | null;
  metric: string;
  context: string;
}) {
  if (!channel) return null;
  // the card names a channel, so a tap opens it
  return (
    <Link className="k-winner k-winner-link" href={`/kiosk/c/${channel.id}`}>
      <span className="k-winner-cat">{category}</span>
      <span className="k-winner-name">
        <span className="k-winner-dot" style={{ background: chanColor(channel.id) }} />
        {channel.title ?? channel.id}
      </span>
      <span className="k-winner-metric">{metric}</span>
      <span className="k-winner-ctx">{context}</span>
    </Link>
  );
}

export function RhythmLeaderboard({ rhythm }: { rhythm: UploadRhythm }) {
  // Leaderboard and ranking table stay all-time; the comparison card below carries
  // its own period selector over the full per-period bundle.
  const all = rhythm.periods.all;
  const eligible = all.filter((c) => c.n >= rhythm.minUploads);
  if (eligible.length === 0) return null;

  const mostRegular = leader(eligible, (c) => c.regularityScore);
  const mostScheduled = leader(eligible, (c) => c.scheduleScore);
  const mostPunctual = leader(eligible, (c) => c.onQuarterPct);
  const mostFrequent = leader(eligible, (c) => c.uploadsPerWeek);

  return (
    <>
      <section className="k-card">
        <div className="k-card-h"><span>Upload-Rhythmus: die Sieger</span></div>
        <p className="k-card-note">
          Wer lädt am verlässlichsten hoch? Regelmäßigkeit misst, wie gleichmäßig die Abstände sind,
          feste Sendezeit, wie eng die Uhrzeit gebündelt ist. Alle Zeiten Europe/Berlin.
        </p>
        <div className="k-winners">
          <Winner
            category="Konstantester Takt"
            channel={mostRegular}
            metric={mostRegular ? `${mostRegular.regularityScore}/100` : ""}
            context={
              mostRegular?.medianGapDays != null
                ? `alle ${fmtRate(mostRegular.medianGapDays)} Tage ein Video`
                : "gleichmäßigste Abstände"
            }
          />
          <Winner
            category="Festeste Sendezeit"
            channel={mostScheduled}
            metric={mostScheduled ? `${mostScheduled.scheduleScore}/100` : ""}
            context={
              mostScheduled
                ? `meist um ${fmtClock(mostScheduled.typicalHour)} ± ${fmtRate(mostScheduled.hourSpreadHours)}${NBSP}Std.`
                : "engste Uhrzeit"
            }
          />
          <Winner
            category="Pünktlich getaktet"
            channel={mostPunctual}
            metric={mostPunctual ? fmtPct(mostPunctual.onQuarterPct) : ""}
            context="landen exakt auf :00 / :15 / :30 / :45"
          />
          <Winner
            category="Fleißigster Kanal"
            channel={mostFrequent}
            metric={mostFrequent ? `${fmtRate(mostFrequent.uploadsPerWeek)}/Woche` : ""}
            context={mostFrequent ? `meist ${DOW_FULL[mostFrequent.topDow - 1]}s` : "höchste Frequenz"}
          />
        </div>
      </section>

      <section className="k-card">
        <div className="k-card-h"><span>Rangliste nach Regelmäßigkeit</span></div>
        <RegularityTable channels={eligible} />
      </section>

      <UploadCompare periods={rhythm.periods} />
    </>
  );
}
