# SafeNet Adama UPIIS — System Overview

## Purpose

This document provides a high-level overview of the **Urban Police Integrated Information System (UPIIS)** — a centralized digital platform for the Adama city police force. It replaces fragmented paper-based processes with a unified digital ecosystem spanning web, mobile, and AI analytics.

---

## System Architecture

```mermaid
graph TB
    subgraph Clients["Presentation Layer"]
        WEB["🖥 Web Portal<br/>(React.js + Tailwind)"]
        MOB["📱 Mobile App<br/>(React Native)"]
        PUB["🌐 Public Portal<br/>(React.js)"]
    end

    subgraph API["Application Layer — Node.js + Express"]
        GW["API Gateway<br/>+ Auth Middleware"]
        AUTH["Auth Service<br/>(JWT + RBAC)"]
        CASE["Case Management<br/>Service"]
        CRIM["Criminal Records<br/>Service"]
        EVID["Evidence<br/>Service"]
        ALERT["Alert & Notification<br/>Service"]
        PATROL["Patrol & Field Ops<br/>Service"]
        REPORT["Reporting<br/>Service"]
        USER["User Management<br/>Service"]
        STATION["Station<br/>Service"]
        PERSON["Persons<br/>Service"]
        HOTSPOT["Hotspot<br/>Service"]
        AUDIT["Audit Log<br/>Service"]
        PUBLIC["Public API<br/>Service"]
    end

    subgraph ML["AI/ML Layer — Python + Flask"]
        MLAPI["ML Prediction API"]
        KMEANS["K-Means Clustering"]
        DBSCAN["DBSCAN Clustering"]
        RF["Random Forest<br/>Classifier"]
    end

    subgraph Data["Data Layer"]
        MONGO[("MongoDB<br/>Centralized DB")]
        FILES["File Storage<br/>(Evidence Media)"]
        MODELS["Trained Models<br/>(.pkl / .joblib)"]
    end

    WEB & MOB & PUB -->|HTTPS| GW
    GW --> AUTH & CASE & CRIM & EVID & ALERT & PATROL & REPORT & USER & STATION & PERSON & HOTSPOT & AUDIT & PUBLIC
    HOTSPOT -->|HTTP| MLAPI
    MLAPI --> KMEANS & DBSCAN & RF
    AUTH & CASE & CRIM & EVID & ALERT & PATROL & REPORT & USER & STATION & PERSON & HOTSPOT & AUDIT & PUBLIC --> MONGO
    EVID --> FILES
    MLAPI --> MODELS
    MLAPI --> MONGO

    style Clients fill:#e0f2fe,stroke:#0284c7
    style API fill:#fef3c7,stroke:#d97706
    style ML fill:#ede9fe,stroke:#7c3aed
    style Data fill:#dcfce7,stroke:#16a34a
```

---

## User Roles & Access Matrix

| Role | Web Portal | Mobile App | Public Portal | Primary Responsibilities |
|------|-----------|------------|---------------|-------------------------|
| **Public User (Citizen)** | — | — | Report crimes, track case, view wanted/missing | Submit crime reports, track case status |
| **CSO (Customer Service)** | Review reports, create FIR, forward to Commander | — | — | Verify reports, create official FIRs |
| **Station Commander** | **Assign cases**, approve closures, broadcast alerts, analytics | Alert monitoring | — | **Assign cases within station**, manage team workload, approve closures |
| **Administrator** | **Monitor all stations**, manage registries, user management, reports, handle exceptions | — | — | **Strategic oversight**, cross-station coordination, system administration |
| **Investigator** | Case file access, evidence, notes, link cases | Field reports, evidence | — | Lead investigations, manage evidence, interview persons |
| **Police Officer** | Limited web access | Patrol HUD, ID verify, field reports, evidence, alerts | — | Field response, patrol, evidence collection |

**Key Update**: Station Commanders now handle routine case assignments within their station. Admins focus on strategic oversight and exception handling.

---

## Data Collections (11 Total)

```mermaid
erDiagram
    users ||--o{ patrol_logs : "has"
    users ||--o{ audit_logs : "creates"
    users ||--o{ reports : "generates"
    stations ||--o{ users : "has"
    cases ||--o{ evidence : "contains"
    cases }o--o{ users : "assigned to"
    cases }o--o{ criminal_records : "involves suspects"
    cases }o--o{ persons : "involves"
    alerts }o--o{ users : "sent to"
    alerts }o--o| cases : "related to"
    hotspots ||--|| cases : "predicted from"

    users {
        ObjectId _id PK
        string badgeNumber UK
        string fullName
        string email
        enum role
        ObjectId stationId FK
        string passwordHash
    }

    stations {
        ObjectId _id PK
        string stationCode UK
        string name
        string district
        object coordinates
        string contactPhone
    }

    cases {
        ObjectId _id PK
        string caseNumber UK
        string crimeType
        enum status
        array assignedOfficerIds FK
        array evidenceIds FK
        array suspectIds FK
    }

    criminal_records {
        ObjectId _id PK
        string nationalId UK
        string fullName
        enum wantedStatus
        array criminalHistory
    }

    evidence {
        ObjectId _id PK
        ObjectId caseId FK
        string qrCode UK
        string type
        array chainOfCustody
    }

    alerts {
        ObjectId _id PK
        enum type
        enum priority
        array recipientIds FK
        ObjectId caseId FK
    }

    hotspots {
        ObjectId _id PK
        string zoneName
        enum riskLevel
        array coordinates
        string crimeType
    }

    patrol_logs {
        ObjectId _id PK
        ObjectId officerId FK
        array route
        enum status
        date startTime
    }

    audit_logs {
        ObjectId _id PK
        ObjectId userId FK
        string action
        ObjectId entityId
        date timestamp
    }

    reports {
        ObjectId _id PK
        string title
        enum type
        object data
        ObjectId generatedBy FK
    }

    persons {
        ObjectId _id PK
        string nationalId
        string fullName
        enum type
        array caseIds FK
    }
```

---

## Core Workflow — Crime Report to Case Resolution

### Updated Workflow (Distributed Assignment Model)

```mermaid
flowchart LR
    A["Citizen submits<br/>crime report"] --> B["CSO reviews<br/>& validates"]
    B --> C["CSO creates<br/>official FIR"]
    C --> D["Station Commander<br/>assigns to investigator"]
    D --> E["Investigator<br/>works the case"]
    E --> F["Evidence collected<br/>& linked"]
    F --> G["Suspects identified<br/>via criminal DB"]
    G --> H["Investigation<br/>report submitted"]
    H --> I["Station Commander<br/>reviews & approves"]
    I --> J["Case closed<br/>& archived"]
    
    D -.->|monitors| K["Admin<br/>oversight"]
    K -.->|intervenes if needed| D

    style A fill:#bfdbfe
    style B fill:#fef08a
    style C fill:#fef08a
    style D fill:#fed7aa
    style E fill:#bbf7d0
    style F fill:#bbf7d0
    style G fill:#bbf7d0
    style H fill:#c4b5fd
    style I fill:#c4b5fd
    style J fill:#d1d5db
    style K fill:#e0e7ff
```

**Key Change**: Station Commanders handle routine case assignments within their station. Admins monitor all stations and handle exceptions (cross-station cases, overwhelmed stations, escalations).

---

## API Modules Index

Each module has its own detailed plan document in `docs/api-plans/`:

| # | API Module | File | Endpoints |
|---|-----------|------|-----------|
| 1 | [Authentication & Authorization](api-plans/01-Auth-API.md) | `01-Auth-API.md` | Login, Register, Profile, Password |
| 2 | [User Management](api-plans/02-Users-API.md) | `02-Users-API.md` | CRUD users, role assignment |
| 3 | [Station Management](api-plans/03-Stations-API.md) | `03-Stations-API.md` | CRUD stations, officers listing |
| 4 | [Case Management](api-plans/04-Cases-API.md) | `04-Cases-API.md` | FIR, cases, assignment, notes, status |
| 5 | [Criminal Records](api-plans/05-CriminalRecords-API.md) | `05-CriminalRecords-API.md` | CRUD, National ID lookup, wanted status |
| 6 | [Evidence Management](api-plans/06-Evidence-API.md) | `06-Evidence-API.md` | Upload, QR tracking, chain of custody |
| 7 | [Alerts & Notifications](api-plans/07-Alerts-API.md) | `07-Alerts-API.md` | Broadcast, acknowledge, real-time push |
| 8 | [Patrol Logs](api-plans/08-Patrols-API.md) | `08-Patrols-API.md` | Start/end patrol, GPS route, duty toggle |
| 9 | [Hotspots & ML](api-plans/09-Hotspots-API.md) | `09-Hotspots-API.md` | Prediction, clustering, risk zones |
| 10 | [Reports](api-plans/10-Reports-API.md) | `10-Reports-API.md` | Generate, export, analytics data |
| 11 | [Persons](api-plans/11-Persons-API.md) | `11-Persons-API.md` | Victims, witnesses, complainants |
| 12 | [Audit Logs](api-plans/12-AuditLogs-API.md) | `12-AuditLogs-API.md` | Activity tracking, security events |
| 13 | [Public Portal](api-plans/13-Public-API.md) | `13-Public-API.md` | Crime reporting, case tracking, registries |

---

## Security Architecture

```mermaid
flowchart TB
    subgraph Perimeter["Perimeter Security"]
        HTTPS["TLS 1.3 Encryption"]
        CORS["CORS Policy"]
        RATE["Rate Limiting"]
        HELMET["Helmet Headers"]
    end

    subgraph Access["Access Control"]
        JWT["JWT Token Auth"]
        RBAC["Role-Based Access<br/>6 roles"]
        VALIDATE["Input Validation<br/>(express-validator)"]
    end

    subgraph DataSec["Data Security"]
        BCRYPT["bcryptjs<br/>Password Hashing"]
        AES["AES-256<br/>Data at Rest"]
        AUDIT_SEC["Immutable<br/>Audit Trails"]
    end

    subgraph Monitor["Monitoring"]
        MORGAN["Morgan<br/>Request Logging"]
        AUDIT_LOG["Audit Logger<br/>Middleware"]
        SOCKET["Socket.io<br/>Real-time Events"]
    end

    HTTPS --> JWT
    JWT --> RBAC
    RBAC --> VALIDATE
    VALIDATE --> DataSec
    AUDIT_LOG --> AUDIT_SEC

    style Perimeter fill:#fee2e2,stroke:#dc2626
    style Access fill:#fef3c7,stroke:#d97706
    style DataSec fill:#dbeafe,stroke:#2563eb
    style Monitor fill:#e0e7ff,stroke:#4f46e5
```

---

## Tech Stack Summary

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend (Web)** | React.js, Vite, Tailwind CSS | Responsive dashboards |
| **Frontend (Mobile)** | React Native (Expo) | Field officer companion app |
| **Backend** | Node.js, Express.js | RESTful API server |
| **Database** | MongoDB (Mongoose ODM) | Centralized data store |
| **AI/ML** | Python, Scikit-learn, Flask | Predictive hotspot mapping |
| **Real-time** | Socket.io | Live alerts & notifications |
| **Auth** | JWT, bcryptjs | Authentication & encryption |
| **Mapping** | Leaflet.js, react-leaflet | GIS visualization |
| **Deployment** | Docker, docker-compose | Containerized deployment |
