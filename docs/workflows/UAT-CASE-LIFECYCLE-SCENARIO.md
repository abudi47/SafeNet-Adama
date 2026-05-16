# UAT: Real-world scenario — reporting through closure (full-system assessment)

This document is the implementation of the case-lifecycle assessment plan. It describes an end-to-end walkthrough from public reporting to closure, maps every step to UI routes and APIs, and lists how to **automate** the probe that exercises the same flows.

**Related code and docs**

- [CASE-WORKFLOW.md](../guides/CASE-WORKFLOW.md) — short lifecycle overview
- [ROLE-WORKFLOWS.md](../guides/ROLE-WORKFLOWS.md) — roles, transitions, and permissions
- [TEST-CREDENTIALS-CARD.md](../testing/TEST-CREDENTIALS-CARD.md) — seeded badge accounts (after `npm run seed:multi` in `backend/`)

## Prerequisites

1. MongoDB running; backend configured (e.g. `backend/.env`).
2. Seed database: `cd backend && npm run seed:multi`.
3. Start API: `cd backend && npm run dev` (default `http://localhost:5000`).
4. Optional: start frontend `npm run dev` in `frontend/` for manual UI steps ([frontend/src/App.tsx](../frontend/src/App.tsx) routes).

## Case state machine

Global transitions match `Case.VALID_TRANSITIONS` ([backend/src/models/Case.js](../backend/src/models/Case.js)) and `ROLE_ALLOWED_TRANSITIONS` in [backend/src/controllers/cases.controller.js](../backend/src/controllers/cases.controller.js).

```mermaid
flowchart LR
  subgraph public [Public]
    PR[ReportCrime]
    TR[TrackCase]
  end
  subgraph intake [Intake]
    PE[pending]
    RG[registered]
    RJ[rejected]
  end
  subgraph ops [Operations]
    AS[assigned]
    IV[investigating]
    UR[under_review]
    PC[pending_closure]
    CL[closed]
  end
  PR --> PE
  PE --> RG
  PE --> RJ
  RG --> AS
  AS --> IV
  IV --> UR
  UR --> IV
  UR --> PC
  PC --> CL
  TR -.-> PE
  TR -.-> RG
  TR -.-> AS
  TR -.-> IV
  TR -.-> UR
  TR -.-> PC
  TR -.-> CL
```

## Scenario narrative (walkthrough script)

**Setting:** A witness reports a **night-time street robbery** (phone and wallet taken) near a market area. Staff link a **criminal record** suspect, broadcast a **station alert** tied to the case, skim **patrols**, then move the case through **review** and **closure**.

| Step | Actor | Story beat | Product / APIs |
|------|--------|------------|----------------|
| 0 | Anyone | Baseline public trust | `/`, `/wanted`, `/missing`, `/safety` · `GET /api/public/wanted`, `missing`, `hotspots`, `stats` |
| 1 | Citizen | Submit report | [ReportCrimePage.tsx](../frontend/src/pages/public/ReportCrimePage.tsx) · `POST /api/public/report` · station from `GET /api/public/stations` or nearest |
| 2 | Citizen | Track progress | `GET /api/public/track/:caseNumber` |
| 3 | CSO (or admin) | Triage pending queue | Cases list/filter `pending` · `PUT /api/cases/:id/status` → `registered` |
| 4 | CSO | Enrich FIR | `PUT /api/cases/:id` (crime type / description / priority) |
| 5 | Commander (or admin) | Assign team | `PUT /api/cases/:id/assign` · optional `GET /api/cases/:id/assignment-suggestions`, `GET /api/cases/station/:stationId/workload` |
| 6 | Officer / investigator | Start investigation | `PUT /api/cases/:id/status` → `investigating` |
| 7 | Officer / investigator | Build file | `POST /api/cases/:id/notes` · `POST /api/evidence` (multipart or `mediaUrls`) · custody `PUT /api/evidence/:id/transfer` |
| 8 | Investigator / commander / admin | Link suspects | `PUT /api/cases/:id/suspects` (criminal record IDs) |
| 9 | Staff | Registry cross-check | `/persons`, `/criminal-records` · `GET /api/fayda/public/verify/:nationalId` where used |
| 10 | Commander / admin | Ops comms | `POST /api/alerts` with `caseId` · recipients acknowledge · escalate/resolve as needed |
| 11 | Commander / admin | Field ops | `/patrols` · `GET /api/patrols`, `POST /api/patrols/start` (officer), etc. |
| 12 | Officer / investigator | Submit for review | `PUT /api/cases/:id/status` → `under_review` |
| 13 | Commander (or admin) | Quality gate | `under_review` → `investigating` (send back) or → `pending_closure` |
| 14 | Commander (or admin) | Close case | → `closed` |
| 15 | Admin / commander | Oversight | `/audit-logs`, `/reports`, `/hotspots` · `GET /api/audit-logs`, `GET /api/reports`, `GET /api/reports/dashboard` |
| 16 | — | Notifications | Real-time `emitPublicReport` / case updates · optional reporter email on submissions and assignment/status ([public.controller.js](../backend/src/controllers/public.controller.js), [cases.controller.js](../backend/src/controllers/cases.controller.js)) |

### Negative / edge checks

- **Reject path:** CSO moves `pending` → `rejected`; tracking still resolves for the FIR number until policy changes.
- **Permissions:** Assigned **officer** must get **403** on `PUT /api/cases/:id` (field update excludes officer). **CSO** must get **403** on `POST /api/evidence` (only officer/investigator may create evidence).
- **Station scope:** A CSO from **another** station gets **403** on `GET /api/cases/:id` for a case outside their station ([ROLE-WORKFLOWS.md](../guides/ROLE-WORKFLOWS.md)).

### Assessment checklist (“working” signals)

| Area | Pass criteria |
|------|----------------|
| Public | Report returns case number (`pending`), photos optional OK, track returns trimmed fields |
| Intake | CSO/admin can register or reject pending; internal FIR `POST /api/cases` starts `registered` |
| Assignment | After assign, status `assigned` and `assignedOfficerIds` set; suggestions/workload endpoints respond |
| Investigation | Timeline notes; evidence recorded; suspects linked |
| Closure | Commander/admin review transitions only as allowed |
| Cross-modules | Alerts, patrol list, dashboards, hotspots, audit trail load for authorized roles |

## Automated probe (recommended)

From the repository root:

```bash
./scripts/uat-case-lifecycle-assessment.sh
```

Or with an explicit API base URL:

```bash
API_BASE=http://localhost:5000/api ./scripts/uat-case-lifecycle-assessment.sh
```

Requirements: `curl`, `jq`; backend reachable at **`API_BASE`** (default `http://localhost:5000/api`). The script exits non-zero on any failed assertion after the main happy path completes.

Credentials default to seeded **ADM-01 (Central)** users from [TEST-CREDENTIALS-CARD.md](../TEST-CREDENTIALS-CARD.md):

| Role | Badge | Password |
|------|-------|----------|
| CSO | CSO-01-01 | CSO@2026 |
| Commander | CMD-01 | Commander@2026 |
| Investigator | INV-01-01 | Investigator@2026 |
| Officer | OFF-01-01 | Officer@2026 |

Cross-station denial uses **CSO-02-01** (East). Override badges via env if your seed differs: `BADGE_CSO_CROSS=CSO-02-01` etc.

## Manual-only steps

Steps **0**, **16** (full UI/maps and email/inbox verification), and nuanced **alert escalation timers** are best confirmed manually alongside the scripted API run.
