# API Plan: Public Portal

> **Module**: PUBLIC  
> **Base Path**: `/api/public`  
> **Functional Requirements**: UC-SN-01 (Citizen Crime Reporting), UC-SN-08 (Registries)  
> **Auth Required**: **NONE** — All endpoints are public (unauthenticated)

---

## Overview

The Public Portal API serves the citizen-facing side of UPIIS. It allows unauthenticated users to:

1. **Report crimes** — submit incidents with their National ID
2. **Track case status** — check the progress of a reported case using a tracking number
3. **View wanted/missing persons** — browse the public registries
4. **View crime hotspots** — see AI-predicted risk zones on a public map

This is the only API module that does not require authentication. However, rate limiting and input validation are strictly enforced to prevent abuse.

---

## Citizen Report Submission Flow

```mermaid
sequenceDiagram
    participant CIT as Citizen
    participant PUB as Public API
    participant FAYDA as Fayda ID API
    participant DB_CASE as MongoDB (cases)
    participant DB_PERSON as MongoDB (persons)
    participant NOTIF as Socket.io
    participant CSO as CSO Dashboard

    CIT->>PUB: POST /api/public/report {nationalId, incident details}
    PUB->>PUB: Validate input + rate limit check
    PUB->>FAYDA: Verify nationalId (optional)
    FAYDA-->>PUB: Identity confirmed

    PUB->>DB_CASE: Create case (status: "reported")
    DB_CASE-->>PUB: Case with auto-generated caseNumber

    PUB->>DB_PERSON: Create/find person as complainant
    DB_PERSON-->>PUB: Person linked

    PUB->>NOTIF: emit("new_public_report")
    NOTIF-->>CSO: New report notification

    PUB-->>CIT: 201 {caseNumber: "FIR-2026-0042", message: "Report submitted"}

    Note over CIT: Citizen saves caseNumber<br/>for future tracking
```

---

## Case Tracking Flow

```mermaid
sequenceDiagram
    participant CIT as Citizen
    participant PUB as Public API
    participant DB as MongoDB (cases)

    CIT->>PUB: GET /api/public/track/:caseNumber
    PUB->>DB: Case.findOne({caseNumber}).select(limited fields)
    DB-->>PUB: Case found

    alt Case exists
        PUB-->>CIT: 200 {caseNumber, status, crimeType, createdAt, lastUpdate}
    else Case not found
        PUB-->>CIT: 404 {error: "Case not found"}
    end

    Note over CIT: Citizen sees status<br/>but NO sensitive details<br/>(no suspect names,<br/>no officer info,<br/>no evidence)
```

---

## Endpoints

### `POST /api/public/report`

| Field | Details |
|-------|---------|
| **Purpose** | Submit a crime report as a citizen |
| **Auth** | None (public) |
| **Rate Limit** | 3 reports / hour per IP |

**Request Body:**
```json
{
  "reporterNationalId": "ETH-12345",
  "reporterName": "Abebe Tadesse",
  "reporterPhone": "+251911000000",
  "crimeType": "theft",
  "description": "My phone was stolen at Kebele 03 market around 2pm today.",
  "incidentDate": "2026-03-13",
  "incidentTime": "14:00",
  "location": {
    "address": "Main Market Road, Kebele 03",
    "coordinates": { "lat": 8.5380, "lng": 39.2680 }
  }
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Your report has been submitted successfully.",
  "caseNumber": "FIR-2026-0042",
  "instructions": "Please save your case number to track your report status."
}
```

**Validation Rules:**
- `reporterNationalId`: required
- `reporterName`: required
- `reporterPhone`: required, valid format
- `crimeType`: required
- `description`: required, min 20 characters

---

### `GET /api/public/track/:caseNumber`

| Field | Details |
|-------|---------|
| **Purpose** | Track a reported case's status |
| **Auth** | None (public) |
| **Rate Limit** | 10 requests / hour per IP |

**Response (200):**
```json
{
  "success": true,
  "case": {
    "caseNumber": "FIR-2026-0042",
    "crimeType": "theft",
    "status": "investigating",
    "statusDescription": "Your case is currently under investigation.",
    "reportedDate": "2026-03-13",
    "lastUpdated": "2026-03-14T09:00:00Z"
  }
}
```

> **Privacy**: Only non-sensitive fields are returned. No suspect names, officer details, evidence, or internal notes are exposed.

---

### `GET /api/public/wanted`

| Field | Details |
|-------|---------|
| **Purpose** | List publicly wanted persons |
| **Auth** | None (public) |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `page` | number | Page number |
| `limit` | number | Results per page |

**Response:**
```json
{
  "success": true,
  "count": 12,
  "persons": [
    {
      "fullName": "Suspect Name",
      "photo": "/uploads/mugshots/...",
      "physicalDescription": { "height": "175cm", "distinguishingMarks": "..." },
      "lastKnownLocation": "Kebele 05 area",
      "crimeType": "assault",
      "datePublished": "2026-03-10"
    }
  ]
}
```

> **Privacy**: National IDs are NOT exposed. Only public-safe information is returned.

---

### `GET /api/public/missing`

| Field | Details |
|-------|---------|
| **Purpose** | List missing persons |
| **Auth** | None (public) |

Same structure as wanted but filtered by `wantedStatus: "missing"`.

---

### `GET /api/public/hotspots`

| Field | Details |
|-------|---------|
| **Purpose** | View crime hotspots on public map |
| **Auth** | None (public) |

Returns simplified hotspot data for public consumption (no confidence scores or model details).

---

## Data Privacy Rules

```mermaid
flowchart TD
    subgraph FullData["Internal Data (Officers Only)"]
        F1["Suspect names & IDs"]
        F2["Officer assignments"]
        F3["Evidence details"]
        F4["Investigation notes"]
        F5["Witness information"]
    end

    subgraph PublicData["Public Data (Citizens)"]
        P1["Case number"]
        P2["Crime type"]
        P3["Status (simplified)"]
        P4["Report date"]
        P5["Wanted/Missing photos"]
    end

    FILTER["Privacy Filter<br/>.select() in query"] --> PublicData

    style FullData fill:#fee2e2,stroke:#dc2626
    style PublicData fill:#dcfce7,stroke:#16a34a
    style FILTER fill:#fef3c7,stroke:#d97706
```

---

## Implementation Checklist

- [ ] POST /api/public/report — crime reporting (no auth)
- [ ] GET /api/public/track/:caseNumber — case tracking
- [ ] GET /api/public/wanted — wanted persons list
- [ ] GET /api/public/missing — missing persons list
- [ ] GET /api/public/hotspots — public hotspot map data
- [ ] Rate limiting (express-rate-limit)
- [ ] Input validation (express-validator)
- [ ] Privacy filtering (no sensitive data exposed)
- [ ] Auto-generate caseNumber on report submission
- [ ] Socket.io notification to CSO on new report
