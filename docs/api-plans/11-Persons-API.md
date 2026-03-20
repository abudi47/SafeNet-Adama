# API Plan: Persons (Victims, Witnesses, Complainants)

> **Module**: PERSONS  
> **Base Path**: `/api/persons`  
> **Functional Requirements**: Supports Case Management workflows  
> **Auth Required**: All endpoints protected

---

## Overview

The Persons API manages non-suspect individuals related to cases — victims, witnesses, and complainants. Each person is identified by their National ID (Fayda) and can be linked to multiple cases. This module supports the investigative workflow by tracking who is involved in what capacity.

---

## Relationship to Cases

```mermaid
flowchart LR
    CASE["Case<br/>FIR-2026-0042"] --> V1["👤 Victim<br/>Abebe T."]
    CASE --> W1["👤 Witness<br/>Sara K."]
    CASE --> W2["👤 Witness<br/>Dawit M."]
    CASE --> C1["👤 Complainant<br/>Abebe T."]

    V1 --> CASE2["Case<br/>FIR-2026-0089"]

    style CASE fill:#2563eb,color:#fff
    style CASE2 fill:#2563eb,color:#fff
    style V1 fill:#059669,color:#fff
    style W1 fill:#d97706,color:#fff
    style W2 fill:#d97706,color:#fff
    style C1 fill:#7c3aed,color:#fff
```

---

## Endpoints

### `GET /api/persons`

| Field | Details |
|-------|---------|
| **Purpose** | List persons with filters |
| **Auth** | `protect` + `authorize('investigator', 'admin', 'commander')` |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `type` | string | victim, witness, complainant, relative |
| `nationalId` | string | Search by National ID |
| `search` | string | Search by name |
| `caseId` | ObjectId | Filter by associated case |

---

### `GET /api/persons/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get person detail with all associated cases |
| **Auth** | `protect` |

---

### `POST /api/persons`

| Field | Details |
|-------|---------|
| **Purpose** | Create new person record |
| **Auth** | `protect` + `authorize('officer', 'investigator', 'cso', 'admin')` |

**Request Body:**
```json
{
  "nationalId": "ETH-55555",
  "fullName": "Abebe Tadesse",
  "type": "victim",
  "phone": "+251911555555",
  "address": "Kebele 03, Adama",
  "caseIds": ["665d..."],
  "statement": "I was at the market when the incident occurred..."
}
```

---

### `PUT /api/persons/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Update person details or link to additional cases |
| **Auth** | `protect` + `authorize('investigator', 'admin')` |

---

### `GET /api/persons/lookup/:nationalId`

| Field | Details |
|-------|---------|
| **Purpose** | Find person by National ID across all cases |
| **Auth** | `protect` |

---

## Data Model: `persons`

```mermaid
classDiagram
    class Person {
        +ObjectId _id
        +String nationalId
        +String fullName
        +Enum type [victim|witness|complainant|relative]
        +String phone
        +String address
        +String statement
        +Array~ObjectId~ caseIds → cases
        +Date createdAt
        +Date updatedAt
    }
```

---

## Implementation Checklist

- [ ] Person Mongoose model
- [ ] GET /api/persons — list with filters
- [ ] GET /api/persons/:id — detail with case references
- [ ] POST /api/persons — create person
- [ ] PUT /api/persons/:id — update person
- [ ] GET /api/persons/lookup/:nationalId — ID lookup
- [ ] Link persons to cases bidirectionally
