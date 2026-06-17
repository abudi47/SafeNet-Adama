#!/usr/bin/env bash
# Create a source archive for Silver submission or offline Docker review.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${ROOT}/SafeNet-Adama-submission.zip"
NAME="SafeNet-Adama"

cd "$ROOT"

if [[ -f "$OUT" ]]; then
  rm -f "$OUT"
fi

# Keep .git — Silver requires git metadata in the uploaded archive.
zip -r "$OUT" . \
  -x "*/node_modules/*" \
  -x "*/dist/*" \
  -x "*/build/*" \
  -x "*/venv/*" \
  -x "*/__pycache__/*" \
  -x "*.pyc" \
  -x "*/.env" \
  -x "*/.env.local" \
  -x "*/.env.*.local" \
  -x "backend/uploads/evidence/*" \
  -x "!backend/uploads/evidence/.gitkeep" \
  -x "ml-service/models/*.joblib" \
  -x "ml-service/results.json" \
  -x "mobile/android/*" \
  -x "mobile/node_modules/*" \
  -x "*.zip" \
  -x "*/coverage/*" \
  -x "*/test-results/*" \
  -x "*/playwright-report/*" \
  -x "*/.pnpm-store/*"

echo "Created: $OUT"
du -h "$OUT"
