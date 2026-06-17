#!/usr/bin/env bash
# Make the GitHub remote repository private (required for Silver submission).
# Requires GitHub CLI: https://cli.github.com/

set -euo pipefail

REPO="${1:-abudi47/SafeNet-Adama}"

if ! command -v gh >/dev/null 2>&1; then
  echo "Install GitHub CLI (gh), then run: gh auth login"
  echo "Manual steps: GitHub → Settings → General → Danger zone → Change visibility → Private"
  exit 1
fi

gh auth status
gh repo edit "$REPO" --visibility private --accept-visibility-change-consequences
gh repo view "$REPO" --json visibility,isPrivate

echo "Done. Verify no public forks or mirrors exist outside GitHub."
