# API Plan: Station Management

> **Module**: STATIONS  
> **Base Path**: `/api/stations`  
> **Functional Requirements**: NFR-MAIN-03 (add stations via config)  
> **Auth Required**: Protected — Admin & Commander for mutations, all roles for read

---

## Overview

The Station Management API handles CRUD operations for police stations within the Adama urban center. Stations are the organizational units that officers belong to. Each station has geospatial coordinates enabling map-based visualization and proximity-based operations.

---

## Data Flow

```mermaid
sequenceDiagram
    participant USR as Authenticated User
    participant API as Stations API
    participant DB as MongoDB (stations)
    participant USERS as MongoDB (users)

    USR->>API: GET /api/stations
    API->>DB: Station.find()
    DB-->>API: [station1, station2, ...]
    API-->>USR: 200 {stations}

    USR->>API: GET /api/stations/:id/officers
    API->>USERS: User.find({stationId: id})
    USERS-->>API: [officer1, officer2, ...]
    API-->>USR: 200 {officers}
```

---

## Endpoints

### `GET /api/stations`

| Field | Details |
|-------|---------|
| **Purpose** | List all police stations |
| **Auth** | `protect` (any authenticated user) |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `district` | string | Filter by district name |
| `search` | string | Search by name or code |

**Success Response (200):**
```json
{
  "success": true,
  "count": 8,
  "stations": [
    {
      "_id": "665b...",
      "stationCode": "ADA-01",
      "name": "Adama Central Police Station",
      "district": "Kebele 01",
      "coordinates": { "lat": 8.5400, "lng": 39.2700 },
      "contactPhone": "+251221123456",
      "officerCount": 24
    }
  ]
}
```

---

### `GET /api/stations/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get single station with officer count |
| **Auth** | `protect` (any authenticated user) |

---

### `GET /api/stations/:id/officers`

| Field | Details |
|-------|---------|
| **Purpose** | List all officers assigned to a station |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

---

### `POST /api/stations`

| Field | Details |
|-------|---------|
| **Purpose** | Create new police station |
| **Auth** | `protect` + `authorize('admin')` |
| **Audit** | Logged: "STATION_CREATED" |

**Request Body:**
```json
{
  "stationCode": "ADA-04",
  "name": "Adama East Police Station",
  "district": "Kebele 08",
  "coordinates": { "lat": 8.5450, "lng": 39.2850 },
  "contactPhone": "+251221129999"
}
```

---

### `PUT /api/stations/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Update station details |
| **Auth** | `protect` + `authorize('admin')` |
| **Audit** | Logged: "STATION_UPDATED" |

---

### `DELETE /api/stations/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Remove station (only if no officers assigned) |
| **Auth** | `protect` + `authorize('admin')` |
| **Audit** | Logged: "STATION_DELETED" |

---

## Station Map Visualization

```mermaid
graph TD
    subgraph AdamaCity["Adama Urban Center"]
        S1["📍 ADA-01<br/>Central Station<br/>Kebele 01"]
        S2["📍 ADA-02<br/>South Station<br/>Kebele 03"]
        S3["📍 ADA-03<br/>West Station<br/>Kebele 05"]
        S4["📍 ADA-04<br/>East Station<br/>Kebele 08"]
    end

    HQ["🏛 Command HQ"] --> S1 & S2 & S3 & S4

    style HQ fill:#7c3aed,color:#fff
    style S1 fill:#2563eb,color:#fff
    style S2 fill:#0891b2,color:#fff
    style S3 fill:#059669,color:#fff
    style S4 fill:#d97706,color:#fff
```

---

## Data Model: `stations`

```mermaid
classDiagram
    class Station {
        +ObjectId _id
        +String stationCode [unique]
        +String name
        +String district
        +Object coordinates {lat, lng}
        +String contactPhone
        +Date createdAt
        +Date updatedAt
    }

    Station "1" --> "*" User : has officers
```

---

## Implementation Checklist

- [ ] Station Mongoose model with geospatial coordinates
- [ ] GET /api/stations — list with district filter
- [ ] GET /api/stations/:id — single station detail
- [ ] GET /api/stations/:id/officers — officers at station
- [ ] POST /api/stations — create station (admin only)
- [ ] PUT /api/stations/:id — update station
- [ ] DELETE /api/stations/:id — delete (with officer check)
- [ ] Validation rules
- [ ] Audit logging
