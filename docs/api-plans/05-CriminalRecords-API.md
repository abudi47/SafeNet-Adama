# API Plan: Criminal Records

> **Module**: CRIMINAL RECORDS  
> **Base Path**: `/api/criminal-records`  
> **Functional Requirements**: FR-CRM-01, FR-CRM-02, FR-POL-02, FR-ADM-03  
> **Auth Required**: All endpoints protected

---

## Overview

The Criminal Records API maintains the centralized, searchable criminal database — the "single source of truth" for suspect profiles, criminal histories, and wanted/missing status across all districts. It integrates with the National ID (Fayda) system for identity verification and supports field officers performing instant ID lookups.

---

## National ID Lookup Flow

```mermaid
sequenceDiagram
    participant OFF as Field Officer (Mobile)
    participant API as Criminal Records API
    participant DB as MongoDB (criminal_records)
    participant FAYDA as Fayda National ID API
    participant AUDIT as Audit Log

    OFF->>API: GET /api/criminal-records/lookup/:nationalId
    API->>DB: CriminalRecord.findOne({nationalId})

    alt Record exists in DB
        DB-->>API: Criminal record found
        API->>AUDIT: Log "CRIMINAL_RECORD_LOOKUP"
        API-->>OFF: 200 {record with history + wanted status}
    else Record not in DB
        API->>FAYDA: GET /verify/:nationalId
        FAYDA-->>API: {name, photo, address, status}
        API-->>OFF: 200 {person data, criminalHistory: [], wantedStatus: "clear"}
    end

    Note over OFF: Officer sees instant result<br/>on mobile screen
```

---

## Endpoints

### `GET /api/criminal-records`

| Field | Details |
|-------|---------|
| **Purpose** | Search and list criminal records |
| **Auth** | `protect` + `authorize('investigator', 'admin', 'commander', 'officer')` |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `search` | string | Search by name or national ID |
| `wantedStatus` | string | Filter: clear, wanted, missing |
| `crimeType` | string | Filter by type of crime in history |
| `page` | number | Page number |
| `limit` | number | Results per page |

---

### `GET /api/criminal-records/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get full criminal record with complete history |
| **Auth** | `protect` + `authorize('investigator', 'admin', 'commander')` |
| **Audit** | Logged: "CRIMINAL_RECORD_VIEWED" |

**Response:**
```json
{
  "success": true,
  "record": {
    "_id": "665c...",
    "nationalId": "ETH-98765",
    "fullName": "Suspect Name",
    "dateOfBirth": "1990-05-15",
    "gender": "male",
    "address": "Kebele 05, Adama",
    "photo": "/uploads/mugshots/665c.jpg",
    "wantedStatus": "wanted",
    "criminalHistory": [
      {
        "crimeType": "assault",
        "caseId": "665d...",
        "date": "2024-08-10",
        "disposition": "convicted",
        "sentence": "2 years"
      }
    ],
    "associatedCases": ["665d...", "665e..."],
    "physicalDescription": {
      "height": "175cm",
      "weight": "70kg",
      "distinguishingMarks": "Scar on left cheek"
    }
  }
}
```

---

### `GET /api/criminal-records/lookup/:nationalId`

| Field | Details |
|-------|---------|
| **Purpose** | Instant ID lookup for field officers |
| **Auth** | `protect` (any officer) |
| **Audit** | Logged: "ID_VERIFICATION" |
| **Performance** | < 2 seconds (NFR-PERF-02) |

This is the **most critical field operation endpoint**. It must be fast and reliable.

---

### `POST /api/criminal-records`

| Field | Details |
|-------|---------|
| **Purpose** | Create new criminal record |
| **Auth** | `protect` + `authorize('investigator', 'admin', 'commander')` |
| **Audit** | Logged: "CRIMINAL_RECORD_CREATED" |

**Request Body:**
```json
{
  "nationalId": "ETH-11111",
  "fullName": "New Suspect Name",
  "dateOfBirth": "1988-03-22",
  "gender": "male",
  "address": "Kebele 02, Adama",
  "wantedStatus": "clear",
  "physicalDescription": {
    "height": "180cm",
    "weight": "75kg",
    "distinguishingMarks": "Tattoo on right arm"
  }
}
```

---

### `PUT /api/criminal-records/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Update criminal record (add history, change wanted status) |
| **Auth** | `protect` + `authorize('investigator', 'admin', 'commander')` |
| **Audit** | Logged: "CRIMINAL_RECORD_UPDATED" |

---

### `PUT /api/criminal-records/:id/wanted-status`

| Field | Details |
|-------|---------|
| **Purpose** | Change wanted/missing status (triggers public registry + alerts) |
| **Auth** | `protect` + `authorize('admin', 'commander')` |
| **Audit** | Logged: "WANTED_STATUS_CHANGED" |

**Request Body:**
```json
{
  "wantedStatus": "wanted",
  "reason": "Suspect fled during investigation",
  "caseId": "665d..."
}
```

**Side Effects:**
1. Updates public wanted/missing registry
2. Sends alert to all officers via Socket.io
3. Logs to audit trail

---

## Wanted/Missing Registry Flow

```mermaid
flowchart TD
    A["Admin updates<br/>wanted status"] --> B{"Status changed to?"}
    B -->|wanted| C["Add to Wanted Registry"]
    B -->|missing| D["Add to Missing Registry"]
    B -->|clear| E["Remove from registries"]

    C --> F["Push to Public Portal"]
    D --> F
    E --> F

    C --> G["Alert all officers<br/>via Socket.io"]
    D --> G

    F --> H["Citizens can view<br/>on public page"]
    G --> I["Officers see on<br/>mobile alert feed"]

    style A fill:#2563eb,color:#fff
    style C fill:#dc2626,color:#fff
    style D fill:#d97706,color:#fff
    style E fill:#16a34a,color:#fff
```

---

## Data Model: `criminal_records`

```mermaid
classDiagram
    class CriminalRecord {
        +ObjectId _id
        +String nationalId [unique]
        +String fullName
        +Date dateOfBirth
        +String gender
        +String address
        +String photo
        +Enum wantedStatus [clear|wanted|missing]
        +Array criminalHistory
        +Array associatedCases → cases
        +Object physicalDescription
        +ObjectId createdBy → users
        +Date createdAt
        +Date updatedAt
    }

    class CriminalHistoryEntry {
        +String crimeType
        +ObjectId caseId → cases
        +Date date
        +String disposition
        +String sentence
    }

    CriminalRecord *-- CriminalHistoryEntry
```

---

## Implementation Checklist

- [ ] CriminalRecord Mongoose model
- [ ] GET /api/criminal-records — search + filter
- [ ] GET /api/criminal-records/:id — full record detail
- [ ] GET /api/criminal-records/lookup/:nationalId — fast field lookup
- [ ] POST /api/criminal-records — create record
- [ ] PUT /api/criminal-records/:id — update record
- [ ] PUT /api/criminal-records/:id/wanted-status — status change with side effects
- [ ] Fayda API integration stub (for future national ID hookup)
- [ ] Socket.io event on wanted/missing status change
- [ ] Audit logging for all access and mutations
- [ ] Performance optimization for lookup (index on nationalId)
