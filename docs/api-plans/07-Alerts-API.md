# API Plan: Alerts & Notifications

> **Module**: ALERTS  
> **Base Path**: `/api/alerts`  
> **Functional Requirements**: FR-COM-01, FR-COM-03, UC-SN-07  
> **Auth Required**: All endpoints protected  
> **Real-time**: Socket.io integration

---

## Overview

The Alerts API enables real-time broadcasting of emergency alerts, wanted/missing person notifications, and case-related updates to field officers and station personnel. Commanders can target alerts to specific officers, stations, or broadcast system-wide. Officers acknowledge receipt, and unacknowledged alerts trigger escalation.

---

## Alert Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Created: Commander creates alert
    Created --> Dispatched: System pushes to recipients
    Dispatched --> Acknowledged: Officer confirms receipt
    Dispatched --> Escalated: No acknowledgment in time
    Escalated --> Acknowledged: Officer responds after escalation
    Acknowledged --> Resolved: Incident handled
    Resolved --> [*]
```

---

## Alert Broadcasting Sequence

```mermaid
sequenceDiagram
    participant CMD as Commander
    participant API as Alerts API
    participant DB as MongoDB (alerts)
    participant SOCKET as Socket.io Server
    participant MOB1 as Officer 1 (Mobile)
    participant MOB2 as Officer 2 (Mobile)
    participant ESC as Escalation Timer

    CMD->>API: POST /api/alerts {type, priority, recipientIds, message}
    API->>DB: Create alert document
    DB-->>API: Alert created
    API->>SOCKET: emit("alert_broadcast", alert)
    SOCKET-->>MOB1: Push notification
    SOCKET-->>MOB2: Push notification
    API->>ESC: Start 15-min acknowledgment timer
    API-->>CMD: 201 {alert}

    MOB1->>API: PUT /api/alerts/:id/acknowledge
    API->>DB: Add to acknowledgedBy array
    API->>SOCKET: emit("alert_acknowledged", {alertId, officerId})
    SOCKET-->>CMD: Update dashboard

    Note over ESC: 15 minutes pass...
    ESC->>API: Check unacknowledged officers
    API->>SOCKET: emit("alert_escalation", {alertId, unacknowledged: [officer2]})
    SOCKET-->>CMD: Escalation notification
```

---

## Endpoints

### `GET /api/alerts`

| Field | Details |
|-------|---------|
| **Purpose** | List alerts (filtered by role — officers see only their alerts) |
| **Auth** | `protect` |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `type` | string | Filter: crime, missing, wanted, emergency |
| `priority` | string | Filter: low, medium, high |
| `status` | string | Filter: active, resolved |
| `acknowledged` | boolean | Filter by acknowledgment status |
| `page` | number | Page number |
| `limit` | number | Results per page |

---

### `GET /api/alerts/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get alert detail with acknowledgment status |
| **Auth** | `protect` |

---

### `POST /api/alerts`

| Field | Details |
|-------|---------|
| **Purpose** | Create and broadcast new alert |
| **Auth** | `protect` + `authorize('admin', 'commander')` |
| **Audit** | Logged: "ALERT_BROADCAST" |
| **Real-time** | Socket.io push to recipients |
| **Performance** | Delivered within 15 seconds (NFR-PERF-04) |

**Request Body:**
```json
{
  "type": "wanted",
  "priority": "high",
  "title": "Wanted Suspect — Armed and Dangerous",
  "message": "Suspect ETH-98765 last seen near Kebele 03 market. Armed with knife.",
  "recipientIds": ["all"],
  "caseId": "665d...",
  "location": { "lat": 8.5380, "lng": 39.2680 },
  "expiresAt": "2026-03-15T00:00:00Z"
}
```

**recipientIds options:**
- `["all"]` — broadcast to all officers
- `["station:665b..."]` — all officers at a station
- `["665a...", "665b..."]` — specific officer IDs

---

### `PUT /api/alerts/:id/acknowledge`

| Field | Details |
|-------|---------|
| **Purpose** | Officer acknowledges receipt of alert |
| **Auth** | `protect` (must be a recipient) |

**Response:**
```json
{
  "success": true,
  "message": "Alert acknowledged",
  "acknowledgedAt": "2026-03-13T10:15:00Z"
}
```

---

### `PUT /api/alerts/:id/resolve`

| Field | Details |
|-------|---------|
| **Purpose** | Mark alert as resolved |
| **Auth** | `protect` + `authorize('admin', 'commander')` |
| **Audit** | Logged: "ALERT_RESOLVED" |

---

## Socket.io Events

```mermaid
flowchart LR
    subgraph Server["Server Events (emit)"]
        E1["alert_broadcast"]
        E2["alert_acknowledged"]
        E3["alert_escalation"]
        E4["alert_resolved"]
    end

    subgraph Client["Client Events (listen)"]
        L1["onAlertReceived"]
        L2["onAcknowledgeUpdate"]
        L3["onEscalation"]
        L4["onAlertResolved"]
    end

    E1 --> L1
    E2 --> L2
    E3 --> L3
    E4 --> L4

    style Server fill:#ede9fe
    style Client fill:#dbeafe
```

---

## Data Model: `alerts`

```mermaid
classDiagram
    class Alert {
        +ObjectId _id
        +Enum type [crime|missing|wanted|emergency]
        +Enum priority [low|medium|high]
        +String title
        +String message
        +Array~ObjectId~ recipientIds → users
        +Array~AcknowledgeEntry~ acknowledgedBy
        +ObjectId caseId → cases
        +ObjectId createdBy → users
        +Object location {lat, lng}
        +Enum status [active|resolved]
        +Date expiresAt
        +Date createdAt
    }

    class AcknowledgeEntry {
        +ObjectId officerId → users
        +Date acknowledgedAt
    }

    Alert *-- AcknowledgeEntry
```

---

## Implementation Checklist

- [ ] Alert Mongoose model
- [ ] GET /api/alerts — list with role-based filtering
- [ ] GET /api/alerts/:id — detail with acknowledgments
- [ ] POST /api/alerts — create + Socket.io broadcast
- [ ] PUT /api/alerts/:id/acknowledge — officer acknowledgment
- [ ] PUT /api/alerts/:id/resolve — resolve alert
- [ ] Socket.io setup for real-time alert delivery
- [ ] Acknowledgment timer + escalation logic
- [ ] Integration with Criminal Records (wanted status → auto alert)
- [ ] Audit logging
