# API Plan: Patrol Logs

> **Module**: PATROLS  
> **Base Path**: `/api/patrols`  
> **Functional Requirements**: FR-POL-01, Mobile Patrol HUD  
> **Auth Required**: All endpoints protected

---

## Overview

The Patrol Logs API tracks officer field duty. Officers start/end patrols via the mobile app, and their GPS route is periodically recorded. Commanders can view active patrols on a real-time map, monitor officer locations, and review completed patrol histories for performance evaluation.

---

## Patrol Lifecycle

```mermaid
stateDiagram-v2
    [*] --> OffDuty: Officer logs in
    OffDuty --> Active: Toggle "On Duty"
    Active --> Active: GPS updates every 30s
    Active --> Responding: Dispatched to incident
    Responding --> Active: Incident resolved
    Active --> Completed: Toggle "Off Duty"
    Completed --> [*]

    note right of Active: Route coordinates<br/>appended periodically
```

---

## GPS Tracking Sequence

```mermaid
sequenceDiagram
    participant MOB as Mobile App
    participant API as Patrols API
    participant DB as MongoDB (patrol_logs)
    participant SOCKET as Socket.io
    participant CMD as Commander Dashboard

    MOB->>API: POST /api/patrols/start
    API->>DB: Create patrol log (status: active)
    API->>SOCKET: emit("patrol_started", {officerId, location})
    API-->>MOB: 201 {patrolId}

    loop Every 30 seconds
        MOB->>API: PUT /api/patrols/:id/location {lat, lng}
        API->>DB: Push coordinates to route array
        API->>SOCKET: emit("officer_location", {officerId, lat, lng})
        SOCKET-->>CMD: Update map marker
    end

    MOB->>API: PUT /api/patrols/:id/end
    API->>DB: Set status=completed, endTime
    API->>SOCKET: emit("patrol_ended", {officerId})
    API-->>MOB: 200 {patrol summary}
```

---

## Endpoints

### `GET /api/patrols`

| Field | Details |
|-------|---------|
| **Purpose** | List patrol logs with filters |
| **Auth** | `protect` + `authorize('admin', 'commander')` for all; officers see own |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `officerId` | ObjectId | Filter by officer |
| `status` | string | active, completed |
| `station` | ObjectId | Filter by station |
| `dateFrom` | date | Start date filter |
| `dateTo` | date | End date filter |

---

### `GET /api/patrols/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get patrol detail with full GPS route |
| **Auth** | `protect` |

---

### `GET /api/patrols/active`

| Field | Details |
|-------|---------|
| **Purpose** | Get all currently active patrols (for map display) |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

**Response:**
```json
{
  "success": true,
  "count": 12,
  "patrols": [
    {
      "_id": "665f...",
      "officer": { "fullName": "Off. Meron", "badgeNumber": "POL-042" },
      "station": { "name": "Adama Central" },
      "currentLocation": { "lat": 8.5400, "lng": 39.2700 },
      "startTime": "2026-03-13T06:00:00Z",
      "status": "active"
    }
  ]
}
```

---

### `POST /api/patrols/start`

| Field | Details |
|-------|---------|
| **Purpose** | Start a new patrol shift |
| **Auth** | `protect` + `authorize('officer')` |
| **Real-time** | Socket.io notification |

**Request Body:**
```json
{
  "location": { "lat": 8.5400, "lng": 39.2700 },
  "vehicleId": "VP-023"
}
```

---

### `PUT /api/patrols/:id/location`

| Field | Details |
|-------|---------|
| **Purpose** | Update GPS location during active patrol |
| **Auth** | `protect` (must be patrol owner) |
| **Real-time** | Socket.io location update |

**Request Body:**
```json
{
  "lat": 8.5410,
  "lng": 39.2715
}
```

---

### `PUT /api/patrols/:id/end`

| Field | Details |
|-------|---------|
| **Purpose** | End patrol shift |
| **Auth** | `protect` (must be patrol owner) |

---

## Commander Map View

```mermaid
graph TD
    subgraph Map["Real-Time Patrol Map"]
        P1["🔵 Off. Meron<br/>POL-042<br/>Active"]
        P2["🔵 Off. Alemu<br/>POL-018<br/>Active"]
        P3["🟢 Off. Sara<br/>POL-055<br/>Responding"]
        P4["⚫ Off. Kebede<br/>POL-033<br/>Off Duty"]
        H1["🔴 Hotspot<br/>Kebele 03"]
        H2["🟡 Hotspot<br/>Kebele 08"]
    end

    CMD["Commander<br/>Dashboard"] --> Map

    style CMD fill:#7c3aed,color:#fff
    style H1 fill:#fee2e2,stroke:#dc2626
    style H2 fill:#fef3c7,stroke:#d97706
```

---

## Data Model: `patrol_logs`

```mermaid
classDiagram
    class PatrolLog {
        +ObjectId _id
        +ObjectId officerId → users
        +Enum status [active|completed]
        +Array route [{lat, lng, timestamp}]
        +Date startTime
        +Date endTime
        +String vehicleId
        +ObjectId stationId → stations
        +Date createdAt
    }
```

---

## Implementation Checklist

- [ ] PatrolLog Mongoose model
- [ ] GET /api/patrols — list with filters
- [ ] GET /api/patrols/:id — patrol detail
- [ ] GET /api/patrols/active — active patrols for map
- [ ] POST /api/patrols/start — begin patrol
- [ ] PUT /api/patrols/:id/location — GPS update
- [ ] PUT /api/patrols/:id/end — end patrol
- [ ] Socket.io events for patrol tracking
- [ ] Route coordinate array optimization
