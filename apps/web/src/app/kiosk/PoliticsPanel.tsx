// The "Wie politisch ist die Szene?" panel, shared by the cross-channel kiosk
// Politik tab and (later) the per-channel view. Pure server component; the
// interactive bits are the PoliticsLeanChart and PoliticsTopicWall client islands.
// `scope` tweaks copy and hides the cross-channel ranking on a single channel.

import Link from "next/link";
import { fmtNum } from "@/lib/fmt";
import { BigStat, StatGrid } from "@/components/KioskStats";
import { PoliticsLeanChart } from "./PoliticsLeanChart";
import { PoliticsTopicWall } from "./PoliticsTopicWall";
import { leanLabel } from "./politicsLabels";
import type { PoliticsResp } from "@/lib/api";

type OkPolitics = Extract<PoliticsResp, { status: "ok" }>;

export function PoliticsPanel({
  politics,
  scope = "global",
}: {
  politics: OkPolitics;
  scope?: "global" | "channel";
}) {
  const isChannel = scope === "channel";
  const maxPct = Math.max(1, ...politics.perChannel.map((c) => c.politicalPct));

  // The lean chart shows only videos that take a stance — "none"/"apolitical"
  // otherwise dwarf the political bars into invisibility. The neutral share is
  // reported as context instead.
  const stanceBuckets = politics.leanDistribution.filter(
    (b) => b.lean !== "none" && b.lean !== "apolitical",
  );
  const stanceVideos = stanceBuckets.reduce((a, b) => a + b.videos, 0);
  const neutralVideos = politics.analyzedVideos - stanceVideos;

  return (
    <>
      {!isChannel && (
        <div className="k-hero">
          <h1>Wie politisch ist die Szene?</h1>
          <p>
            Smart-Home-Videos handeln von Technik — aber zwischen Steckdosen und Sprachassistenten fallen
            immer wieder politische Sätze. Aus {fmtNum(politics.analyzedVideos)} KI-analysierten Videos:
            wie oft wird politisch, in welche Richtung, und worüber. Die Ausrichtung ist eine
            niedrig-konfidente Einschätzung des Modells, kein Urteil.
          </p>
        </div>
      )}

      {isChannel && (
        <p className="k-card-note" style={{ margin: "0 4px 4px" }}>
          Wie politisch dieser Kanal wird, aus {fmtNum(politics.analyzedVideos)} KI-analysierten Videos.
          Die Ausrichtung ist eine niedrig-konfidente Einschätzung des Modells, kein Urteil.
        </p>
      )}

      <div className="k-tiles">
        <div className="k-tile">
          <div className="v">{Math.round(politics.totals.politicalPct)}%</div>
          <div className="l">Videos mit Politik</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(politics.totals.videosWithPolitics)}</div>
          <div className="l">politische Videos</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(politics.totals.distinctTopics)}</div>
          <div className="l">politische Themen</div>
        </div>
      </div>

      <section className="k-card">
        <div className="k-card-h"><span>Politik in Zahlen</span></div>
        <StatGrid>
          <BigStat
            value={`${Math.round(politics.totals.politicalPct)}%`}
            label="der Videos werden politisch"
            context={`${fmtNum(politics.totals.videosWithPolitics)} von ${fmtNum(politics.analyzedVideos)} analysierten Videos enthalten politische Kommentare oder Abschweifungen.`}
            tone="accent"
          />
          <BigStat
            value={fmtNum(politics.totals.distinctTopics)}
            label="verschiedene Themen"
            context="Konkrete politische Themen, die das Modell in den Videos erkannt hat — die Wand unten zeigt sie."
          />
          <BigStat
            value={fmtNum(politics.totals.videosWithPolitics)}
            label="politische Videos"
            context="Videos mit mindestens einer politischen Aussage. Antippen der Ausrichtung zeigt Beispiele."
          />
        </StatGrid>
      </section>

      <section className="k-card">
        <div className="k-card-h"><span>Politische Ausrichtung</span></div>
        <p className="k-card-note">
          Verteilung der vom Modell eingeschätzten Ausrichtung über die {fmtNum(stanceVideos)} Videos,
          die überhaupt eine erkennbare Richtung haben (links → rechts). Die übrigen{" "}
          {fmtNum(neutralVideos)} sind unpolitisch oder neutral. Balken antippen zeigt Beispielvideos.
        </p>
        {stanceBuckets.length > 0 ? (
          <PoliticsLeanChart buckets={stanceBuckets} />
        ) : (
          <p className="k-empty">Keine erkennbare politische Ausrichtung in den analysierten Videos.</p>
        )}
      </section>

      <section className="k-card">
        <div className="k-card-h">
          <span>Worüber wird politisch gesprochen?</span>
          <span className="k-card-note" style={{ margin: 0 }}>
            {fmtNum(politics.totals.distinctTopics)} Themen erkannt
          </span>
        </div>
        <p className="k-card-note">
          Konkrete politische Themen aus den Videos. Ein Thema antippen zeigt die Videos, die es ansprechen.
        </p>
        <PoliticsTopicWall topics={politics.topTopics} />
      </section>

      {!isChannel && politics.perChannel.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Welche Kanäle werden politisch?</span></div>
          <p className="k-card-note">
            Anteil politischer Videos je Kanal (mind. 3 analysierte Videos). Das Etikett zeigt die
            häufigste Ausrichtung, falls vorhanden. Antippen öffnet den Kanal.
          </p>
          <div className="k-bars">
            {politics.perChannel.map((c) => (
              <Link key={c.channelId} href={`/kiosk/c/${c.channelId}`} className="k-bar-row">
                <span className="k-bar-label">{c.title ?? c.channelId}</span>
                <span className="k-bar-track">
                  <span className="k-bar-fill" style={{ width: `${(c.politicalPct / maxPct) * 100}%` }} />
                </span>
                <span className="k-bar-val">
                  {Math.round(c.politicalPct)}% · {c.political}/{c.analyzed}
                  {c.topLean ? ` · ${leanLabel(c.topLean)}` : ""}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function PoliticsEmpty({ scope = "global" }: { scope?: "global" | "channel" }) {
  return (
    <section className="k-card">
      <div className="k-card-h"><span>Wie politisch ist die Szene?</span></div>
      <p className="k-empty">
        Noch keine KI-Analysen ausgewertet — die Politik-Auswertung{" "}
        {scope === "channel" ? "dieses Kanals " : ""}füllt sich, sobald genug Videos durch die
        Inhaltsanalyse gelaufen sind.
      </p>
    </section>
  );
}
