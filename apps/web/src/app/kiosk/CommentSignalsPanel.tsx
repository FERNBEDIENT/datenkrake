import type { CommentSignalsResp, CommentSignalExample } from "@/lib/api";
import { COMMENT_BADGES } from "@/lib/commentBadges";
import { fmtNum, fmtShort, fmtPct, fmtDuration } from "@/lib/fmt";

type Ok = Extract<CommentSignalsResp, { status: "ok" }>;

// Example lists on the video page, in this order.
const EXAMPLE_LISTS: Array<{ kind: string; title: string }> = [
  { kind: "open", title: "Offene Fragen" },
  { kind: "correction", title: "Korrekturen" },
  { kind: "info", title: "Fakten & Tipps" },
  { kind: "request", title: "Videowünsche" },
  { kind: "problem", title: "Hilfe gesucht" },
  { kind: "experience", title: "Erfahrungen" },
  { kind: "purchase", title: "Kauffragen" },
];

function Chip({ badgeKey, strong }: { badgeKey: string; strong?: boolean }) {
  const def = COMMENT_BADGES[badgeKey];
  if (!def) return null;
  return (
    <span className={`k-cbadge${strong ? " strong" : ""}`} style={{ background: def.color }} aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d={def.icon} /></svg>
    </span>
  );
}

function CommentList({ items }: { items: CommentSignalExample[] }) {
  return (
    <div className="k-comments">
      {items.map((cm) => (
        <div className="k-comment" key={cm.id}>
          <div className="k-comment-top">
            <span className="k-comment-author">{cm.author ?? "(anonym)"}</span>
            {cm.likes > 0 && <span className="k-comment-likes">{fmtShort(cm.likes)} ♥</span>}
          </div>
          <div className="k-comment-text">{cm.text}</div>
        </div>
      ))}
    </div>
  );
}

// What the comments under one video contain, from the per-comment labels: counts,
// how the video ranks against all others, and example comments per kind.
export function CommentSignalsPanel({ resp }: { resp: Ok }) {
  const d = resp.data;
  const k = (key: string) => d.kinds[key] ?? 0;
  const ranked = Object.entries(d.scores)
    .filter(([key, s]) => COMMENT_BADGES[key] && s.value > 0)
    .sort((a, b) => b[1].rank - a[1].rank);
  const strong = new Set(d.badges.filter((b) => b.level >= 2).map((b) => b.key));
  const names = [...d.brands, ...d.products.filter((p) => !d.brands.some((b) => b.name.toLowerCase() === p.name.toLowerCase()))];
  const lists = EXAMPLE_LISTS.filter((l) => (resp.examples[l.kind] ?? []).length > 0);

  return (
    <>
      <div className="k-section-h">Was in den Kommentaren steckt</div>
      <div className="k-grid-2">
        <section className="k-card">
          <div className="k-card-h">
            <span>Kommentar-Check</span>
            <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(d.labelled)} Kommentare gelesen</span>
          </div>
          {d.badges.length > 0 && (
            <div className="k-cbadge-legend">
              {d.badges.map((b) => (
                <span className="k-cbadge-item" key={b.key}>
                  <Chip badgeKey={b.key} strong={b.level >= 2} />
                  {COMMENT_BADGES[b.key]?.label}
                </span>
              ))}
            </div>
          )}
          <div className="k-tiles">
            <div className="k-tile"><div className="v">{fmtNum(d.openQuestions)}</div><div className="l">offene Fragen</div></div>
            <div className="k-tile"><div className="v">{fmtNum(d.answeredByCreator)}</div><div className="l">vom Kanal beantwortet</div></div>
            <div className="k-tile"><div className="v">{fmtNum(k("correction"))}</div><div className="l">Korrekturen</div></div>
            <div className="k-tile"><div className="v">{fmtNum(k("info"))}</div><div className="l">Fakten & Tipps</div></div>
            <div className="k-tile"><div className="v">{fmtNum(k("request"))}</div><div className="l">Videowünsche</div></div>
            <div className="k-tile"><div className="v">{fmtNum(k("criticism"))}</div><div className="l">Kritik</div></div>
            <div className="k-tile"><div className="v">{fmtNum(d.rude)}</div><div className="l">unfreundlich</div></div>
            <div className="k-tile"><div className="v">{fmtNum(d.hate)}</div><div className="l">Hass</div></div>
          </div>
        </section>

        {ranked.length > 0 && (
          <section className="k-card">
            <div className="k-card-h"><span>Im Vergleich zu allen Videos</span></div>
            <div className="k-cscores">
              {ranked.map(([key, s]) => (
                <div className="k-cscore" key={key}>
                  <Chip badgeKey={key} strong={strong.has(key)} />
                  <span className="k-cscore-label">{COMMENT_BADGES[key]!.label}</span>
                  <span className="k-cscore-bar"><span style={{ width: `${Math.round(s.rank * 100)}%`, background: COMMENT_BADGES[key]!.color }} /></span>
                  <span className="k-cscore-v">
                    {fmtPct(s.value * 100)} {key === "creator-answers" ? "der Fragen" : "der Kommentare"}
                  </span>
                </div>
              ))}
            </div>
            <div className="k-card-note">Balken: Anteil der Videos, bei denen dieser Wert niedriger ist.</div>
          </section>
        )}
      </div>

      {lists.length > 0 && (
        <div className="k-grid-2">
          {lists.map((l) => (
            <section className="k-card" key={l.kind}>
              <div className="k-card-h"><span>{l.title}</span></div>
              <CommentList items={resp.examples[l.kind]!} />
            </section>
          ))}
        </div>
      )}

      {(names.length > 0 || d.moments.length > 0) && (
        <div className="k-grid-2">
          {names.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Marken und Produkte aus den Kommentaren</span></div>
              <div className="k-chips">
                {names.slice(0, 16).map((n) => (
                  <span className="k-chip" key={n.name}>{n.name}<span className="k-chip-count">{fmtNum(n.n)}</span></span>
                ))}
              </div>
            </section>
          )}
          {d.moments.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Stellen, auf die Kommentare zeigen</span></div>
              <div className="k-chips">
                {d.moments.map((m) => (
                  <span className="k-chip" key={m.t}>{m.t === 0 ? "0:00" : fmtDuration(m.t)}<span className="k-chip-count">{fmtNum(m.n)}</span></span>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
