"""
Crime Hotspot Analysis Pipeline
Uses K-Means, DBSCAN, and Random Forest for spatial crime pattern detection.
Implements 80/20 train/test split with evaluation metrics.
"""

import os
import json
from datetime import datetime, timedelta

import math
import numpy as np
import pandas as pd
import joblib
from pymongo import MongoClient
from scipy.spatial import ConvexHull
from sklearn.cluster import KMeans, DBSCAN
from sklearn.ensemble import ExtraTreesClassifier, RandomForestClassifier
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

TRAIN_RATIO = 0.80
TEST_RATIO = 0.20


MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(MODEL_DIR, exist_ok=True)


class HotspotPipeline:
    def __init__(self, mongo_uri):
        self.client = MongoClient(mongo_uri)
        self.db = self.client.get_default_database()
        self.scaler = StandardScaler()
        self.kmeans_model = None
        self.dbscan_model = None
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

    @staticmethod
    def _safe_datetime(series):
        return pd.to_datetime(series, errors="coerce")

    def _build_supervised_features(self, df, center_lat, center_lng, defaults=None):
        """Build tabular features for supervised classification."""
        features = pd.DataFrame(index=df.index)
        features["lat"] = df["lat"].astype(float)
        features["lng"] = df["lng"].astype(float)
        features["lat_x_lng"] = features["lat"] * features["lng"]
        features["distance_to_center"] = np.sqrt(
            (features["lat"] - float(center_lat)) ** 2
            + (features["lng"] - float(center_lng)) ** 2
        )
        features["lat_bin"] = features["lat"].round(3).astype(str)
        features["lng_bin"] = features["lng"].round(3).astype(str)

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
        """Return concise confusion matrix diagnostics."""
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
        """Fetch cases with geo coordinates from MongoDB."""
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
        """Train all models with 80/20 train/test split and evaluation metrics."""
        df = self._get_case_data()
        if df.empty or len(df) < 10:
            raise ValueError(
                f"Not enough geo-located cases to train ({len(df)} found, need at least 10)"
            )

        coords = df[["lat", "lng"]].values

        # ── 80/20 Train / Test Split ────────────────────────────────────
        try:
            train_idx, test_idx = train_test_split(
                np.arange(len(df)),
                test_size=TEST_RATIO,
                random_state=42,
                stratify=df["crimeType"],
            )
        except ValueError:
            # Fallback when rare classes have only one sample.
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

        # ── K-Means ─────────────────────────────────────────────────────
        n_clusters = min(max(5, len(df_train) // 20), 15, len(df_train))
        self.kmeans_model = KMeans(
            n_clusters=n_clusters, random_state=42, n_init=10
        )
        train_km_labels = self.kmeans_model.fit_predict(scaled_train)
        test_km_labels = self.kmeans_model.predict(scaled_test)
        df["kmeans_cluster"] = self.kmeans_model.predict(scaled_all)

        train_silhouette = float(silhouette_score(scaled_train, train_km_labels))
        test_silhouette = float(silhouette_score(scaled_test, test_km_labels))

        train_inertia = float(self.kmeans_model.inertia_)

        evaluation["kmeans"] = {
            "nClusters": n_clusters,
            "trainSilhouette": round(train_silhouette, 4),
            "testSilhouette": round(test_silhouette, 4),
            "inertia": round(train_inertia, 4),
        }

        # ── DBSCAN ──────────────────────────────────────────────────────
        self.dbscan_model = DBSCAN(eps=0.3, min_samples=2)
        train_db_labels = self.dbscan_model.fit_predict(scaled_train)
        df["dbscan_cluster"] = DBSCAN(eps=0.3, min_samples=2).fit_predict(scaled_all)

        n_dbscan_clusters = len(set(train_db_labels) - {-1})
        n_noise = int((train_db_labels == -1).sum())

        db_sil = None
        if n_dbscan_clusters >= 2:
            non_noise = train_db_labels != -1
            if non_noise.sum() >= 2:
                db_sil = round(float(silhouette_score(
                    scaled_train[non_noise], train_db_labels[non_noise]
                )), 4)

        evaluation["dbscan"] = {
            "clustersFound": n_dbscan_clusters,
            "noisePoints": n_noise,
            "noiseRatio": round(n_noise / len(df_train), 4),
            "silhouette": db_sil,
        }

        # ── Supervised Classifier with engineered features + CV search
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
                "lat", "lng", "lat_x_lng", "distance_to_center",
                "hour", "day_of_week", "month", "is_weekend",
            ]
            categorical_features = ["priority", "status", "lat_bin", "lng_bin"]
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

            candidates = [
                (
                    "RandomForest",
                    RandomForestClassifier(random_state=42, class_weight="balanced"),
                    {
                        "clf__n_estimators": [100, 200, 300, 500],
                        "clf__max_depth": [None, 6, 10, 14, 20],
                        "clf__min_samples_split": [2, 4, 8, 12],
                        "clf__min_samples_leaf": [1, 2, 4, 6],
                    },
                ),
                (
                    "ExtraTrees",
                    ExtraTreesClassifier(random_state=42, class_weight="balanced"),
                    {
                        "clf__n_estimators": [100, 200, 300, 500],
                        "clf__max_depth": [None, 6, 10, 14, 20],
                        "clf__min_samples_split": [2, 4, 8, 12],
                        "clf__min_samples_leaf": [1, 2, 4, 6],
                    },
                ),
            ]

            class_counts = pd.Series(y_train).value_counts()
            min_class_size = int(class_counts.min()) if not class_counts.empty else 1
            cv_splits = max(2, min(5, min_class_size))

            best_search = None
            best_name = None
            best_score = float("-inf")

            for model_name, estimator, param_dist in candidates:
                candidate_pipeline = Pipeline(
                    steps=[("preprocess", preprocessor), ("clf", estimator)]
                )

                if min_class_size >= 2:
                    cv = StratifiedKFold(n_splits=cv_splits, shuffle=True, random_state=42)
                    search = RandomizedSearchCV(
                        estimator=candidate_pipeline,
                        param_distributions=param_dist,
                        n_iter=16,
                        scoring="f1_weighted",
                        n_jobs=-1,
                        cv=cv,
                        random_state=42,
                    )
                    search.fit(X_train, y_train)
                    score = float(search.best_score_)
                    if score > best_score:
                        best_score = score
                        best_search = search
                        best_name = model_name
                else:
                    candidate_pipeline.fit(X_train, y_train)
                    train_score = float(f1_score(y_train, candidate_pipeline.predict(X_train), average="weighted", zero_division=0))
                    if train_score > best_score:
                        best_score = train_score
                        best_search = candidate_pipeline
                        best_name = model_name

            if isinstance(best_search, RandomizedSearchCV):
                self.rf_model = best_search.best_estimator_
                best_params = best_search.best_params_
                cv_best_score = float(best_search.best_score_)
            else:
                self.rf_model = best_search
                best_params = {}
                cv_best_score = None

            y_pred_train = self.rf_model.predict(X_train)
            y_pred_test = self.rf_model.predict(X_test)

            # Feature importance extraction for tree-based finalists
            feature_importances = {}
            try:
                model = self.rf_model.named_steps["clf"]
                preprocess = self.rf_model.named_steps["preprocess"]
                names = preprocess.get_feature_names_out()
                importances = model.feature_importances_
                top_idx = np.argsort(importances)[::-1][:10]
                feature_importances = {
                    str(names[i]): round(float(importances[i]), 4) for i in top_idx
                }
            except Exception:
                feature_importances = {}

            rf_evaluation = {
                "bestModel": best_name,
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

        # ── Save models ─────────────────────────────────────────────────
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
            "kmeansNClusters": n_clusters,
            "dbscanClusters": n_dbscan_clusters,
            "dbscanNoise": n_noise,
            "crimeTypes": list(crime_types),
            "trainedAt": self.last_trained,
            "evaluation": evaluation,
        }

        self._save_hotspots(df)

        return self.training_stats

    @staticmethod
    def _make_circle(center_lng, center_lat, radius_deg, n_points=24):
        """Generate a circular polygon with n_points vertices."""
        coords = []
        for i in range(n_points):
            angle = 2 * math.pi * i / n_points
            lng = center_lng + radius_deg * math.cos(angle)
            lat = center_lat + radius_deg * math.sin(angle)
            coords.append([round(lng, 7), round(lat, 7)])
        coords.append(coords[0])  # close the ring
        return coords

    @staticmethod
    def _convex_hull_polygon(lngs, lats, padding=1.15):
        """Build a convex hull polygon from point arrays with slight padding."""
        points = np.column_stack([lngs, lats])
        center = points.mean(axis=0)

        # Pad outward from centroid
        padded = center + (points - center) * padding

        try:
            hull = ConvexHull(padded)
            hull_pts = padded[hull.vertices]
            coords = [[round(float(p[0]), 7), round(float(p[1]), 7)] for p in hull_pts]
            coords.append(coords[0])  # close the ring
            return coords
        except Exception:
            return None

    def _save_hotspots(self, df):
        """Convert clusters to precise convex-hull zones and save to MongoDB."""
        if self.kmeans_model is None:
            return

        MIN_RADIUS = 0.0004  # ~44m — floor for 1-2 point clusters

        hotspots = []
        for cluster_id in range(self.kmeans_model.n_clusters):
            cluster_df = df[df["kmeans_cluster"] == cluster_id]
            if cluster_df.empty:
                continue

            lats = cluster_df["lat"].values
            lngs = cluster_df["lng"].values
            center_lat = float(lats.mean())
            center_lng = float(lngs.mean())
            count = len(cluster_df)

            top_crime = cluster_df["crimeType"].mode()
            crime_type = top_crime.iloc[0] if not top_crime.empty else "mixed"

            high_priority = (cluster_df["priority"] == "high").sum()
            if count >= 5 or high_priority >= 2:
                risk = "critical"
            elif count >= 3:
                risk = "high"
            elif count >= 2:
                risk = "medium"
            else:
                risk = "low"

            # Build polygon based on point count
            if count >= 3:
                polygon = self._convex_hull_polygon(lngs, lats)
                if polygon is None:
                    polygon = self._make_circle(center_lng, center_lat, MIN_RADIUS)
            elif count == 2:
                spread = max(float(np.ptp(lats)), float(np.ptp(lngs)), MIN_RADIUS * 2)
                polygon = self._make_circle(center_lng, center_lat, spread * 0.7, n_points=16)
            else:
                polygon = self._make_circle(center_lng, center_lat, MIN_RADIUS, n_points=16)

            hotspots.append(
                {
                    "zoneName": f"Cluster-{cluster_id + 1} ({crime_type})",
                    "riskLevel": risk,
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [polygon],
                    },
                    "crimeType": crime_type,
                    "confidenceScore": round(min(count / 10, 1.0), 2),
                    "predictedCount": count,
                    "algorithm": "K-Means",
                    "lastUpdated": datetime.utcnow(),
                }
            )

        if hotspots:
            self.db.hotspots.delete_many({"algorithm": "K-Means"})
            self.db.hotspots.insert_many(hotspots)

    def predict(self, crime_type=None, algorithm="all", n_clusters=5):
        """Generate predictions. Auto-trains if no model exists."""
        df = self._get_case_data(crime_type=crime_type)
        if df.empty or len(df) < 3:
            raise ValueError(
                f"Not enough geo-located cases to predict ({len(df)} found, need at least 3)"
            )

        if self.kmeans_model is None:
            self.train()

        coords = df[["lat", "lng"]].values
        scaled = self.scaler.transform(coords)

        results = {"casesAnalyzed": len(df), "predictions": []}

        if algorithm in ("kmeans", "all"):
            km = KMeans(n_clusters=min(n_clusters, len(df)), random_state=42, n_init=10)
            labels = km.fit_predict(scaled)
            centers = self.scaler.inverse_transform(km.cluster_centers_)

            clusters = []
            for i in range(km.n_clusters):
                mask = labels == i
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

        if algorithm in ("dbscan", "all"):
            db = DBSCAN(eps=0.5, min_samples=2)
            labels = db.fit_predict(scaled)
            unique_labels = set(labels) - {-1}

            clusters = []
            for label in unique_labels:
                mask = labels == label
                cluster_df = df[mask]
                center = coords[mask].mean(axis=0)
                top_crime = cluster_df["crimeType"].mode()
                clusters.append(
                    {
                        "clusterId": int(label),
                        "center": {"lat": round(float(center[0]), 6), "lng": round(float(center[1]), 6)},
                        "caseCount": int(mask.sum()),
                        "dominantCrime": top_crime.iloc[0] if not top_crime.empty else "mixed",
                    }
                )

            results["predictions"].append(
                {
                    "algorithm": "DBSCAN",
                    "clusters": clusters,
                    "noisePoints": int((labels == -1).sum()),
                }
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
        """Analyze crime trends over the past N months."""
        since = datetime.utcnow() - timedelta(days=months * 30)
        cases = list(
            self.db.cases.find(
                {"createdAt": {"$gte": since}},
                {"crimeType": 1, "createdAt": 1, "status": 1},
            )
        )

        if not cases:
            return {"months": months, "totalCases": 0, "trends": []}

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
            "algorithms": ["K-Means", "DBSCAN", "Random Forest"],
            "modelsDir": MODEL_DIR,
            "savedModels": os.listdir(MODEL_DIR) if os.path.exists(MODEL_DIR) else [],
        }
