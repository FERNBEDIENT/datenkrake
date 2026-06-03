import type { ReactNode } from "react";

export function Section({
  id,
  title,
  count,
  hint,
  open = false,
  children,
}: {
  id?: string;
  title: string;
  count?: number | string | null;
  hint?: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="section" id={id} {...(open ? { open: true } : {})}>
      <summary>
        <span>{title}</span>
        {count != null ? <span className="count">{count}</span> : null}
      </summary>
      <div className="body">
        {hint ? <div className="note">{hint}</div> : null}
        {children}
      </div>
    </details>
  );
}

export function PageNav({ items }: { items: Array<{ id: string; label: string }> }) {
  return (
    <nav className="page-nav">
      {items.map((it) => (
        <a key={it.id} href={`#${it.id}`}>
          {it.label}
        </a>
      ))}
    </nav>
  );
}
