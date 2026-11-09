"use client";

import { startTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// A page under /kiosk that throws renders here, inside the kiosk shell, instead of
// Next's white "Application error" screen, which has no way back on the touchscreen.
export default function KioskError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="k-page" data-kpage="missing">
      <div className="k-hero">
        <h1>Das hat nicht geklappt</h1>
        <p>Die Seite konnte gerade nicht geladen werden.</p>
      </div>
      <button
        type="button"
        className="k-more"
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
      >
        Nochmal versuchen
      </button>
      <Link href="/kiosk" className="k-back">← Zur Übersicht</Link>
    </div>
  );
}
