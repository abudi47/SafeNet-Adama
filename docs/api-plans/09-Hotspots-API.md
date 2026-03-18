# API Plan: Hotspots & ML Predictions

> **Module**: HOTSPOTS  
> **Base Path**: `/api/hotspots` (Node.js) + ML Service at `/api/ml/*` (Flask)  
> **Functional Requirements**: UC-SN-05, FR-COM-04  
> **Auth Required**: Protected endpoints + ML service (internal)

---

## Overview

The Hotspots API provides crime risk zone predictions using machine learning. It sits at the intersection of two services:

1. **Node.js backend** — serves hotspot data to web/mobile clients and stores results in MongoDB
2. **Flask ML service** — runs the actual ML models (K-Means, DBSCAN, Random Forest) on crime data

Commanders use hotspot maps for strategic patrol planning. The public can also view risk zones on the public portal.

---

## ML Pipeline Architecture

```mermaid
flowchart TB
    subgraph DataIngestion["1. Data Ingestion"]
        MONGO_SRC[("MongoDB<br/>Cases Collection")] --> PIPELINE["pipeline.py<br/>Data Loader"]
        SYNTH["Synthetic Data<br/>Generator"] --> PIPELINE
    end

    subgraph Preprocessing["2. Feature Engineering"]
        PIPELINE --> FEATURES["Feature Extraction"]
        FEATURES --> TEMPORAL["Temporal Features<br/>hour, day, month"]
        FEATURES --> SPATIAL["Spatial Features<br/>lat, lng, grid zone"]
        FEATURES --> CATEGORICAL["One-Hot Encoding<br/>crime type"]
    end

    subgraph Training["3. Model Training"]
        TEMPORAL & SPATIAL & CATEGORICAL --> KMEANS["K-Means<br/>Clustering"]
        TEMPORAL & SPATIAL & CATEGORICAL --> DBSCAN_M["DBSCAN<br/>Density Clustering"]
        TEMPORAL & SPATIAL & CATEGORICAL --> RF["Random Forest<br/>Risk Classifier"]
    end

    subgraph Output["4. Prediction Output"]
        KMEANS --> ZONES["Crime Zones<br/>(cluster centroids)"]
        DBSCAN_M --> DENSE["Dense Crime<br/>Regions"]
        RF --> RISK["Risk Level<br/>low|medium|high"]
        ZONES & DENSE & RISK --> MODELS_FILE["Saved Models<br/>.joblib files"]
    end

    subgraph Serving["5. API Serving"]
        MODELS_FILE --> FLASK["Flask API<br/>:5001"]
        FLASK --> NODE["Node.js Backend<br/>:5000"]
        NODE --> CLIENT["Web / Mobile<br/>Clients"]
    end

    style DataIngestion fill:#e0f2fe
    style Preprocessing fill:#fef3c7
    style Training fill:#ede9fe
    style Output fill:#dcfce7
    style Serving fill:#fee2e2
```

---

## Prediction Request Flow

```mermaid
sequenceDiagram
    participant CMD as Commander (Web)
    participant NODE as Node.js API
    participant FLASK as Flask ML Service
    participant MODEL as Trained Model (.joblib)
    participant DB as MongoDB (hotspots)

    CMD->>NODE: GET /api/hotspots?crimeType=theft&timeRange=night
    NODE->>DB: Hotspot.find({crimeType, timeRange})

    alt Cached predictions exist and fresh
        DB-->>NODE: Cached hotspot data
        NODE-->>CMD: 200 {hotspots: [...]}
    else No cache or stale
        NODE->>FLASK: POST /api/ml/predict {crimeType, timeRange, area}
        FLASK->>MODEL: Load model + predict
        MODEL-->>FLASK: Predictions [{zone, risk, confidence}]
        FLASK-->>NODE: 200 {predictions}
        NODE->>DB: Upsert hotspot documents
        NODE-->>CMD: 200 {hotspots: [...]}
    end
```

---

## Endpoints (Node.js Backend)

### `GET /api/hotspots`

| Field | Details |
|-------|---------|
| **Purpose** | Get predicted crime hotspots for map display |
| **Auth** | `protect` (all roles) |

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `crimeType` | string | Filter by predicted crime type |
| `riskLevel` | string | Filter: low, medium, high |
| `timeRange` | string | day, night, morning, evening |
| `bounds` | string | Map bounds "lat1,lng1,lat2,lng2" |

**Response:**
```json
{
  "success": true,
  "count": 5,
  "hotspots": [
    {
      "_id": "665g...",
      "zoneName": "Kebele 03 Market Area",
      "riskLevel": "high",
      "confidenceScore": 0.87,
      "coordinates": [
        [39.265, 8.535],
        [39.275, 8.535],
        [39.275, 8.545],
        [39.265, 8.545]
      ],
      "crimeType": "theft",
      "predictedCount": 12,
      "lastUpdated": "2026-03-13T06:00:00Z"
    }
  ]
}
```

---

### `GET /api/hotspots/:id`

| Field | Details |
|-------|---------|
| **Purpose** | Get detailed hotspot with historical trends |
| **Auth** | `protect` |

---

### `POST /api/hotspots/predict`

| Field | Details |
|-------|---------|
| **Purpose** | Trigger fresh prediction from ML service |
| **Auth** | `protect` + `authorize('admin', 'commander')` |

**Request Body:**
```json
{
  "crimeType": "all",
  "area": "adama_center",
  "forceRetrain": false
}
```

---

## Endpoints (Flask ML Service — Internal)

### `GET /api/ml/health`

Health check for the ML service.

### `GET /api/ml/model-info`

Returns current model metadata (last trained, accuracy, features).

### `POST /api/ml/predict`

| Field | Details |
|-------|---------|
| **Purpose** | Run prediction using trained models |
| **Auth** | Internal only (Node.js → Flask) |

**Request Body:**
```json
{
  "crime_type": "theft",
  "time_range": "night",
  "area_bounds": { "lat_min": 8.53, "lat_max": 8.55, "lng_min": 39.26, "lng_max": 39.28 }
}
```

**Response:**
```json
{
  "predictions": [
    {
      "zone_id": "zone_03_05",
      "center": { "lat": 8.538, "lng": 39.270 },
      "risk_level": "high",
      "confidence": 0.87,
      "predicted_incidents": 12,
      "crime_type": "theft"
    }
  ],
  "model_info": {
    "algorithm": "random_forest",
    "accuracy": 0.84,
    "last_trained": "2026-03-12T00:00:00Z"
  }
}
```

### `POST /api/ml/retrain`

| Field | Details |
|-------|---------|
| **Purpose** | Retrain ML models with latest data |
| **Auth** | Internal only |

---

## ML Model Evaluation Metrics

```mermaid
graph LR
    subgraph Models["Trained Models"]
        KM["K-Means<br/>Silhouette: 0.65"]
        DBS["DBSCAN<br/>Clusters: 8"]
        RFM["Random Forest<br/>Accuracy: 84%"]
    end

    subgraph Metrics["Evaluation"]
        ACC["Accuracy"]
        PRE["Precision"]
        REC["Recall"]
        F1["F1-Score"]
        SIL["Silhouette Score"]
    end

    RFM --> ACC & PRE & REC & F1
    KM --> SIL
    DBS --> SIL

    style Models fill:#ede9fe
    style Metrics fill:#fef3c7
```

---

## Hotspot Map Visualization

```mermaid
graph TD
    subgraph MapView["Leaflet Map — Adama"]
        HOT1["🔴 HIGH RISK<br/>Kebele 03 Market<br/>Theft: 87% conf"]
        HOT2["🟡 MEDIUM RISK<br/>Kebele 08 Bus Station<br/>Assault: 65% conf"]
        HOT3["🟢 LOW RISK<br/>Kebele 01 Residential<br/>Burglary: 42% conf"]
        PAT1["🔵 Active Patrol<br/>Off. Meron"]
        PAT2["🔵 Active Patrol<br/>Off. Alemu"]
    end

    LEGEND["Legend:<br/>🔴 High Risk Zone<br/>🟡 Medium Risk Zone<br/>🟢 Low Risk Zone<br/>🔵 Active Patrol"]

    style HOT1 fill:#fee2e2,stroke:#dc2626
    style HOT2 fill:#fef3c7,stroke:#d97706
    style HOT3 fill:#dcfce7,stroke:#16a34a
```

---

## Data Model: `hotspots`

```mermaid
classDiagram
    class Hotspot {
        +ObjectId _id
        +String zoneName
        +Enum riskLevel [low|medium|high]
        +Array coordinates (polygon)
        +String crimeType
        +Number confidenceScore
        +Number predictedCount
        +String algorithm
        +Date lastUpdated
        +Date createdAt
    }
```

---

## Implementation Checklist

- [ ] Hotspot Mongoose model
- [ ] GET /api/hotspots — list with geo/type filters
- [ ] GET /api/hotspots/:id — detail with trends
- [ ] POST /api/hotspots/predict — trigger prediction
- [ ] Flask ML service (app.py)
- [ ] pipeline.py — data loading + feature engineering
- [ ] train.py — K-Means, DBSCAN, Random Forest training
- [ ] POST /api/ml/predict — prediction endpoint
- [ ] POST /api/ml/retrain — retraining endpoint
- [ ] Model persistence (.joblib files)
- [ ] Node.js → Flask HTTP communication
- [ ] Caching strategy (avoid re-predicting frequently)
