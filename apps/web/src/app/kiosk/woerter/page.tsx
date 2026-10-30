import { FindWord } from "./FindWord";

export const dynamic = "force-dynamic";

// ?q=<word> opens the map on that word (the topic chips on a channel page link here).
export default async function KioskWoerterPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  return <FindWord key={q} initial={q} />;
}
