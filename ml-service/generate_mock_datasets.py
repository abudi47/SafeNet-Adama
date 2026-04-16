"""
Generate reproducible mock crime datasets for ML training/testing.

Usage:
  python generate_mock_datasets.py
"""

from pathlib import Path
import numpy as np
import pandas as pd


CLASSES = ["theft", "assault", "robbery", "burglary", "vehicle_theft", "drug_related"]
CENTERS = {
    "theft": (8.548, 39.269),
    "assault": (8.558, 39.305),
    "robbery": (8.534, 39.286),
    "burglary": (8.575, 39.334),
    "vehicle_theft": (8.516, 39.321),
    "drug_related": (8.565, 39.258),
}
PRIORITIES = {
    "theft": ["low", "medium", "medium", "high"],
    "assault": ["medium", "high", "high", "critical"],
    "robbery": ["medium", "high", "critical", "high"],
    "burglary": ["low", "medium", "high", "medium"],
    "vehicle_theft": ["medium", "high", "critical", "high"],
    "drug_related": ["medium", "high", "high", "critical"],
}
STATUSES = {
    "theft": ["pending", "investigating", "closed", "assigned"],
    "assault": ["investigating", "assigned", "under_review", "closed"],
    "robbery": ["investigating", "pending", "assigned", "under_review"],
    "burglary": ["pending", "registered", "investigating", "closed"],
    "vehicle_theft": ["investigating", "pending", "assigned", "closed"],
    "drug_related": ["under_review", "investigating", "assigned", "closed"],
}
ADDRESSES = {
    "theft": ["Kebele 03 Market", "Bus Terminal", "Commercial Street", "Merkato Area"],
    "assault": ["Nightlife District", "University Gate", "Main Road", "Kebele 05 Residential"],
    "robbery": ["Taxi Stand", "Kebele 01 Junction", "Pharmacy Street", "Industrial Edge"],
    "burglary": ["Warehouse Zone", "Kebele 07 Residential", "Shop Block", "Construction Area"],
    "vehicle_theft": ["Parking Lot A", "Highway Junction", "Bus Depot", "Garage District"],
    "drug_related": ["School Zone", "Industrial Zone", "Checkpoint", "West Side"],
}
DESCRIPTIONS = {
    "theft": [
        "Phone snatching incident reported near market entrance.",
        "Pickpocket case reported during peak traffic hours.",
        "Bag theft from parked vehicle under investigation.",
    ],
    "assault": [
        "Physical assault reported after late-evening dispute.",
        "Street altercation caused minor injuries and panic.",
        "Violent confrontation recorded near residential block.",
    ],
    "robbery": [
        "Armed robbery targeted a small business after dark.",
        "Victim was robbed near transit point at night.",
        "Two suspects stole cash and fled from scene.",
    ],
    "burglary": [
        "Overnight break-in at closed shop under review.",
        "Residential burglary reported while occupants absent.",
        "Forced entry discovered with property losses.",
    ],
    "vehicle_theft": [
        "Vehicle stolen from open parking area.",
        "Suspected carjacking reported at intersection.",
        "Motorbike theft captured by nearby CCTV.",
    ],
    "drug_related": [
        "Narcotics possession reported during routine patrol.",
        "Suspicious substance trafficking tip received.",
        "Drug distribution activity flagged by local unit.",
    ],
}


def _sample_days(rng: np.random.Generator, crime_type: str, size: int) -> np.ndarray:
    if crime_type in ("robbery", "assault"):
        return rng.integers(40, 220, size=size)
    if crime_type in ("theft", "vehicle_theft"):
        return rng.integers(0, 190, size=size)
    return rng.integers(0, 220, size=size)


def build_sample_dataset(output_path: Path, seed: int = 123, per_class: int = 40) -> None:
    rng = np.random.default_rng(seed)
    base_date = pd.Timestamp("2025-09-01")
    rows = []

    for crime_type in CLASSES:
        lat0, lng0 = CENTERS[crime_type]
        for i in range(per_class):
            day_offset = int(_sample_days(rng, crime_type, 1)[0])
            created_at = (base_date + pd.Timedelta(days=day_offset)).strftime("%Y-%m-%d")
            rows.append(
                {
                    "crimeType": crime_type,
                    "latitude": round(float(np.clip(rng.normal(lat0, 0.007), 8.50, 8.60)), 6),
                    "longitude": round(float(np.clip(rng.normal(lng0, 0.011), 39.25, 39.35)), 6),
                    "priority": rng.choice(PRIORITIES[crime_type]),
                    "status": rng.choice(STATUSES[crime_type]),
                    "createdAt": created_at,
                    "description": rng.choice(DESCRIPTIONS[crime_type]),
                    "address": rng.choice(ADDRESSES[crime_type]),
                    "reporterName": f"Reporter_{crime_type}_{i + 1}",
                    "reporterPhone": f"+2519{rng.integers(10000000, 99999999)}",
                }
            )

    df = pd.DataFrame(rows).sample(frac=1, random_state=seed).reset_index(drop=True)
    df.to_csv(output_path, index=False)


def build_adama_dataset(output_path: Path, seed: int = 42, total_rows: int = 1900) -> None:
    rng = np.random.default_rng(seed)
    base_date = pd.Timestamp("2025-09-01")

    labels = np.array(CLASSES * (total_rows // len(CLASSES)) + CLASSES[: total_rows % len(CLASSES)])
    rng.shuffle(labels)

    rows = []
    for idx, crime_type in enumerate(labels, start=1):
        lat0, lng0 = CENTERS[crime_type]
        day_offset = int(_sample_days(rng, crime_type, 1)[0])
        created_at = (base_date + pd.Timedelta(days=day_offset)).strftime("%Y-%m-%d")
        rows.append(
            {
                "crimeType": crime_type,
                "latitude": round(float(np.clip(rng.normal(lat0, 0.008), 8.50, 8.60)), 6),
                "longitude": round(float(np.clip(rng.normal(lng0, 0.012), 39.25, 39.35)), 6),
                "priority": rng.choice(PRIORITIES[crime_type]),
                "status": rng.choice(STATUSES[crime_type]),
                "createdAt": created_at,
                "address": rng.choice(ADDRESSES[crime_type]),
            }
        )

    pd.DataFrame(rows).to_csv(output_path, index=False)


def main() -> None:
    data_dir = Path(__file__).resolve().parent / "data"
    data_dir.mkdir(parents=True, exist_ok=True)

    sample_path = data_dir / "sample_crimes.csv"
    adama_path = data_dir / "adama_crime_reports_1900.csv"

    build_sample_dataset(sample_path)
    build_adama_dataset(adama_path)

    print(f"Generated {sample_path}")
    print(f"Generated {adama_path}")


if __name__ == "__main__":
    main()
