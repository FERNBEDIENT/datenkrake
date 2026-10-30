import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtDateTime, fmtRate } from "@/lib/fmt";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BarsV, HBars, SentimentBar } from "@/components/KioskCharts";
import { assertChannelVisible } from "@/lib/kioskChannels";

export const dynamic = "force-dynamic";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

// "2024-03" -> "Mär 24"
const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
function monthLabel(key: string): string {
  const [y, m] = key.split("-");
  const mi = Number(m) - 1;
  return `${MONTHS[mi] ?? m} ${y?.slice(2) ?? ""}`;
}

export default async function FanDetailPage({ params }: { params: Promise<{ id: string; fanId: string }> }) {
  const { id, fanId } = await params;
  // Hidden from the kiosk (dashboard setting) — the admin /c/<id> still works.
  await assertChannelVisible(id);
  const [chan, detail] = await Promise.all([safe(api.channel(id)), safe(api.superfanDetail(id, fanId))]);

  if (!detail || detail.status !== "ok") notFound();

  const channelTitle = chan?.channel.title ?? id;
  const a = detail.author;
  const name = a.authorName ?? "(anonym)";
  const neutralPct = Math.max(0, 100 - a.positivePct - a.negativePct);

  const monthBars = detail.monthly.map((m) => ({ label: monthLabel(m.month), value: m.count }));
  const videoBars = detail.byVideo.slice(0, 12).map((v) => ({
    id: v.videoId,
    label: v.title ?? v.videoId,
    value: v.count,
  }));

  return (
    <div className="k-page" data-kpage="fan">
      <div className="k-hero">
        <Link href={`/kiosk/c/${id}/fans`} className="k-back">← Superfans · {channelTitle}</Link>
        <h1>{name}</h1>
        <p>
          {fmtNum(a.comments)} Kommentare unter {fmtNum(a.videos)} Videos · vom {fmtDateTime(a.firstSeen, { time: false })} bis {fmtDateTime(a.lastSeen, { time: false })}
          {a.authorChannelId.startsWith("UC") ? (
            <>
              {" · "}
              <a href={`https://www.youtube.com/channel/${a.authorChannelId}`} target="_blank" rel="noreferrer">
                ↗ Kanal
              </a>
            </>
          ) : null}
        </p>
      </div>

      <div className="k-tiles">
        <div className="k-tile">
          <div className="v">{fmtNum(a.comments)}</div>
          <div className="l">Kommentare</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(a.videos)}</div>
          <div className="l">Videos</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtShort(a.totalLikes)}</div>
          <div className="l">Likes gesamt</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtRate(a.avgLikes)}</div>
          <div className="l">ø Likes/Komm.</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(a.hearted)}</div>
          <div className="l">vom Creator ♥</div>
        </div>
      </div>

      <div className="k-grid-2">
        <section className="k-card">
          <div className="k-card-h"><span>Stimmung der Kommentare</span></div>
          <SentimentBar positivePct={a.positivePct} neutralPct={neutralPct} negativePct={a.negativePct} />
        </section>

        {videoBars.length > 0 && (
          <section className="k-card">
            <div className="k-card-h"><span>Worunter kommentiert wird</span></div>
            <HBars data={videoBars} href={(vid) => `/kiosk/v/${vid}`} />
          </section>
        )}
      </div>

      {monthBars.length > 1 && (
        <section className="k-card">
          <div className="k-card-h"><span>Aktivität über Zeit</span></div>
          <BarsV data={monthBars} fmt={fmtNum} />
          <p className="k-card-note">
            Kommentare pro Monat, geschätzt aus den relativen Zeitangaben von YouTube („vor 3 Monaten"). Nur Angaben bis
            Monatsgenauigkeit fließen ein.
          </p>
        </section>
      )}

      <section className="k-card">
        <div className="k-card-h">
          <span>Kommentare</span>
          <span className="k-card-note" style={{ margin: 0 }}>nach Likes sortiert</span>
        </div>
        <div className="k-comments k-comments-2col">
          {detail.comments.map((cm) => (
            // the whole comment opens its video: one line of title was a 22 px target
            <Link className="k-comment k-comment-link" key={cm.id} href={`/kiosk/v/${cm.videoId}`}>
              <div className="k-comment-top">
                <span className="k-comment-author">{cm.videoTitle ?? cm.videoId}</span>
                <span className="k-comment-likes">
                  {fmtShort(cm.likes)} ♥{cm.isHearted ? " ·💗" : ""}
                </span>
              </div>
              <div className="k-comment-text">{cm.text}</div>
              <div className="k-comment-meta">
                {cm.replyLevel > 0 ? "Antwort" : "Kommentar"}
                {cm.replies > 0 ? ` · ${fmtNum(cm.replies)} Antworten` : ""}
                {cm.postedAt ? ` · ${fmtDateTime(cm.postedAt)}` : ""}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
