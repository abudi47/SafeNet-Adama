# Role-specific case workflow (reporting → closure)

This document describes how each role sees cases, what actions they can take, and how status moves from public reporting through closure. It matches the implemented behavior in:

- [`backend/src/controllers/cases.controller.js`](../../backend/src/controllers/cases.controller.js)
- [`backend/src/routes/cases.routes.js`](../../backend/src/routes/cases.routes.js)
- [`backend/src/models/Case.js`](../../backend/src/models/Case.js)

The UI mirrors status transition rules in [`frontend/src/pages/cases/CaseDetailPage.tsx`](../../frontend/src/pages/cases/CaseDetailPage.tsx) (`ROLE_ALLOWED_TRANSITIONS`). For a shorter lifecycle-only overview, see [CASE-WORKFLOW.md](./CASE-WORKFLOW.md).

---

## Case statuses (state machine)

Global transitions are enforced by `Case.VALID_TRANSITIONS` in [`backend/src/models/Case.js`](../../backend/src/models/Case.js):

- `pending` → `registered` | `rejected`
- `registered` → `assigned` (in practice via **assignment**—see below)
- `assigned` → `investigating`
- `investigating` → `under_review`
- `under_review` → `pending_closure` | `investigating` (send back for more work)
- `pending_closure` → `closed`
- `closed` / `rejected` → terminal

```mermaid
flowchart LR
  subgraph intake [Intake]
    P[pending]
    R[registered]
    RJ[rejected]
  end
  subgraph ops [Operations]
    A[assigned]
    I[investigating]
    U[under_review]
    PC[pending_closure]
    C[closed]
  end
  P --> R
  P --> RJ
  R --> A
  A --> I
  I --> U
  U --> I
  U --> PC
  PC --> C
```

---

## How a case enters the system (two paths)

| Path | Who | Result |
|------|-----|--------|
| **Public report** | Unauthenticated citizen via `POST /api/public/report` ([`backend/src/controllers/public.controller.js`](../../backend/src/controllers/public.controller.js)) | New case: **`pending`**, station from picker / geo routing; optional confirmation email. |
| **Internal FIR** | `cso`, `admin`, or `commander` via `POST /api/cases` ([`backend/src/routes/cases.routes.js`](../../backend/src/routes/cases.routes.js)) | New case: **`registered`** immediately (`exports.create` sets `status: 'registered'`). |

**pending** = online queue to validate. **registered** = already accepted as FIR (walk-in / official entry).

---

## Visibility: who sees which cases?

List logic in `exports.list` ([`backend/src/controllers/cases.controller.js`](../../backend/src/controllers/cases.controller.js)):

| Role | Scope |
|------|--------|
| **admin** | All stations; optional `station` query parameter filters to one station. |
| **commander**, **cso** | **Own station only** — all non-deleted cases at that station. |
| **investigator**, **officer** | Own station **and** `assignedOfficerIds` contains them. |

Single-case access (`getById`) applies the same station rules; officers and investigators must be assigned.

---

## Status changes: which role may trigger what?

Authoritative matrix: `ROLE_ALLOWED_TRANSITIONS` inside `exports.updateStatus` ([`backend/src/controllers/cases.controller.js`](../../backend/src/controllers/cases.controller.js)).

| Current status | Transition | Roles allowed (besides **admin**, who may perform **any** valid transition) |
|----------------|------------|-----------------------------------------------------------------------------|
| `pending` | → `registered` or `rejected` | **cso** (and **admin**) |
| `registered` | → `assigned` | For commander/CSO, not via status-only API. Use **`PUT /api/cases/:id/assign`**. **Admin** could call status update (`admin: null` in code), but assignment should set `assignedOfficerIds`. |
| `assigned` | → `investigating` | **officer** or **investigator** (must appear in `assignedOfficerIds`), **admin** |
| `investigating` | → `under_review` | **officer** or **investigator** (must appear in `assignedOfficerIds`), **admin** |
| `under_review` | → `pending_closure` or → `investigating` | **commander**, **admin** |
| `pending_closure` | → `closed` | **commander**, **admin** |

**Assignment (`registered` → `assigned` + staff):** `PUT /api/cases/:id/assign` with `authorize('admin', 'commander')`. When the case is `registered`, the controller sets status to **`assigned`** and writes `assignedOfficerIds`. Commanders may only assign users from the **same station** as the case; admins may assign across stations.

### Officer and investigator on the same case

The backend does **not** pick a single “lead” for status moves. `officer` and `investigator` share the **same** allowed transitions for `assigned` → `investigating` and `investigating` → `under_review` (see `ROLE_ALLOWED_TRANSITIONS` in `exports.updateStatus`). The only check is that the acting user’s id is in **`assignedOfficerIds`**.

So if **both** an officer and an investigator are assigned:

- **Either** can move `assigned` → `investigating` (not only the first who was assigned).
- After the case is `investigating`, **either** can move it to `under_review`.

If the officer already moved the case to `investigating`, the investigator is **not** blocked—they can still move it to `under_review` when ready. The API does not enforce turn-taking; the audit log and timeline notes record **who** changed status. Operationally, stations often agree that the investigator owns advancing the lifecycle while the officer focuses on patrol/evidence, but that is a **process** choice, not something the app enforces.

---

## Role-by-role responsibilities

### Admin

- **Visibility:** all stations and cases.
- **Cases:** create internal FIR (`registered`); update case fields (`PUT /api/cases/:id`); assign officers; any status transition; soft-delete where supported in UI/API.
- **Alerts:** broadcast via `POST /api/alerts` (city-wide or per-station recipients); resolve, escalate, delete.
- **Users / stations:** broader user management (see auth and users routes).

### Commander

- **Visibility:** all cases at **own station** (not only assigned).
- **Cases:** create internal FIR; **assign** staff; **review** (`under_review` ↔ `investigating`, `under_review` → `pending_closure`); **final close** (`pending_closure` → `closed`).
- **Alerts:** broadcast to station staff (`POST /api/alerts`); resolve, escalate, delete resolved alerts.
- **Limits:** `PUT /api/cases/:id` is restricted to `cso`, `admin`, and `investigator`—commanders cannot edit description / priority / crime type via that route. They do not have CSO transitions on **`pending`**; CSO (or admin) typically registers or rejects public reports.

### CSO (Customer Service Officer)

- **Visibility:** all cases at **own station**.
- **Cases:** create internal FIR (`registered`); accept or reject the public queue: `pending` → `registered` | `rejected`; update case details via `PUT /api/cases/:id`.
- **Alerts:** can view **station** alert lists (same station); **cannot** create broadcasts (`POST /api/alerts` is commander/admin only).
- **Evidence:** `POST /api/evidence` is limited to **officer** and **investigator** ([`backend/src/routes/evidence.routes.js`](../../backend/src/routes/evidence.routes.js)).

### Investigator

- **Visibility:** **assigned** cases at own station only.
- **Cases:** update case details when assigned; drive investigation: `assigned` → `investigating` → `under_review`; add notes; link suspects (per routes); upload evidence.
- **Alerts:** only alerts where their user id is in `recipientIds`; may **acknowledge**; cannot create or resolve.

### Officer

- **Visibility:** **assigned** cases at own station only.
- **Cases:** same investigation **status** path as investigator when assigned; add notes; upload and transfer evidence; **cannot** use `PUT /api/cases/:id` for core field edits (route excludes officer)—investigator, admin, or CSO handle narrative and priority edits.
- **Alerts:** same as investigator for receive/acknowledge.

---

## End-to-end narrative (reporting → closure)

1. **Report:** Citizen submits public report → case **`pending`** at chosen or routed station.
2. **FIR decision:** **CSO** (or **admin**) sets **`registered`** or **`rejected`**.
3. **Assignment:** **Commander** or **admin** calls **assign** → **`assigned`** plus officer/investigator IDs.
4. **Investigation:** Assigned **officer** or **investigator** moves **`assigned` → `investigating`**, adds notes and evidence, then **`investigating` → `under_review`**.
5. **Supervisory review:** **Commander** (or **admin**) either sends back **`under_review` → `investigating`** or approves **`under_review` → `pending_closure`**.
6. **Closure:** **Commander** or **admin** sets **`pending_closure` → `closed`**.
7. **Audit and notify:** Status changes append timeline notes, write audit logs, emit real-time updates, and email the reporter if `reporterInfo.email` is set (`updateStatus` in the cases controller).

---

## Alerts (broadcasts) vs cases

**Cases** are structured records with a lifecycle (FIR → assignment → investigation → closure). **Alerts** are **targeted broadcast messages** to staff: wanted/missing/emergency/crime awareness. They are separate from the case workflow; you may still set `caseId` on an alert to relate it to an open file.

| | **Case** | **Alert** |
|---|----------|-----------|
| **Purpose** | Record and investigate an incident | Notify officers/investigators quickly |
| **Created by** | Public report, CSO/admin/commander (FIR), etc. | **Admin** or **commander** only (`POST /api/alerts`) |
| **Recipients** | Assignment on the case (`assignedOfficerIds`) | Explicit user IDs, `all` (station or city for admin), or `station:<id>` |
| **Typical flow** | Status transitions (`pending` → … → `closed`) | `active` → acknowledge → optional escalation → **resolve** (commander/admin) |
| **Who sees lists** | By role + station + assignment (see above) | Officers/investigators: only if in `recipientIds`; commander/CSO: station-wide list; admin: all stations |

Implementation: [`backend/src/models/Alert.js`](../../backend/src/models/Alert.js), [`backend/src/controllers/alerts.controller.js`](../../backend/src/controllers/alerts.controller.js), [`backend/src/routes/alerts.routes.js`](../../backend/src/routes/alerts.routes.js). New alerts get a default **15-minute** acknowledgment deadline; unacknowledged alerts can **escalate** automatically ([`backend/src/services/alertEscalation.service.js`](../../backend/src/services/alertEscalation.service.js)). High-priority alerts may trigger SMS/push ([`backend/src/services/notification.service.js`](../../backend/src/services/notification.service.js)).
