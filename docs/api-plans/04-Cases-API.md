# API Plan: Case Management (FIR & Cases)

> **Module**: CASES  
> **Base Path**: `/api/cases`  
> **Functional Requirements**: FR-CSO-03, FR-CSO-04, FR-ADM-01, FR-ADM-02, FR-ADM-04, FR-INV-01 to FR-INV-05  
> **Auth Required**: All endpoints protected — varies by role

---

## Overview

The Case Management API is the **core operational module** of UPIIS. It handles the full lifecycle of criminal cases, from citizen-submitted reports through CSO validation, FIR creation, investigator assignment, evidence linking, and final closure. This is the most complex API in the system, involving multiple roles, status transitions, and cross-module interactions.

---

## Case Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Reported: Citizen submits report
    Reported --> UnderReview: CSO picks up report
    UnderReview --> Rejected: CSO rejects (insufficient info)
    UnderReview --> FIR_Created: CSO validates & creates FIR
    FIR_Created --> Assigned: Admin assigns investigator
    Assigned --> Investigating: Investigator begins work
    Investigating --> Investigating: Add evidence / notes / suspects
    Investigating --> PendingReview: Investigator submits final report
    PendingReview --> Investigating: Commander requests more work
    PendingReview --> Closed: Commander approves closure
    Closed --> Archived: After retention period
    Rejected --> [*]
    Archived --> [*]
```

---

## Full Sequence — Report to Resolution

```mermaid
sequenceDiagram
    participant CIT as Citizen
    participant PUB as Public API
    participant CSO as CSO Officer
    participant CASE as Cases API
    participant ADM as Administrator
    participant INV as Investigator
    participant CMD as Commander
    participant DB as MongoDB
    participant NOTIF as Socket.io

    Note over CIT,NOTIF: Phase 1: Report Submission
    CIT->>PUB: POST /api/public/report {incident details}
    PUB->>DB: Create case (status: "reported")
    DB-->>PUB: Case with caseNumber
    PUB-->>CIT: 201 {caseNumber: "FIR-2026-0042"}
    PUB->>NOTIF: Emit "new_report" to CSO dashboard

    Note over CIT,NOTIF: Phase 2: CSO Review
    CSO->>CASE: GET /api/cases?status=reported
    CASE-->>CSO: List of pending reports
    CSO->>CASE: PUT /api/cases/:id/status {status: "fir_created", priority: "high"}
    CASE->>DB: Update case status
    CASE->>NOTIF: Emit "case_updated"

    Note over CIT,NOTIF: Phase 3: Assignment
    ADM->>CASE: PUT /api/cases/:id/assign {officerIds: [...]}
    CASE->>DB: Update assignedOfficerIds
    CASE->>NOTIF: Emit "case_assigned" to investigators
    CASE-->>ADM: 200 {updated case}

    Note over CIT,NOTIF: Phase 4: Investigation
    INV->>CASE: POST /api/cases/:id/notes {text, attachments}
    INV->>CASE: PUT /api/cases/:id/suspects {suspectIds: [...]}
    INV->>CASE: PUT /api/cases/:id/status {status: "pending_review"}

    Note over CIT,NOTIF: Phase 5: Closure
    CMD->>CASE: PUT /api/cases/:id/status {status: "closed", resolution: "..."}
    CASE->>DB: Update case
    CASE->>NOTIF: Emit "case_closed"
```

---

## Endpoints

### `GET /api/cases`

| Field | Details |
|-------|---------|
| **Purpose** | List cases with filtering and pagination |
| **Auth** | `protect` — filtered by role (officers see only assigned) |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `status` | string | Filter by case status |
| `crimeType` | string | Filter by crime type |
| `priority` | string | Filter by priority (low, medium, high, critical) |
| `assignedTo` | ObjectId | Filter by assigned officer |
| `station` | ObjectId | Filter by station |
| `dateFrom` | date | Filter by creation date range start |
| `dateTo` | date | Filter by creation date range end |
| `search` | string | Search case number, description |
| `page` | number | Page number |
| `limit` | number | Results per page |

---

### `GET /api/cases/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get full case detail with populated references |
| **Auth** | `protect` (role-based visibility) |

**Response includes:**
- Case metadata
- Assigned officers (populated)
- Evidence items (populated)
- Suspects / criminal records (populated)
- Persons (victims, witnesses)
- Investigation notes with timestamps
- Status history / timeline

---

### `POST /api/cases`

| Field | Details |
|-------|---------|
| **Purpose** | Create a new case / FIR |
| **Auth** | `protect` + `authorize('cso', 'admin', 'commander')` |
| **Audit** | Logged: "CASE_CREATED" |

**Request Body:**
```json
{
  "crimeType": "theft",
  "description": "Reported theft at Kebele 03 market area...",
  "priority": "medium",
  "location": {
    "address": "Main Market Road, Kebele 03",
    "coordinates": { "lat": 8.5380, "lng": 39.2680 }
  },
  "reporterInfo": {
    "nationalId": "ETH-12345",
    "name": "Abebe Tadesse",
    "phone": "+251911000000"
  }
}
```

**Auto-generated fields:**
- `caseNumber`: "FIR-2026-XXXX" (sequential)
- `status`: "reported" or "fir_created"
- `createdBy`: from JWT user
- `createdAt`: timestamp

---

### `PUT /api/cases/:id/assign`

| Field | Details |
|-------|---------|
| **Purpose** | Assign officers/investigators to a case |
| **Auth** | `protect` + `authorize('admin', 'commander')` |
| **Audit** | Logged: "CASE_ASSIGNED" |

**Request Body:**
```json
{
  "officerIds": ["665a...", "665b..."],
  "notes": "Assigned due to expertise in theft cases"
}
```

---

### `PUT /api/cases/:id/status`

| Field | Details |
|-------|---------|
| **Purpose** | Update case status (with validation of allowed transitions) |
| **Auth** | `protect` — role determines allowed transitions |
| **Audit** | Logged: "CASE_STATUS_CHANGED" |

**Request Body:**
```json
{
  "status": "investigating",
  "reason": "Starting field investigation"
}
```

**Allowed Transitions by Role:**

```mermaid
flowchart TD
    subgraph CSO_Can["CSO Can"]
        R1["reported → under_review"]
        R2["under_review → fir_created"]
        R3["under_review → rejected"]
    end

    subgraph Admin_Can["Admin Can"]
        A1["fir_created → assigned"]
    end

    subgraph Inv_Can["Investigator Can"]
        I1["assigned → investigating"]
        I2["investigating → pending_review"]
    end

    subgraph Cmd_Can["Commander Can"]
        C1["pending_review → closed"]
        C2["pending_review → investigating"]
    end

    style CSO_Can fill:#d1fae5
    style Admin_Can fill:#dbeafe
    style Inv_Can fill:#fef3c7
    style Cmd_Can fill:#ede9fe
```

---

### `POST /api/cases/:id/notes`

| Field | Details |
|-------|---------|
| **Purpose** | Add investigation notes to a case |
| **Auth** | `protect` + must be assigned to case |

**Request Body:**
```json
{
  "text": "Interviewed witness at market. Description matches suspect profile.",
  "type": "investigation_update"
}
```

---

### `PUT /api/cases/:id/suspects`

| Field | Details |
|-------|---------|
| **Purpose** | Link suspect criminal records to case |
| **Auth** | `protect` + `authorize('investigator', 'admin', 'commander')` |

**Request Body:**
```json
{
  "suspectIds": ["665c..."]
}
```

---

## Cross-Module Interactions

```mermaid
flowchart TD
    CASES["Cases API"] --> EVIDENCE["Evidence API<br/>Link evidence items"]
    CASES --> CRIMINAL["Criminal Records API<br/>Link suspects"]
    CASES --> PERSONS["Persons API<br/>Victims & witnesses"]
    CASES --> ALERTS["Alerts API<br/>Notify on status change"]
    CASES --> AUDIT["Audit Log<br/>Track all changes"]
    CASES --> REPORTS["Reports API<br/>Case statistics"]
    CASES --> PUBLIC["Public API<br/>Status tracking"]

    style CASES fill:#2563eb,color:#fff
    style EVIDENCE fill:#f59e0b,color:#fff
    style CRIMINAL fill:#dc2626,color:#fff
    style PERSONS fill:#059669,color:#fff
    style ALERTS fill:#7c3aed,color:#fff
    style AUDIT fill:#6b7280,color:#fff
    style REPORTS fill:#0891b2,color:#fff
    style PUBLIC fill:#64748b,color:#fff
```

---

## Data Model: `cases`

```mermaid
classDiagram
    class Case {
        +ObjectId _id
        +String caseNumber [unique, auto-gen]
        +String crimeType
        +String description
        +Enum status
        +Enum priority [low|medium|high|critical]
        +Object location {address, coordinates}
        +Array~ObjectId~ assignedOfficerIds → users
        +Array~ObjectId~ evidenceIds → evidence
        +Array~ObjectId~ suspectIds → criminal_records
        +Array~ObjectId~ personIds → persons
        +Array notes [{text, addedBy, createdAt}]
        +Object reporterInfo {nationalId, name, phone}
        +ObjectId createdBy → users
        +ObjectId stationId → stations
        +Date createdAt
        +Date updatedAt
    }
```

---

## Implementation Checklist

- [ ] Case model with auto-generated caseNumber
- [ ] `generateCaseNumber()` utility
- [ ] GET /api/cases — list with role-based filtering
- [ ] GET /api/cases/:id — full detail with populated refs
- [ ] POST /api/cases — create case/FIR
- [ ] PUT /api/cases/:id/assign — assign officers
- [ ] PUT /api/cases/:id/status — status transitions with validation
- [ ] POST /api/cases/:id/notes — add investigation notes
- [ ] PUT /api/cases/:id/suspects — link suspects
- [ ] Status transition validation logic
- [ ] Socket.io events for case updates
- [ ] Audit logging for all mutations
- [ ] Express-validator rules
