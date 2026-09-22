import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "datenkrake",
  description: "YouTube-Tracker",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <header className="site">
          <span className="title">datenkrake</span>
          <nav>
            <a href="/">Kanäle</a>
            <a href="/suche">Suche</a>
            <a href="/stats">Statistik</a>
            <a href="/changes">Änderungen</a>
            <a href="/top-words">Wort-Map</a>
            <a href="/longest-words">Längste Wörter</a>
            <a href="/longest-comment-words">Längste Wörter (Komm.)</a>
            <a href="/alliterations">Alliterationen</a>
            <a href="/commentators">Kommentatoren</a>
            <a href="/kommentare">Kommentar-Analyse</a>
            <a href="/netzwerk">Netzwerk</a>
            <a href="/einstellungen/sponsoren">Quiz-Sponsoren</a>
            <a href="/einstellungen/kiosk-kanaele">Kiosk-Kanäle</a>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
