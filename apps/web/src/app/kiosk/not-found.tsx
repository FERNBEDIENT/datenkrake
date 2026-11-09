import Link from "next/link";

// notFound() anywhere under /kiosk (a hidden or unknown channel or video, a fan
// page without data) lands here, inside the kiosk shell. Without it Next showed
// the root 404 with the admin navigation, a dead end on the touchscreen.
export default function KioskNotFound() {
  return (
    <div className="k-page" data-kpage="missing">
      <div className="k-hero">
        <h1>Nicht gefunden</h1>
        <p>Diese Seite gibt es im Kiosk nicht.</p>
      </div>
      <Link href="/kiosk" className="k-back">← Zur Übersicht</Link>
    </div>
  );
}
