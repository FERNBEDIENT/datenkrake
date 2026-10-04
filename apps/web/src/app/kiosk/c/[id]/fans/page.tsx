import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtDec, fmtPct } from "@/lib/fmt";
import { notFound } from "next/navigation";
import Link from "next/link";
import { HBars, LorenzCurve } from "@/components/KioskCharts";
import { assertChannelVisible } from "@/lib/kioskChannels";

export const dynamic = "force-dynamic";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

export default async function FansPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Hidden from the kiosk (dashboard setting) — the admin /c/<id> still works.
  await assertChannelVisible(id);
  const [chan, fans] = await Promise.all([safe(api.channel(id)), safe(api.channelSuperfans(id))]);

  if (!fans) notFound();

  const channelTitle = chan?.channel.title ?? id;
  const superfans = fans.superfans;

  // Top fans as horizontal bars (by comment count), each linking to its detail.
  // The roster itself is ranked by distinct videos engaged; re-sort by comments here
  // so the bar lengths/labels are monotonic and match what's shown.
  const topBars = [...superfans]
    .sort((a, b) => b.comments - a.comments)
    .slice(0, 20)
    .map((f) => ({
      id: f.authorChannelId,
      label: f.authorName ?? "(anonym)",
      value: f.comments,
    }));

  return (
    <div className="k-page" data-kpage="fans">
      <div className="k-hero">
        <Link href={`/kiosk/c/${id}`} className="k-back">← {channelTitle}</Link>
        <h1>Superfans</h1>
        <p>
          {fmtNum(fans.superfanCount)} Zuschauer haben unter mindestens {fmtNum(fans.minVideos)} der{" "}
          {fmtNum(fans.capturedVideos)} erfassten Videos kommentiert (≥{fmtPct(fans.minShare * 100, { digits: 0 })} des Katalogs).
          Sie schreiben {fmtNum(fans.totalComments)} Kommentare — {fmtPct(fans.commentShare * 100)} aller{" "}
          {fmtNum(fans.channelTotalComments)} erfassten Kommentare.
        </p>
      </div>

      <div className="k-tiles">
        <div className="k-tile">
          <div className="v">{fmtNum(fans.superfanCount)}</div>
          <div className="l">Superfans</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtShort(fans.totalComments)}</div>
          <div className="l">ihre Kommentare</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtPct(fans.commentShare * 100)}</div>
          <div className="l">aller Kommentare</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtShort(fans.totalLikes)}</div>
          <div className="l">Likes gesammelt</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtDec(fans.gini, 2)}</div>
          <div className="l">Gini (Aktivität)</div>
        </div>
      </div>

      {superfans.length === 0 ? (
        <section className="k-card">
          <p className="k-empty">Noch keine Superfans erfasst.</p>
        </section>
      ) : (
        <>
          <div className="k-grid-2">
            {topBars.length > 0 && (
              <section className="k-card">
                <div className="k-card-h"><span>Aktivste Superfans</span></div>
                <HBars data={topBars} href={(fanId) => `/kiosk/c/${id}/fans/${fanId}`} />
              </section>
            )}
            <section className="k-card">
              <div className="k-card-h"><span>Ungleichheit der Aktivität</span></div>
              <LorenzCurve
                points={fans.lorenz}
                gini={fans.gini}
                caption="Verteilung der Kommentare über die Superfans. Je tiefer die Kurve unter der Diagonale, desto stärker tragen wenige Vielschreiber die Diskussion."
              />
            </section>
          </div>

          <section className="k-card">
            <div className="k-card-h">
              <span>Alle Superfans</span>
              <span className="k-card-note" style={{ margin: 0 }}>nach Videos · tippen für Details</span>
            </div>
            <div className="k-ftable">
              <div className="k-ftable-head">
                <span className="k-ft-rank">#</span>
                <span className="k-ft-name">Fan</span>
                <span className="k-ft-num">Videos</span>
                <span className="k-ft-num">Kommentare</span>
                <span className="k-ft-num">Likes</span>
                <span className="k-ft-num">♥ Creator</span>
              </div>
              {superfans.map((f, i) => {
                const share = fans.capturedVideos > 0 ? (f.videos / fans.capturedVideos) * 100 : 0;
                return (
                  <Link className="k-ftrow" key={f.authorChannelId} href={`/kiosk/c/${id}/fans/${f.authorChannelId}`}>
                    <span className="k-ft-rank">{i + 1}</span>
                    <span className="k-ft-name">{f.authorName ?? "(anonym)"}</span>
                    <span className="k-ft-num">
                      {fmtNum(f.videos)}
                      <i className="k-ft-sub">{fmtPct(share)}</i>
                    </span>
                    <span className="k-ft-num">{fmtNum(f.comments)}</span>
                    <span className="k-ft-num">{fmtShort(f.totalLikes)}</span>
                    <span className="k-ft-num k-ft-creator">{f.hearted > 0 ? `${fmtNum(f.hearted)}×` : "·"}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
