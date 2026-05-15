"""
SafeNet ML — Standalone CSV Trainer
====================================

Trains the full K-Means + Random Forest pipeline directly from a CSV file.
No MongoDB connection is created or used at any point.
Models are saved to the standard models/ directory so the Flask service
can pick them up immediately on the next restart.

Usage
-----
    # Use the default 1 900-row Adama dataset:
    python train_from_csv.py

    # Use a different CSV:
    python train_from_csv.py --csv data/sample_crimes.csv

    # Train but do NOT save models (dry-run / evaluation only):
    python train_from_csv.py --no-save

    # Pretty-print the evaluation to a JSON file:
    python train_from_csv.py --out results.json

Column requirements
-------------------
Required : crimeType, latitude, longitude
Optional : priority, status, createdAt  (defaults applied when missing)
"""

import argparse
import json
import math
import os
import sys
from datetime import datetime

import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler

# ── Make sure pipeline.py is importable from the same directory ─────────
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import joblib
from pipeline import (
    HotspotPipeline,
    MODEL_DIR,
    SCORE_WEIGHTS,
    RISK_THRESHOLDS,
    RECENCY_TAU_DAYS,
)

DEFAULT_CSV = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "data",
    "adama_crime_reports_1900.csv",
)


# ── CSV-aware subclass ───────────────────────────────────────────────────

class CSVPipeline(HotspotPipeline):
    """
    HotspotPipeline that reads cases from a local CSV instead of MongoDB.

    Two overrides keep the rest of the seven-step train() loop intact:
      _get_case_data()   — returns a DataFrame built from CSV rows
      _save_hotspots()   — prints the zone summary table instead of
                           writing documents to the hotspots collection
    """

    def __init__(self, csv_path: str, save_models: bool = True):
        self._csv_path = csv_path
        self._save_models_flag = save_models

        # Initialise all attributes that HotspotPipeline.train() expects,
        # without calling MongoClient (no network access needed).
        self.scaler = StandardScaler()
        self.kmeans_model = None
        self.rf_model = None
        self.supervised_feature_profile = {}
        self.last_trained = None
        self.training_stats = {}
        self.db = None   # never used — _save_hotspots is overridden

        # Load any previously saved models from disk.
        self._load_models()

    # ── Override 1: data source ──────────────────────────────────────────
    def _get_case_data(self, crime_type=None):
        """Return a DataFrame from CSV instead of querying MongoDB."""
        df = pd.read_csv(self._csv_path)

        # Normalise column names (CSV uses latitude/longitude).
        df = df.rename(columns={"latitude": "lat", "longitude": "lng"})

        required = {"lat", "lng", "crimeType"}
        missing = required - set(df.columns)
        if missing:
            raise ValueError(
                f"CSV is missing required column(s): {', '.join(sorted(missing))}. "
                f"Found: {', '.join(df.columns.tolist())}"
            )

        # Drop rows that lack usable coordinates.
        before = len(df)
        df = df.dropna(subset=["lat", "lng"]).copy()
        dropped = before - len(df)
        if dropped:
            print(f"  [CSV] Dropped {dropped} row(s) with missing coordinates.")

        # Apply optional crime-type filter.
        if crime_type:
            df = df[df["crimeType"] == crime_type].copy()

        # Provide defaults for optional columns.
        for col, default in [("priority", "medium"), ("status", "pending"), ("createdAt", None)]:
            if col not in df.columns:
                df[col] = default

        return df[["lat", "lng", "crimeType", "priority", "status", "createdAt"]].reset_index(drop=True)

    # ── Override 2: zone persistence ─────────────────────────────────────
    def _save_hotspots(self, df):
        """Print the patrol-zone summary to stdout; never writes to MongoDB."""
        if self.kmeans_model is None:
            return

        now = datetime.utcnow()
        coords = df[["lat", "lng"]].values
        scaled = self.scaler.transform(coords)
        df = df.copy()
        df["kmeans_cluster"] = self.kmeans_model.predict(scaled)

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
                age_days = None
                try:
                    created = row.get("createdAt")
                    if created is not None:
                        if isinstance(created, float) and math.isnan(created):
                            created = None
                        else:
                            ts = pd.to_datetime(created, errors="coerce")
                            if not pd.isna(ts):
                                age_days = (
                                    now - ts.to_pydatetime().replace(tzinfo=None)
                                ).total_seconds() / 86400.0
                except Exception:
                    pass
                recencies.append(self._recency_for(age_days))

            cluster_rows.append({
                "cluster_id": cluster_id,
                "df": cluster_df,
                "count": count,
                "severity": float(np.mean(severities)) if severities else 0.0,
                "recency": float(np.mean(recencies)) if recencies else 0.0,
            })

        if not cluster_rows:
            return

        max_count = max(r["count"] for r in cluster_rows) or 1

        _BAR = "=" * 72
        _bar = "-" * 72
        print(f"\n{_BAR}")
        print("  PATROL ZONES — K-Means Hotspot Summary  (CSV training mode)")
        print(_BAR)
        print(f"  {'Zone':<22} {'Cases':>6}  {'Risk':<10}  {'Score':>6}  {'Dominant crime'}")
        print(_bar)

        for row in sorted(cluster_rows, key=lambda r: -r["count"]):
            cluster_df = row["df"]
            count = row["count"]
            density = count / max_count
            composite = float(min(max(
                SCORE_WEIGHTS["density"] * density
                + SCORE_WEIGHTS["severity"] * row["severity"]
                + SCORE_WEIGHTS["recency"] * row["recency"],
                0.0,
            ), 1.0))
            risk = self._risk_from_score(composite)
            if count < 3 and risk in ("critical", "high"):
                risk = "medium"

            top_crime = cluster_df["crimeType"].mode()
            crime_type = top_crime.iloc[0] if not top_crime.empty else "mixed"
            center_lat = float(cluster_df["lat"].mean())
            center_lng = float(cluster_df["lng"].mean())
            zone_name = f"Zone {row['cluster_id'] + 1} ({center_lat:.4f},{center_lng:.4f})"

            print(
                f"  {zone_name:<22} {count:>6}  {risk.upper():<10}  {composite:>6.3f}  {crime_type}"
            )
            print(
                f"    score breakdown → density={density:.3f} × 0.50 | "
                f"severity={row['severity']:.3f} × 0.30 | "
                f"recency={row['recency']:.3f} × 0.20"
            )

        print(_BAR)

    # ── Override 3: model save guard ─────────────────────────────────────
    def train(self):
        stats = super().train()
        if not self._save_models_flag:
            print("\n  [CSV] --no-save flag set: model files were NOT written to disk.")
            # Remove files that the parent already saved.
            for fname in ["kmeans.joblib", "scaler.joblib", "classifier.joblib",
                          "rf.joblib", "feature_profile.joblib"]:
                path = os.path.join(MODEL_DIR, fname)
                if os.path.exists(path):
                    os.remove(path)
        return stats


# ── Pretty-print helpers ─────────────────────────────────────────────────

def _fmt_section(title: str) -> str:
    bar = "=" * 72
    return f"\n{bar}\n  {title}\n{bar}"


def _print_evaluation(stats: dict) -> None:
    ev = stats.get("evaluation", {})

    print(_fmt_section("DATASET"))
    print(f"  Total cases used : {stats['casesUsed']}")
    print(f"  Train / Test     : {stats['trainSize']} / {stats['testSize']}  ({stats['splitRatio']})")
    print(f"  Crime types      : {', '.join(stats.get('crimeTypes', []))}")

    print(_fmt_section("K-MEANS CLUSTERING"))
    km = ev.get("kmeans", {})
    print(f"  K candidates     : {km.get('kCandidates')}")
    sil = km.get("silhouettes", {})
    for k, v in sil.items():
        marker = " ← selected" if int(k) == km.get("selectedK") else ""
        v_str = f"{v:.4f}" if v is not None else "skipped (degenerate)"
        print(f"    K={k} → silhouette {v_str}{marker}")
    print(f"  Train silhouette : {km.get('trainSilhouette')}")
    print(f"  Test silhouette  : {km.get('testSilhouette')}")
    print(f"  Inertia          : {km.get('inertia')}")

    rf = ev.get("randomForest")
    if rf:
        print(_fmt_section("RANDOM FOREST CLASSIFIER"))
        print(f"  Baseline accuracy (most-frequent dummy) : {rf.get('baselineAccuracy', 'N/A')}")
        print(f"  CV best weighted-F1                     : {rf.get('cvBestScoreWeightedF1', 'N/A')}")
        print(f"  Train accuracy                          : {rf.get('trainAccuracy')}")
        print(f"  Test accuracy                           : {rf.get('testAccuracy')}")
        print(f"  Test precision (weighted)               : {rf.get('testPrecisionWeighted')}")
        print(f"  Test recall    (weighted)               : {rf.get('testRecallWeighted')}")
        print(f"  Test F1        (weighted)               : {rf.get('testF1Weighted')}")
        print(f"  Test F1        (macro)                  : {rf.get('testF1Macro')}")

        bp = rf.get("bestParams", {})
        if bp:
            print(f"\n  Best hyperparameters:")
            for k, v in bp.items():
                print(f"    {k} = {v}")

        fi = rf.get("featureImportances", {})
        if fi:
            print(f"\n  Top feature importances:")
            for feat, imp in list(fi.items())[:10]:
                bar = "█" * int(imp * 40)
                print(f"    {feat:<35} {imp:.4f}  {bar}")

        cs = rf.get("confusionSummary", {})
        if cs.get("topErrors"):
            print(f"\n  Top mis-classifications:")
            for err in cs["topErrors"][:5]:
                print(f"    {err['actual']:>20} → {err['predicted']:<20}  ({err['count']} times)")
    else:
        print("\n  [RF] Only one crime type in dataset — classifier not trained.")


# ── CLI entry-point ──────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(
        description="Train SafeNet ML pipeline from a CSV file (no MongoDB)."
    )
    parser.add_argument(
        "--csv",
        default=DEFAULT_CSV,
        help=f"Path to the input CSV file (default: {DEFAULT_CSV})",
    )
    parser.add_argument(
        "--no-save",
        action="store_true",
        default=False,
        help="Do not write model files to disk (dry-run / evaluation only).",
    )
    parser.add_argument(
        "--out",
        default=None,
        metavar="FILE",
        help="Optional path to write the full evaluation JSON (e.g. results.json).",
    )
    args = parser.parse_args()

    if not os.path.exists(args.csv):
        print(f"ERROR: CSV file not found: {args.csv}")
        sys.exit(1)

    save = not args.no_save
    print(f"\nSafeNet CSV Trainer")
    print(f"  CSV file  : {args.csv}")
    print(f"  Save models: {'YES → ' + MODEL_DIR if save else 'NO (--no-save)'}")
    print(f"  Started   : {datetime.utcnow().isoformat()} UTC\n")

    pipeline = CSVPipeline(csv_path=args.csv, save_models=save)

    try:
        stats = pipeline.train()
    except ValueError as exc:
        print(f"\nERROR: {exc}")
        sys.exit(1)

    _print_evaluation(stats)

    if save:
        print(_fmt_section("SAVED ARTIFACTS"))
        for fname in os.listdir(MODEL_DIR):
            fpath = os.path.join(MODEL_DIR, fname)
            size_kb = os.path.getsize(fpath) / 1024
            print(f"  {fname:<35} {size_kb:>8.1f} KB")

    if args.out:
        with open(args.out, "w") as fh:
            json.dump(stats, fh, indent=2, default=str)
        print(f"\n  Full evaluation written to: {args.out}")

    print(f"\n  Completed: {datetime.utcnow().isoformat()} UTC")
    print("=" * 72 + "\n")


if __name__ == "__main__":
    main()
