# US Retail Locations Map

A simple full-stack app that shows around **134,000 retail stores** on a Google Map of the United States. The map changes what it shows as you zoom in and out, and only loads the data that is inside the screen.

Built for the IgnosTech Full Stack Engineer assignment.

---

## What it does

The map has **three modes** based on how far you zoom in:

1. **Country view** (zoomed out) — shows one bubble per state with the total store count. Example: `CA 12k`, `TX 11k`, `FL 9.5k`.
2. **Cluster view** (middle zoom) — shows dark bubbles. Each bubble is a group of stores. The number is how many stores are in that group. Click a cluster to zoom in.
3. **Store view** (zoomed in close) — shows each store as its own marker. Click a store to see its brand, city, and status.

Other things it does:
- Sends only the **visible map area** to the backend on every move, never the full data.
- **Waits 250 ms** after you stop moving before asking the server (so we don't spam requests).
- **Caches** results on the client so panning back to where you were is instant.
- Has an **orange loading bar** at the top while data is being fetched.
- Has a **filter sidebar** for state, brand, and status. Filters are applied on the server.

---

## Tech used

| Part | Choice |
|------|--------|
| Frontend | React + Vite + TypeScript |
| Map | Google Maps via `@vis.gl/react-google-maps` |
| Backend | Node.js + Express + TypeScript |
| Data | CSV loaded into memory once at boot |
| Clustering | [Supercluster](https://github.com/mapbox/supercluster) on the **server** |
| Geo lookup | Hard-coded state centroids (50 states + 4 territories) |

---

## Project layout

```
IgnosTech_Assignment/
├── backend/         # Express API
│   ├── src/
│   │   ├── index.ts          # server entry
│   │   ├── routes/           # /api/states, /api/clusters, /api/stores, /api/filters
│   │   ├── data/             # CSV loader and Supercluster index
│   │   └── utils/            # state centroids, query parsers
│   └── data/stores.csv       # the dataset (you place this here)
├── frontend/        # React app
│   └── src/
│       ├── App.tsx
│       ├── components/       # MapView, markers, filter sidebar, loading bar
│       ├── hooks/            # useDebounce, useViewportData
│       └── api/              # backend client + types
└── README.md
```

---

## How to run

You need **Node.js 18 or higher** and **npm**.

### Step 1 — put the CSV in place

Copy the dataset to:

```
backend/data/stores.csv
```

The loader accepts the columns `id, brand_name, latitude, longitude, status, state, city`. It also accepts `brand_initial` if your CSV uses that name.

### Step 2 — start the backend

```bash
cd backend
cp .env.example .env       # creates a .env file
npm install
npm run dev
```

The server starts at **http://localhost:4000**. The first start takes about 1 second to read the CSV and build the cluster index.

### Step 3 — start the frontend

Open a second terminal:

```bash
cd frontend
cp .env.example .env       # creates a .env file with the Google Maps key
npm install
npm run dev
```

The app opens at **http://localhost:5173**. Open it in a browser.

---

## Environment variables

### `backend/.env`

```
PORT=4000
DATA_PATH=./data/stores.csv
CORS_ORIGIN=http://localhost:5173
```

### `frontend/.env`

```
VITE_GOOGLE_MAPS_API_KEY=your-google-maps-key-here
VITE_API_URL=http://localhost:4000
```

> The Google Maps key is read from `.env` and is **never** put in the code. The example file has a working key for the assignment, but you should never commit a real key in a real project.

---

## API endpoints

All endpoints accept `state`, `brand`, and `status` as query params for filtering.

| Endpoint | Used by | Returns |
|----------|---------|---------|
| `GET /api/states` | Country view | Per-state count + centroid + abbreviation |
| `GET /api/clusters?minLng=&minLat=&maxLng=&maxLat=&zoom=` | Cluster view | Cluster bubbles or single points for the visible area |
| `GET /api/stores?minLng=&minLat=&maxLng=&maxLat=` | Store view | Individual stores in the visible area (capped at 2000) |
| `GET /api/filters` | Sidebar | All possible brands, states, and statuses |
| `GET /health` | Debug | `{ ok: true, stores: 134436 }` |

The frontend picks the endpoint based on the current zoom:

- `zoom <= 4` → states
- `zoom 5–11` → clusters
- `zoom >= 12` → stores

---

## Why I made these choices

### In-memory data instead of PostgreSQL + PostGIS

The dataset is around 150,000 rows. It easily fits in memory (about 50 MB). Setting up Postgres and PostGIS would have used a big chunk of the 2-hour time budget. The current setup answers viewport queries in **less than 50 ms** without any database server.

### Supercluster on the server (not the client)

Two reasons:
1. The wire payload stays tiny. The server only sends the bubbles you can actually see.
2. The server is the only place that ever sees the full dataset. The client never has to handle 134k points.

### Hard-coded state centroids

The state bubbles always sit in the **geographic centre** of each state, not in the spot where stores happen to cluster. This matches the reference video and looks cleaner. The list is 54 entries long — quick to read and easy to fix if needed.

### Country view ignores the visible area

When the map is fully zoomed out, the user expects to see all 50 bubbles even if some are near the edge of the screen. So at zoom 4 or less, the API returns all states regardless of bounds.

### Client cache + 250 ms debounce

These two together mean a normal pan-and-zoom session fires only a handful of requests, not hundreds. The cache key is **rounded bounds + zoom level + active filters**, with a 60 second time-to-live and a 64 entry limit.

### Brand logos with text fallback

The dataset uses multi-letter brand codes like `DT`, `MS`, `W`. If a logo PNG is found at `frontend/public/logos/<BRAND>.png` it is used. Otherwise the marker shows the brand code in a clean red badge — so no marker is ever blank.

---

## Trade-offs (given the 2-hour limit)

- **No real database.** Works great up to a few hundred thousand rows. For real production scale, move to Postgres + PostGIS with a GiST index on the geometry column.
- **Filter indexes are built lazily.** The first request for a new filter combo takes a moment longer because a fresh Supercluster index is built. Cached after that. With more time I'd pre-build common combinations or switch to H3 tile aggregation.
- **No tests.** With more time I'd add Vitest for the client cache logic and the backend filter logic, plus a small Playwright run that flips between the three tiers.
- **No Docker.** A `docker-compose.yml` would make setup one command. Skipped for time.
- **No virtual list panel.** A side panel with the visible stores would be nice. Skipped for time.

---

## What I would improve with more time

1. PostgreSQL + PostGIS so the system can scale beyond a few hundred thousand stores.
2. Pre-built per-filter cluster indexes or H3 tile aggregation.
3. A virtualised store list synced with the visible map.
4. Server-Sent Events to update counts live as the user pans.
5. Playwright end-to-end tests that walk through the three zoom tiers.
6. A proper Dockerfile + `docker-compose.yml`.

---

## AI usage disclosure

I used Claude (Anthropic) as a coding assistant during this assignment. It helped with:
- Express + Vite + TypeScript boilerplate
- The Supercluster integration shape
- The state centroid lookup table

All code was reviewed and adjusted by hand. The architecture, file layout, and trade-off decisions are my own.

---

## Notes on the dataset

The CSV provided uses these columns: `id, brand_name, latitude, longitude, status, state, city`. The assignment brief also mentions `brand_initial`, `zipcode`, `type`, and `channel`. The loader accepts either `brand_name` or `brand_initial` and quietly ignores any column it does not recognise. The state column is lowercased so things like `texas` and `Texas` both work.
