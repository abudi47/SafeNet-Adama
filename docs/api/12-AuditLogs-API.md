# API Plan: Audit Logs

> **Module**: AUDIT  
> **Base Path**: `/api/audit-logs`  
> **Functional Requirements**: FR-AUTH-03, NFR-SEC-03  
> **Auth Required**: Protected — Admin & Commander only (read-only)

---

## Overview

The Audit Logs API provides an **immutable, read-only** record of all sensitive actions in the system. Every login, data access, modification, and security event is automatically logged by the `auditLogger` middleware. Administrators and commanders can query these logs for security reviews, compliance audits, and incident investigation. Audit logs are **append-only** — no update or delete operations exist.

---

## Audit Log Collection Flow

```mermaid
flowchart TD
    subgraph Sources["Actions That Generate Audit Logs"]
        A1["Auth Events<br/>login, logout, password change"]
        A2["Data Mutations<br/>create, update, delete"]
        A3["Access Events<br/>view criminal record, evidence"]
        A4["Security Events<br/>failed login, tamper attempt"]
        A5["Admin Actions<br/>user creation, role change"]
    end

    subgraph Middleware["auditLogger Middleware"]
        MW["Intercepts controller response<br/>Extracts: userId, action,<br/>entityType, entityId, details"]
    end

    subgraph Storage["Immutable Storage"]
        DB[("MongoDB<br/>audit_logs<br/>Append-only")]
    end

    A1 & A2 & A3 & A4 & A5 --> MW
    MW --> DB

    style Sources fill:#fef3c7
    style Middleware fill:#dbeafe
    style Storage fill:#dcfce7
```

---

## Endpoints

### `GET /api/audit-logs`

| Field | Details |
|-------|---------|
| **Purpose** | Query audit logs with filters |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `userId` | ObjectId | Filter by user who performed action |
| `action` | string | Filter by action type |
| `entityType` | string | Filter: case, evidence, criminal_record, user, alert |
| `entityId` | ObjectId | Filter by specific entity |
| `dateFrom` | date | Start date |
| `dateTo` | date | End date |
| `page` | number | Page number |
| `limit` | number | Results per page |

**Response:**
```json
{
  "success": true,
  "count": 1250,
  "pagination": { "page": 1, "limit": 50, "pages": 25 },
  "logs": [
    {
      "_id": "665i...",
      "user": { "fullName": "Inspector Kebede", "badgeNumber": "ADM-001", "role": "admin" },
      "action": "CASE_ASSIGNED",
      "entityType": "case",
      "entityId": "665d...",
      "details": { "assignedTo": ["POL-042", "POL-018"] },
      "ipAddress": "192.168.1.45",
      "timestamp": "2026-03-13T09:30:00Z"
    }
  ]
}
```

---

### `GET /api/audit-logs/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get single audit log entry detail |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

---

### `GET /api/audit-logs/user/:userId`

| Field | Details |
|-------|---------|
| **Purpose** | Get all actions by a specific user |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

---

## Audit Action Types

| Action | Entity Type | Trigger |
|--------|-------------|---------|
| `USER_LOGIN` | user | Successful login |
| `USER_LOGIN_FAILED` | user | Failed login attempt |
| `USER_CREATED` | user | Admin creates account |
| `USER_UPDATED` | user | Profile/role changed |
| `USER_DEACTIVATED` | user | Account deactivated |
| `PASSWORD_CHANGED` | user | Password updated |
| `CASE_CREATED` | case | New FIR/case |
| `CASE_ASSIGNED` | case | Officers assigned |
| `CASE_STATUS_CHANGED` | case | Status transition |
| `EVIDENCE_COLLECTED` | evidence | New evidence logged |
| `EVIDENCE_TRANSFERRED` | evidence | Custody transfer |
| `EVIDENCE_VIEWED` | evidence | Evidence record accessed |
| `CRIMINAL_RECORD_CREATED` | criminal_record | New record |
| `CRIMINAL_RECORD_VIEWED` | criminal_record | Record accessed |
| `CRIMINAL_RECORD_UPDATED` | criminal_record | Record modified |
| `WANTED_STATUS_CHANGED` | criminal_record | Status change |
| `ID_VERIFICATION` | criminal_record | Field ID lookup |
| `ALERT_BROADCAST` | alert | Alert sent |
| `ALERT_RESOLVED` | alert | Alert resolved |
| `REPORT_GENERATED` | report | Report created |
| `STATION_CREATED` | station | New station |
| `TAMPER_ATTEMPT` | evidence | Unauthorized edit |

---

## Security Dashboard View

```mermaid
graph TD
    subgraph AuditDashboard["Admin Audit Dashboard"]
        subgraph Timeline["Recent Activity Timeline"]
            T1["09:30 — CASE_ASSIGNED by Admin Kebede"]
            T2["09:25 — EVIDENCE_COLLECTED by Off. Meron"]
            T3["09:20 — ID_VERIFICATION by Off. Alemu"]
            T4["09:15 — USER_LOGIN by Inv. Sara"]
            T5["09:10 — ⚠️ USER_LOGIN_FAILED (3 attempts)"]
        end

        subgraph Stats["Today's Summary"]
            S1["Total Actions: 342"]
            S2["Logins: 45"]
            S3["Case Updates: 67"]
            S4["⚠️ Security Alerts: 3"]
        end
    end

    style T5 fill:#fee2e2,stroke:#dc2626
    style S4 fill:#fee2e2,stroke:#dc2626
```

---

## Data Model: `audit_logs`

```mermaid
classDiagram
    class AuditLog {
        +ObjectId _id
        +ObjectId userId → users
        +String action
        +String entityType
        +ObjectId entityId
        +Object details (JSON)
        +String ipAddress
        +String userAgent
        +Date timestamp
    }

    note for AuditLog "IMMUTABLE — No update/delete operations"
```

---

## Implementation Checklist

- [ ] AuditLog Mongoose model (no update/delete methods)
- [ ] `auditLogger` middleware (intercepts controller responses)
- [ ] GET /api/audit-logs — query with filters and pagination
- [ ] GET /api/audit-logs/:id — single entry detail
- [ ] GET /api/audit-logs/user/:userId — per-user history
- [ ] Index on timestamp, userId, action for query performance
- [ ] IP address capture from request
