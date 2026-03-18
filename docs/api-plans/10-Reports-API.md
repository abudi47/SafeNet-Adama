# API Plan: Reports

> **Module**: REPORTS  
> **Base Path**: `/api/reports`  
> **Functional Requirements**: FR-ADM-05, FR-COM-04, FR-REP-01  
> **Auth Required**: Protected — Admin & Commander

---

## Overview

The Reports API generates analytical summaries and statistical reports about station activities, crime trends, officer performance, and case outcomes. Reports can be generated on demand (daily, weekly, monthly) and include aggregated data suitable for dashboards, exports, and strategic decision-making.

---

## Report Generation Flow

```mermaid
sequenceDiagram
    participant USR as Admin / Commander
    participant API as Reports API
    participant CASES as MongoDB (cases)
    participant CRIM as MongoDB (criminal_records)
    participant PATROL as MongoDB (patrol_logs)
    participant ALERTS as MongoDB (alerts)
    participant DB as MongoDB (reports)

    USR->>API: POST /api/reports/generate {type: "monthly", period: "2026-02"}
    API->>CASES: Aggregate cases by status, crimeType, station
    API->>CRIM: Count records by wantedStatus
    API->>PATROL: Aggregate patrol hours by officer
    API->>ALERTS: Count alerts by type, priority
    CASES-->>API: Case statistics
    CRIM-->>API: Criminal record stats
    PATROL-->>API: Patrol metrics
    ALERTS-->>API: Alert summary
    API->>API: Compile report data
    API->>DB: Save report document
    API-->>USR: 201 {report with analytics data}
```

---

## Endpoints

### `GET /api/reports`

| Field | Details |
|-------|---------|
| **Purpose** | List saved reports |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `type` | string | daily, weekly, monthly |
| `dateFrom` | date | Filter start |
| `dateTo` | date | Filter end |
| `generatedBy` | ObjectId | Filter by creator |

---

### `GET /api/reports/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get full report with analytics data |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

---

### `POST /api/reports/generate`

| Field | Details |
|-------|---------|
| **Purpose** | Generate a new analytics report |
| **Auth** | `protect` + `authorize('admin', 'commander')` |
| **Audit** | Logged: "REPORT_GENERATED" |

**Request Body:**
```json
{
  "type": "monthly",
  "period": "2026-02",
  "station": "665b...",
  "includeCharts": true
}
```

**Response (201):**
```json
{
  "success": true,
  "report": {
    "_id": "665h...",
    "title": "Monthly Report — February 2026",
    "type": "monthly",
    "period": { "start": "2026-02-01", "end": "2026-02-28" },
    "data": {
      "caseSummary": {
        "total": 142,
        "byStatus": { "open": 45, "investigating": 38, "closed": 52, "rejected": 7 },
        "byCrimeType": { "theft": 48, "assault": 32, "burglary": 22, "fraud": 18, "other": 22 },
        "averageResolutionDays": 8.4
      },
      "criminalRecords": {
        "newRecords": 23,
        "currentlyWanted": 12,
        "currentlyMissing": 5
      },
      "patrolMetrics": {
        "totalPatrolHours": 2880,
        "averagePerOfficer": 48,
        "activeOfficers": 60
      },
      "alertSummary": {
        "total": 34,
        "byPriority": { "high": 8, "medium": 15, "low": 11 },
        "averageAcknowledgmentTime": "4m 32s"
      }
    },
    "generatedBy": { "fullName": "Admin Kebede", "role": "admin" },
    "createdAt": "2026-03-01T08:00:00Z"
  }
}
```

---

### `GET /api/reports/dashboard`

| Field | Details |
|-------|---------|
| **Purpose** | Get live dashboard analytics (not saved) |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `period` | string | today, week, month, year |
| `station` | ObjectId | Filter by station |

**Response:** Same data structure as report.data but computed in real-time.

---

## Dashboard Visualization

```mermaid
graph TD
    subgraph Dashboard["Commander Dashboard"]
        subgraph KPIs["Key Metrics"]
            K1["📊 Total Cases: 142"]
            K2["🔍 Under Investigation: 38"]
            K3["✅ Resolved: 52"]
            K4["⚠️ Active Alerts: 8"]
        end

        subgraph Charts["Analytics Charts"]
            C1["📈 Crime Trend<br/>(Line Chart)"]
            C2["🥧 Crime Types<br/>(Pie Chart)"]
            C3["📊 Cases by Station<br/>(Bar Chart)"]
            C4["🗺 Hotspot Map<br/>(Leaflet)"]
        end
    end

    style KPIs fill:#dbeafe
    style Charts fill:#fef3c7
```

---

## Data Model: `reports`

```mermaid
classDiagram
    class Report {
        +ObjectId _id
        +String title
        +Enum type [daily|weekly|monthly]
        +Object period {start, end}
        +Object data (JSON analytics)
        +ObjectId generatedBy → users
        +ObjectId stationId → stations
        +Date createdAt
    }
```

---

## Implementation Checklist

- [ ] Report Mongoose model
- [ ] GET /api/reports — list saved reports
- [ ] GET /api/reports/:id — report detail
- [ ] POST /api/reports/generate — generate + save report
- [ ] GET /api/reports/dashboard — live dashboard data
- [ ] MongoDB aggregation pipelines for statistics
- [ ] Audit logging
