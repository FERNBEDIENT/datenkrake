import { api } from "@/lib/api";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { ChannelsTable } from "./ChannelsTable";

export const dynamic = "force-dynamic";

export default async function ChannelsPage() {
  const { channels } = await api.channels();

  const hidden = channels.filter((c) => c.hidden).length;
  const totalSubs = channels.reduce((a, c) => a + Number(c.subscribers ?? 0), 0);
  const totalVideos = channels.reduce((a, c) => a + Number(c.video_count ?? 0), 0);
  const totalTracked = channels.reduce((a, c) => a + Number(c.tracked_videos ?? 0), 0);

  return (
    <>
      <div className="page-head">
        <h1>Kanäle</h1>
        <span className="sub">
          {channels.length} getrackte Kanäle
          {hidden > 0 && ` · ${hidden} nicht im Kiosk`}
        </span>
      </div>

      {channels.length > 0 && (
        <div className="metric-row">
          <div className="m"><div className="l">Kanäle</div><div className="v">{channels.length}</div></div>
          <div className="m"><div className="l">Abos gesamt</div><div className="v">{fmtShort(totalSubs)}</div></div>
          <div className="m"><div className="l">YouTube-Videos gesamt</div><div className="v">{fmtShort(totalVideos)}</div></div>
          <div className="m"><div className="l">erfasste Videos</div><div className="v">{fmtNum(totalTracked)}</div></div>
        </div>
      )}

      {channels.length === 0 ? (
        <p className="empty">Noch keine Kanäle. Der Worker entdeckt sie gerade — in einer Minute neu laden.</p>
      ) : (
        <ChannelsTable rows={channels} />
      )}
    </>
  );
}
