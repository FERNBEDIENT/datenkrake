import { hiddenChannelTitles } from "@/lib/kioskChannels";
import { FunFacts, type FunFact } from "./FunFacts";
import facts from "./facts.json";

export const dynamic = "force-dynamic";

// The fact list is a build artefact of analysis/funfacts-2026-10-18/ (kiosk
// edition, verified, hidden channels of 2026-10-03 already removed). A channel
// hidden since then is filtered here, by title, so the page follows the current
// kiosk_channel_config without a rebuild.
export default async function KioskFunFactsPage() {
  let hidden: string[] = [];
  try {
    hidden = [...(await hiddenChannelTitles())];
  } catch {
    hidden = [];
  }
  return <FunFacts facts={facts as FunFact[]} hiddenTitles={hidden} />;
}
