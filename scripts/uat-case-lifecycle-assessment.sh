#!/usr/bin/env bash
# End-to-end API probe: public report → triage → assign → investigate → review → closure,
# plus alerts/patrols/registries/dashboards/audit touches and RBAC sanity checks.
# Usage: ./scripts/uat-case-lifecycle-assessment.sh
# Env: API_BASE=http://localhost:5000/api (optional)

set -euo pipefail
set -o pipefail

API_BASE="${API_BASE:-http://localhost:5000/api}"

BADGE_CSO="${BADGE_CSO:-CSO-01-01}"
BADGE_COMMANDER="${BADGE_COMMANDER:-CMD-01}"
BADGE_INV="${BADGE_INV:-INV-01-01}"
BADGE_OFF="${BADGE_OFF:-OFF-01-01}"
BADGE_CSO_CROSS="${BADGE_CSO_CROSS:-CSO-02-01}"

PASS_CSO="${PASS_CSO:-CSO@2026}"
PASS_CMD="${PASS_CMD:-Commander@2026}"
PASS_INV="${PASS_INV:-Investigator@2026}"
PASS_OFF="${PASS_OFF:-Officer@2026}"

fail() { echo "❌ $*" >&2; exit 1; }
ok() { echo "✅ $*"; }
info() { echo "… $*"; }

for c in curl jq; do
  command -v "$c" >/dev/null || fail "Missing dependency: $c"
done

HB="${API_BASE%/}/health"
curl -sf --connect-timeout 5 --max-time 15 "$HB" >/dev/null || fail "Backend not reachable at $HB — start backend (npm run dev in backend/)"

_MARKER="UAT_MAIN_$(date +%s)"

info "Health OK ($HB)"

# --- Public: stations & report ---
STATIONS_JSON=$(curl -sS --connect-timeout 5 --max-time 60 "$API_BASE/public/stations")
STATION_ID=$(echo "$STATIONS_JSON" | jq -r '.data[0]._id // empty')
[[ -n "$STATION_ID" && "$STATION_ID" != "null" ]] || fail "No station from GET /public/stations"

REP_PAYLOAD=$(jq -nc \
  --arg sid "$STATION_ID" \
  --arg mk "$_MARKER" \
  '{
    crimeType: "robbery",
    description: ("Night market street robbery witness report — phones taken. Scenario marker \($mk). Follow-up CCTV requested."),
    stationId: $sid,
    reporterInfo: { name: "UAT Witness", phone: "+251911000001", email: "uat_witness@example.com" },
    location: { address: "Near main market staging area — UAT" }
  }')

REP_JSON=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/public/report" -H "Content-Type: application/json" -d "$REP_PAYLOAD")
echo "$REP_JSON" | jq -e '.success == true' >/dev/null || fail "Public report failed: $(echo "$REP_JSON" | jq -c .)"
CASE_NUMBER=$(echo "$REP_JSON" | jq -r '.data.caseNumber')
[[ -n "$CASE_NUMBER" && "$CASE_NUMBER" != "null" ]] || fail "Missing caseNumber in report response"

TRACK_JSON=$(curl -sS --connect-timeout 5 --max-time 60 "$API_BASE/public/track/${CASE_NUMBER}")
echo "$TRACK_JSON" | jq -e '.success == true' >/dev/null || fail "Track failed"
ok "Public report + track ($CASE_NUMBER)"

# --- Auth tokens ---
TOKEN_CSO=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" \
  -d "{\"badgeNumber\":\"$BADGE_CSO\",\"password\":\"$PASS_CSO\"}" | jq -r '.data.token')
[[ "$TOKEN_CSO" != "null" && -n "$TOKEN_CSO" ]] || fail "CSO login failed"

TOKEN_CMD=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" \
  -d "{\"badgeNumber\":\"$BADGE_COMMANDER\",\"password\":\"$PASS_CMD\"}" | jq -r '.data.token')
TOKEN_INV=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" \
  -d "{\"badgeNumber\":\"$BADGE_INV\",\"password\":\"$PASS_INV\"}" | jq -r '.data.token')
TOKEN_OFF=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" \
  -d "{\"badgeNumber\":\"$BADGE_OFF\",\"password\":\"$PASS_OFF\"}" | jq -r '.data.token')
TOKEN_CSO_EAST=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" \
  -d "{\"badgeNumber\":\"$BADGE_CSO_CROSS\",\"password\":\"$PASS_CSO\"}" | jq -r '.data.token')

[[ "$TOKEN_CMD" != "null" && -n "$TOKEN_CMD" ]] || fail "Commander login"
[[ "$TOKEN_INV" != "null" && -n "$TOKEN_INV" ]] || fail "Investigator login"
[[ "$TOKEN_OFF" != "null" && -n "$TOKEN_OFF" ]] || fail "Officer login"
[[ "$TOKEN_CSO_EAST" != "null" && -n "$TOKEN_CSO_EAST" ]] || fail "Cross-station CSO login ($BADGE_CSO_CROSS)"

# --- Resolve case Mongo id (list endpoint search matches caseNumber regex) ---
CASES_PEND=$(curl -sS --connect-timeout 5 --max-time 60 -G "$API_BASE/cases" -H "Authorization: Bearer $TOKEN_CSO" \
  --data-urlencode "status=pending" --data-urlencode "search=$CASE_NUMBER" --data-urlencode "limit=50")
CASE_ID=$(echo "$CASES_PEND" | jq -r --arg n "$CASE_NUMBER" '[.data[] | select(.caseNumber == $n)][0]._id // empty')

if [[ -z "$CASE_ID" || "$CASE_ID" == "null" ]]; then
  CASES_PEND=$(curl -sS --connect-timeout 5 --max-time 60 "$API_BASE/cases?status=pending&limit=50" -H "Authorization: Bearer $TOKEN_CSO")
  CASE_ID=$(echo "$CASES_PEND" | jq -r --arg n "$CASE_NUMBER" '[.data[] | select(.caseNumber == $n)][0]._id // empty')
fi
[[ -n "$CASE_ID" && "$CASE_ID" != "null" ]] || fail "Could not find pending case id for $CASE_NUMBER"

# --- CSO register & update ---
STAT1=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$CASE_ID/status" -H "Authorization: Bearer $TOKEN_CSO" -H "Content-Type: application/json" \
  -d '{"status":"registered","reason":"UAT FIR registration"}')
echo "$STAT1" | jq -e '.success == true and .data.status == "registered"' >/dev/null || fail "pending→registered failed: $(echo "$STAT1" | jq -c .)"

UPD=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$CASE_ID" -H "Authorization: Bearer $TOKEN_CSO" -H "Content-Type: application/json" \
  -d "{\"description\":\"${_MARKER} — expanded FIR narrative for commander review.\",\"priority\":\"high\"}")
echo "$UPD" | jq -e '.success == true' >/dev/null || fail "CSO PUT case failed"

ok "CSO registered + enriched case $CASE_ID"

# --- Commander: workload & assign ---
INV_ID=$(curl -sS --connect-timeout 5 --max-time 60 "$API_BASE/users?station=$STATION_ID&role=investigator&limit=50" -H "Authorization: Bearer $TOKEN_CMD" \
  | jq -r --arg b "$BADGE_INV" '[.data[] | select(.badgeNumber == $b)][0]._id')
OFF_ID=$(curl -sS --connect-timeout 5 --max-time 60 "$API_BASE/users?station=$STATION_ID&role=officer&limit=50" -H "Authorization: Bearer $TOKEN_CMD" \
  | jq -r --arg b "$BADGE_OFF" '[.data[] | select(.badgeNumber == $b)][0]._id')
[[ "$INV_ID" != "null" && -n "$INV_ID" ]] || fail "Could not resolve investigator id $BADGE_INV"
[[ "$OFF_ID" != "null" && -n "$OFF_ID" ]] || fail "Could not resolve officer id $BADGE_OFF"

curl -sf --connect-timeout 5 --max-time 60 "$API_BASE/cases/$CASE_ID/assignment-suggestions" -H "Authorization: Bearer $TOKEN_CMD" | jq -e '.success == true' >/dev/null || \
  fail "assignment-suggestions"

curl -sf --connect-timeout 5 --max-time 60 "$API_BASE/cases/station/$STATION_ID/workload" -H "Authorization: Bearer $TOKEN_CMD" | jq -e '.success == true' >/dev/null || \
  fail "station workload"

ASSIGN_BODY=$(jq -nc --argjson ids "[\"$INV_ID\",\"$OFF_ID\"]" '{officerIds: $ids, notes: "UAT assignment — investigator + officer"}')
ASSIGN_JSON=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$CASE_ID/assign" -H "Authorization: Bearer $TOKEN_CMD" -H "Content-Type: application/json" -d "$ASSIGN_BODY")
echo "$ASSIGN_JSON" | jq -e '.success == true and .data.status == "assigned"' >/dev/null || fail "Assign failed: $(echo "$ASSIGN_JSON" | jq -c .)"
ok "Assigned team"

# --- Investigator: investigating / notes / evidence / suspects ---
S1=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$CASE_ID/status" -H "Authorization: Bearer $TOKEN_INV" -H "Content-Type: application/json" -d '{"status":"investigating"}')
echo "$S1" | jq -e '.success == true' >/dev/null || fail "→investigating"

NOTE=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/cases/$CASE_ID/notes" -H "Authorization: Bearer $TOKEN_INV" -H "Content-Type: application/json" \
  -d '{"text":"Witness follow-up scheduled; reviewing stall CCTV.","type":"investigation_update"}')
echo "$NOTE" | jq -e '.success == true' >/dev/null || fail "Note add"

# Evidence without file upload (avoids blocking on external CDN uploads when Cloudinary is configured)
EV=$(curl -sS --connect-timeout 5 --max-time 90 -X POST "$API_BASE/evidence" -H "Authorization: Bearer $TOKEN_INV" \
  -F "caseId=$CASE_ID" \
  -F "type=document" \
  -F "description=UAT exhibit transcript (URL reference)" \
  -F "mediaUrls=https://example.com/uat-placeholder-exhibit.pdf")
echo "$EV" | jq -e '.success == true' >/dev/null || fail "Evidence create: $(echo "$EV" | jq -c .)"

CR_ID=$(curl -sS --connect-timeout 5 --max-time 60 "$API_BASE/criminal-records?limit=5" -H "Authorization: Bearer $TOKEN_INV" | jq -r '.data[0]._id')
[[ "$CR_ID" != "null" && -n "$CR_ID" ]] || fail "No criminal record in DB — run seed"

SUS=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$CASE_ID/suspects" -H "Authorization: Bearer $TOKEN_INV" -H "Content-Type: application/json" \
  -d "{\"suspectIds\":[\"$CR_ID\"]}")
echo "$SUS" | jq -e '.success == true' >/dev/null || fail "Link suspects"

ok "Investigation artefacts recorded"

# --- Parallel module touches (commander unless noted) ---
curl -sf --connect-timeout 5 --max-time 60 "$API_BASE/reports/dashboard" -H "Authorization: Bearer $TOKEN_INV" | jq -e '.success == true' >/dev/null || fail "dashboard KPI"
curl -sf --connect-timeout 5 --max-time 60 "$API_BASE/reports?limit=3" -H "Authorization: Bearer $TOKEN_CMD" | jq -e '.success == true' >/dev/null || fail "reports list"
curl -sf --connect-timeout 5 --max-time 60 "$API_BASE/hotspots" -H "Authorization: Bearer $TOKEN_CMD" | jq -e '.success == true' >/dev/null || fail "hotspots"
curl -sf --connect-timeout 5 --max-time 60 "$API_BASE/audit-logs?limit=5" -H "Authorization: Bearer $TOKEN_CMD" | jq -e '.success == true' >/dev/null || fail "audit-logs"

curl -sf --connect-timeout 5 --max-time 60 "$API_BASE/persons?limit=3" -H "Authorization: Bearer $TOKEN_INV" | jq -e '.success == true' >/dev/null || fail "persons list"
curl -sf --connect-timeout 5 --max-time 60 "$API_BASE/patrols?limit=3" -H "Authorization: Bearer $TOKEN_CMD" | jq -e '.success == true' >/dev/null || fail "patrols list"

{ curl -sf --connect-timeout 5 --max-time 20 "$API_BASE/public/hotspots" | jq -e '.success == true'; } >/dev/null 2>&1 || info "public hotspots optional"
{ curl -sf --connect-timeout 5 --max-time 20 "$API_BASE/fayda/public/verify/FYD-1001-AA01" | jq -e '.success == true'; } >/dev/null 2>&1 || info "Fayda public verify skipped or unavailable"

ALERT_BODY=$(jq -nc --arg cid "$CASE_ID" --argjson r "[\"$OFF_ID\"]" '{
  type: "crime",
  priority: "medium",
  title: "UAT — market robbery awareness shift brief",
  message: "Be alert near market entrances; reference ongoing robbery file.",
  recipientIds: $r,
  caseId: $cid
}')
AL_JSON=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/alerts" -H "Authorization: Bearer $TOKEN_CMD" -H "Content-Type: application/json" -d "$ALERT_BODY")
echo "$AL_JSON" | jq -e '.success == true' >/dev/null || fail "Alert create: $(echo "$AL_JSON" | jq -c .)"
ALERT_ID=$(echo "$AL_JSON" | jq -r '.data._id')
ACK=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/alerts/$ALERT_ID/acknowledge" -H "Authorization: Bearer $TOKEN_OFF" -H "Content-Type: application/json")
echo "$ACK" | jq -e '.success == true' >/dev/null || fail "Ack alert"
curl -sf --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/alerts/$ALERT_ID/resolve" -H "Authorization: Bearer $TOKEN_CMD" -H "Content-Type: application/json" -d '{}' | jq -e '.success == true' >/dev/null || fail "Resolve alert"

ok "Parallel modules + alert lifecycle"

# --- Review & closure ---
R1=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$CASE_ID/status" -H "Authorization: Bearer $TOKEN_INV" -H "Content-Type: application/json" -d '{"status":"under_review"}')
echo "$R1" | jq -e '.success == true' >/dev/null || fail "→under_review"

R2=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$CASE_ID/status" -H "Authorization: Bearer $TOKEN_CMD" -H "Content-Type: application/json" -d '{"status":"pending_closure"}')
echo "$R2" | jq -e '.success == true' >/dev/null || fail "→pending_closure"

R3=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$CASE_ID/status" -H "Authorization: Bearer $TOKEN_CMD" -H "Content-Type: application/json" -d '{"status":"closed","reason":"UAT scenario complete"}')
echo "$R3" | jq -e '.success == true and .data.status == "closed"' >/dev/null || fail "→closed"

TRACK_END=$(curl -sS --connect-timeout 5 --max-time 60 "$API_BASE/public/track/${CASE_NUMBER}")
echo "$TRACK_END" | jq -e '.data.status == "closed"' >/dev/null || fail "Public track should show closed"
ok "Case closed end-to-end"

# --- Edge: reject a fresh pending case ---
_MARKER_R="UAT_REJECT_$(date +%s)"
REJ_PAYLOAD=$(jq -nc --arg sid "$STATION_ID" --arg mk "$_MARKER_R" '{
  crimeType: "theft",
  description: ("Duplicate noise report for UAT rejection path — marker \($mk)."),
  stationId: $sid,
  reporterInfo: { name: "UAT Dup", phone: "+251911000002" }
}')
REJ_REP=$(curl -sS --connect-timeout 5 --max-time 60 -X POST "$API_BASE/public/report" -H "Content-Type: application/json" -d "$REJ_PAYLOAD")
echo "$REJ_REP" | jq -e '.success == true' >/dev/null || fail "Second public report"
REJ_NUM=$(echo "$REJ_REP" | jq -r '.data.caseNumber')
REJ_LIST=$(curl -sS --connect-timeout 5 --max-time 60 "$API_BASE/cases?status=pending&limit=20" -H "Authorization: Bearer $TOKEN_CSO")
REJ_ID=$(echo "$REJ_LIST" | jq -r --arg n "$REJ_NUM" '[.data[] | select(.caseNumber == $n)][0]._id // empty')
[[ -n "$REJ_ID" ]] || fail "Reject case id not found"
REJ_ST=$(curl -sS --connect-timeout 5 --max-time 60 -X PUT "$API_BASE/cases/$REJ_ID/status" -H "Authorization: Bearer $TOKEN_CSO" -H "Content-Type: application/json" -d '{"status":"rejected","reason":"UAT duplicate"}')
echo "$REJ_ST" | jq -e '.success == true and .data.status == "rejected"' >/dev/null || fail "Reject path"
ok "Reject path (pending→rejected)"

# --- RBAC: officer cannot PUT case fields ---
HTTP_OFF_UPD=$(curl -sS --connect-timeout 5 --max-time 60 -o /tmp/uat_off_put.json -w "%{http_code}" -X PUT "$API_BASE/cases/$CASE_ID" -H "Authorization: Bearer $TOKEN_OFF" -H "Content-Type: application/json" -d '{"description":"should fail"}')
[[ "$HTTP_OFF_UPD" == "403" ]] || fail "Officer PUT case expected 403 got $HTTP_OFF_UPD $(cat /tmp/uat_off_put.json)"
ok "RBAC: officer blocked from PUT /cases/:id"

# --- RBAC: CSO cannot create evidence ---
HTTP_CSO_EV=$(curl -sS --connect-timeout 5 --max-time 60 -o /tmp/uat_cso_ev.json -w "%{http_code}" -X POST "$API_BASE/evidence" -H "Authorization: Bearer $TOKEN_CSO" \
  -F "caseId=$CASE_ID" -F "type=document" -F "description=should fail")
[[ "$HTTP_CSO_EV" == "403" ]] || fail "CSO evidence expected 403 got $HTTP_CSO_EV"
ok "RBAC: CSO blocked from POST /evidence"

# --- Scope: other-station CSO cannot read central case ---
HTTP_X=$(curl -sS --connect-timeout 5 --max-time 60 -o /tmp/uat_scope.json -w "%{http_code}" "$API_BASE/cases/$CASE_ID" -H "Authorization: Bearer $TOKEN_CSO_EAST")
[[ "$HTTP_X" == "403" ]] || fail "Cross-station GET case expected 403 got $HTTP_X $(cat /tmp/uat_scope.json)"
ok "Scope: foreign-station CSO blocked from GET /cases/:id"

ok "All UAT probe checks passed."
