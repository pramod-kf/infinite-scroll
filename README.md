# Infinite Scroll POC (React + NestJS)

This repository contains a small end-to-end POC:

- `api/`: NestJS service exposing cursor-paginated `GET /items`
- `web/`: React + Vite UI that loads additional pages as you scroll

## Prerequisites

- Node.js + npm

## Run locally (recommended)

From the repo root:

```bash
npm install
npm run install:all
npm run dev
```

This starts:

- API dev server (`nest start --watch`) on `http://localhost:3001`
- Web dev server (`vite`) on `http://localhost:5173`

## Run locally (two terminals)

### API

```bash
cd api
npm install
npm run start:dev
```

Defaults:

- listens on `http://localhost:3001`
- enables CORS for `http://localhost:5173` by default

Optional env vars:

- `PORT` (default `3001`)
- `CORS_ORIGIN` (default `http://localhost:5173`)

### Web

```bash
cd web
npm install
npm run dev
```

Defaults:

- dev server on `http://localhost:5173`
- proxies `/items` to `http://localhost:3001` (see `web/vite.config.ts`)

Optional env vars:

- `VITE_API_BASE_URL` — set this when you want the browser to call the API directly (instead of using the Vite proxy)

## Quick sanity checks

- Open the web UI and scroll to the bottom; “Loaded items” should increase in chunks until you reach the end message.
- Stop the API and scroll again; you should see an error + **Retry** without losing already loaded rows.

## Manual validation checklist (expected behavior)

- **First paint**: initial panel shows “Loading first page…” then items render.
- **Pagination**: each fetch loads **20** items until **500** total (`limit=20`), then shows **End of results**.
- **Scroll trigger**: near-bottom intersection triggers **Loading more…** without needing a button.
- **No duplicate inflight requests**: while a page is loading, you should not see repeated bursts for the same cursor (guarded in the client).
- **Failure + retry**: stop the API mid-scroll → error appears → restart API → **Retry** loads the next page without clearing existing items.
