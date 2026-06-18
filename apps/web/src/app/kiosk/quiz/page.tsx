import { api } from "@/lib/api";
import { VariantGuess } from "../VariantGuess";
import { ViewDuel } from "../ViewDuel";
import { SponsorQuiz } from "../SponsorQuiz";
import { ChannelQuiz } from "../ChannelQuiz";
import { Connections } from "../Connections";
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
  const [guessResp, duelResp, sponsorResp, channelResp, channelHardResp, connResp] =
    await Promise.all([
      tab === "varianten" ? safe(api.guessVariants()) : Promise.resolve(null),
      tab === "aufrufe" ? safe(api.viewDuel()) : Promise.resolve(null),
      tab === "sponsoren" ? safe(api.sponsorQuiz()) : Promise.resolve(null),
      tab === "kanal" ? safe(api.channelQuiz()) : Promise.resolve(null),
      // Difficult pool: thumbnails with no face or several faces (no single-face tell).
      tab === "kanal" ? safe(api.channelQuiz(20, true)) : Promise.resolve(null),
      tab === "verbindungen" ? safe(api.connections()) : Promise.resolve(null),
    ]);

  return (
    <div className="k-page">
      {tab === "varianten" && <VariantGuess rounds={guessResp?.rounds ?? []} />}
      {tab === "aufrufe" && <ViewDuel videos={duelResp?.videos ?? []} />}
      {tab === "sponsoren" && <SponsorQuiz rounds={sponsorResp?.rounds ?? []} />}
      {tab === "kanal" && (
        <ChannelQuiz
          rounds={channelResp?.rounds ?? []}
          hardRounds={channelHardResp?.rounds ?? []}
        />
      )}
      {tab === "verbindungen" && <Connections puzzles={connResp?.puzzles ?? []} />}
    </div>
  );
}
