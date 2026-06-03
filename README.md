# Smart Home Data Mining

Multi-channel YouTube analytics: stats, title/thumbnail variations over time, transcripts and phrase analysis.

- **Plan**: see [PLAN.md](PLAN.md).
- **Old prototype**: lives under [legacy/](legacy/) (Python + generated HTML reports). Kept for reference, will be ported into the new system per the plan.

## Tracked channels (seed)

| Channel ID                  |
|-----------------------------|
| UCM1jNA8DM90LE4ywxBe8RmA    |
| UCd-TcFifNC20TrnEiESNumw    |
| UCO7l1F-8kyiveCXyqlj96CA    |
| UCmFmdM1ZMo0xJW-A4vMrcfw    |
| UCNvXHh8fiVdYo4NkbHph-9w    |
| UC6tOdC66bmw1PTYZ9Mxup0g    |
| UC9GhECy9pXpEnzedm_w07wA    |
| UCe06G4hqXjUlYhB-rDmns4g    |
| UCoOZ8x60iJYz8aqpKZJ5Mkw    |
| UCiU--5PKQOMdfMTG7dTKc7g    |
| UCvgSyOl0NdnpBEYF7fX7Y_A    |
| UCkwdS6Kc2yibIyjM04A0bFQ    |
| UC9rJWdu8-jyyxo73DPevpKg    |
| UCYh0OOdITnYFgkO_vjuvupA    |

## Stack

Node 22 + TypeScript · Postgres 16 + TimescaleDB · Redis + BullMQ · Fastify API · Next.js dashboard · Docker Compose on Ubuntu VPS · Caddy for TLS.

## Status

Pre-implementation. Workspace just contains the plan and the archived prototype.
