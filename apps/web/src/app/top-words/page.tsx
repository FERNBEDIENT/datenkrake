import { api } from "@/lib/api";
import { fmtRelative } from "@/lib/fmt";
import { Section } from "@/components/Section";
import { TopWordsTable } from "./TopWordsTable";

export const dynamic = "force-dynamic";

const CLOUD_SIZE = 150;
const TABLE_SIZE = 200;

function sizeFor(count: number, min: number, max: number): number {
  if (max === min) return 1.4;
  const t = (Math.log(count) - Math.log(min)) / (Math.log(max) - Math.log(min));
  return 0.85 + t * 2.0;
}

function opacityFor(count: number, min: number, max: number): number {
  if (max === min) return 1;
  const t = (Math.log(count) - Math.log(min)) / (Math.log(max) - Math.log(min));
  return 0.55 + t * 0.45;
}

export default async function TopWordsPage() {
  const { words, computedAt } = await api.topWords(TABLE_SIZE);
  const cloud = words.slice(0, CLOUD_SIZE);
  const min = cloud.length ? cloud[cloud.length - 1].count : 1;
  const max = cloud.length ? cloud[0].count : 1;

  return (
    <>
      <div className="page-head">
        <h1>Wort-Map</h1>
        <span className="sub">{words.length} Wörter · berechnet {fmtRelative(computedAt)}</span>
      </div>

      {words.length === 0 ? (
        <p className="empty">Noch keine Transkripte ausgewertet.</p>
      ) : (
        <>
          <Section title={`Wortwolke (Top ${cloud.length})`} hint="Größe = Vorkommen. Klick auf Wort = Sprung zur ersten Erwähnung auf YouTube." open>
            <div className="wordmap">
              {cloud.map((w) => (
                <a
                  key={w.word}
                  href={`https://youtu.be/${w.video_id}?t=${w.first_ts}s`}
                  target="_blank"
                  rel="noreferrer"
                  title={`${w.count.toLocaleString("de-DE")}× in ${w.videos} Video${w.videos === 1 ? "" : "s"} / ${w.channels} Kanäle`}
                  style={{
                    fontSize: `${sizeFor(w.count, min, max).toFixed(2)}rem`,
                    opacity: opacityFor(w.count, min, max),
                  }}
                >
                  {w.word}
                </a>
              ))}
            </div>
          </Section>

          <Section title="Tabelle (vollständig)" count={words.length}>
            <TopWordsTable rows={words} />
          </Section>
        </>
      )}
    </>
  );
}
