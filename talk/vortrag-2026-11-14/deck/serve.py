"""Static server for the deck (start.cmd / start.sh call this).

Python's plain `http.server` accepts only 5 waiting connections. When the presenter view
opens, three pages load at once and some requests would be refused, so this server has a
larger queue, sends no-cache headers (a refreshed JSON is picked up on reload) and fixed
MIME types (Windows sometimes maps .js to text/plain).

    python serve.py [port]      default 8714, only on 127.0.0.1
"""
import http.server
import os
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".json": "application/json",
        ".css": "text/css",
        ".html": "text/html",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".webp": "image/webp",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        # Note edits are saved only online (deploy/notes); locally the deck shows the file
        # and hides the edit buttons.
        if self.path.split("?")[0] == "/api/notes":
            data = b'{"edits": {}, "local": true}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()

    def log_message(self, fmt, *args):
        if len(args) > 1 and str(args[1]).startswith(("4", "5")):
            sys.stderr.write("%s\n" % (fmt % args))


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8714
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    with Server(("127.0.0.1", port), Handler) as srv:
        print(f"Deck: http://127.0.0.1:{port}/index.html", flush=True)
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
