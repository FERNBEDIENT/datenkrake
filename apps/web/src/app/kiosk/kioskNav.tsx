"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ChannelRow } from "@/lib/api";
import { DEFAULT_TAB, OVERVIEW_TABS } from "./overviewTabs";
import { MORE_GAMES, QUIZ_TABS, resolveQuizTab } from "./quizTabs";

// Navigation bookkeeping for the kiosk shell. There is no browser chrome on the
// touchscreen, so the shell keeps its own trail of visited pages for the back
// button, and the scroll position of each one. Every kiosk page is rendered on
// the server, so after a tap the old page stays on screen until the new one
// arrives, a second or more on a cold cache: taps on in-kiosk links are caught
// here, the tapped link is marked at once (data-pending, styled in
// touch-a-shell.css) and the mark is cleared when the URL has changed.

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
export function useTapFeedback(url: string | null) {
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

// ---- back button ----

export type BackTarget = { href: string; label: string; kind: "back" | "root" };

// How a navigation changes the trail: a sidebar row starts a new one, a tab in
// the top bar swaps the current page for another view of it, the back button
// steps back, anything else is a step forward.
type Kind = "push" | "tab" | "root" | "back";

const PAGE_LABELS: Record<string, string> = {
  "/kiosk/rezept": "Rezept",
  "/kiosk/me": "Finde dich selbst",
  "/kiosk/funfacts": "Fun Facts",
  "/kiosk/woerter": "Finde ein Wort",
};

function labelFor(href: string, channels: ChannelRow[]): string {
  const u = new URL(href, "http://kiosk");
  const p = u.pathname;
  const tab = u.searchParams.get("tab");
  if (p === "/kiosk") {
    return tab && tab !== DEFAULT_TAB ? (OVERVIEW_TABS.find((t) => t.key === tab)?.label ?? "Übersicht") : "Übersicht";
  }
  if (p === "/kiosk/quiz") {
    const key = resolveQuizTab(tab);
    return [...QUIZ_TABS, ...MORE_GAMES].find((t) => t.key === key)?.label ?? "Quiz";
  }
  const parts = p.split("/");
  if (parts[2] === "c") {
    if (parts[4] === "fans") return parts[5] ? "Superfan" : "Superfans";
    const c = channels.find((ch) => ch.id === decodeURIComponent(parts[3] ?? ""));
    return c?.title ?? c?.handle ?? "Kanal";
  }
  if (parts[2] === "v") return "Video";
  return PAGE_LABELS[p] ?? "Zurück";
}

// Where back leads from a page opened without a trail (the kiosk started or
// reloaded on it): one level up. Top-level pages have the sidebar and get none.
function parentOf(url: string): string | null {
  const p = url.split("?")[0]!;
  const parts = p.split("/");
  if (parts[2] === "c" && parts[4] === "fans") return parts[5] ? `/kiosk/c/${parts[3]}/fans` : `/kiosk/c/${parts[3]}`;
  if (parts[2] === "v") {
    const ch = document.querySelector<HTMLElement>(".k-page[data-channel]")?.dataset.channel;
    return ch ? `/kiosk/c/${ch}` : "/kiosk";
  }
  if (p === "/kiosk/woerter") return "/kiosk?tab=woerter";
  return null;
}

function contentPane(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".kiosk .k-content");
}

// Scroll the pane back to where the visitor left a page. The page may still be
// growing (charts and lists mount after the first paint), so keep trying for a
// moment until the pane is tall enough.
function restoreScroll(top: number) {
  const t0 = performance.now();
  const step = () => {
    const c = contentPane();
    if (!c) return;
    c.scrollTo({ top, behavior: "instant" });
    if (Math.abs(c.scrollTop - top) > 2 && performance.now() - t0 < 1500) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function useBackTarget(url: string | null, channels: ChannelRow[]) {
  const router = useRouter();
  const trail = useRef<string[]>([]);
  const nextKind = useRef<Kind | null>(null);
  const scrolls = useRef(new Map<string, number>());
  const [target, setTarget] = useState<BackTarget | null>(null);

  useEffect(() => {
    const root = document.querySelector(".kiosk");
    if (!root) return;
    const onClick = (e: Event) => {
      const a = kioskLinkTarget(e as MouseEvent);
      if (!a) return;
      const cur = trail.current[trail.current.length - 1];
      const c = contentPane();
      if (cur && c) scrolls.current.set(cur, c.scrollTop);
      nextKind.current =
        (a.dataset.nav as Kind | undefined) ??
        (a.closest(".k-side") ? "root" : a.closest(".k-toolbar .k-tabs") ? "tab" : "push");
    };
    root.addEventListener("click", onClick, true);
    return () => root.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (url === null) return;
    const prev = trail.current;
    const kind = nextKind.current ?? "push";
    nextKind.current = null;
    let next: string[];
    if (prev.length === 0 || kind === "root") next = [url];
    else if (prev[prev.length - 1] === url) next = prev;
    else if (kind === "back") next = prev.length > 1 && prev[prev.length - 2] === url ? prev.slice(0, -1) : [url];
    else if (kind === "tab") next = [...prev.slice(0, -1), url];
    else next = [...prev, url].slice(-40);
    trail.current = next;
    if (kind === "back") {
      const top = scrolls.current.get(url);
      if (top) restoreScroll(top);
    }
    if (next.length > 1) {
      const href = next[next.length - 2]!;
      setTarget({ href, label: labelFor(href, channels), kind: "back" });
    } else {
      const href = parentOf(url);
      setTarget(href ? { href, label: labelFor(href, channels), kind: "root" } : null);
    }
    // channels only feed the label; the trail must not rebuild when they change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Start a new trail at href (the idle reset).
  const restart = (href: string) => {
    nextKind.current = "root";
    router.push(href);
  };
  return { target, restart };
}
