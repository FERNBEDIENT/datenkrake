import { api } from "@/lib/api";
import { VariantGuess } from "../VariantGuess";
import { ViewDuel } from "../ViewDuel";
import { StockGame } from "../StockGame";
import { SponsorQuiz } from "../SponsorQuiz";
import { PriceGuess } from "../PriceGuess";
import { StatusQuiz } from "../StatusQuiz";
import { ChannelQuiz } from "../ChannelQuiz";
import { CommentQuiz } from "../CommentQuiz";
import { Connections } from "../Connections";
import { MoreGames } from "../MoreGames";
import { GameGate } from "../GameGate";
import { resolveQuizTab } from "../quizTabs";

export const dynamic = "force-dynamic";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

export default async function KioskQuizPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const tab = resolveQuizTab((await searchParams).tab);

  // Fetch only what the active game needs; all degrade gracefully to their
  // empty states when the API has nothing yet.
  const [guessResp, duelResp, stockResp, sponsorResp, priceResp, statusResp, channelResp, channelHardResp, commentResp, connResp] =
    await Promise.all([
      tab === "varianten" ? safe(api.guessVariants()) : Promise.resolve(null),
      tab === "aufrufe" ? safe(api.viewDuel()) : Promise.resolve(null),
      tab === "boerse" ? safe(api.stockGame()) : Promise.resolve(null),
      tab === "sponsoren" ? safe(api.sponsorQuiz()) : Promise.resolve(null),
      tab === "preise" ? safe(api.priceQuiz()) : Promise.resolve(null),
      tab === "friedhof" ? safe(api.statusQuiz()) : Promise.resolve(null),
      tab === "kanal" ? safe(api.channelQuiz()) : Promise.resolve(null),
      // Difficult pool: thumbnails with no face or several faces (no single-face tell).
      tab === "kanal" ? safe(api.channelQuiz(20, true)) : Promise.resolve(null),
      tab === "kommentare" ? safe(api.commentQuiz()) : Promise.resolve(null),
      tab === "verbindungen" ? safe(api.connections()) : Promise.resolve(null),
    ]);

  // A game with nothing to deal (no data yet, or the API failed) keeps its gate on
  // the lock card with the game picker instead of starting an empty run.
  const guessRounds = guessResp?.rounds ?? [];
  const duelVideos = duelResp?.videos ?? [];
  const stockRounds = stockResp?.rounds ?? [];
  const sponsorRounds = sponsorResp?.rounds ?? [];
  const priceRounds = priceResp?.rounds ?? [];
  const statusRounds = statusResp?.rounds ?? [];
  const channelRounds = channelResp?.rounds ?? [];
  const channelHardRounds = channelHardResp?.rounds ?? [];
  const commentRounds = commentResp?.rounds ?? [];
  const connPuzzles = connResp?.puzzles ?? [];

  return (
    // k-quiz-page: on the portrait touchscreen the page is a fixed stage the height
    // of the content pane, with the game centred in reach (see globals.css).
    <div className="k-page k-quiz-page">
      {tab === "varianten" && (
        <GameGate game="varianten" label="Varianten-Duell" empty={guessRounds.length === 0}>
          <VariantGuess rounds={guessRounds} />
        </GameGate>
      )}
      {tab === "aufrufe" && (
        <GameGate game="aufrufe" label="Höher oder Tiefer" empty={duelVideos.length < 2}>
          <ViewDuel videos={duelVideos} />
        </GameGate>
      )}
      {tab === "boerse" && (
        <GameGate game="boerse" label="Video-Börse" empty={stockRounds.length === 0}>
          <StockGame rounds={stockRounds} />
        </GameGate>
      )}
      {tab === "sponsoren" && (
        <GameGate game="sponsoren" label="Sponsor-Spiegel" empty={sponsorRounds.length === 0}>
          <SponsorQuiz rounds={sponsorRounds} />
        </GameGate>
      )}
      {tab === "preise" && (
        <GameGate game="preise" label="Preis-Alarm" empty={priceRounds.length === 0}>
          <PriceGuess rounds={priceRounds} />
        </GameGate>
      )}
      {tab === "friedhof" && (
        <GameGate game="friedhof" label="Hype-Friedhof" empty={statusRounds.length === 0}>
          <StatusQuiz rounds={statusRounds} />
        </GameGate>
      )}
      {tab === "kanal" && (
        <GameGate
          game="kanal"
          label="Wessen Kanal?"
          empty={channelRounds.length === 0 && channelHardRounds.length === 0}
        >
          <ChannelQuiz
            rounds={channelRounds}
            hardRounds={channelHardRounds}
          />
        </GameGate>
      )}
      {tab === "kommentare" && (
        <GameGate game="kommentare" label="Top-Kommentar" empty={commentRounds.length === 0}>
          <CommentQuiz rounds={commentRounds} />
        </GameGate>
      )}
      {tab === "verbindungen" && (
        <GameGate game="verbindungen" label="Verbindungen" empty={connPuzzles.length === 0}>
          <Connections puzzles={connPuzzles} />
        </GameGate>
      )}
      {tab === "mehr" && <MoreGames />}
    </div>
  );
}
