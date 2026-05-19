# SafeNet ML Service — How It Works

A concise end-to-end explanation of the crime-hotspot detection pipeline,
written for graduation project defence and technical onboarding.

---

## Quick Summary

The ML service does two things with police case data:

| Algorithm | Role | Output |
|---|---|---|
| **K-Means** | Groups incident locations into patrol zones | Coloured circles on the map with a risk level |
| **Random Forest** | Predicts the most likely crime type at any location | A 10×10 probability surface ("predictive map") |

Both models are trained on the same case data and saved to disk.
They reload automatically when the Flask service restarts.

---

## Architecture

```
MongoDB (cases collection)
        │
        │  lat / lng / crimeType / priority / status / createdAt
        ▼
┌─────────────────────────────────────────────────────────┐
│                 pipeline.py  (HotspotPipeline)           │
│                                                         │
│  Step 1  Ingest & clean                                 │
│  Step 2  Stratified 80/20 train/test split              │
│  Step 3  Silhouette-based K selection  ──▶  K-Means     │
│  Step 4  Per-cluster risk score        ──▶  Hotspot docs│
│  Step 5  Feature engineering           ──▶  RF training │
│  Step 6  RandomizedSearchCV (RF)       ──▶  Eval report │
│  Step 7  Persist models + stats                         │
└─────────────────────────────────────────────────────────┘
        │                         │
        ▼                         ▼
  hotspots collection        models/ folder
  (map zones + risk)         kmeans.joblib
                             classifier.joblib
                             scaler.joblib
        │
        ▼
  Flask API  →  Node API  →  React UI (map + charts)
```

---

## Step-by-step walkthrough

### Step 1 — Ingest & clean

```python
_get_case_data()
```

Reads every case from MongoDB that has a valid `location.coordinates.coordinates`
field (GeoJSON `[lng, lat]` pair).

Each row in the resulting DataFrame contains:

```
lng | lat | crimeType | priority | status | createdAt
```

Cases without coordinates are silently excluded — they cannot be placed on a map.

---

### Step 2 — Stratified 80/20 split

```python
train_test_split(..., stratify=df["crimeType"])
```

The dataset is divided 80 % train / 20 % test.
Stratification ensures every crime type appears proportionally in both sets
(important for fair evaluation of the classifier).

If any crime type has only one case, stratification is relaxed (random split)
so training does not crash.

---

### Step 3 — K-Means with silhouette-based K selection

**Standardise coordinates first:**

```python
scaler = StandardScaler()
scaled = scaler.fit_transform(coords_train)  # zero mean, unit variance
```

Lat and lng are measured in degrees but K-Means uses Euclidean distance,
so standardisation puts both axes on the same scale.

**Choose K automatically:**

We try every integer K in `[K_MIN=4 .. K_MAX=8]`.
For each K we fit a temporary K-Means and compute the **silhouette score**:

```
silhouette = (b - a) / max(a, b)
  a = mean distance to own cluster mates
  b = mean distance to nearest other cluster
```

Score ranges from −1 (wrong cluster) to +1 (tight, well-separated).
We also skip any K where a cluster gets fewer than 2 training points
(a degenerate partition).

The K with the highest silhouette is selected and the final model is trained.

```
Example output:
  K=4 → silhouette 0.41
  K=5 → silhouette 0.47  ← selected
  K=6 → silhouette 0.43
```

---

### Step 4 — Per-cluster risk scoring

Once every case is labelled with its cluster, we compute a **composite risk score**
for each cluster from three independent signals:

#### 4a — Density (weight 50 %)

```
density = cluster_case_count / max_case_count_across_all_clusters
```

The busiest cluster scores 1.0; all others are relative to it.

#### 4b — Severity (weight 30 %)

Each individual case is scored:

```
severity = 0.6 × CRIME_SEVERITY[crimeType]
         + 0.4 × PRIORITY_SEVERITY[priority]
```

`CRIME_SEVERITY` table (excerpt):

| Crime type | Score |
|---|---|
| homicide | 1.00 |
| assault / robbery | 0.85 |
| weapons | 0.80 |
| theft | 0.40 |
| vandalism | 0.25 |

`PRIORITY_SEVERITY`: low 0.25, medium 0.50, high 0.75, critical 1.00

The cluster severity = mean of all case severities.

#### 4c — Recency (weight 20 %)

Recent incidents matter more than old ones.
We use exponential decay with τ = 90 days:

```
recency(age_days) = e^(−age_days / 90)
```

A case reported today scores 1.0; one from 90 days ago scores ≈ 0.37;
one from a year ago scores ≈ 0.02.

#### 4d — Composite score → risk level

```
composite = 0.50 × density + 0.30 × severity + 0.20 × recency
```

| Composite score | Risk level |
|---|---|
| ≥ 0.75 | Critical |
| ≥ 0.50 | High |
| ≥ 0.25 | Medium |
| < 0.25 | Low |

Guard: clusters with fewer than 3 cases cannot exceed **Medium**.

#### 4e — Zone geometry

```
radius = clip(median_distance_from_centroid × 1.5,
              MIN_RADIUS_DEG=0.0004,
              RADIUS_CAP_DEG=0.0035)      # ≈ 44 m … 390 m
```

Using the **median** (not max or 75th percentile) keeps the circle tight around
the actual crime cluster rather than inflating it to cover outliers.
The cap ensures zones stay at neighbourhood scale on the map.

The circle is stored as a GeoJSON Polygon and written to the `hotspots` collection.

---

### Step 5 — Feature engineering (for Random Forest)

We build a simple, explainable feature matrix for each case:

| Feature | Type | Description |
|---|---|---|
| `lat` | numeric | Latitude (standardised by scaler) |
| `lng` | numeric | Longitude (standardised by scaler) |
| `distance_to_center` | numeric | Euclidean distance from city centre |
| `hour` | numeric | Hour of day the case was created |
| `day_of_week` | numeric | 0=Monday … 6=Sunday |
| `month` | numeric | 1–12 |
| `is_weekend` | binary | 1 if day_of_week ∈ {5,6} |
| `priority` | categorical | low / medium / high / critical |
| `status` | categorical | pending / investigating / closed … |

Numerics → `StandardScaler`. Categoricals → `OneHotEncoder`.
Combined via `ColumnTransformer`.

---

### Step 6 — Random Forest training + evaluation

**Baseline:** A `DummyClassifier(strategy="most_frequent")` always predicts
the most common crime type. Our model must beat this to be useful.

**Search:**

```python
RandomizedSearchCV(
    RandomForestClassifier(class_weight="balanced"),
    param_distributions={
        "n_estimators": [200, 300, 500],
        "max_depth":    [None, 8, 14],
        ...
    },
    n_iter=12,
    scoring="f1_weighted",
    cv=StratifiedKFold(5),
)
```

`class_weight="balanced"` compensates for crime types that appear rarely.
`f1_weighted` rewards models that are accurate across all crime types,
not just the most common one.

**Metrics reported (on the held-out 20 % test set):**

- Accuracy, Precision, Recall, F1 (weighted + macro)
- Per-class classification report
- Confusion matrix (top mis-classifications)
- Top-10 feature importances

---

### Step 7 — Persist models

```
models/
  kmeans.joblib          ← trained KMeans object
  scaler.joblib          ← StandardScaler (coordinates)
  classifier.joblib      ← best RandomForestClassifier pipeline
  rf.joblib              ← alias of classifier.joblib
  feature_profile.joblib ← default values for inference
```

Models are reloaded automatically on Flask startup so predictions work
immediately without retraining.

---

## API endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/ml/health` | Liveness check |
| GET | `/api/ml/model-info` | Current model status + training stats |
| POST | `/api/ml/retrain` | Force retrain on latest MongoDB data |
| POST | `/api/ml/predict` | Run prediction summary (K-Means zones + RF surface) |
| GET | `/api/ml/crime-trends?months=6` | Monthly case counts by crime type |
| GET | `/api/ml/evaluation` | Full evaluation report from last training |
| GET | `/api/ml/schedule` | Auto-retrain schedule info |

### `/api/ml/predict` body params

```json
{
  "crimeType": "theft",   // optional — filter cases
  "algorithm": "all",     // "kmeans" | "rf" | "all"
  "nClusters": 5          // accepted but ignored — K is fixed at train time
}
```

---

## Auto-retrain

The service retrains automatically every `RETRAIN_INTERVAL_DAYS` (default 3) days
using APScheduler. Manual retrain is always available via `POST /api/ml/retrain`.

---

## Running locally

```bash
cd ml-service
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # set MONGODB_URI
python app.py                 # starts on port 5001
```

---

## Role & scenario guide

For how each SafeNet role (officer, CSO, commander, admin, public) consumes ML outputs — patrol geofencing, hotspots dashboard, public safety map — see [`docs/guides/ML-SERVICE-ROLE-GUIDE.md`](../docs/guides/ML-SERVICE-ROLE-GUIDE.md).

---

## Tuning reference

All constants are at the top of `pipeline.py`:

| Constant | Default | Effect |
|---|---|---|
| `K_MIN` | 4 | Minimum patrol zones |
| `K_MAX` | 8 | Maximum patrol zones |
| `RECENCY_TAU_DAYS` | 90 | How fast old cases lose influence |
| `RADIUS_CAP_DEG` | 0.0035 | Max zone radius (~390 m) |
| `SCORE_WEIGHTS` | 50/30/20 | Density / Severity / Recency blend |
| `RISK_THRESHOLDS` | 0.75/0.50/0.25 | Critical / High / Medium cutoffs |
| `TRAIN_RATIO` | 0.80 | Train/test split |
