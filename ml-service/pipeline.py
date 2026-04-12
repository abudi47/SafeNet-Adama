"""
Crime Hotspot Analysis Pipeline
Uses K-Means, DBSCAN, and Random Forest for spatial crime pattern detection.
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
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler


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
                print("[ML] Loaded saved models")
        except Exception as e:
            print(f"[ML] Could not load saved models: {e}")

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
        """Train all models on current case data."""
        df = self._get_case_data()
        if df.empty or len(df) < 3:
            raise ValueError(
                f"Not enough geo-located cases to train ({len(df)} found, need at least 3)"
            )

        coords = df[["lat", "lng"]].values
        scaled = self.scaler.fit_transform(coords)

        # K-Means — scale clusters with data size for tighter zones
        n_clusters = min(max(5, len(df) // 3), 15, len(df))
        self.kmeans_model = KMeans(
            n_clusters=n_clusters, random_state=42, n_init=10
        )
        df["kmeans_cluster"] = self.kmeans_model.fit_predict(scaled)

        # DBSCAN — tighter eps for more precise, non-overlapping zones
        self.dbscan_model = DBSCAN(eps=0.3, min_samples=2)
        df["dbscan_cluster"] = self.dbscan_model.fit_predict(scaled)
        # Random Forest — predict crime type from location

        crime_types = df["crimeType"].unique()
        if len(crime_types) >= 2:
            crime_map = {ct: i for i, ct in enumerate(crime_types)}
            y = df["crimeType"].map(crime_map).values
            self.rf_model = RandomForestClassifier(
                n_estimators=100, random_state=42, max_depth=5
            )
            self.rf_model.fit(scaled, y)
            self.rf_model.crime_map_ = {v: k for k, v in crime_map.items()}

        # Save models
        joblib.dump(self.kmeans_model, os.path.join(MODEL_DIR, "kmeans.joblib"))
        joblib.dump(self.scaler, os.path.join(MODEL_DIR, "scaler.joblib"))
        if self.rf_model:
            joblib.dump(self.rf_model, os.path.join(MODEL_DIR, "rf.joblib"))

        self.last_trained = datetime.utcnow().isoformat()
        self.training_stats = {
            "casesUsed": len(df),
            "kmeansNClusters": n_clusters,
            "dbscanClusters": len(
                set(df["dbscan_cluster"]) - {-1}
            ),
            "dbscanNoise": int((df["dbscan_cluster"] == -1).sum()),
            "crimeTypes": list(crime_types),
            "trainedAt": self.last_trained,
        }

        # Write predictions back to MongoDB hotspots collection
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
            grid_points = np.array([[la, ln] for la in grid_lat for ln in grid_lng])
            grid_scaled = self.scaler.transform(grid_points)

            preds = self.rf_model.predict(grid_scaled)
            probas = self.rf_model.predict_proba(grid_scaled)

            risk_grid = []
            for idx, (lat, lng) in enumerate(grid_points):
                risk_grid.append(
                    {
                        "lat": round(float(lat), 6),
                        "lng": round(float(lng), 6),
                        "predictedCrime": self.rf_model.crime_map_.get(preds[idx], "unknown"),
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
