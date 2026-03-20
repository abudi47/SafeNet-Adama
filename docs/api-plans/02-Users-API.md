# API Plan: User Management

> **Module**: USERS  
> **Base Path**: `/api/users`  
> **Functional Requirements**: FR-ADM-01 (dashboard), FR-AUTH-02 (RBAC)  
> **Auth Required**: All endpoints protected — Admin & Commander only

---

## Overview

The User Management API allows administrators and commanders to manage police personnel accounts across all districts. This includes creating, updating, deactivating, and listing officers with filtering by role, station, and status.

---

## Data Flow

```mermaid
sequenceDiagram
    participant ADM as Admin / Commander
    participant API as Users API
    participant AUTH as Auth Middleware
    participant DB as MongoDB (users)
    participant AUDIT as Audit Log

    ADM->>API: GET /api/users?role=officer&station=665b...
    API->>AUTH: Verify JWT + role ∈ {admin, commander}
    AUTH-->>API: Authorized ✓
    API->>DB: User.find({role, stationId}).populate('stationId')
    DB-->>API: [user1, user2, ...]
    API-->>ADM: 200 {users, pagination}

    ADM->>API: PUT /api/users/:id {role: "investigator"}
    API->>AUTH: Verify JWT + role ∈ {admin}
    AUTH-->>API: Authorized ✓
    API->>DB: User.findByIdAndUpdate(id, {role})
    DB-->>API: Updated user
    API->>AUDIT: Log "USER_UPDATED" {userId, changes}
    API-->>ADM: 200 {user}
```

---

## Endpoints

### `GET /api/users`

| Field | Details |
|-------|---------|
| **Purpose** | List all users with filters and pagination |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `role` | string | Filter by role (officer, investigator, admin, commander, cso) |
| `station` | ObjectId | Filter by station ID |
| `status` | string | Filter by status (active, inactive, suspended) |
| `search` | string | Search by name or badge number |
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 20) |

**Success Response (200):**
```json
{
  "success": true,
  "count": 45,
  "pagination": { "page": 1, "limit": 20, "pages": 3 },
  "users": [
    {
      "_id": "665a...",
      "badgeNumber": "POL-042",
      "fullName": "Officer Meron",
      "role": "officer",
      "station": { "name": "Adama Central", "district": "Kebele 01" },
      "status": "active"
    }
  ]
}
```

---

### `GET /api/users/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get single user details |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

---

### `POST /api/users`

| Field | Details |
|-------|---------|
| **Purpose** | Create new user (same as register but admin context) |
| **Auth** | `protect` + `authorize('admin')` |
| **Audit** | Logged: "USER_CREATED" |

**Request Body:** Same as `POST /api/auth/register`

---

### `PUT /api/users/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Update user profile, role, station, or status |
| **Auth** | `protect` + `authorize('admin')` |
| **Audit** | Logged: "USER_UPDATED" |

**Updatable Fields:**
```json
{
  "fullName": "Updated Name",
  "role": "investigator",
  "stationId": "665c...",
  "status": "suspended",
  "rank": "Lieutenant",
  "phone": "+251..."
}
```

---

### `DELETE /api/users/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Soft-delete (deactivate) user account |
| **Auth** | `protect` + `authorize('admin')` |
| **Audit** | Logged: "USER_DEACTIVATED" |

> **Note:** Hard deletion is not supported. Users are set to `status: "inactive"` to preserve audit trail integrity.

---

## User Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Active: Admin creates account
    Active --> Suspended: Admin suspends
    Suspended --> Active: Admin reactivates
    Active --> Inactive: Admin deactivates
    Inactive --> Active: Admin reactivates
    Suspended --> Inactive: Admin deactivates

    state Active {
        [*] --> OnDuty
        OnDuty --> OffDuty: End shift
        OffDuty --> OnDuty: Start shift
    }
```

---

## Implementation Checklist

- [ ] GET /api/users — list with filtering, search, pagination
- [ ] GET /api/users/:id — single user detail
- [ ] POST /api/users — create user (admin only)
- [ ] PUT /api/users/:id — update user fields
- [ ] DELETE /api/users/:id — soft delete (set status inactive)
- [ ] Validation rules for all endpoints
- [ ] Audit logging for create/update/delete
- [ ] Populate station data in responses
