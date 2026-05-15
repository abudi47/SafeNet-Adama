# API Plan: Evidence Management

> **Module**: EVIDENCE  
> **Base Path**: `/api/evidence`  
> **Functional Requirements**: FR-EVI-01, FR-EVI-02, FR-POL-05, UC-SN-04  
> **Auth Required**: All endpoints protected

---

## Overview

The Evidence Management API implements a **secure digital chain of custody** system. Every piece of physical or digital evidence is tracked from collection at the crime scene through forensic analysis, storage, and eventual disposition. QR codes are generated for each item to enable scanning and tracking. All transfers and status changes are immutably logged.

---

## Evidence Chain of Custody Flow

```mermaid
stateDiagram-v2
    [*] --> Collected: Officer photographs & logs at scene
    Collected --> QR_Generated: System generates unique QR code
    QR_Generated --> InTransit: Officer transports to station
    InTransit --> Received: Evidence custodian confirms receipt
    Received --> InAnalysis: Sent to forensics lab
    InAnalysis --> InStorage: Returned from analysis
    InStorage --> InCourt: Submitted as court evidence
    InCourt --> InStorage: Returned from court
    InStorage --> Disposed: Post-trial disposition
    InStorage --> Archived: Case closed — archived

    note right of QR_Generated: QR code is printed<br/>and attached to<br/>physical evidence
    note right of InAnalysis: Digital evidence<br/>cannot be modified<br/>only appended
```

---

## Evidence Collection Sequence

```mermaid
sequenceDiagram
    participant OFF as Officer (Mobile/Web)
    participant API as Evidence API
    participant QR as QR Generator
    participant FILES as File Storage
    participant DB as MongoDB (evidence)
    participant CASE as Cases API
    participant AUDIT as Audit Log

    OFF->>API: POST /api/evidence {caseId, type, description, files}
    API->>FILES: Upload media files (photos, documents)
    FILES-->>API: File URLs
    API->>QR: generateQRCode(evidenceId)
    QR-->>API: QR code data URL
    API->>DB: Create evidence document
    DB-->>API: Evidence with _id
    API->>CASE: Link evidence to case.evidenceIds
    API->>AUDIT: Log "EVIDENCE_COLLECTED" {officerId, caseId, evidenceId}
    API-->>OFF: 201 {evidence with QR code}

    Note over OFF: Officer prints QR<br/>and attaches to<br/>physical item

    OFF->>API: PUT /api/evidence/:id/transfer {toOfficerId, reason}
    API->>DB: Push to chainOfCustody array
    API->>AUDIT: Log "EVIDENCE_TRANSFERRED"
    API-->>OFF: 200 {updated evidence}
```

---

## Endpoints

### `GET /api/evidence`

| Field | Details |
|-------|---------|
| **Purpose** | List evidence items with filters |
| **Auth** | `protect` + `authorize('investigator', 'admin', 'commander', 'officer')` |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `caseId` | ObjectId | Filter by case |
| `type` | string | Filter by evidence type (physical, digital, document, photo) |
| `status` | string | Filter by custody status |
| `search` | string | Search by description or QR code |

---

### `GET /api/evidence/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get evidence detail with full chain of custody |
| **Auth** | `protect` |
| **Audit** | Logged: "EVIDENCE_VIEWED" |

**Response:**
```json
{
  "success": true,
  "evidence": {
    "_id": "665e...",
    "caseId": { "_id": "665d...", "caseNumber": "FIR-2026-0042" },
    "qrCode": "data:image/png;base64,...",
    "type": "physical",
    "description": "Knife found at crime scene, 15cm blade",
    "status": "in_storage",
    "mediaUrls": ["/uploads/evidence/665e_1.jpg"],
    "location": { "lat": 8.5380, "lng": 39.2680 },
    "chainOfCustody": [
      {
        "officerId": { "_id": "...", "fullName": "Off. Meron", "badgeNumber": "POL-042" },
        "action": "collected",
        "timestamp": "2026-03-10T14:30:00Z",
        "notes": "Found near entrance"
      },
      {
        "officerId": { "_id": "...", "fullName": "Cust. Alemu", "badgeNumber": "POL-018" },
        "action": "received",
        "timestamp": "2026-03-10T16:45:00Z",
        "notes": "Received at evidence room"
      }
    ],
    "collectedBy": { "fullName": "Off. Meron", "badgeNumber": "POL-042" },
    "createdAt": "2026-03-10T14:30:00Z"
  }
}
```

---

### `POST /api/evidence`

| Field | Details |
|-------|---------|
| **Purpose** | Log new evidence item with media upload |
| **Auth** | `protect` + `authorize('officer', 'investigator')` |
| **Audit** | Logged: "EVIDENCE_COLLECTED" |
| **Upload** | Multer middleware for file upload |

**Request (multipart/form-data):**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `caseId` | ObjectId | Yes | Associated case |
| `type` | string | Yes | physical, digital, document, photo |
| `description` | string | Yes | Detailed description |
| `location` | JSON | No | GPS coordinates where collected |
| `files` | File[] | No | Evidence photos/documents |

---

### `PUT /api/evidence/:id/transfer`

| Field | Details |
|-------|---------|
| **Purpose** | Record custody transfer (requires digital confirmation) |
| **Auth** | `protect` (current custodian or admin) |
| **Audit** | Logged: "EVIDENCE_TRANSFERRED" |

**Request Body:**
```json
{
  "toOfficerId": "665a...",
  "reason": "Transferring to forensics lab",
  "action": "transferred_to_lab"
}
```

---

### `PUT /api/evidence/:id/status`

| Field | Details |
|-------|---------|
| **Purpose** | Update evidence status |
| **Auth** | `protect` + `authorize('investigator', 'admin')` |
| **Audit** | Logged: "EVIDENCE_STATUS_CHANGED" |

---

### `GET /api/evidence/scan/:qrCode`

| Field | Details |
|-------|---------|
| **Purpose** | Look up evidence by scanning QR code |
| **Auth** | `protect` (any officer) |

---

## Tamper Detection

```mermaid
flowchart TD
    A["Evidence record<br/>modification attempt"] --> B{"Is user the<br/>current custodian?"}
    B -->|No| C["BLOCK modification"]
    C --> D["Alert case investigator"]
    D --> E["Log TAMPER_ATTEMPT<br/>to audit trail"]

    B -->|Yes| F{"Is modification<br/>allowed?"}
    F -->|Append only| G["Add to chain<br/>of custody"]
    F -->|Edit existing| H["BLOCK: Evidence<br/>records are immutable"]
    H --> E

    style C fill:#fee2e2,stroke:#dc2626
    style H fill:#fee2e2,stroke:#dc2626
    style G fill:#dcfce7,stroke:#16a34a
    style E fill:#fef3c7,stroke:#d97706
```

---

## Data Model: `evidence`

```mermaid
classDiagram
    class Evidence {
        +ObjectId _id
        +ObjectId caseId → cases
        +String qrCode [unique, auto-gen]
        +Enum type [physical|digital|document|photo]
        +String description
        +Enum status [collected|in_transit|received|in_analysis|in_storage|in_court|disposed|archived]
        +Array~String~ mediaUrls
        +Object location {lat, lng}
        +Array~CustodyEntry~ chainOfCustody
        +ObjectId collectedBy → users
        +Date createdAt
    }

    class CustodyEntry {
        +ObjectId officerId → users
        +String action
        +Date timestamp
        +String notes
    }

    Evidence *-- CustodyEntry
    Evidence --> Case : belongs to
```

---

## Implementation Checklist

- [ ] Evidence Mongoose model with chain of custody sub-document
- [ ] QR code generation utility (qrcode package)
- [ ] Multer setup for file uploads
- [ ] GET /api/evidence — list with filters
- [ ] GET /api/evidence/:id — full detail with chain of custody
- [ ] POST /api/evidence — create with file upload + QR generation
- [ ] PUT /api/evidence/:id/transfer — custody transfer
- [ ] PUT /api/evidence/:id/status — status change
- [ ] GET /api/evidence/scan/:qrCode — QR lookup
- [ ] Immutability enforcement (append-only for chain of custody)
- [ ] Tamper detection and alerting
- [ ] Audit logging for all operations
