"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

// Navigation bookkeeping for the kiosk shell. Every kiosk page is rendered on the
// server, so after a tap the old page stays on screen until the new one arrives,
// a second or more on a cold cache. Taps on in-kiosk links are caught here, the
// tapped link is marked at once (data-pending, styled in touch-a-shell.css) and
// the mark is cleared when the URL has changed.

// Reports the current URL (path + query) whenever it changes. useSearchParams
// needs a Suspense boundary of its own, hence the tiny component.
export function UrlWatch({ path, onChange }: { path: string; onChange: (url: string) => void }) {
  const search = useSearchParams().toString();
  const url = search ? `${path}?${search}` : path;
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => {
    cb.current(url);
  }, [url]);
  return null;
}

// The in-kiosk link a click would navigate to, or null for anything else (a
// button, an external link, the page that is already open, an anchor jump).
export function kioskLinkTarget(e: MouseEvent): HTMLAnchorElement | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== "_self")) return null;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || !u.pathname.startsWith("/kiosk")) return null;
  if (u.pathname + u.search === location.pathname + location.search) return null;
  return a;
}

// Marks the tapped link until the URL changes; `navigating` lets the shell fade
// the pane when the next page takes longer than a moment.
export function useTapFeedback(url: string) {
  const [navigating, setNavigating] = useState(false);
  useEffect(() => {
    const root = document.querySelector(".kiosk");
    if (!root) return;
    let safety: ReturnType<typeof setTimeout> | undefined;
    const onClick = (e: Event) => {
      const a = kioskLinkTarget(e as MouseEvent);
      if (!a) return;
      clearPending();
      a.setAttribute("data-pending", "");
      setNavigating(true);
      // a navigation that never lands (offline, aborted) must not leave the mark
      clearTimeout(safety);
      safety = setTimeout(() => {
        clearPending();
        setNavigating(false);
      }, 12_000);
    };
    root.addEventListener("click", onClick, true);
    return () => {
      root.removeEventListener("click", onClick, true);
      clearTimeout(safety);
    };
  }, []);
  useEffect(() => {
    clearPending();
    setNavigating(false);
  }, [url]);
  return navigating;
}

function clearPending() {
  document.querySelectorAll(".kiosk [data-pending]").forEach((el) => el.removeAttribute("data-pending"));
}
