import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtPct } from "@/lib/fmt";
import { topShare } from "@/lib/lorenz";
import Link from "next/link";
import { HBars } from "@/components/KioskCharts";
import { ParetoBars } from "@/components/KioskStats";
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

  const channelTitle = chan?.channel.title ?? id;

  // The superfans endpoint failing is no reason to drop the visitor on a 404.
  if (!fans) {
    return (
      <div className="k-page" data-kpage="fans">
        <div className="k-hero">
          <Link href={`/kiosk/c/${id}`} className="k-back">← {channelTitle}</Link>
          <h1>Superfans</h1>
        </div>
        <section className="k-card">
          <p className="k-empty">Noch keine Superfans erfasst.</p>
        </section>
      </div>
    );
  }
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
          Sie schreiben {fmtNum(fans.totalComments)} Kommentare, {fmtPct(fans.commentShare * 100)} aller{" "}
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
        {topShare(fans.lorenz, 0.1) != null && (
          <div className="k-tile">
            <div className="v">{fmtPct(topShare(fans.lorenz, 0.1)! * 100)}</div>
            <div className="l">ihrer Kommentare von den aktivsten 10&#8239;%</div>
          </div>
        )}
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
            {(() => {
              const slices = [10, 20, 50]
                .map((t) => ({ topPct: t, shareOfTotal: topShare(fans.lorenz, t / 100), count: Math.round((superfans.length * t) / 100) }))
                .filter((x): x is { topPct: number; shareOfTotal: number; count: number } => x.shareOfTotal != null);
              return slices.length > 0 ? (
                <section className="k-card">
                  <div className="k-card-h"><span>Wenige schreiben das meiste</span></div>
                  <p className="k-card-note">So viel der Kommentare aller Superfans kommt von den aktivsten.</p>
                  <ParetoBars slices={slices} unit="Superfans" metric="Kommentare" />
                </section>
              ) : null;
            })()}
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
