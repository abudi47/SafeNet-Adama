# Codebase Audit — Backend, Frontend, ML Service

A consolidated audit of leftover and must-modify functionality across the three services. Each finding is tagged by severity:

- **P0** — correctness/contract bug, silent data loss, or broken integration. Fix immediately.
- **P1** — should-fix soon (security/UX/consistency).
- **P2** — clean-up / nice-to-have (dev artifacts, dead code, locale drift).

## Service Topology

```mermaid
flowchart LR
    Citizen[Public Citizen] --> Frontend
    Frontend -->|REST + Socket.io| Backend
    Backend -->|Mongoose| MongoDB[(MongoDB)]
    Backend -->|HTTP| MLService[ml-service Flask]
    MLService -->|read cases| MongoDB
    Backend -->|SMTP| Email[Nodemailer]
    Backend -->|Twilio| SMS[Twilio SMS]
    Backend -->|FCM| Push[Firebase FCM]

    subgraph p0 [P0 Hotspots]
        AuditEnum[backend AuditLog enum drift]
        AlertField[backend pendingActions severity vs priority]
        FaydaApi[frontend faydaAPI.verify contract mismatch]
        PhoneField[backend User phone vs phoneNumber split]
    end

    Backend -.-> AuditEnum
    Backend -.-> AlertField
    Frontend -.-> FaydaApi
    Backend -.-> PhoneField
```

---

## 1. Backend (`backend/src/`)

### P0 — Must fix

- **Audit log enum drift** (silent log loss). Controllers/services emit audit actions that are not in the enum in [backend/src/models/AuditLog.js](backend/src/models/AuditLog.js); writes throw a validation error and are swallowed by the audit logger:
  - `CASE_DELETED` — [backend/src/controllers/cases.controller.js](backend/src/controllers/cases.controller.js) line 583
  - `FCM_TOKEN_REGISTERED`, `FCM_TOKEN_REMOVED` — [backend/src/controllers/auth.controller.js](backend/src/controllers/auth.controller.js) lines 313, 335
  - `EVIDENCE_QR_SCANNED` — [backend/src/controllers/evidence.controller.js](backend/src/controllers/evidence.controller.js) line 107
  - `PATROL_HOTSPOT_ENTRY` — [backend/src/services/geofencing.service.js](backend/src/services/geofencing.service.js) line 277
  - `ALERT_ESCALATED`, `ALERT_MANUALLY_ESCALATED` — [backend/src/services/alertEscalation.service.js](backend/src/services/alertEscalation.service.js) lines 167, 277
- **Alert priority/severity bug**. [backend/src/controllers/pendingActions.controller.js](backend/src/controllers/pendingActions.controller.js) line 101 queries `{ severity: 'critical' }`, but the schema field is `priority` ([backend/src/models/Alert.js](backend/src/models/Alert.js) line 33) AND the enum doesn't include `'critical'` (only `low/medium/high`). Result: critical-alerts count is always 0 even though [backend/src/services/notification.service.js](backend/src/services/notification.service.js) line 182 expects `'critical'`.
- **User phone vs phoneNumber split**. The schema declares both `phone` ([backend/src/models/User.js](backend/src/models/User.js) line 46) and `phoneNumber` (line 66). Auth/users controllers write only `phone` ([backend/src/controllers/auth.controller.js](backend/src/controllers/auth.controller.js) line 74, [backend/src/controllers/users.controller.js](backend/src/controllers/users.controller.js) line 64), but [backend/src/services/notification.service.js](backend/src/services/notification.service.js) lines 151, 206, 237, 268 and [backend/src/services/geofencing.service.js](backend/src/services/geofencing.service.js) line 178 read only `phoneNumber`. Net effect: SMS/FCM contact paths are unreachable for normally created users.

### P1 — Should fix

- **Hardcoded JWT fallback `safenet-dev-secret`** in [backend/src/middleware/auth.js](backend/src/middleware/auth.js) line 8 and [backend/src/config/socket.js](backend/src/config/socket.js) line 5. Production should fail-fast if `JWT_SECRET` is missing.
- **ML wiring inconsistency**: [backend/src/controllers/hotspots.controller.js](backend/src/controllers/hotspots.controller.js) line 67 silently falls back to DB cache when ML offline, while line 130 hard-fails 503. Behavior should be uniform.
- **Hardcoded ML service default URL** `http://localhost:5001` in [backend/src/controllers/hotspots.controller.js](backend/src/controllers/hotspots.controller.js) line 3.
- **Validation gaps on `PUT /:id` routes** — no body validators on:
  - [backend/src/routes/stations.routes.js](backend/src/routes/stations.routes.js) line 202
  - [backend/src/routes/users.routes.js](backend/src/routes/users.routes.js) line 140
  - [backend/src/routes/persons.routes.js](backend/src/routes/persons.routes.js) line 194
  - [backend/src/routes/criminalRecords.routes.js](backend/src/routes/criminalRecords.routes.js) line 197
  - [backend/src/routes/cases.routes.js](backend/src/routes/cases.routes.js) line 238
- **Role-guard gaps** on sensitive reads:
  - [backend/src/routes/evidence.routes.js](backend/src/routes/evidence.routes.js) lines 83, 105
  - [backend/src/routes/criminalRecords.routes.js](backend/src/routes/criminalRecords.routes.js) line 79
  - [backend/src/routes/persons.routes.js](backend/src/routes/persons.routes.js) lines 82, 104
- **Mongo-id param validation** missing on most `:id` and `:stationId` routes.

### P2 — Cleanup

- **Unused exports**: `sendCaseAssignmentNotification`, `sendPasswordResetNotification` in [backend/src/services/notification.service.js](backend/src/services/notification.service.js).
- **Unused imports**: `fs`, `path` in [backend/src/services/reportExport.service.js](backend/src/services/reportExport.service.js).
- **Deprecated patrol fields** still accepted in [backend/src/routes/patrols.routes.js](backend/src/routes/patrols.routes.js) lines 97, 100.
- **Backend endpoints unused by frontend** (decide: wire up or remove):
  - `POST/DELETE /api/auth/fcm-token`
  - `POST /api/alerts/:id/escalate`
  - `GET /api/users/:id/workload`
  - `GET /api/fayda/public/verify/:nationalId`
  - `GET /api/health`
- **Mock service**: [backend/src/services/fayda.service.js](backend/src/services/fayda.service.js) is explicitly mock; document this on the public docs page.

---

## 2. Frontend (`frontend/src/`)

### P0 — Must fix

- **`faydaAPI.verify` contract mismatch**. Frontend does `POST /fayda/verify` ([frontend/src/lib/api.ts](frontend/src/lib/api.ts) line 210, called from [frontend/src/pages/criminal-records/CriminalRecordsPage.tsx](frontend/src/pages/criminal-records/CriminalRecordsPage.tsx) line 177) but backend exposes `GET /api/fayda/verify/:nationalId` ([backend/src/routes/fayda.routes.js](backend/src/routes/fayda.routes.js) line 90). Fayda verification button is broken.

### P1 — Should fix

- **Debug socket logs left in runtime code** (not in catch blocks): [frontend/src/lib/socket.ts](frontend/src/lib/socket.ts) lines 23, 27, 32.
- **Locale key drift** — Amharic file missing `nav.actions` and `nav.commanderAssignments` ([frontend/src/locales/am.json](frontend/src/locales/am.json) vs [frontend/src/locales/en.json](frontend/src/locales/en.json)).

### P2 — Cleanup

- **Unused components** (no import sites found):
  - [frontend/src/components/dashboard/ActionCenterWidget.tsx](frontend/src/components/dashboard/ActionCenterWidget.tsx)
  - [frontend/src/components/layout/Header.tsx](frontend/src/components/layout/Header.tsx)
- All 28 pages are routed (no dead pages).
- No `false &&` blocks, no no-op handlers, no hardcoded mock data in active screens.
- API base + socket URL correctly read from env.

---

## 3. ML Service (`ml-service/`)

### P0 — Must fix

- **`predict` re-fits KMeans/DBSCAN per request** instead of using the saved models loaded at startup. See [ml-service/pipeline.py](ml-service/pipeline.py) lines 537–571. Only the RandomForest branch (lines 597–611) actually uses `self.rf_model`. This makes predictions non-deterministic and slow, and renders the saved `kmeans.joblib` essentially unused.

### P1 — Should fix

- **Broad `except Exception:` swallowing** with no logging:
  - [ml-service/pipeline.py](ml-service/pipeline.py) lines 383, 463
  - [ml-service/import_csv.py](ml-service/import_csv.py) line 98
- **Thin input validation on `POST /api/ml/predict`** ([ml-service/app.py](ml-service/app.py) lines 73–97). `algorithm` and `nClusters` aren't strictly type/range-checked. No auth/rate limit on the Flask service.
- **Hardcoded port + retrain interval** in [ml-service/app.py](ml-service/app.py) lines 28, 148.
- **Unused ML endpoints from backend**: `/api/ml/health`, `/api/ml/schedule`, `/api/ml/evaluation`.

### P2 — Cleanup

- **Stray dev artifacts** in the service tree:
  - [ml-service/Untitled](ml-service/Untitled) — scratch file with one shell line.
  - [ml-service/SafeNet_ML_Training_Visualization.ipynb](ml-service/SafeNet_ML_Training_Visualization.ipynb), [ml-service/SafeNet_ML_Uploads_Testing.ipynb](ml-service/SafeNet_ML_Uploads_Testing.ipynb) — research notebooks; consider moving out of runtime tree.
  - [ml-service/generate_mock_datasets.py](ml-service/generate_mock_datasets.py) — explicit mock generator; keep dev-only.
- **Many `print()` debug calls** in [ml-service/app.py](ml-service/app.py), [ml-service/pipeline.py](ml-service/pipeline.py), [ml-service/import_csv.py](ml-service/import_csv.py). Convert to `logging`.
- Datasets in `ml-service/data/` are synthetic and only referenced by notebooks, not by `app.py`/`pipeline.py` runtime (which reads from MongoDB).

---

## Fix Plan Already Applied (P0 only)

The four P0 items above are addressed in the same change as this audit:

1. AuditLog enum extended with the seven missing actions.
2. `pendingActions` query corrected to use `priority`, and `'critical'` added to the Alert priority enum so existing handlers actually trigger.
3. `faydaAPI.verify` switched to `GET /fayda/verify/:nationalId` and call site updated.
4. Notification + geofencing services now read `user.phone ?? user.phoneNumber`; `phoneNumber` marked deprecated in the User schema.

P1 and P2 items are intentionally deferred — they are documented above with file/line citations for future passes.
