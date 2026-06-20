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
    <div className="k-page">
      {tab === "varianten" && <VariantGuess rounds={guessResp?.rounds ?? []} />}
      {tab === "aufrufe" && <ViewDuel videos={duelResp?.videos ?? []} />}
      {tab === "boerse" && <StockGame rounds={stockResp?.rounds ?? []} />}
      {tab === "sponsoren" && <SponsorQuiz rounds={sponsorResp?.rounds ?? []} />}
      {tab === "preise" && <PriceGuess rounds={priceResp?.rounds ?? []} />}
      {tab === "friedhof" && <StatusQuiz rounds={statusResp?.rounds ?? []} />}
      {tab === "kanal" && (
        <ChannelQuiz
          rounds={channelResp?.rounds ?? []}
          hardRounds={channelHardResp?.rounds ?? []}
        />
      )}
      {tab === "kommentare" && <CommentQuiz rounds={commentResp?.rounds ?? []} />}
      {tab === "verbindungen" && <Connections puzzles={connResp?.puzzles ?? []} />}
      {tab === "mehr" && <MoreGames />}
    </div>
  );
}
