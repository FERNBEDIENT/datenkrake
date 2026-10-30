import type { UploadSuccess as UploadSuccessData, UploadSuccessBucket } from "@/lib/api";
import { BigStat, StatGrid } from "@/components/KioskStats";
import { fmtNum, NBSP } from "@/lib/fmt";

// "Erfolg vs. Upload-Zeit" card for the Aktivität tab. Presentation only — the
// caller fetches api.uploadSuccess() and passes the response. Success is a
// video's view percentile within its own channel and upload year (50 = the
// channel's median that year), bucketed by upload weekday × daypart. See
// apps/api/src/upload-success.ts for the methodology.

const DOW = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const DOW_FULL = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const BLOCKS = ["Nacht", "Vormittag", "Nachmittag", "Abend"];
const BLOCK_HOURS = ["0–5", "6–11", "12–17", "18–23"];

// A bucket is only trustworthy once a handful of videos land in it.
const MIN_CELL = 4;
const MIN_BUCKET = 8;

// Pick the eligible bucket with the highest / lowest score (ties broken by n so a
// thinly-filled bucket never edges out a well-sampled one).
function extreme(buckets: UploadSuccessBucket[], dir: "max" | "min"): UploadSuccessBucket | null {
  let best: UploadSuccessBucket | null = null;
  for (const b of buckets) {
    if (b.n < MIN_BUCKET) continue;
    if (!best) { best = b; continue; }
    const better = dir === "max" ? b.score > best.score : b.score < best.score;
    const tie = b.score === best.score && b.n > best.n;
    if (better || tie) best = b;
  }
  return best;
}

// Diverging cell colour: above the channel median tilts green, below tilts red,
// intensity scales with the distance from 50.
// Colour and strength go out as custom properties: the wall layout fades the whole
// cell (figure included), the portrait touchscreen fades only the tint behind it.
function cellStyle(score: number, n: number): React.CSSProperties {
  if (n < MIN_CELL) return { "--tint": "var(--bg-soft, rgba(255,255,255,0.02))", "--o": 1 } as React.CSSProperties;
  const dist = Math.min(1, Math.abs(score - 50) / 35);
  const color = score >= 50 ? "var(--good)" : "var(--bad)";
  return { "--tint": color, "--o": dist * 0.85 + 0.12 } as React.CSSProperties;
}

export function UploadSuccess({ data }: { data: UploadSuccessData }) {
  if (data.n < 30) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Erfolg vs. Upload-Zeit</span></div>
        <p className="k-empty">
          Noch zu wenige Videos mit Aufruf-Daten, um den Zusammenhang von Upload-Zeit und Erfolg
          verlässlich zu zeigen.
        </p>
      </section>
    );
  }

  const bestDow = extreme(data.byDow, "max");
  const worstDow = extreme(data.byDow, "min");
  const bestBlock = extreme(data.byBlock, "max");
  const spread = bestDow && worstDow ? bestDow.score - worstDow.score : null;

  // Index the grid for O(1) cell lookup: key = dow*4 + block.
  const cell = new Map(data.grid.map((c) => [c.dow * 4 + c.block, c]));

  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>Erfolg vs. Upload-Zeit</span>
        <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(data.n)} Videos · {fmtNum(data.channels)} Kanäle</span>
      </div>
      <p className="k-card-note">
        Nicht die rohen Aufrufe (die hängen an Kanalgröße und Alter), sondern wie ein Video im
        eigenen Kanal und Upload-Jahr abschneidet: 50 heißt, es ist besser als die Hälfte der anderen
        Videos des Kanals. Eingefärbt nach Wochentag und Tageszeit des Uploads.
      </p>

      <StatGrid>
        {bestDow && (
          <BigStat
            value={DOW_FULL[bestDow.key - 1]!}
            label="bester Upload-Tag"
            context={`Videos vom ${DOW_FULL[bestDow.key - 1]} sind im Schnitt besser als ${Math.round(bestDow.score)}\u202f% der Videos ihres Kanals.`}
            tone="good"
          />
        )}
        {bestBlock && (
          <BigStat
            value={`${BLOCKS[bestBlock.key]} (${BLOCK_HOURS[bestBlock.key]})`}
            label="beste Tageszeit"
            context={`Uploads ${BLOCKS[bestBlock.key]?.toLowerCase()}s sind im Schnitt besser als ${Math.round(bestBlock.score)}\u202f% der Videos ihres Kanals.`}
            tone="accent"
          />
        )}
        {spread != null && (
          <BigStat
            value={`${Math.round(spread)}${NBSP}Punkte`}
            label="Spanne zwischen den Tagen"
            context={spread >= 10
              ? "Der Upload-Tag macht messbar einen Unterschied."
              : "Der Upload-Tag macht kaum einen Unterschied."}
          />
        )}
      </StatGrid>

      {/* sizes live in CSS (.k-success-*), so the portrait touchscreen can enlarge them */}
      <div className="k-success-grid">
        <table>
          <thead>
            <tr>
              <th className="k-success-corner" />
              {BLOCKS.map((b, i) => (
                <th key={b} className="k-success-col">
                  {b}<br /><span className="k-success-hours">{BLOCK_HOURS[i]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DOW.map((d, di) => {
              const dow = di + 1;
              return (
                <tr key={d}>
                  <td className="k-success-dow">{d}</td>
                  {BLOCKS.map((_, b) => {
                    const c = cell.get(dow * 4 + b);
                    const n = c?.n ?? 0;
                    const score = c?.score ?? 0;
                    return (
                      <td key={b} className="k-success-cell">
                        <div
                          className="k-success-box"
                          style={cellStyle(score, n)}
                          title={n >= MIN_CELL ? `${DOW_FULL[di]} ${BLOCKS[b]}: ${Math.round(score)} von 100 (${fmtNum(n)} Videos)` : `${DOW_FULL[di]} ${BLOCKS[b]}: zu wenige Videos`}
                        >
                          <span className="k-success-val">
                            {n >= MIN_CELL ? Math.round(score) : ""}
                            {/* what the hover title says, for a screen without hover */}
                            {n >= MIN_CELL && <span className="k-tap-only"> · {fmtNum(n)} Videos</span>}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="k-card-note" style={{ margin: "12px 0 0" }}>
        Die Zahl sagt, besser als wie viel Prozent der Videos ihres Kanals die zu dieser Zeit
        hochgeladenen Videos im Schnitt sind. Grün über 50, rot darunter. Leere Felder: zu wenige Videos.
        Ein Zusammenhang, keine Ursache: Upload-Gewohnheiten und Themen hängen zusammen.
      </p>
    </section>
  );
}
