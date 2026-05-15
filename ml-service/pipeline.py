"""
SafeNet ML Pipeline — Crime Hotspot Detection & Predictive Mapping
==================================================================

Two algorithms, two clearly distinct roles:

  1) K-Means       — groups police case reports into N "patrol zones"
                     based on where incidents occur on the map.
  2) Random Forest — predicts the most likely crime type at any
                     location & time, producing a predictive surface.

Pipeline (executed in `train()`):

  Step 1. Ingest cases from MongoDB (lat/lng required; case metadata).
  Step 2. Stratified 80/20 train/test split by crimeType.
  Step 3. Standardize coordinates; pick K from [K_MIN..K_MAX] using silhouette score.
  Step 4. Fit K-Means on the train set; label every case in the full corpus.
  Step 5. For each cluster compute Density + Severity + Recency
          → composite score (SCORE_WEIGHTS) → risk level (RISK_THRESHOLDS),
          and draw a circular zone (centroid + p75 radius, capped).
  Step 6. Engineer simple tabular features (lat / lng / distance / time / priority / status);
          train a Random Forest with RandomizedSearchCV and compare it
          against a "most-frequent" Dummy classifier baseline.
  Step 7. Persist models, scaler, feature profile, training stats; rewrite
          the `hotspots` collection so the API/UI can render the zones.
"""

import os
import math
from datetime import datetime, timedelta

import numpy as np
import pandas as pd
import joblib
from pymongo import MongoClient
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.model_selection import RandomizedSearchCV, StratifiedKFold, train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.dummy import DummyClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    silhouette_score,
)

# ── Tunable constants (one place to edit) ───────────────────────────────
TRAIN_RATIO = 0.80
TEST_RATIO = 0.20

# K-Means K is selected from this range by silhouette score.
# We start at 4 so the result always gives at least 4 visible patrol zones.
# The upper bound is capped dynamically to n_train - 1 during training.
K_MIN = 4
K_MAX = 8

MIN_CASES_FOR_TRAINING = 10
MIN_CASES_FOR_PREDICT = 3

# Exponential decay constant for the recency score (days).
RECENCY_TAU_DAYS = 90

# Zone radius (degrees of latitude). 1° lat ≈ 111 km at Adama.
MIN_RADIUS_DEG = 0.0004   # ~44 m  — floor for single-point clusters
RADIUS_CAP_DEG = 0.0035   # ~390 m — tight neighborhood radius (≈ 800 m diameter)

# Severity weighting maps. Crime type contributes 60 %, priority 40 %.
CRIME_SEVERITY = {
    "homicide": 1.00,
    "assault": 0.85,
    "robbery": 0.85,
    "weapons": 0.80,
    "domestic_violence": 0.75,
    "drug_related": 0.60,
    "burglary": 0.55,
    "vehicle_theft": 0.50,
    "theft": 0.40,
    "fraud": 0.35,
    "cybercrime": 0.30,
    "vandalism": 0.25,
    "other": 0.20,
}
PRIORITY_SEVERITY = {"low": 0.25, "medium": 0.50, "high": 0.75, "critical": 1.00}

# Composite score = w_d*density + w_s*severity + w_r*recency
SCORE_WEIGHTS = {"density": 0.50, "severity": 0.30, "recency": 0.20}

# Absolute thresholds on the composite score (each cluster scored 0..1).
RISK_THRESHOLDS = {"critical": 0.75, "high": 0.50, "medium": 0.25}


MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(MODEL_DIR, exist_ok=True)


class HotspotPipeline:
    def __init__(self, mongo_uri):
        self.client = MongoClient(mongo_uri)
        self.db = self.client.get_default_database()
        self.scaler = StandardScaler()
        self.kmeans_model = None
        self.rf_model = None
        self.supervised_feature_profile = {}
        self.last_trained = None
        self.training_stats = {}

        self._load_models()

    def _load_models(self):
        """Load previously saved models if they exist."""
        try:
            kmeans_path = os.path.join(MODEL_DIR, "kmeans.joblib")
            if os.path.exists(kmeans_path):
                self.kmeans_model = joblib.load(kmeans_path)
                self.scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.joblib"))
                self.last_trained = datetime.fromtimestamp(
                    os.path.getmtime(kmeans_path)
                ).isoformat()
            clf_path = os.path.join(MODEL_DIR, "classifier.joblib")
            if os.path.exists(clf_path):
                self.rf_model = joblib.load(clf_path)
                feature_profile_path = os.path.join(MODEL_DIR, "feature_profile.joblib")
                if os.path.exists(feature_profile_path):
                    self.supervised_feature_profile = joblib.load(feature_profile_path)
            if self.kmeans_model or self.rf_model:
                print("[ML] Loaded saved models")
        except Exception as e:
            print(f"[ML] Could not load saved models: {e}")

    # ── Scoring helpers (small + unit-testable) ─────────────────────────
    @staticmethod
    def _severity_for(crime_type, priority):
        """Severity in [0, 1] from crime type (60 %) and priority (40 %)."""
        c = CRIME_SEVERITY.get(str(crime_type).lower(), 0.4)
        p = PRIORITY_SEVERITY.get(str(priority).lower(), 0.5)
        return 0.6 * c + 0.4 * p

    @staticmethod
    def _recency_for(age_days):
        """Exponential decay: recent cases contribute more to the score."""
        if age_days is None:
            return 0.5
        try:
            age_days = float(age_days)
        except (TypeError, ValueError):
            return 0.5
        if math.isnan(age_days):
            return 0.5
        return float(math.exp(-max(age_days, 0.0) / RECENCY_TAU_DAYS))

    @staticmethod
    def _risk_from_score(score):
        """Map a 0..1 composite score to a label using absolute thresholds."""
        if score >= RISK_THRESHOLDS["critical"]:
            return "critical"
        if score >= RISK_THRESHOLDS["high"]:
            return "high"
        if score >= RISK_THRESHOLDS["medium"]:
            return "medium"
        return "low"

    @staticmethod
    def _safe_datetime(series):
        return pd.to_datetime(series, errors="coerce")

    def _build_supervised_features(self, df, center_lat, center_lng, defaults=None):
        """
        Tabular features for the Random Forest classifier.

        Numeric : lat, lng, distance_to_center, hour, day_of_week, month, is_weekend
        Categorical : priority, status
        """
        features = pd.DataFrame(index=df.index)
        features["lat"] = df["lat"].astype(float)
        features["lng"] = df["lng"].astype(float)
        features["distance_to_center"] = np.sqrt(
            (features["lat"] - float(center_lat)) ** 2
            + (features["lng"] - float(center_lng)) ** 2
        )

        if "createdAt" in df.columns:
            dt = self._safe_datetime(df["createdAt"])
        else:
            dt = pd.Series([pd.NaT] * len(df), index=df.index)
        default_hour = int((defaults or {}).get("hour", 12))
        default_dow = int((defaults or {}).get("day_of_week", 2))
        default_month = int((defaults or {}).get("month", 1))

        features["hour"] = dt.dt.hour.fillna(default_hour).astype(int)
        features["day_of_week"] = dt.dt.dayofweek.fillna(default_dow).astype(int)
        features["month"] = dt.dt.month.fillna(default_month).astype(int)
        features["is_weekend"] = features["day_of_week"].isin([5, 6]).astype(int)

        priority_default = (defaults or {}).get("priority", "medium")
        status_default = (defaults or {}).get("status", "pending")
        features["priority"] = df.get("priority", pd.Series(index=df.index)).fillna(priority_default)
        features["status"] = df.get("status", pd.Series(index=df.index)).fillna(status_default)
        return features

    @staticmethod
    def _build_confusion_summary(y_true, y_pred):
        """Return concise confusion-matrix diagnostics for the slide deck."""
        labels = sorted(list(set(y_true) | set(y_pred)))
        matrix = confusion_matrix(y_true, y_pred, labels=labels)
        top_errors = []
        for i, actual in enumerate(labels):
            for j, predicted in enumerate(labels):
                if i == j:
                    continue
                count = int(matrix[i, j])
                if count > 0:
                    top_errors.append(
                        {"actual": actual, "predicted": predicted, "count": count}
                    )
        top_errors.sort(key=lambda x: -x["count"])
        return {"labels": labels, "matrix": matrix.tolist(), "topErrors": top_errors[:8]}

    def _get_case_data(self, crime_type=None):
        """Step 1 — Pull cases with geo coordinates from MongoDB."""
        query = {
            "location.coordinates.coordinates": {"$exists": True},
        }
        if crime_type:
            query["crimeType"] = crime_type

        cases = list(
            self.db.cases.find(
                query,
                {
                    "crimeType": 1,
                    "priority": 1,
                    "status": 1,
                    "location.coordinates.coordinates": 1,
                    "createdAt": 1,
                },
            )
        )

        if not cases:
            return pd.DataFrame()

        rows = []
        for c in cases:
            coords = c.get("location", {}).get("coordinates", {}).get("coordinates")
            if coords and len(coords) == 2:
                rows.append(
                    {
                        "lng": coords[0],
                        "lat": coords[1],
                        "crimeType": c.get("crimeType", "unknown"),
                        "priority": c.get("priority", "medium"),
                        "status": c.get("status", "pending"),
                        "createdAt": c.get("createdAt"),
                    }
                )

        return pd.DataFrame(rows)

    def train(self):
        """Run the full pipeline and persist artifacts."""
        df = self._get_case_data()
        if df.empty or len(df) < MIN_CASES_FOR_TRAINING:
            raise ValueError(
                f"Not enough geo-located cases to train ({len(df)} found, "
                f"need at least {MIN_CASES_FOR_TRAINING})"
            )

        coords = df[["lat", "lng"]].values

        # ── Step 2 — Stratified 80/20 split ─────────────────────────────
        try:
            train_idx, test_idx = train_test_split(
                np.arange(len(df)),
                test_size=TEST_RATIO,
                random_state=42,
                stratify=df["crimeType"],
            )
        except ValueError:
            # Fallback when a rare class has only one sample.
            train_idx, test_idx = train_test_split(
                np.arange(len(df)),
                test_size=TEST_RATIO,
                random_state=42,
                stratify=None,
            )
        df_train = df.iloc[train_idx].copy()
        df_test = df.iloc[test_idx].copy()

        coords_train = coords[train_idx]
        coords_test = coords[test_idx]

        self.scaler.fit(coords_train)
        scaled_train = self.scaler.transform(coords_train)
        scaled_test = self.scaler.transform(coords_test)
        scaled_all = self.scaler.transform(coords)

        evaluation = {
            "splitRatio": f"{int(TRAIN_RATIO*100)}/{int(TEST_RATIO*100)}",
            "trainSize": len(df_train),
            "testSize": len(df_test),
        }

        # ── Step 3 — K-Means with silhouette-based K selection ──────────
        # Candidate range is [K_MIN .. K_MAX], further capped so every
        # cluster can contain at least 2 training cases on average.
        max_sensible_k = max(K_MIN, len(df_train) // 2)
        k_candidates = list(range(K_MIN, min(K_MAX, max_sensible_k) + 1))
        if not k_candidates:
            k_candidates = [K_MIN]

        silhouettes = {}
        best_k = k_candidates[0]
        best_train_sil = -1.0

        for k in k_candidates:
            if k >= len(df_train):
                continue
            km_candidate = KMeans(n_clusters=k, random_state=42, n_init=10)
            labels_k = km_candidate.fit_predict(scaled_train)

            # Skip Ks where any cluster has fewer than 2 train points.
            unique, counts = np.unique(labels_k, return_counts=True)
            if counts.min() < 2:
                silhouettes[str(k)] = None
                continue

            try:
                sil = float(silhouette_score(scaled_train, labels_k))
            except Exception:
                sil = float("-inf")
            silhouettes[str(k)] = round(sil, 4)
            if sil > best_train_sil:
                best_train_sil = sil
                best_k = k

        self.kmeans_model = KMeans(
            n_clusters=best_k, random_state=42, n_init=10
        )
        train_km_labels = self.kmeans_model.fit_predict(scaled_train)
        test_km_labels = self.kmeans_model.predict(scaled_test)
        df["kmeans_cluster"] = self.kmeans_model.predict(scaled_all)

        train_silhouette = float(silhouette_score(scaled_train, train_km_labels))
        try:
            test_silhouette = float(silhouette_score(scaled_test, test_km_labels))
        except Exception:
            test_silhouette = float("nan")

        evaluation["kmeans"] = {
            "kCandidates": k_candidates,
            "silhouettes": silhouettes,
            "selectedK": best_k,
            "trainSilhouette": round(train_silhouette, 4),
            "testSilhouette": round(test_silhouette, 4) if not math.isnan(test_silhouette) else None,
            "inertia": round(float(self.kmeans_model.inertia_), 4),
        }

        # ── Steps 5/6 — Random Forest classifier with CV search ─────────
        crime_types = sorted(df["crimeType"].astype(str).unique().tolist())
        rf_evaluation = None
        if len(crime_types) >= 2:
            y_train = df_train["crimeType"].astype(str).values
            y_test = df_test["crimeType"].astype(str).values
            train_center_lat = float(df_train["lat"].mean())
            train_center_lng = float(df_train["lng"].mean())

            profile = {
                "priority": str(df_train["priority"].mode().iloc[0]) if not df_train["priority"].mode().empty else "medium",
                "status": str(df_train["status"].mode().iloc[0]) if not df_train["status"].mode().empty else "pending",
                "hour": int(self._safe_datetime(df_train["createdAt"]).dt.hour.mode().iloc[0]) if not self._safe_datetime(df_train["createdAt"]).dt.hour.mode().empty else 12,
                "day_of_week": int(self._safe_datetime(df_train["createdAt"]).dt.dayofweek.mode().iloc[0]) if not self._safe_datetime(df_train["createdAt"]).dt.dayofweek.mode().empty else 2,
                "month": int(self._safe_datetime(df_train["createdAt"]).dt.month.mode().iloc[0]) if not self._safe_datetime(df_train["createdAt"]).dt.month.mode().empty else 1,
                "center_lat": train_center_lat,
                "center_lng": train_center_lng,
            }
            self.supervised_feature_profile = profile

            X_train = self._build_supervised_features(df_train, train_center_lat, train_center_lng, defaults=profile)
            X_test = self._build_supervised_features(df_test, train_center_lat, train_center_lng, defaults=profile)

            numeric_features = [
                "lat", "lng", "distance_to_center",
                "hour", "day_of_week", "month", "is_weekend",
            ]
            categorical_features = ["priority", "status"]
            preprocessor = ColumnTransformer(
                transformers=[
                    ("num", StandardScaler(), numeric_features),
                    ("cat", OneHotEncoder(handle_unknown="ignore"), categorical_features),
                ]
            )

            baseline = DummyClassifier(strategy="most_frequent")
            baseline.fit(X_train, y_train)
            baseline_pred = baseline.predict(X_test)
            baseline_accuracy = float(accuracy_score(y_test, baseline_pred))

            rf_pipeline = Pipeline(
                steps=[
                    ("preprocess", preprocessor),
                    ("clf", RandomForestClassifier(random_state=42, class_weight="balanced")),
                ]
            )
            param_dist = {
                "clf__n_estimators": [200, 300, 500],
                "clf__max_depth": [None, 8, 14],
                "clf__min_samples_split": [2, 4, 8],
                "clf__min_samples_leaf": [1, 2, 4],
            }

            class_counts = pd.Series(y_train).value_counts()
            min_class_size = int(class_counts.min()) if not class_counts.empty else 1
            cv_splits = max(2, min(5, min_class_size))

            if min_class_size >= 2:
                cv = StratifiedKFold(n_splits=cv_splits, shuffle=True, random_state=42)
                search = RandomizedSearchCV(
                    estimator=rf_pipeline,
                    param_distributions=param_dist,
                    n_iter=12,
                    scoring="f1_weighted",
                    n_jobs=-1,
                    cv=cv,
                    random_state=42,
                )
                search.fit(X_train, y_train)
                self.rf_model = search.best_estimator_
                best_params = search.best_params_
                cv_best_score = float(search.best_score_)
            else:
                rf_pipeline.fit(X_train, y_train)
                self.rf_model = rf_pipeline
                best_params = {}
                cv_best_score = None

            y_pred_train = self.rf_model.predict(X_train)
            y_pred_test = self.rf_model.predict(X_test)

            feature_importances = {}
            try:
                clf = self.rf_model.named_steps["clf"]
                preprocess = self.rf_model.named_steps["preprocess"]
                names = preprocess.get_feature_names_out()
                importances = clf.feature_importances_
                top_idx = np.argsort(importances)[::-1][:10]
                feature_importances = {
                    str(names[i]): round(float(importances[i]), 4) for i in top_idx
                }
            except Exception:
                feature_importances = {}

            rf_evaluation = {
                "baselineAccuracy": round(baseline_accuracy, 4),
                "cvBestScoreWeightedF1": round(cv_best_score, 4) if cv_best_score is not None else None,
                "bestParams": best_params,
                "trainAccuracy": round(float(accuracy_score(y_train, y_pred_train)), 4),
                "testAccuracy": round(float(accuracy_score(y_test, y_pred_test)), 4),
                "testPrecisionWeighted": round(float(precision_score(y_test, y_pred_test, average="weighted", zero_division=0)), 4),
                "testRecallWeighted": round(float(recall_score(y_test, y_pred_test, average="weighted", zero_division=0)), 4),
                "testF1Weighted": round(float(f1_score(y_test, y_pred_test, average="weighted", zero_division=0)), 4),
                "testF1Macro": round(float(f1_score(y_test, y_pred_test, average="macro", zero_division=0)), 4),
                "classificationReport": classification_report(
                    y_test,
                    y_pred_test,
                    labels=crime_types,
                    output_dict=True,
                    zero_division=0,
                ),
                "confusionSummary": self._build_confusion_summary(y_test, y_pred_test),
                "featureImportances": feature_importances,
            }

        evaluation["randomForest"] = rf_evaluation

        # ── Step 7 — Persist artefacts ──────────────────────────────────
        joblib.dump(self.kmeans_model, os.path.join(MODEL_DIR, "kmeans.joblib"))
        joblib.dump(self.scaler, os.path.join(MODEL_DIR, "scaler.joblib"))
        if self.rf_model:
            joblib.dump(self.rf_model, os.path.join(MODEL_DIR, "classifier.joblib"))
            joblib.dump(self.rf_model, os.path.join(MODEL_DIR, "rf.joblib"))
            joblib.dump(self.supervised_feature_profile, os.path.join(MODEL_DIR, "feature_profile.joblib"))

        self.last_trained = datetime.utcnow().isoformat()
        self.training_stats = {
            "casesUsed": len(df),
            "trainSize": len(df_train),
            "testSize": len(df_test),
            "splitRatio": f"{int(TRAIN_RATIO*100)}/{int(TEST_RATIO*100)}",
            "kmeansNClusters": best_k,
            "crimeTypes": list(crime_types),
            "trainedAt": self.last_trained,
            "evaluation": evaluation,
        }

        # ── Step 4 — Compute composite scores & rewrite hotspots ────────
        self._save_hotspots(df)

        return self.training_stats

    # ── Geometry ────────────────────────────────────────────────────────
    @staticmethod
    def _make_circle(center_lng, center_lat, radius_deg, n_points=28):
        """Generate a circular polygon with n_points vertices."""
        coords = []
        for i in range(n_points):
            angle = 2 * math.pi * i / n_points
            lng = center_lng + radius_deg * math.cos(angle)
            lat = center_lat + radius_deg * math.sin(angle)
            coords.append([round(lng, 7), round(lat, 7)])
        coords.append(coords[0])  # close the ring
        return coords

    @classmethod
    def _zone_circle(cls, lats, lngs, center_lat, center_lng):
        """
        Zone geometry: a circle centered on the cluster centroid.

        Radius = median distance from centroid × 1.5, clamped to
        [MIN_RADIUS_DEG, RADIUS_CAP_DEG].

        Using the median (p50) instead of p75 keeps the zone tight around
        the core of each cluster rather than including far-flung outliers.
        The 1.5× factor adds a small visual buffer so the zone does not
        look like a dot on the map. RADIUS_CAP_DEG (~390 m) ensures zones
        stay at neighbourhood scale regardless of cluster spread.
        """
        if len(lats) <= 1:
            return cls._make_circle(center_lng, center_lat, MIN_RADIUS_DEG)

        dists = np.sqrt((lats - center_lat) ** 2 + (lngs - center_lng) ** 2)
        median_dist = float(np.median(dists))
        radius = float(np.clip(median_dist * 1.5, MIN_RADIUS_DEG, RADIUS_CAP_DEG))
        return cls._make_circle(center_lng, center_lat, radius)

    # ── Scoring + persistence of zones ──────────────────────────────────
    def _save_hotspots(self, df):
        """Step 4 — Build per-cluster zones using the composite risk score."""
        if self.kmeans_model is None:
            return

        now = datetime.utcnow()

        cluster_rows = []
        for cluster_id in range(self.kmeans_model.n_clusters):
            cluster_df = df[df["kmeans_cluster"] == cluster_id]
            if cluster_df.empty:
                continue
            count = len(cluster_df)

            severities = [
                self._severity_for(row["crimeType"], row["priority"])
                for _, row in cluster_df.iterrows()
            ]
            recencies = []
            for _, row in cluster_df.iterrows():
                created = row.get("createdAt")
                age_days = None
                try:
                    if created is not None:
                        if isinstance(created, str):
                            created = pd.to_datetime(created, errors="coerce")
                        if isinstance(created, pd.Timestamp):
                            created = created.to_pydatetime()
                        if isinstance(created, datetime):
                            age_days = (now - created).total_seconds() / 86400.0
                except Exception:
                    age_days = None
                recencies.append(self._recency_for(age_days))

            severity = float(np.mean(severities)) if severities else 0.0
            recency = float(np.mean(recencies)) if recencies else 0.0

            cluster_rows.append(
                {
                    "cluster_id": cluster_id,
                    "df": cluster_df,
                    "count": count,
                    "severity": severity,
                    "recency": recency,
                }
            )

        if not cluster_rows:
            return

        # Density is normalized so the busiest cluster scores 1.0.
        max_count = max(r["count"] for r in cluster_rows) or 1

        hotspots = []
        for row in cluster_rows:
            cluster_id = row["cluster_id"]
            cluster_df = row["df"]
            count = row["count"]
            severity = row["severity"]
            recency = row["recency"]
            density = count / max_count

            lats = cluster_df["lat"].values
            lngs = cluster_df["lng"].values
            center_lat = float(lats.mean())
            center_lng = float(lngs.mean())

            top_crime = cluster_df["crimeType"].mode()
            crime_type = top_crime.iloc[0] if not top_crime.empty else "mixed"

            composite = (
                SCORE_WEIGHTS["density"] * density
                + SCORE_WEIGHTS["severity"] * severity
                + SCORE_WEIGHTS["recency"] * recency
            )
            composite = float(min(max(composite, 0.0), 1.0))
            risk_level = self._risk_from_score(composite)

            # Small-cluster guard: tiny clusters can never be high/critical.
            if count < 3 and risk_level in ("critical", "high"):
                risk_level = "medium"

            polygon = self._zone_circle(lats, lngs, center_lat, center_lng)

            hotspots.append(
                {
                    "zoneName": f"Cluster-{cluster_id + 1} ({crime_type})",
                    "riskLevel": risk_level,
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [polygon],
                    },
                    "crimeType": crime_type,
                    "confidenceScore": round(composite, 3),
                    "scoreBreakdown": {
                        "density": round(density, 3),
                        "severity": round(severity, 3),
                        "recency": round(recency, 3),
                        "composite": round(composite, 3),
                    },
                    "predictedCount": count,
                    "algorithm": "K-Means",
                    "lastUpdated": now,
                }
            )

        if hotspots:
            self.db.hotspots.delete_many({"algorithm": "K-Means"})
            self.db.hotspots.insert_many(hotspots)

    def predict(self, crime_type=None, algorithm="all", n_clusters=5):
        """
        Use the trained models to summarize current cases:
          - K-Means      : label each case with its trained patrol-zone id.
          - RandomForest : produce a 10x10 probability surface over the
                           current bounding box (predictive crime-type map).

        `n_clusters` is accepted for backward compatibility but ignored —
        K is fixed at training time. Use POST /api/ml/retrain to change it.
        """
        del n_clusters  # documented no-op

        df = self._get_case_data(crime_type=crime_type)
        if df.empty or len(df) < MIN_CASES_FOR_PREDICT:
            raise ValueError(
                f"Not enough geo-located cases to predict ({len(df)} found, "
                f"need at least {MIN_CASES_FOR_PREDICT})"
            )

        if self.kmeans_model is None:
            self.train()

        coords = df[["lat", "lng"]].values
        scaled = self.scaler.transform(coords)

        results = {"casesAnalyzed": len(df), "predictions": []}

        if algorithm in ("kmeans", "all"):
            labels = self.kmeans_model.predict(scaled)
            centers = self.scaler.inverse_transform(self.kmeans_model.cluster_centers_)

            clusters = []
            for i in range(self.kmeans_model.n_clusters):
                mask = labels == i
                if not mask.any():
                    continue
                cluster_df = df[mask]
                top_crime = cluster_df["crimeType"].mode()
                clusters.append(
                    {
                        "clusterId": i,
                        "center": {"lat": round(float(centers[i][0]), 6), "lng": round(float(centers[i][1]), 6)},
                        "caseCount": int(mask.sum()),
                        "dominantCrime": top_crime.iloc[0] if not top_crime.empty else "mixed",
                        "riskScore": round(float(mask.sum()) / len(df), 3),
                    }
                )

            results["predictions"].append(
                {"algorithm": "K-Means", "clusters": sorted(clusters, key=lambda x: -x["caseCount"])}
            )

        if algorithm in ("rf", "all") and self.rf_model:
            grid_lat = np.linspace(df["lat"].min(), df["lat"].max(), 10)
            grid_lng = np.linspace(df["lng"].min(), df["lng"].max(), 10)
            grid_df = pd.DataFrame(
                [{"lat": float(la), "lng": float(ln)} for la in grid_lat for ln in grid_lng]
            )
            profile = self.supervised_feature_profile or {}
            center_lat = float(profile.get("center_lat", df["lat"].mean()))
            center_lng = float(profile.get("center_lng", df["lng"].mean()))
            grid_features = self._build_supervised_features(
                grid_df, center_lat, center_lng, defaults=profile
            )

            preds = self.rf_model.predict(grid_features)
            probas = self.rf_model.predict_proba(grid_features)

            risk_grid = []
            for idx, row in grid_df.iterrows():
                risk_grid.append(
                    {
                        "lat": round(float(row["lat"]), 6),
                        "lng": round(float(row["lng"]), 6),
                        "predictedCrime": str(preds[idx]),
                        "confidence": round(float(probas[idx].max()), 3),
                    }
                )

            results["predictions"].append(
                {
                    "algorithm": "RandomForest",
                    "riskGrid": sorted(risk_grid, key=lambda x: -x["confidence"]),
                }
            )

        results["meta"] = {
            "lastTrained": self.last_trained,
            "algorithms": [p["algorithm"] for p in results["predictions"]],
        }

        return results

    def get_crime_trends(self, months=6):
        """Descriptive analytics: case counts by month + crime type."""
        since = datetime.utcnow() - timedelta(days=months * 30)
        cases = list(
            self.db.cases.find(
                {"createdAt": {"$gte": since}},
                {"crimeType": 1, "createdAt": 1, "status": 1},
            )
        )

        if not cases:
            return {"months": months, "totalCases": 0, "monthlyTrends": []}

        df = pd.DataFrame(cases)
        df["month"] = pd.to_datetime(df["createdAt"]).dt.to_period("M")

        monthly = (
            df.groupby(["month", "crimeType"])
            .size()
            .reset_index(name="count")
        )
        monthly["month"] = monthly["month"].astype(str)

        trends = []
        for _, row in monthly.iterrows():
            trends.append(
                {
                    "month": row["month"],
                    "crimeType": row["crimeType"],
                    "count": int(row["count"]),
                }
            )

        by_type = df["crimeType"].value_counts().to_dict()

        return {
            "months": months,
            "totalCases": len(df),
            "byCrimeType": {k: int(v) for k, v in by_type.items()},
            "monthlyTrends": trends,
        }

    def get_model_info(self):
        """Return current model status."""
        return {
            "status": "trained" if self.kmeans_model else "not_trained",
            "lastTrained": self.last_trained,
            "trainingStats": self.training_stats,
            "algorithms": ["K-Means", "Random Forest"],
            "modelsDir": MODEL_DIR,
            "savedModels": os.listdir(MODEL_DIR) if os.path.exists(MODEL_DIR) else [],
        }
