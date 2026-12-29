# SafeNet Adama UPIIS

**Urban Police Integrated Information System** for Adama — multi-station case management, patrols, alerts, criminal records, and ML-assisted crime hotspot mapping.

| Service | Stack | Default URL |
|---------|--------|-------------|
| Backend API | Node.js, Express, MongoDB | `http://localhost:5000` |
| **API docs (Swagger)** | Try it out — FastAPI-style | `http://localhost:5000/docs` |
| Web app | React, TypeScript, Vite | `http://localhost:3000` |
| ML service | Python, Flask, scikit-learn | `http://localhost:5001` |
| Mobile (optional) | React Native | — |

## Documentation

All extended documentation lives under **[docs/](./docs/)**:

| Resource | Description |
|----------|-------------|
| [docs/README.md](./docs/README.md) | Documentation hub |
| [docs/INDEX.md](./docs/INDEX.md) | File-by-file index |
| [docs/guides/COMPLETE-SYSTEM-GUIDE.md](./docs/guides/COMPLETE-SYSTEM-GUIDE.md) | Full setup and operations |
| [docs/testing/TEST-CREDENTIALS-CARD.md](./docs/testing/TEST-CREDENTIALS-CARD.md) | Demo logins (Quick Fill on login page) |
| [docs/guides/ML-SERVICE-ROLE-GUIDE.md](./docs/guides/ML-SERVICE-ROLE-GUIDE.md) | ML usage by role |
| [docs/api/SWAGGER-API.md](./docs/api/SWAGGER-API.md) | Swagger UI, OpenAPI export, auth in docs |
| [ml-service/README.md](./ml-service/README.md) | Hotspot pipeline deep dive |

**Interactive visualizations** (open in a browser): [docs/visualizations/](./docs/visualizations/)

- [How our system works](./docs/visualizations/how-our-system-works.html) — **complete** architecture, APIs, data flows, roles, ML, security
- [Complete system](./docs/visualizations/safenet-complete-system-visualization.html) — roles, workflow, ML
- [Database schema](./docs/visualizations/database-schema.html) — all collections, fields, relationships

## Architecture

```mermaid
flowchart LR
  UI[Web / Mobile]
  API[Node backend :5000]
  ML[ml-service :5001]
  DB[(MongoDB)]

  UI --> API
  API -->|read/write cases, users, patrols| DB
  API -->|proxy retrain / predict| ML
  ML -->|read cases, write hotspots| DB
  UI -->|hotspot map via API| API
```

- **Cases** are created and updated through the backend (staff workflows, public crime reports).
- **ML** connects to the **same** `MONGODB_URI` as the backend — it does not call the REST API.
- **Hotspot zones** on the map come from the `hotspots` collection, rebuilt when the ML model is trained.

## Quick start

### Docker (recommended for review)

```bash
cp .env.docker.example .env
docker compose up --build -d
docker compose exec backend npm run seed
```

Open http://localhost:3000 — see [DOCKER.md](./DOCKER.md) for full details.

### Prerequisites (manual setup)

- Node.js 18+
- MongoDB (local or Atlas)
- Python 3.10+ (for ML service)

### 1. Backend

```bash
cd backend
cp .env.example .env   # set MONGODB_URI, JWT_SECRET, ML_SERVICE_URL
npm install
npm run seed           # optional: demo users, cases, hotspots
npm run dev            # http://localhost:5000
# Swagger UI (test APIs): http://localhost:5000/docs
# ReDoc: http://localhost:5000/redoc
```

**Test any endpoint:** open `/docs` → login → **Authorize** with `Bearer <token>` → **Try it out**. See [docs/api/SWAGGER-API.md](./docs/api/SWAGGER-API.md).

Export OpenAPI JSON: `npm run swagger:export` → `docs/api/openapi.json`

**National ID service:** `http://localhost:6010/docs` (authorize with `API_KEY` as `X-API-Key`).

### 2. Frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:3000
```

Use **Quick Fill** on the login page or see [TEST-CREDENTIALS-CARD.md](./docs/testing/TEST-CREDENTIALS-CARD.md). Default demo password pattern: `Role@2026` (e.g. `Admin@2026`, `Commander@2026`).

> These passwords are public and for local use only. Production builds hide Quick Fill (`VITE_SHOW_DEMO_LOGINS=false`), and the seed scripts refuse to run with `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`. Never keep these accounts on a deployed system.

### 3. ML service (optional but required for live hotspot retrain)

```bash
cd ml-service
pip install -r requirements.txt
# Create .env with the same MONGODB_URI as backend
export MONGODB_URI="mongodb://localhost:27017/safenet_upiis"
python app.py          # http://localhost:5001
```

In `backend/.env`:

```env
ML_SERVICE_URL=http://127.0.0.1:5001
```

Commander or admin can trigger retrain: `POST /api/hotspots/retrain`. The service also auto-retrains every **3 days** (`RETRAIN_INTERVAL_DAYS`).

## Stations

The system is scoped to **three** Adama police stations (see `backend/src/seeds/stations.config.js`):

| Code | Name | District |
|------|------|----------|
| ADM-01 | Adama Central Police Station | Central |
| ADM-02 | Adama East Police Station | East |
| ADM-03 | Adama West Police Station | West |

City admin (`ADM-001`) has cross-station access. Commander, CSO, investigator, and officer accounts are station-scoped.

## Case coordinates and ML data

ML training and prediction only use cases that have GeoJSON coordinates:

`location.coordinates.coordinates` → `[longitude, latitude]`

The backend resolves location on **create/update** (`backend/src/utils/caseLocation.js`):

1. **Incident GPS** — public “Use my location”, staff case create GPS, or explicit map coordinates.
2. **Station fallback** — if there is a `stationId` but no GPS, the station centroid is stored so the case can still appear in ML (approximate location).

Public reports previously sent GPS only for station routing; coordinates are now merged into `location` before save.

**Backfill** existing cases missing coordinates:

```bash
cd backend
node src/seeds/backfillCaseCoordinates.js --dry-run
node src/seeds/backfillCaseCoordinates.js
```

Then retrain ML so map zones reflect the updated data.

### How ml-service gets data

| When | What happens |
|------|----------------|
| Case created/updated | Backend writes to MongoDB `cases` (with coordinates when possible). |
| Auto-retrain (every 3 days) or `POST /api/hotspots/retrain` | `pipeline.py` reads all geo-located cases, trains K-Means + Random Forest, writes `hotspots`, saves models under `ml-service/models/`. |
| `POST /api/ml/predict` | Re-reads geo cases; uses saved models (does not refresh `hotspots` unless you retrain). |
| Map / `GET /api/hotspots` | Serves documents from `hotspots` (cached zones from last train). |

Query used for training (simplified): cases where `location.coordinates.coordinates` exists. No filter on `status` (open and closed cases are included). Minimum **10** geo cases required to train.

See [ml-service/README.md](./ml-service/README.md) for the full seven-step pipeline.

## Repository layout

| Path | Description |
|------|-------------|
| `backend/` | REST API, Socket.IO, seeds, case location resolver |
| `frontend/` | React + TypeScript web application |
| `mobile/` | React Native mobile app |
| `ml-service/` | Flask hotspot detection (K-Means zones + Random Forest surface) |
| `docs/` | Guides, API specs, visualizations, testing |
| `scripts/` | UAT and utility shell scripts |

### Useful backend scripts

```bash
npm run seed                 # Full dev seed (users, cases, stations)
npm run seed:multi           # Lighter multi-station seed
npm run seed:district-testers
npm run backfill:case-stations
node src/seeds/backfillCaseCoordinates.js
```

## Environment variables (summary)

| Variable | Service | Purpose |
|----------|---------|---------|
| `MONGODB_URI` | backend, ml-service | Shared database |
| `JWT_SECRET` | backend | Auth tokens |
| `ML_SERVICE_URL` | backend | Flask base URL for retrain/predict |
| `MONGODB_URI` | ml-service | Required at startup |
| `RETRAIN_INTERVAL_DAYS` | ml-service | Auto-retrain interval (default `3`) |
| `CORS_ORIGIN` / `FRONTEND_URL` | backend | SPA origin |

Copy examples from `backend/.env.example` and set `MONGODB_URI` in `ml-service` (`.env` or export).

## Git hooks (optional)

To strip accidental `Co-authored-by: Cursor` trailers from commits:

```bash
git config core.hooksPath .githooks
```

## License

MIT — see [LICENSE](./LICENSE) and [IP_OWNERSHIP.md](./IP_OWNERSHIP.md).
