# ML Service in SafeNet — Role & Scenario Guide

This guide explains how the `ml-service` fits into SafeNet, which officer roles interact with it, and how ML outputs flow through patrol geofencing, analytics dashboards, and the public safety map.

**Related docs:** [Interactive HTML visualization](../visualizations/ml-service-role-scenarios.html) · [COMPLETE-SYSTEM-GUIDE.md](./COMPLETE-SYSTEM-GUIDE.md) (ML technical overview) · [ROLES-QUICK-REFERENCE.md](./ROLES-QUICK-REFERENCE.md) (role capabilities) · [ml-service/README.md](../../ml-service/README.md) (pipeline details)

---

## What the ML Service Is

The [`ml-service`](../../ml-service/) is a standalone **Flask microservice** (port 5001, deployed on Render as `safenet-ml`) that performs crime analytics on police case data stored in MongoDB. It is **not called directly by the browser** — the Node backend proxies all requests via `ML_SERVICE_URL` in [`backend/.env.example`](../../backend/.env.example).

**Two ML algorithms run in [`ml-service/pipeline.py`](../../ml-service/pipeline.py):**

| Algorithm | Purpose | Output |
|-----------|---------|--------|
| **K-Means** | Cluster geolocated cases into patrol zones | GeoJSON polygons with `riskLevel`, `zoneName`, `predictedCount` |
| **Random Forest** | Predict crime type by location/time/features | 10×10 probability grid on `/api/ml/predict` |

**Risk scoring** combines case density (50%), severity (30%), and recency (20%) into four levels: `low`, `medium`, `high`, `critical`. There is no separate "safety score" API — risk is expressed per hotspot zone.

**Training input:** Cases in MongoDB with GPS coordinates (`location.coordinates.coordinates`). Minimum 10 cases to train; 3 to predict. Auto-retrain runs every 3 days via APScheduler in [`ml-service/app.py`](../../ml-service/app.py).

**Training output:** Serialized models in `ml-service/models/*.joblib` plus persisted zones in the MongoDB `hotspots` collection.

---

## System Architecture

```mermaid
flowchart TB
  subgraph dataLayer [Data Layer]
    Cases[(MongoDB cases)]
    Hotspots[(MongoDB hotspots)]
  end

  subgraph mlService [ml-service Flask :5001]
    Pipeline[HotspotPipeline]
    KMeans[K-Means clustering]
    RF[Random Forest classifier]
    Pipeline --> KMeans
    Pipeline --> RF
  end

  subgraph backend [Node Backend]
    HotspotsCtrl[hotspots.controller.js]
    PublicCtrl[public.controller.js]
    Geofencing[geofencing.service.js]
    PatrolsCtrl[patrols.controller.js]
  end

  subgraph frontend [Frontend]
    HotspotsPage[HotspotsPage admin/commander/cso]
    SafetyMap[SafetyMapPage public]
    PatrolsPage[PatrolsPage officer]
  end

  Cases --> Pipeline
  Pipeline --> Hotspots
  Pipeline --> HotspotsCtrl
  HotspotsCtrl -->|ML_SERVICE_URL| mlService
  HotspotsPage --> HotspotsCtrl
  SafetyMap --> PublicCtrl
  PublicCtrl --> Hotspots
  PatrolsPage --> PatrolsCtrl
  PatrolsCtrl --> Geofencing
  Geofencing --> Hotspots
```

**Key design choice:** Most consumers read **cached hotspot polygons from MongoDB**, not live ML calls. The ML service is invoked only for training, on-demand prediction, model status, and crime trends. Officer patrol geofencing always uses the stored `hotspots` collection.

---

## ML API Surface

### Flask endpoints ([`ml-service/app.py`](../../ml-service/app.py))

- `GET /api/ml/health` — liveness
- `GET /api/ml/model-info` — model status, last trained, algorithms
- `POST /api/ml/predict` — run prediction (K-Means summary + RF grid)
- `POST /api/ml/retrain` — full retrain from latest cases
- `GET /api/ml/crime-trends?months=6` — monthly crime counts by type
- `GET /api/ml/evaluation` — train/test metrics
- `GET /api/ml/schedule` — auto-retrain schedule

### Backend proxy ([`backend/src/controllers/hotspots.controller.js`](../../backend/src/controllers/hotspots.controller.js))

| Backend route | ML call | Auth |
|---------------|---------|------|
| `GET /api/hotspots` | None — reads MongoDB | Any authenticated user |
| `GET /api/hotspots/model-status` | → `/api/ml/model-info` | Any authenticated |
| `GET /api/hotspots/crime-trends` | → `/api/ml/crime-trends` | Any authenticated |
| `POST /api/hotspots/predict` | → `/api/ml/predict` | **commander, admin only** |
| `POST /api/hotspots/retrain` | → `/api/ml/retrain` | **commander, admin only** |
| `GET /api/public/hotspots` | None — reads MongoDB | Public (no auth) |

If the ML service is offline (e.g. Render cold start), predict falls back to cached DB hotspots with an `mlOffline` flag.

---

## Officer Roles and ML Usage

Five internal roles exist in [`backend/src/models/User.js`](../../backend/src/models/User.js): `officer`, `investigator`, `cso`, `commander`, `admin`.

### Role × ML Feature Matrix

| Role | Hotspots UI | Run predict/retrain | Crime trends | Patrol geofencing alerts | Contributes training data |
|------|-------------|---------------------|--------------|---------------------------|---------------------------|
| **Public** | Safety map only (`/safety`) | — | — | — | — |
| **CSO** | Yes (`/hotspots`) | No | Yes | — | Yes (creates cases/FIRs) |
| **Commander** | Yes | **Yes** | Yes | Receives supervisor alerts | Yes |
| **Admin** | Yes | **Yes** | Yes | Receives supervisor alerts | Yes |
| **Officer** | No UI access | No | No | **Primary consumer** | Yes (evidence, patrol cases) |
| **Investigator** | No | No | No | — | Yes (case updates) |

Route guards in [`frontend/src/App.tsx`](../../frontend/src/App.tsx):

- `/hotspots` → `admin`, `commander`, `cso`
- `/patrols` → `admin`, `commander`, `officer`

---

## Scenario-by-Scenario Breakdown

### Scenario 1 — Model training (background or manual)

**Who triggers:** APScheduler (every 3 days) or commander/admin via "Retrain Model" on [`HotspotsPage`](../../frontend/src/pages/hotspots/HotspotsPage.tsx).

**Flow:**

1. `POST /api/hotspots/retrain` → Flask `/api/ml/retrain`
2. `HotspotPipeline.train()` reads all geolocated cases from MongoDB
3. K-Means picks optimal K (4–8 clusters) via silhouette score
4. Random Forest trains on tabular features (if ≥2 crime types)
5. Risk zones computed and **written to `hotspots` collection**
6. Models saved as `.joblib` files

**Who benefits:** Everyone downstream — public map, CSO dashboard, and officer geofencing all use the updated polygons after the 60-second geofencing cache expires.

---

### Scenario 2 — On-demand prediction (commander/admin)

**Who:** Commander or admin only (backend `authorize('commander', 'admin')` in [`hotspots.routes.js`](../../backend/src/routes/hotspots.routes.js); UI buttons gated in HotspotsPage).

**Flow:**

1. User opens predict dialog, optionally filters by `crimeType` and `algorithm`
2. `POST /api/hotspots/predict` → Flask `/api/ml/predict`
3. Returns cluster summaries + RF probability grid
4. If ML offline, returns cached hotspots from MongoDB

**Use case:** Ad-hoc analysis before a major operation or after a spike in reports, without waiting for the scheduled retrain.

---

### Scenario 3 — Analytics dashboard (CSO, commander, admin)

**Who:** CSO (read-only analytics), commander, admin (full dashboard).

**Page:** [`frontend/src/pages/hotspots/HotspotsPage.tsx`](../../frontend/src/pages/hotspots/HotspotsPage.tsx)

**On page load:**

- `GET /api/hotspots` — list zones with risk filters
- `GET /api/hotspots/model-status` — is ML online? when last trained?
- `GET /api/hotspots/crime-trends?months=6` — trend chart

**What CSO sees:** Map overlays, zone list, risk badges, confidence scores, predicted incident counts, crime trend charts. CSO **cannot** click Retrain or Run Prediction.

**Use case:** CSO reviews crime patterns when intake reports suggest a spike; commander plans patrol assignments based on high/critical zones.

---

### Scenario 4 — Public safety map

**Who:** Anyone, no login.

**Page:** [`frontend/src/pages/public/SafetyMapPage.tsx`](../../frontend/src/pages/public/SafetyMapPage.tsx)

**Flow:** `GET /api/public/hotspots` → reads cached MongoDB hotspots directly (no live ML call).

**Use case:** Citizens see heatmap/polygon overlays colored by `riskLevel`. Data reflects the last ML training run, not real-time prediction.

---

### Scenario 5 — Officer patrol geofencing (primary operational ML use)

**Who:** Field officers on active patrol.

**Page:** [`frontend/src/pages/patrols/PatrolsPage.tsx`](../../frontend/src/pages/patrols/PatrolsPage.tsx)

**This is how officers "use" ML without ever opening the Hotspots page.**

```mermaid
sequenceDiagram
  participant Officer
  participant PatrolsAPI as PUT /api/patrols/:id/location
  participant Geofencing as geofencing.service.js
  participant HotspotsDB as MongoDB hotspots
  participant Alerts as Alert + Socket
  participant Commander

  Officer->>PatrolsAPI: GPS ping every few seconds
  PatrolsAPI->>Geofencing: checkHotspotEntry(patrol, lat/lng)
  Geofencing->>HotspotsDB: Load ML-trained polygons (60s cache)
  Geofencing->>Geofencing: Point-in-polygon test
  alt Officer enters high/critical zone
    Geofencing->>Officer: SMS/push warning
    Geofencing->>Alerts: Create alert (requiresAck for high/critical)
    Geofencing->>Commander: Supervisor alert + patrol:hotspot_entry socket
  end
```

**Key behavior in [`geofencing.service.js`](../../backend/src/services/geofencing.service.js):**

- Loads ML-trained polygon geometries from MongoDB (not live ML calls)
- 30-minute cooldown per officer per hotspot to prevent alert spam
- **High/critical zones:** SMS/push via `sendHotspotWarning`, alert requires acknowledgment
- **All zones:** Creates Alert record + socket event `patrol:hotspot_entry`
- Commanders/admins at the same station receive supervisor alerts
- Exit triggers `patrol:hotspot_exit` socket event

**Use case:** Officer on foot patrol enters a K-Means-derived high-risk zone near a recent theft cluster — phone buzzes, alert appears in the alerts system, commander is notified.

---

### Scenario 6 — Investigator (no direct ML consumption)

**Who:** Investigators.

**ML relationship:** Investigators do **not** access hotspots, patrols, or ML APIs from the UI. They contribute to ML **indirectly** by creating and updating cases with GPS locations, which feed the next training cycle. They have no read access to ML outputs.

---

### Scenario 7 — Data contribution (all case-creating roles)

**Who:** CSO, officer, investigator, commander, admin — anyone who files cases with location data.

**ML relationship:** Every geolocated case in MongoDB is potential training data. Officers filing evidence-linked cases, CSOs creating FIRs, and investigators updating case locations all improve future hotspot accuracy without interacting with ML directly.

---

## End-to-End Data Lifecycle

```mermaid
flowchart LR
  A[Officers/CSO file cases with GPS] --> B[MongoDB cases collection]
  B --> C[ML retrain scheduled or manual]
  C --> D[hotspots collection + joblib models]
  D --> E1[Public safety map]
  D --> E2[CSO/Commander HotspotsPage]
  D --> E3[Officer patrol geofencing]
  E3 --> F[Alerts + SMS + socket to commander]
```

---

## Important Implementation Notes

1. **Officers never call ML directly** — they consume ML output passively through patrol geofencing against stored polygons.
2. **Investigators have zero ML touchpoints** in the current codebase.
3. **CSO is a viewer**, not an operator — can see analytics but cannot retrain or predict.
4. **Commander and admin are ML operators** — only roles that can trigger predict/retrain.
5. **API vs UI gap:** `GET /api/hotspots/*` is open to any authenticated user at the API level, but the frontend only exposes the page to admin/commander/cso.
6. **No ML in mobile app:** The mobile codebase has no hotspot/ML references; patrol geofencing is web-only today.
7. **Offline resilience:** Cached MongoDB hotspots keep the public map and geofencing working even when the Flask service is asleep on Render.

---

## Key Files Reference

| Area | File |
|------|------|
| ML Flask app | [`ml-service/app.py`](../../ml-service/app.py) |
| ML pipeline (K-Means + RF) | [`ml-service/pipeline.py`](../../ml-service/pipeline.py) |
| Backend ML proxy | [`backend/src/controllers/hotspots.controller.js`](../../backend/src/controllers/hotspots.controller.js) |
| Route auth | [`backend/src/routes/hotspots.routes.js`](../../backend/src/routes/hotspots.routes.js) |
| Officer geofencing | [`backend/src/services/geofencing.service.js`](../../backend/src/services/geofencing.service.js) |
| Patrol GPS handler | [`backend/src/controllers/patrols.controller.js`](../../backend/src/controllers/patrols.controller.js) |
| Hotspot data model | [`backend/src/models/Hotspot.js`](../../backend/src/models/Hotspot.js) |
| Analytics UI | [`frontend/src/pages/hotspots/HotspotsPage.tsx`](../../frontend/src/pages/hotspots/HotspotsPage.tsx) |
| Public map | [`frontend/src/pages/public/SafetyMapPage.tsx`](../../frontend/src/pages/public/SafetyMapPage.tsx) |
| Officer patrol UI | [`frontend/src/pages/patrols/PatrolsPage.tsx`](../../frontend/src/pages/patrols/PatrolsPage.tsx) |
| Role documentation | [ROLES-QUICK-REFERENCE.md](./ROLES-QUICK-REFERENCE.md) |

---

**Last Updated:** May 2026  
**Version:** 1.0.0  
**System:** SafeNet Adama UPIIS
