# Seismograph — USGS Earthquake Atlas

## Running locally

Prerequisites: **Node 22+** and **pnpm** (`corepack enable` ships it with Node).

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

Production build / preview:

```bash
pnpm build
pnpm preview
```

The build output in `dist/` is fully static and can be served by any static host.

### Scripts

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Vite dev server |
| `pnpm build` | Typecheck (`tsc -b`) + production build |
| `pnpm preview` | Serve the built app |
| `pnpm test` | Run the Vitest suite |
| `pnpm typecheck` | Type-check only |
| `pnpm lint` | ESLint |

## Decisions

**Results are capped at 10,000 events.** The USGS API returns an HTTP 400 error
when a query matches more than 20,000 events, so every request sends an explicit
`limit=10000` (ordered by most recent). When the cap is hit, the UI shows a banner
inviting the user to narrow their filters. I didn't add pagination because showing
more than ~10,000 points on a map adds no real value — they overlap and stop being
readable; the right answer is a tighter filter, not more points.

**Fetching and processing run in a Web Worker.** A large response (up to 10,000
features) needs to be parsed, filtered and reduced to a lightweight shape before
rendering. Doing that on the main thread would freeze the map exactly when results
arrive. The worker does this work on a separate thread, so the UI stays smooth and
the main thread only renders the finished data.

**Cache invalidation (IndexedDB).** Query results are stored in IndexedDB so repeat
and overlapping filters can be served locally. Freshness uses a two-tier TTL:

- A range that **includes today** is still changing (new events keep arriving and
  USGS revises recent magnitudes), so it expires after **5 minutes**.
- A **fully historical** range is stable and kept for **24 hours**.

Nothing is cached forever, the store is capped (oldest-used entries are evicted
first), and a manual **Refresh** button bypasses the cache to force a fresh fetch.

**React Query on top of IndexedDB.** These solve different problems and work
together. **React Query** manages the *UI state* of a request — it tracks loading
and error states, keeps the previous results on screen while a new search loads
(so the map never flashes empty), and avoids firing the same request twice.
**IndexedDB** is the *durable storage* underneath: it survives page reloads and
holds the data the app asks for. In short: React Query handles "what is the
request doing right now?", IndexedDB handles "where is the data kept?".

## Possible improvements

**Cancel superseded requests.** If the user runs a search and then changes the
filters before it finishes, the first request keeps running for nothing. Forwarding
an `AbortSignal` down to the worker's `fetch` would cancel the outdated request and
avoid results arriving out of order.

**Filters in the URL.** Right now reloading the page resets the filters. Syncing
them to the query string (e.g. `?start=…&end=…&mag=…`) would make searches
shareable and bookmarkable, and they'd survive a reload.
