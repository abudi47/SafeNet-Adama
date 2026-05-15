# Assignment Suggestions - How It Works

This document explains how the **Assignment Suggestions** feature recommends officers for a case (for example, `FIR-2026-0061`).

## API Endpoint

- **Route:** `GET /api/cases/:id/assignment-suggestions`
- The frontend (Commander Dashboard) calls this endpoint when a case is selected.

## Access Rules

Before generating suggestions, backend checks:

- User must be `commander` or `admin`.
- If user is `commander`, they can only request suggestions for cases in their own station.

## Who Is Considered

Only officers/investigators who match all of these are considered:

- Same station as the case
- Role is `investigator` or `officer`
- `status` is `active`

## Scoring Logic

Each candidate officer starts with a base score of **100**.

### 1) Workload (active cases)

Active cases are cases assigned to the officer where status is not `closed` and not `rejected`.

- `0` active cases: `+30`
- `1-2` active cases: `+20`
- `3-4` active cases: `+10`
- `5-7` active cases: `-10`
- `8+` active cases: `-30`

### 2) Crime Type Expertise

- If officer `specializations` includes the case `crimeType`: `+25`

### 3) Performance (closure rate)

Closure rate = `closedCases / totalAssignedCases`

- If closure rate `>= 80%`: `+15`
- If closure rate `>= 60%`: `+10`

### 4) Proximity to Case Location

If case location and officer last known location are available, distance is calculated (Haversine):

- `< 2 km`: `+15`
- `< 5 km`: `+10`
- `< 10 km`: `+5`

### 5) Availability

- If officer is `onLeave`: `-50`

## Recommendation Labels

After scoring:

- Score is clamped between `0` and `150`
- Label is assigned:
  - `>= 120` -> `highly_recommended`
  - `>= 100` -> `recommended`
  - `>= 80` -> `acceptable`
  - `< 80` -> `not_recommended`

## Returned Result

- Suggestions are sorted by score (highest first)
- Only top **5** officers are returned
- Each suggestion includes:
  - officer basic info
  - score
  - active case count
  - recommendation label
  - top 3 reasons (for UI display)

## What "Recommended officers for FIR-2026-0061" Means

That text is a UI label showing the selected case number.  
The actual ranking is produced by the weighted scoring logic above.
