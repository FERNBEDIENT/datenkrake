import { snapshot, subscribe } from "../store";

export const dynamic = "force-dynamic";

// Server-sent events with the full light snapshot: once on connect, then after
// every change (HA's state_changed subscription). Both the kiosk card and the
// DMX bridge listen here. A comment line every 15 s keeps proxies from closing
// an idle stream.
export function GET(req: Request) {
  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(ctrl) {
      const send = (chunk: string) => {
        try {
          ctrl.enqueue(enc.encode(chunk));
        } catch {
          cleanup();
        }
      };
      send(`retry: 2000\ndata: ${JSON.stringify(snapshot())}\n\n`);
      const off = subscribe((s) => send(`data: ${JSON.stringify(s)}\n\n`));
      const ping = setInterval(() => send(": ping\n\n"), 15_000);
      cleanup = () => {
        off();
        clearInterval(ping);
        try {
          ctrl.close();
        } catch {
          // already closed
        }
      };
      req.signal.addEventListener("abort", () => cleanup());
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      // nginx: don't buffer; Next: don't gzip (compression would hold events back)
      "X-Accel-Buffering": "no",
      "Content-Encoding": "none",
    },
  });
}
