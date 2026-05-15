# Case Workflow: Reporting to Closure

This document describes the end-to-end workflow in the system, from public reporting to final case closure.

## 1) Report Submission (Public Portal)

- Citizen submits report details (crime type, description, location, station, reporter info, optional files).
- Backend creates a new case and auto-generates an FIR number (example: `FIR-2026-0061`).
- Initial case status is `pending`.
- If reporter email is provided, a confirmation email is sent.

## 2) FIR Registration Decision

- Internal team (CSO/commander/admin) reviews pending reports.
- If accepted as official FIR:
  - `pending -> registered`
- If invalid/duplicate/unactionable:
  - `pending -> rejected`

## 3) Assignment

- Commander/admin assigns one or more officers/investigators.
- Assignment suggestions can be used to rank best candidates.
- Status changes:
  - `registered -> assigned`

## 4) Investigation

- Assigned team performs investigation work:
  - adds notes
  - collects and links evidence
  - links suspects/persons
  - updates case context
- Status changes:
  - `assigned -> investigating`

## 5) Review

- Case moves to supervisory/quality review.
- Status changes:
  - `investigating -> under_review`
- If more work is needed:
  - `under_review -> investigating`

## 6) Pending Closure

- If review passes, case is marked ready for closure:
  - `under_review -> pending_closure`

## 7) Final Closure

- Authorized role closes the case:
  - `pending_closure -> closed`
- Closed cases are included in closure metrics/reports.

## Allowed Status Transitions (System-Enforced)

- `pending -> registered`
- `pending -> rejected`
- `registered -> assigned`
- `assigned -> investigating`
- `investigating -> under_review`
- `under_review -> investigating`
- `under_review -> pending_closure`
- `pending_closure -> closed`

