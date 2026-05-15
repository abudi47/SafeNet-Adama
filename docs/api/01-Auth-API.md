# API Plan: Authentication & Authorization

> **Module**: AUTH  
> **Base Path**: `/api/auth`  
> **Functional Requirements**: FR-AUTH-01, FR-AUTH-02, FR-AUTH-03  
> **Security**: Public (login/register), Protected (profile/password)

---

## Overview

The Authentication module is the gateway to the entire UPIIS. Every request (except public portal endpoints) must pass through JWT-based authentication. The module handles user login, token issuance, profile retrieval, and password management. It works hand-in-hand with the RBAC middleware to enforce role-based permissions across all other modules.

---

## Request Flow

```mermaid
sequenceDiagram
    participant C as Client (Web/Mobile)
    participant GW as API Gateway
    participant AUTH as Auth Controller
    participant DB as MongoDB (users)
    participant JWT as JWT Service

    Note over C,JWT: Login Flow
    C->>GW: POST /api/auth/login {badgeNumber, password}
    GW->>AUTH: Forward request
    AUTH->>DB: Find user by badgeNumber
    DB-->>AUTH: User document (with passwordHash)
    AUTH->>AUTH: bcrypt.compare(password, passwordHash)
    alt Password valid
        AUTH->>JWT: Sign token (userId, role)
        JWT-->>AUTH: JWT token
        AUTH-->>C: 200 {token, user: {id, name, role, station}}
    else Password invalid
        AUTH-->>C: 401 {error: "Invalid credentials"}
    end

    Note over C,JWT: Protected Request Flow
    C->>GW: GET /api/auth/me [Authorization: Bearer <token>]
    GW->>GW: Verify JWT → extract userId
    GW->>AUTH: Forward (req.user = {id, role})
    AUTH->>DB: Find user by id, populate station
    DB-->>AUTH: User document
    AUTH-->>C: 200 {user data}
```

---

## Endpoints

### `POST /api/auth/login`

| Field | Details |
|-------|---------|
| **Purpose** | Authenticate user and return JWT |
| **Auth** | None (public) |
| **Rate Limit** | 5 attempts / 15 min per IP |

**Request Body:**
```json
{
  "badgeNumber": "ADM-001",
  "password": "securePassword123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "_id": "665a...",
    "fullName": "Inspector Kebede",
    "role": "admin",
    "station": { "_id": "...", "name": "Adama Central" }
  }
}
```

**Error Responses:**
- `400` — Missing badgeNumber or password
- `401` — Invalid credentials
- `423` — Account locked (too many attempts)

**Validation Rules:**
- `badgeNumber`: required, non-empty string
- `password`: required, min 6 characters

---

### `POST /api/auth/register`

| Field | Details |
|-------|---------|
| **Purpose** | Create new user account (admin-only in production) |
| **Auth** | `protect` + `authorize('admin', 'commander')` |
| **Audit** | Logged: "USER_CREATED" |

**Request Body:**
```json
{
  "badgeNumber": "POL-042",
  "fullName": "Officer Meron Tadesse",
  "email": "meron.t@police.gov.et",
  "password": "initialPass123",
  "role": "officer",
  "stationId": "665b...",
  "phone": "+251911234567",
  "rank": "Sergeant"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "...created user object..." }
}
```

**Validation Rules:**
- `badgeNumber`: required, unique
- `fullName`: required
- `email`: required, valid email format, unique
- `password`: required, min 8 chars, must contain uppercase + number
- `role`: required, one of `['officer', 'investigator', 'admin', 'commander', 'cso']`
- `stationId`: required, valid ObjectId

---

### `GET /api/auth/me`

| Field | Details |
|-------|---------|
| **Purpose** | Get current authenticated user's profile |
| **Auth** | `protect` (any authenticated user) |

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "_id": "665a...",
    "badgeNumber": "ADM-001",
    "fullName": "Inspector Kebede",
    "email": "kebede@police.gov.et",
    "role": "admin",
    "station": { "_id": "...", "name": "Adama Central", "district": "Kebele 01" },
    "phone": "+251912345678",
    "rank": "Inspector",
    "status": "active",
    "createdAt": "2026-01-15T08:00:00Z"
  }
}
```

---

### `PUT /api/auth/password`

| Field | Details |
|-------|---------|
| **Purpose** | Change current user's password |
| **Auth** | `protect` (any authenticated user) |
| **Audit** | Logged: "PASSWORD_CHANGED" |

**Request Body:**
```json
{
  "currentPassword": "oldPass123",
  "newPassword": "newSecure456"
}
```

**Validation Rules:**
- `currentPassword`: required
- `newPassword`: required, min 8 chars, different from current

---

## RBAC Authorization Model

```mermaid
flowchart TD
    REQ["Incoming Request"] --> JWT_CHECK{"JWT Valid?"}
    JWT_CHECK -->|No| DENY_401["401 Unauthorized"]
    JWT_CHECK -->|Yes| EXTRACT["Extract user.role"]
    EXTRACT --> ROLE_CHECK{"Role allowed<br/>for this route?"}
    ROLE_CHECK -->|No| DENY_403["403 Forbidden"]
    ROLE_CHECK -->|Yes| PROCEED["Execute Controller"]
    PROCEED --> AUDIT["Log to audit_logs"]

    style DENY_401 fill:#fee2e2,stroke:#dc2626
    style DENY_403 fill:#fee2e2,stroke:#dc2626
    style PROCEED fill:#dcfce7,stroke:#16a34a
    style AUDIT fill:#e0e7ff,stroke:#4f46e5
```

### Role Hierarchy

```mermaid
graph TD
    CMD["Commander<br/>Full system access"]
    ADM["Administrator<br/>Manage users, assign cases, registries"]
    INV["Investigator<br/>Case files, evidence, notes"]
    CSO["CSO<br/>Review reports, create FIR"]
    OFF["Officer<br/>Field ops, ID verify, patrol"]
    PUB["Public<br/>Report crimes, track cases"]

    CMD --> ADM
    ADM --> INV & CSO
    INV --> OFF
    CSO --> OFF
    OFF --> PUB

    style CMD fill:#7c3aed,color:#fff
    style ADM fill:#2563eb,color:#fff
    style INV fill:#0891b2,color:#fff
    style CSO fill:#059669,color:#fff
    style OFF fill:#d97706,color:#fff
    style PUB fill:#6b7280,color:#fff
```

---

## Middleware Stack

```mermaid
flowchart LR
    A["Request"] --> B["Helmet<br/>(Security Headers)"]
    B --> C["CORS<br/>(Origin Check)"]
    C --> D["Morgan<br/>(Request Log)"]
    D --> E["Rate Limiter"]
    E --> F["Body Parser"]
    F --> G["JWT Verify<br/>(protect)"]
    G --> H["Role Check<br/>(authorize)"]
    H --> I["Validation<br/>(express-validator)"]
    I --> J["Controller"]
    J --> K["Audit Logger"]
    K --> L["Response"]

    style A fill:#e0f2fe
    style L fill:#dcfce7
```

---

## Data Model: `users`

```mermaid
classDiagram
    class User {
        +ObjectId _id
        +String badgeNumber [unique]
        +String fullName
        +String email [unique]
        +String passwordHash
        +Enum role [officer|investigator|admin|commander|cso]
        +ObjectId stationId → stations
        +String phone
        +String rank
        +Enum status [active|inactive|suspended]
        +Date createdAt
        +Date updatedAt
        +comparePassword(candidate) Boolean
    }
```

---

## Error Handling

| HTTP Code | When | Response Shape |
|-----------|------|----------------|
| 400 | Validation failed | `{ success: false, errors: [{field, message}] }` |
| 401 | No token / invalid token / wrong password | `{ success: false, error: "..." }` |
| 403 | Role not permitted | `{ success: false, error: "Forbidden" }` |
| 423 | Account locked | `{ success: false, error: "Account locked" }` |
| 500 | Server error | `{ success: false, error: "Internal server error" }` |

---

## Implementation Checklist

- [ ] User model with password hashing (bcryptjs pre-save hook)
- [ ] `comparePassword` instance method
- [ ] JWT sign/verify utility
- [ ] `protect` middleware (verify token, attach user to req)
- [ ] `authorize(...roles)` middleware factory
- [ ] Login controller with rate limiting
- [ ] Register controller (admin-only)
- [ ] Get profile controller
- [ ] Change password controller
- [ ] Audit logging for auth events
- [ ] Input validation rules (express-validator)
- [ ] Error handler middleware
