// The "Wer zahlt?" monetization panel, shared by the cross-channel kiosk Werbung
// tab and the per-channel Werbung tab. A pure server component; the only
// interactive bit (the commercial-intent histogram) is the CommercialIntentChart
// client island. `scope` adjusts copy and hides the cross-channel leaderboard when
// we're already looking at a single channel.

import Link from "next/link";
import { fmtNum, fmtShort, fmtDec, fmtPct } from "@/lib/fmt";
import { BigStat, StatGrid, CompareBars } from "@/components/KioskStats";
import { CommercialIntentChart } from "./CommercialIntentChart";
import { SponsorBars } from "./SponsorBars";
import { SelfPromoBars } from "./SelfPromoBars";
import type { SponsorsResp, SponsorDiscountCode } from "@/lib/api";

type OkSponsors = Extract<SponsorsResp, { status: "ok" }>;

const PLACEMENT_LABEL: Record<string, string> = {
  "pre-roll": "Am Anfang",
  "mid-roll": "In der Mitte",
  integrated: "Eingebaut",
  "post-roll": "Am Ende",
  unknown: "Unklar",
};
const SELFPROMO_LABEL: Record<string, string> = {
  membership: "Mitgliedschaft",
  merch: "Merch",
  "event-tickets": "Event-Tickets",
  newsletter: "Newsletter",
  patreon: "Patreon",
  "own-shop": "Eigener Shop",
  social: "Social Media",
  "other-video": "Andere Videos",
  other: "Sonstiges",
};
const DISCOUNT_LABEL: Record<string, string> = {
  percentage: "Prozent",
  "fixed-amount": "Festbetrag",
  "free-shipping": "Gratis-Versand",
  bundle: "Bundle",
  giveaway: "Gewinnspiel",
  "sale-event": "Sale",
  unknown: "",
};

function CodeChip({ code: c }: { code: SponsorDiscountCode }) {
  return (
    <Link href={`/kiosk/v/${c.videoId}`} className="k-code">
      <span className="k-code-code">{c.code}</span>
      <span className="k-code-meta">
        {c.brand ?? c.channelTitle ?? "–"}
        {DISCOUNT_LABEL[c.type] ? ` · ${DISCOUNT_LABEL[c.type]}` : ""}
      </span>
    </Link>
  );
}

// Which content blocks to render. Omitted = all (the per-channel Werbung tab shows
// everything in one scroll); the cross-channel /kiosk/werbung route passes a subset
// per sub-tab.
export type SponsorSection = "intro" | "leaderboard" | "codes" | "placement" | "perChannel" | "intent";

export function SponsorsPanel({
  sponsors,
  scope = "global",
  sections,
}: {
  sponsors: OkSponsors;
  scope?: "global" | "channel";
  sections?: SponsorSection[];
}) {
  const isChannel = scope === "channel";
  const show = (s: SponsorSection) => !sections || sections.includes(s);
  const adMinutes = sponsors.totals.totalAdSeconds / 60;
  const placementBars = sponsors.placements.map((p) => ({
    label: PLACEMENT_LABEL[p.placement] ?? p.placement,
    value: p.count,
  }));
  const selfPromoItems = sponsors.selfPromo.slice(0, 9);
  const ciBuckets = Array.from({ length: 6 }, (_, i) => {
    const h = sponsors.commercialIntentHistogram.find((c) => c.intent === i);
    return { intent: i, videos: h?.videos ?? 0, examples: h?.examples ?? [] };
  });
  const maxPct = Math.max(1, ...sponsors.perChannel.map((c) => c.sponsoredPct));

  // Split the code wall by age: fresh (seen within the last month) vs. everything
  // older, which goes into a collapsed section since those codes are usually expired.
  const codeCutoff = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.getTime();
  })();
  const recentCodes = sponsors.codes.filter(
    (c) => c.publishedAt != null && Date.parse(c.publishedAt) >= codeCutoff,
  );
  const oldCodes = sponsors.codes.filter(
    (c) => c.publishedAt == null || Date.parse(c.publishedAt) < codeCutoff,
  );

  return (
    <>
      {show("intro") && !isChannel && (
        <div className="k-hero">
          <h1>Wer zahlt?</h1>
          <p>
            Die Geldspur der Szene — Sponsoren, Werbeblöcke und Rabattcodes, aus {fmtNum(sponsors.analyzedVideos)}{" "}
            KI-analysierten Videos extrahiert. Wo sitzt die Werbung, wer wirbt am meisten, und welche Codes
            laufen gerade? Eigene Shop-Plugs der Creator zählen separat als Eigenwerbung.
          </p>
        </div>
      )}

      {show("intro") && isChannel && (
        <p className="k-card-note" style={{ margin: "0 4px 4px" }}>
          Die Geldspur dieses Kanals — Sponsoren, Werbeblöcke und Rabattcodes, aus {fmtNum(sponsors.analyzedVideos)}{" "}
          KI-analysierten Videos extrahiert. Eigene Shop-Plugs zählen separat als Eigenwerbung.
        </p>
      )}

      {show("intro") && (
      <>
      <div className="k-tiles">
        <div className="k-tile">
          <div className="v">{fmtPct(sponsors.totals.sponsoredPct)}</div>
          <div className="l">Videos mit Sponsor</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(sponsors.totals.distinctSponsors)}</div>
          <div className="l">verschiedene Sponsoren</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(sponsors.totals.adReads)}</div>
          <div className="l">Werbeblöcke</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtShort(Math.round(adMinutes))}</div>
          <div className="l">Minuten Werbung</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(sponsors.totals.discountCodes)}</div>
          <div className="l">Rabattcodes</div>
        </div>
      </div>

      <section className="k-card">
        <div className="k-card-h"><span>Werbung in Zahlen</span></div>
        <StatGrid>
          <BigStat
            value={fmtPct(sponsors.totals.sponsoredPct)}
            label="der Videos sind gesponsert"
            context={`${fmtNum(sponsors.totals.videosWithSponsor)} von ${fmtNum(sponsors.analyzedVideos)} analysierten Videos enthalten mindestens eine bezahlte Platzierung.`}
            tone="accent"
          />
          <BigStat
            value={`${fmtDec(sponsors.totals.avgCommercialIntent, 1)} / 5`}
            label="Verkaufsdruck (Ø)"
            context="0 = redaktionell, 5 = Dauerwerbesendung. Der Schnitt über alle analysierten Videos."
          />
          <BigStat
            value={fmtShort(Math.round(adMinutes))}
            label="Minuten Werbung am Stück"
            context={`Summe aller ${fmtNum(sponsors.totals.adReads)} erkannten Werbeblöcke — externe Sponsoren, ohne Eigenwerbung.`}
          />
          <BigStat
            value={fmtNum(sponsors.totals.discountCodes)}
            label="Rabatt- & Gutscheincodes"
            context="In Videos oder Beschreibungen verteilte Codes — die Wand unten zeigt sie."
            tone="good"
          />
        </StatGrid>
      </section>
      </>
      )}

      {show("leaderboard") && sponsors.topSponsors.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Größte Sponsoren</span></div>
          <p className="k-card-note">
            {isChannel
              ? "Welche Marken am häufigsten in diesem Kanal werben — gezählt nach Videos mit einem Werbeblock dieser Marke. Antippen zeigt Beispielvideos."
              : "Wer kauft sich am häufigsten in die Smart-Home-Szene ein — gezählt nach Videos mit einem Werbeblock dieser Marke. Antippen zeigt Beispielvideos."}
          </p>
          <SponsorBars sponsors={sponsors.topSponsors} />
        </section>
      )}

      {show("codes") && sponsors.codes.length > 0 && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Die Rabattcode-Wand</span>
            <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(sponsors.totals.discountCodes)} Codes erfasst</span>
          </div>
          <p className="k-card-note">
            Promo- und Gutscheincodes aus Videos und Beschreibungen — zuletzt im vergangenen Monat
            gesehen. Ältere Codes stehen unten, gelten aber oft nicht mehr.
          </p>
          {recentCodes.length > 0 ? (
            <div className="k-codes">
              {recentCodes.slice(0, 48).map((c, i) => (
                <CodeChip key={i} code={c} />
              ))}
            </div>
          ) : (
            <p className="k-empty">Im letzten Monat keine neuen Codes — siehe ältere unten.</p>
          )}

          {oldCodes.length > 0 && (
            <details className="k-codes-old">
              <summary>Ältere Codes ({fmtNum(oldCodes.length)})</summary>
              <div className="k-codes" style={{ marginTop: 12 }}>
                {oldCodes.slice(0, 80).map((c, i) => (
                  <CodeChip key={i} code={c} />
                ))}
              </div>
            </details>
          )}
        </section>
      )}

      {show("placement") && (
      <div className="k-grid-2">
        {placementBars.length > 0 && (
          <section className="k-card">
            <div className="k-card-h"><span>Wo sitzt die Werbung?</span></div>
            <p className="k-card-note">
              Position der Werbeblöcke im Video. Mid-Roll mitten im Video gilt als am wenigsten überspringbar.
            </p>
            <CompareBars data={placementBars} fmt={fmtNum} />
          </section>
        )}
        {selfPromoItems.length > 0 && (
          <section className="k-card">
            <div className="k-card-h"><span>Eigenwerbung</span></div>
            <p className="k-card-note">
              Kein bezahlter Sponsor, sondern der Creator selbst: Mitgliedschaft, Merch, Patreon &amp; Co.
              Antippen zeigt Beispielvideos.
            </p>
            <SelfPromoBars items={selfPromoItems} labels={SELFPROMO_LABEL} />
          </section>
        )}
      </div>
      )}

      {show("perChannel") && !isChannel && sponsors.perChannel.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Wer nimmt am meisten Werbung?</span></div>
          <p className="k-card-note">
            Anteil gesponserter Videos je Kanal (mind. 3 analysierte Videos). Antippen öffnet den Kanal.
          </p>
          <div className="k-bars k-bars-wideval">
            {sponsors.perChannel.map((c) => (
              <Link key={c.channelId} href={`/kiosk/c/${c.channelId}`} className="k-bar-row">
                <span className="k-bar-label">{c.title ?? c.channelId}</span>
                <span className="k-bar-track">
                  <span className="k-bar-fill" style={{ width: `${(c.sponsoredPct / maxPct) * 100}%` }} />
                </span>
                <span className="k-bar-val">
                  {fmtPct(c.sponsoredPct)} · {fmtNum(c.sponsored)}/{fmtNum(c.analyzed)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {show("intent") && (
      <section className="k-card">
        <div className="k-card-h"><span>Wie werblich sind die Videos?</span></div>
        <p className="k-card-note">
          Verteilung des Verkaufsdrucks (0 = rein redaktionell, 5 = Dauerwerbesendung) über alle
          analysierten Videos. Balken antippen zeigt Beispielvideos.
        </p>
        <CommercialIntentChart buckets={ciBuckets} />
      </section>
      )}
    </>
  );
}

export function SponsorsEmpty({ scope = "global" }: { scope?: "global" | "channel" }) {
  return (
    <section className="k-card">
      <div className="k-card-h"><span>Wer zahlt?</span></div>
      <p className="k-empty">
        Noch keine KI-Analysen ausgewertet — die Werbe-Auswertung{" "}
        {scope === "channel" ? "dieses Kanals" : ""} füllt sich, sobald genug Videos durch die
        Inhaltsanalyse gelaufen sind.
      </p>
    </section>
  );
}
