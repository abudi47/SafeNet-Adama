"""
SafeNet ML Service — Crime Hotspot Prediction
Flask microservice that provides crime pattern analysis and hotspot prediction
using K-Means clustering, DBSCAN, and Random Forest.

Auto-retrains every RETRAIN_INTERVAL_DAYS (default 3) via APScheduler.
Manual retrain is still available via POST /api/ml/retrain.
"""

import os
import atexit
from datetime import datetime
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv
from apscheduler.schedulers.background import BackgroundScheduler
from pipeline import HotspotPipeline

load_dotenv()

app = Flask(__name__)
CORS(app)

MONGODB_URI = os.getenv("MONGODB_URI")
if not MONGODB_URI:
    raise RuntimeError("MONGODB_URI environment variable is required. Set it in .env or export it.")

RETRAIN_INTERVAL_DAYS = int(os.getenv("RETRAIN_INTERVAL_DAYS", "3"))

pipeline = HotspotPipeline(MONGODB_URI)

# ── Auto-retrain scheduler ──────────────────────────────────────────────
def scheduled_retrain():
    """Background job: retrain the model with latest case data."""
    try:
        stats = pipeline.train()
        print(f"[Scheduler] Auto-retrain completed at {datetime.utcnow().isoformat()} — {stats.get('casesUsed', 0)} cases")
    except Exception as e:
        print(f"[Scheduler] Auto-retrain failed: {e}")

scheduler = BackgroundScheduler(daemon=True)
scheduler.add_job(
    scheduled_retrain,
    trigger="interval",
    days=RETRAIN_INTERVAL_DAYS,
    id="auto_retrain",
    name=f"Retrain model every {RETRAIN_INTERVAL_DAYS} days",
    replace_existing=True,
)
scheduler.start()
atexit.register(lambda: scheduler.shutdown(wait=False))

print(f"[Scheduler] Auto-retrain enabled — every {RETRAIN_INTERVAL_DAYS} day(s)")


@app.route("/api/ml/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "safenet-ml", "version": "1.0.0"})


@app.route("/api/ml/model-info", methods=["GET"])
def model_info():
    info = pipeline.get_model_info()
    job = scheduler.get_job("auto_retrain")
    info["autoRetrain"] = {
        "enabled": job is not None,
        "intervalDays": RETRAIN_INTERVAL_DAYS,
        "nextRun": job.next_run_time.isoformat() if job and job.next_run_time else None,
    }
    return jsonify({"success": True, "data": info})


@app.route("/api/ml/predict", methods=["POST"])
def predict():
    """
    Generate hotspot predictions from case data.

    Optional body params:
      - crimeType : filter cases by type
      - algorithm : "kmeans", "rf", or "all" (default)
      - nClusters : accepted for backward compatibility, but ignored.
                    K is fixed at training time (chosen by silhouette).
                    Use POST /api/ml/retrain to rebuild the model.
    """
    params = request.get_json(silent=True) or {}
    crime_type = params.get("crimeType")
    algorithm = params.get("algorithm", "all")
    n_clusters = params.get("nClusters", 5)

    try:
        results = pipeline.predict(
            crime_type=crime_type,
            algorithm=algorithm,
            n_clusters=n_clusters,
        )
        return jsonify({"success": True, "data": results})
    except ValueError as e:
        return jsonify({"success": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@app.route("/api/ml/retrain", methods=["POST"])
def retrain():
    """Force retrain the model with latest case data (manual override)."""
    try:
        stats = pipeline.train()
        stats["trigger"] = "manual"
        return jsonify({"success": True, "data": stats})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@app.route("/api/ml/schedule", methods=["GET"])
def schedule_info():
    """Get auto-retrain schedule info."""
    job = scheduler.get_job("auto_retrain")
    next_run = job.next_run_time.isoformat() if job and job.next_run_time else None
    return jsonify({
        "success": True,
        "data": {
            "enabled": job is not None,
            "intervalDays": RETRAIN_INTERVAL_DAYS,
            "nextRun": next_run,
            "lastTrained": pipeline.last_trained,
        },
    })


@app.route("/api/ml/evaluation", methods=["GET"])
def evaluation():
    """Get the latest train/test evaluation metrics."""
    stats = pipeline.training_stats
    if not stats or "evaluation" not in stats:
        return jsonify({"success": False, "message": "No evaluation available. Retrain first."}), 404
    return jsonify({"success": True, "data": stats["evaluation"]})


@app.route("/api/ml/crime-trends", methods=["GET"])
def crime_trends():
    """Get crime trend analysis over time."""
    months = request.args.get("months", 6, type=int)
    try:
        trends = pipeline.get_crime_trends(months=months)
        return jsonify({"success": True, "data": trends})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


if __name__ == "__main__":
    port = int(os.getenv("ML_PORT", 5001))
    print(f"SafeNet ML Service starting on port {port}")
    debug_mode = os.getenv("FLASK_DEBUG", "false").lower() in ("1", "true", "yes")
    app.run(host="0.0.0.0", port=port, debug=debug_mode)
