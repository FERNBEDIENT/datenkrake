import Link from "next/link";
import { MORE_GAMES, quizTabHref } from "./quizTabs";

// Landing view for the "Mehr Spiele" tab: a list of the games that aren't given
// their own entry in the top app bar. Each row links to that game via ?tab=.
export function MoreGames() {
  return (
    <>
      <div className="k-hero">
        <h1>Mehr Spiele</h1>
        <p>Weitere Quizspiele rund um die Kanäle und ihre Videos.</p>
      </div>
      <nav className="k-game-list" aria-label="Weitere Spiele">
        {MORE_GAMES.map((g) => (
          <Link key={g.key} href={quizTabHref(g.key)} className="k-game-card">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={g.icon} />
            </svg>
            <span className="k-game-text">
              <span className="k-game-title">{g.label}</span>
              {g.blurb && <span className="k-game-blurb">{g.blurb}</span>}
            </span>
          </Link>
        ))}
      </nav>
    </>
  );
}
