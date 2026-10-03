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

  return (
    // k-quiz-page: on the portrait touchscreen the page is a fixed stage the height
    // of the content pane, with the game centred in reach (see globals.css).
    <div className="k-page k-quiz-page">
      {tab === "varianten" && (
        <GameGate game="varianten" label="Varianten-Duell">
          <VariantGuess rounds={guessResp?.rounds ?? []} />
        </GameGate>
      )}
      {tab === "aufrufe" && (
        <GameGate game="aufrufe" label="Höher oder Tiefer">
          <ViewDuel videos={duelResp?.videos ?? []} />
        </GameGate>
      )}
      {tab === "boerse" && (
        <GameGate game="boerse" label="Video-Börse">
          <StockGame rounds={stockResp?.rounds ?? []} />
        </GameGate>
      )}
      {tab === "sponsoren" && (
        <GameGate game="sponsoren" label="Sponsor-Spiegel">
          <SponsorQuiz rounds={sponsorResp?.rounds ?? []} />
        </GameGate>
      )}
      {tab === "preise" && (
        <GameGate game="preise" label="Preis-Alarm">
          <PriceGuess rounds={priceResp?.rounds ?? []} />
        </GameGate>
      )}
      {tab === "friedhof" && (
        <GameGate game="friedhof" label="Hype-Friedhof">
          <StatusQuiz rounds={statusResp?.rounds ?? []} />
        </GameGate>
      )}
      {tab === "kanal" && (
        <GameGate game="kanal" label="Wessen Kanal?">
          <ChannelQuiz
            rounds={channelResp?.rounds ?? []}
            hardRounds={channelHardResp?.rounds ?? []}
          />
        </GameGate>
      )}
      {tab === "kommentare" && (
        <GameGate game="kommentare" label="Top-Kommentar">
          <CommentQuiz rounds={commentResp?.rounds ?? []} />
        </GameGate>
      )}
      {tab === "verbindungen" && (
        <GameGate game="verbindungen" label="Verbindungen">
          <Connections puzzles={connResp?.puzzles ?? []} />
        </GameGate>
      )}
      {tab === "mehr" && <MoreGames />}
    </div>
  );
}
