import { api, type UploadRhythmChannel } from "@/lib/api";
import { fmtNum } from "@/lib/fmt";
import { UploadCompare } from "./UploadCompare";
import { RegularityTable } from "./RegularityTable";
import { chanColor, fmtClock, DOW_FULL } from "./rhythm";

export const dynamic = "force-dynamic";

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
  return (
    <div className="k-winner">
      <span className="k-winner-cat">{category}</span>
      <span className="k-winner-name">
        <span className="k-winner-dot" style={{ background: chanColor(channel.id) }} />
        {channel.title ?? channel.id}
      </span>
      <span className="k-winner-metric">{metric}</span>
      <span className="k-winner-ctx">{context}</span>
    </div>
  );
}

export default async function KioskUploadsPage() {
  const rhythm = await api.uploadRhythm();
  const all = rhythm.channels;
  const eligible = all.filter((c) => c.n >= rhythm.minUploads);

  const mostRegular = leader(eligible, (c) => c.regularityScore);
  const mostScheduled = leader(eligible, (c) => c.scheduleScore);
  const mostPunctual = leader(eligible, (c) => c.onQuarterPct);
  const mostFrequent = leader(eligible, (c) => c.uploadsPerWeek);

  // Scene-wide headline numbers.
  const totalUploads = all.reduce((a, c) => a + c.n, 0);
  const avgPerWeek =
    eligible.length > 0
      ? eligible.reduce((a, c) => a + c.uploadsPerWeek, 0) / eligible.length
      : 0;
  const weekendShare =
    totalUploads > 0
      ? (all.reduce((a, c) => a + (c.weekendPct / 100) * c.n, 0) / totalUploads) * 100
      : 0;

  return (
    <div className="k-page">
      <div className="k-hero">
        <h1>Wann lädt wer hoch?</h1>
        <p>
          Der Upload-Rhythmus der Szene: wie oft, zu welcher Uhrzeit, mit welchem Abstand — und wie
          verlässlich. Je gleichmäßiger die Abstände, desto höher die Regelmäßigkeit; je enger die
          Uhrzeit gebündelt ist, desto eher wirkt der Kanal getaktet statt zufällig. Alle Zeiten in
          Europe/Berlin. Unten kannst du beliebige Kanäle auswählen und direkt vergleichen.
        </p>
      </div>

      <div className="k-tiles">
        <div className="k-tile">
          <div className="v">{fmtNum(all.length)}</div>
          <div className="l">Kanäle mit Upload-Daten</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(totalUploads)}</div>
          <div className="l">datierte Uploads</div>
        </div>
        <div className="k-tile">
          <div className="v">{avgPerWeek.toFixed(1)}</div>
          <div className="l">Uploads/Woche (Ø Kanal)</div>
        </div>
        <div className="k-tile">
          <div className="v">{Math.round(weekendShare)}%</div>
          <div className="l">am Wochenende</div>
        </div>
      </div>

      <section className="k-card">
        <div className="k-card-h"><span>Die Sieger</span></div>
        <div className="k-winners">
          <Winner
            category="Konstantester Takt"
            channel={mostRegular}
            metric={mostRegular ? `${mostRegular.regularityScore}/100` : ""}
            context={
              mostRegular?.medianGapDays != null
                ? `alle ${mostRegular.medianGapDays.toFixed(1)} Tage ein Video`
                : "gleichmäßigste Abstände"
            }
          />
          <Winner
            category="Festeste Sendezeit"
            channel={mostScheduled}
            metric={mostScheduled ? `${mostScheduled.scheduleScore}/100` : ""}
            context={
              mostScheduled
                ? `meist um ${fmtClock(mostScheduled.typicalHour)} ± ${mostScheduled.hourSpreadHours.toFixed(1)} h`
                : "engste Uhrzeit"
            }
          />
          <Winner
            category="Pünktlich getaktet"
            channel={mostPunctual}
            metric={mostPunctual ? `${Math.round(mostPunctual.onQuarterPct)}%` : ""}
            context="landen exakt auf :00 / :15 / :30 / :45"
          />
          <Winner
            category="Fleißigster Kanal"
            channel={mostFrequent}
            metric={mostFrequent ? `${mostFrequent.uploadsPerWeek.toFixed(1)}/Wo` : ""}
            context={
              mostFrequent
                ? `meist ${DOW_FULL[mostFrequent.topDow - 1]}s`
                : "höchste Frequenz"
            }
          />
        </div>
      </section>

      <section className="k-card">
        <div className="k-card-h"><span>Rangliste nach Regelmäßigkeit</span></div>
        <p className="k-card-note">
          Regelmäßigkeit misst, wie gleichmäßig die Abstände zwischen den Uploads sind (100 = wie ein
          Uhrwerk). Feste Zeit misst, wie eng die Uhrzeit gebündelt ist (100 = immer dieselbe Minute,
          0 = über den Tag verstreut).
        </p>
        <RegularityTable channels={eligible} />
      </section>

      <UploadCompare channels={all} />
    </div>
  );
}
