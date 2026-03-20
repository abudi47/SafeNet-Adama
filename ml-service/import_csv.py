"""
Import crime case data from a CSV/Excel spreadsheet into MongoDB.

The pipeline expects cases in the `cases` collection with nested
location.coordinates.coordinates = [lng, lat] (GeoJSON Point).

Usage:
    python import_csv.py data/crimes.csv
    python import_csv.py data/crimes.xlsx
    python import_csv.py data/crimes.csv --clear   # wipe existing cases first
"""

import os
import sys
from datetime import datetime

import pandas as pd
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI")
if not MONGODB_URI:
    print("ERROR: Set MONGODB_URI in your .env file")
    sys.exit(1)

VALID_CRIME_TYPES = [
    "assault", "burglary", "theft", "robbery", "vehicle_theft",
    "drug_related", "weapons", "cybercrime", "fraud", "homicide",
    "domestic_violence", "vandalism", "other",
]
VALID_PRIORITIES = ["low", "medium", "high", "critical"]
VALID_STATUSES = [
    "pending", "registered", "assigned", "investigating",
    "under_review", "pending_closure", "closed", "rejected",
]


def generate_case_number(db, index):
    """Generate a unique FIR-YYYY-NNNN case number."""
    year = datetime.utcnow().year
    prefix = f"FIR-{year}-"
    last = db.cases.find_one(
        {"caseNumber": {"$regex": f"^{prefix}"}},
        sort=[("caseNumber", -1)],
        projection={"caseNumber": 1},
    )
    start_seq = 1
    if last:
        start_seq = int(last["caseNumber"].split("-")[-1]) + 1
    seq = start_seq + index
    return f"{prefix}{str(seq).zfill(4)}"


def load_file(path):
    ext = os.path.splitext(path)[1].lower()
    if ext == ".csv":
        return pd.read_csv(path)
    elif ext in (".xlsx", ".xls"):
        return pd.read_excel(path)
    else:
        print(f"ERROR: Unsupported file type '{ext}'. Use .csv or .xlsx")
        sys.exit(1)


def validate_and_build(row, idx, db):
    """Validate a single row and return a MongoDB document."""
    errors = []

    crime_type = str(row.get("crimeType", "")).strip().lower()
    if crime_type not in VALID_CRIME_TYPES:
        errors.append(f"Invalid crimeType '{crime_type}' — use one of: {', '.join(VALID_CRIME_TYPES)}")

    lat = row.get("latitude")
    lng = row.get("longitude")
    try:
        lat = float(lat)
        lng = float(lng)
    except (TypeError, ValueError):
        errors.append(f"Invalid coordinates: latitude={lat}, longitude={lng}")
        lat, lng = None, None

    priority = str(row.get("priority", "medium")).strip().lower()
    if priority not in VALID_PRIORITIES:
        priority = "medium"

    status = str(row.get("status", "pending")).strip().lower()
    if status not in VALID_STATUSES:
        status = "pending"

    created_at = row.get("createdAt")
    try:
        if pd.notna(created_at):
            created_at = pd.to_datetime(created_at)
        else:
            created_at = datetime.utcnow()
    except Exception:
        created_at = datetime.utcnow()

    if errors:
        return None, errors

    doc = {
        "caseNumber": generate_case_number(db, idx),
        "crimeType": crime_type,
        "status": status,
        "priority": priority,
        "createdAt": created_at,
        "updatedAt": created_at,
    }

    description = row.get("description")
    if pd.notna(description) and str(description).strip():
        doc["description"] = str(description).strip()

    if lat is not None and lng is not None:
        location = {
            "coordinates": {
                "type": "Point",
                "coordinates": [lng, lat],
            }
        }
        address = row.get("address")
        if pd.notna(address) and str(address).strip():
            location["address"] = str(address).strip()
        doc["location"] = location

    reporter_name = row.get("reporterName")
    reporter_phone = row.get("reporterPhone")
    if pd.notna(reporter_name) or pd.notna(reporter_phone):
        doc["reporterInfo"] = {}
        if pd.notna(reporter_name):
            doc["reporterInfo"]["name"] = str(reporter_name).strip()
        if pd.notna(reporter_phone):
            doc["reporterInfo"]["phone"] = str(reporter_phone).strip()

    return doc, []


def main():
    if len(sys.argv) < 2:
        print("Usage: python import_csv.py <file.csv|file.xlsx> [--clear]")
        sys.exit(1)

    file_path = sys.argv[1]
    clear_first = "--clear" in sys.argv

    if not os.path.exists(file_path):
        print(f"ERROR: File not found: {file_path}")
        sys.exit(1)

    df = load_file(file_path)
    print(f"Loaded {len(df)} rows from {file_path}")

    required = ["crimeType", "latitude", "longitude"]
    missing = [c for c in required if c not in df.columns]
    if missing:
        print(f"ERROR: Missing required columns: {', '.join(missing)}")
        print(f"Found columns: {', '.join(df.columns)}")
        sys.exit(1)

    client = MongoClient(MONGODB_URI)
    db = client.get_default_database()

    if clear_first:
        count = db.cases.count_documents({})
        db.cases.delete_many({})
        print(f"Cleared {count} existing cases")

    docs = []
    skipped = 0
    for idx, (_, row) in enumerate(df.iterrows()):
        doc, errors = validate_and_build(row, idx, db)
        if errors:
            print(f"  Row {idx + 2} skipped: {'; '.join(errors)}")
            skipped += 1
        else:
            docs.append(doc)

    if docs:
        result = db.cases.insert_many(docs)
        print(f"\nImported {len(result.inserted_ids)} cases into MongoDB")
    else:
        print("\nNo valid rows to import")

    if skipped:
        print(f"Skipped {skipped} rows with errors")

    total = db.cases.count_documents({})
    geo = db.cases.count_documents({"location.coordinates.coordinates": {"$exists": True}})
    print(f"\nDatabase now has {total} total cases ({geo} with coordinates)")
    print("Run 'POST /api/ml/retrain' or restart the ML service to train on the new data.")

    client.close()


if __name__ == "__main__":
    main()
