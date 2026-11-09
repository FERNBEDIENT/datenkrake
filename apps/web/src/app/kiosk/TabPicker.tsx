import Link from "next/link";

// The page's tabs again, as tiles at the end of the page. The tab row lives in the
// top app bar, about two metres up on the upright panel and out of reach for
// children; this is the quiz's game picker (GameGate) for the other tabbed pages.
// data-nav="tab": the back button treats it like a tap on the top tab row.
export function TabPicker({
  tabs,
  active,
  href,
}: {
  tabs: Array<{ key: string; label: string; icon: string }>;
  active: string;
  href: (key: string) => string;
}) {
  return (
    <nav className="k-card k-game-picker k-tab-picker" aria-label="Ansicht wechseln">
      <div className="k-game-picker-h">Andere Ansicht</div>
      <div className="k-game-picker-grid">
        {tabs.map((t) => {
          const body = (
            <>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={t.icon} />
              </svg>
              <span>{t.label}</span>
            </>
          );
          // the current tab links to itself, like the top tab row: a tap at the end of
          // a long list goes back to its top
          const on = t.key === active;
          return (
            <Link
              key={t.key}
              href={href(t.key)}
              className={`k-game-pick${on ? " active" : ""}`}
              aria-current={on ? "page" : undefined}
              data-nav="tab"
            >
              {body}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
