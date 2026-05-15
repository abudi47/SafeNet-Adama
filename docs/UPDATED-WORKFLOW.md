# SafeNet UPIIS - Updated Workflow (Distributed Assignment Model)

## 🎯 Overview

This document describes the **updated workflow** that eliminates the admin bottleneck by distributing case assignment authority to Station Commanders.

---

## 📋 Complete Workflow: Crime Report to Case Closure

### Step-by-Step Process

```
┌─────────────────────────────────────────────────────────────────┐
│ PHASE 1: CRIME REPORT SUBMISSION                                │
└─────────────────────────────────────────────────────────────────┘

1. Public Citizen
   ↓
   Action: Submits crime report via public portal
   Data Captured:
   - Crime type, location, description
   - Optional: Reporter info (name, phone, email, national ID)
   - Timestamp, IP address
   
   Status: N/A → pending


┌─────────────────────────────────────────────────────────────────┐
│ PHASE 2: VERIFICATION & FIR CREATION                            │
└─────────────────────────────────────────────────────────────────┘

2. CSO (Customer Service Officer)
   ↓
   Action: Reviews and verifies report
   Tasks:
   - Contacts reporter (if info provided)
   - Verifies incident details
   - Checks for duplicates
   - Creates official FIR (First Information Report)
   
   FIR Number: Auto-generated (FIR-YYYY-####)
   Status: pending → registered
   
   Notification: Socket.io event to station commander


┌─────────────────────────────────────────────────────────────────┐
│ PHASE 3: CASE ASSIGNMENT (DISTRIBUTED MODEL)                    │
└─────────────────────────────────────────────────────────────────┘

3. Station Commander (NEW WORKFLOW)
   ↓
   Action: Assigns case to investigator
   
   Process:
   a) Views unassigned cases at their station
      GET /api/cases?stationId=<station>&status=registered
   
   b) Checks officer workload
      GET /api/users/:id/workload
      - Shows: active cases, closure rate, availability
   
   c) Assigns to best available investigator
      PUT /api/cases/:id/assign
      Body: { "assignedOfficerIds": ["investigator_id"] }
   
   Considerations:
   - Officer current workload (avoid overload)
   - Officer expertise (crime type match)
   - Officer location (proximity to crime scene)
   - Officer performance (closure rate)
   
   Status: registered → assigned
   
   Notifications:
   - Socket.io alert to assigned officer
   - SMS notification (if high priority)
   - Push notification (if configured)
   
   ┌─────────────────────────────────────────────┐
   │ Admin Role (Strategic Oversight)            │
   │                                             │
   │ - Monitors ALL stations via dashboard       │
   │ - Handles cross-station cases               │
   │ - Intervenes if station overwhelmed         │
   │ - Reviews performance metrics               │
   │ - Does NOT handle routine assignments       │
   └─────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│ PHASE 4: FIELD RESPONSE                                         │
└─────────────────────────────────────────────────────────────────┘

4. Police Officer
   ↓
   Action: Responds to case assignment
   
   Tasks:
   - Receives real-time alert (Socket.io + SMS/Push)
   - Reviews case details
   - Starts patrol (if needed)
   - Travels to crime scene
   
   Mobile App Features:
   - Case details view
   - GPS navigation to location
   - Evidence collection tools
   - Communication with team


┌─────────────────────────────────────────────────────────────────┐
│ PHASE 5: EVIDENCE COLLECTION                                    │
└─────────────────────────────────────────────────────────────────┘

5. Officer/Investigator
   ↓
   Action: Collects and documents evidence
   
   Process:
   a) Physical evidence collection
   b) Upload to system
      POST /api/evidence
      - Auto-generates QR code
      - Records GPS coordinates
      - Timestamps collection
   
   c) Chain of custody tracking
      - Officer who collected
      - Location collected
      - Time collected
      - Storage location
   
   Evidence Types:
   - Photos/videos
   - Documents
   - Physical items (logged)
   - Witness statements
   
   Status: assigned → investigating


┌─────────────────────────────────────────────────────────────────┐
│ PHASE 6: INVESTIGATION                                          │
└─────────────────────────────────────────────────────────────────┘

6. Lead Investigator
   ↓
   Action: Conducts investigation
   
   Tasks:
   a) Reviews all evidence
   b) Interviews persons of interest
      - Victims
      - Witnesses
      - Suspects
   
   c) Links suspects from criminal records database
      GET /api/criminal-records?nationalId=<id>
   
   d) Adds investigation notes
      POST /api/cases/:id/notes
   
   e) Updates case status
      Status: investigating → under_review
   
   f) Prepares investigation report
      - Summary of findings
      - Evidence analysis
      - Suspect identification
      - Recommended actions


┌─────────────────────────────────────────────────────────────────┐
│ PHASE 7: REVIEW & CLOSURE APPROVAL                              │
└─────────────────────────────────────────────────────────────────┘

7. Station Commander
   ↓
   Action: Reviews investigation and approves closure
   
   Process:
   a) Reviews investigation report
   b) Verifies evidence chain of custody
   c) Checks all procedures followed
   d) Makes closure decision
   
   PUT /api/cases/:id/status
   Body: { "status": "pending_closure" }
   
   Status: under_review → pending_closure → closed
   
   Audit Trail:
   - All actions logged (immutable)
   - Timestamps recorded
   - User IDs captured
   - Cannot be modified


┌─────────────────────────────────────────────────────────────────┐
│ PHASE 8: ARCHIVAL & ANALYTICS                                   │
└─────────────────────────────────────────────────────────────────┘

8. System (Automatic)
   ↓
   Action: Archives case and updates analytics
   
   Tasks:
   - Case marked as closed
   - Data fed to ML models
   - Statistics updated
   - Performance metrics calculated
   - Hotspot predictions refreshed
```

---

## 🔄 Workflow Comparison

### ❌ Old Workflow (Centralized - Bottleneck)

```
Public → CSO → Admin (BOTTLENECK) → Officer → Investigation → Commander → Closed
                 ↑
            All stations
            100+ cases/day
            8-16 hours/day
            IMPOSSIBLE!
```

### ✅ New Workflow (Distributed - Scalable)

```
Public → CSO → Station Commander → Officer → Investigation → Commander → Closed
                      ↓
                 10-20 cases/day
                 30-60 min/day
                 MANAGEABLE!

Admin → Monitors all stations + Handles exceptions
```

---

## 👥 Role Responsibilities (Updated)

### 1. Public Citizen
**Workflow Phase**: 1 (Report Submission)

**Actions**:
- Submit crime reports via public portal
- Track case status
- View wanted/missing persons

**Access**: Public portal only

---

### 2. CSO (Customer Service Officer)
**Workflow Phase**: 2 (Verification & FIR Creation)

**Actions**:
- Review incoming crime reports
- Contact reporters to verify details
- Check for duplicate reports
- Create official FIR with auto-generated number
- Forward to Station Commander

**Status Changes**: pending → registered

**Access**: Web portal (limited)

---

### 3. Station Commander (ENHANCED ROLE)
**Workflow Phases**: 3 (Assignment), 7 (Closure Approval)

**Actions**:
- **View unassigned cases** at their station
- **Check officer workload** before assignment
- **Assign cases** to available investigators
- Monitor case progress
- Review investigation reports
- **Approve case closure**
- Broadcast alerts to station officers
- Manage station performance

**Status Changes**: 
- registered → assigned (assignment)
- under_review → pending_closure → closed (closure)

**Key Features**:
- Can only assign cases within their station
- Has visibility into officer workload
- Makes assignment decisions based on:
  - Current workload
  - Officer expertise
  - Proximity to crime scene
  - Performance history

**Access**: Full web portal for station

---

### 4. Administrator (STRATEGIC ROLE)
**Workflow Phase**: 3 (Oversight & Exceptions)

**Actions**:
- **Monitor all stations** via dashboard
- View system-wide analytics
- **Handle cross-station cases** (crimes spanning multiple jurisdictions)
- **Intervene when station overwhelmed** (reassign cases)
- Manage user accounts and permissions
- Configure system settings
- Review audit logs
- Generate system-wide reports

**When Admin Assigns Cases**:
- Cross-station coordination needed
- Station commander unavailable
- Station overwhelmed with cases
- High-profile/sensitive cases
- Emergency situations

**Access**: Full system access

---

### 5. Investigator
**Workflow Phases**: 4-6 (Field Response, Evidence, Investigation)

**Actions**:
- Receive case assignments
- Respond to crime scenes
- Collect and upload evidence
- Interview persons of interest
- Link suspects from criminal database
- Add investigation notes
- Prepare investigation reports
- Update case status

**Status Changes**: assigned → investigating → under_review

**Access**: Web portal + Mobile app

---

### 6. Police Officer
**Workflow Phases**: 4-5 (Field Response, Evidence Collection)

**Actions**:
- Receive alerts and assignments
- Conduct patrols
- Respond to incidents
- Collect evidence
- Support investigations
- Verify IDs in field

**Access**: Limited web portal + Mobile app

---

## 📊 Workload Distribution

### Before (Centralized)

| Role | Cases/Day | Time/Case | Daily Time | Status |
|------|-----------|-----------|------------|--------|
| Admin | 100+ | 5-10 min | 8-16 hours | ❌ IMPOSSIBLE |

### After (Distributed)

| Role | Cases/Day | Time/Case | Daily Time | Status |
|------|-----------|-----------|------------|--------|
| Commander (Station 1) | 10-20 | 2-3 min | 30-60 min | ✅ MANAGEABLE |
| Commander (Station 2) | 10-20 | 2-3 min | 30-60 min | ✅ MANAGEABLE |
| Commander (Station 3) | 10-20 | 2-3 min | 30-60 min | ✅ MANAGEABLE |
| ... | ... | ... | ... | ... |
| Admin (All Stations) | 5-10 exceptions | 10-15 min | 1-2 hours | ✅ MANAGEABLE |

**Total System Capacity**: Scales with number of stations!

---

## 🔔 Notification Flow

### Case Assignment Notifications

```
Commander assigns case
    ↓
System triggers notifications:
    ├─ Socket.io → Real-time alert to officer (web/mobile)
    ├─ SMS → Text message (if high priority)
    └─ Push → Mobile notification (if configured)
    
Officer receives:
    - Case number
    - Crime type
    - Location
    - Priority level
    - Assignment timestamp
```

### Alert Escalation (Automatic)

```
High-priority alert created
    ↓
Officers notified
    ↓
15 minutes: No acknowledgment?
    ↓
Escalate to Station Commander
    ├─ Socket.io notification
    ├─ SMS notification
    └─ Push notification
    ↓
30 minutes: Still no acknowledgment?
    ↓
Escalate to All Commanders
    ↓
45 minutes: Still no acknowledgment?
    ↓
Escalate to Admins
```

---

## 🎯 Decision Matrix: Who Assigns What?

| Scenario | Assigned By | Reason |
|----------|-------------|--------|
| **Routine theft at Station A** | Station A Commander | Standard case within station |
| **Assault at Station B** | Station B Commander | Standard case within station |
| **Robbery spanning Stations A & B** | Admin | Cross-station coordination needed |
| **Station C overwhelmed (20+ pending)** | Admin | Redistribute to nearby stations |
| **High-profile political case** | Admin | Sensitive case requiring oversight |
| **Commander on leave** | Admin | Temporary coverage |
| **Emergency/terrorism** | Admin | System-wide coordination |

---

## 📈 Performance Metrics

### Commander Dashboard Shows:

```
Station Performance Overview
├─ Unassigned Cases: 5
├─ Active Cases: 45
├─ Cases Closed This Month: 38
├─ Average Assignment Time: 2.5 minutes
└─ Average Case Duration: 12.3 days

Officer Workload
├─ Officer A: 3 active cases (Available)
├─ Officer B: 7 active cases (Busy)
├─ Officer C: 2 active cases (Available)
└─ Officer D: 10 active cases (Overloaded - Do not assign)

Assignment Suggestions (Auto-generated)
├─ Case #123 → Officer A (Score: 85)
│   Reason: Low workload, expertise match (theft)
├─ Case #124 → Officer C (Score: 78)
│   Reason: Nearby location (2.5 km)
└─ Case #125 → Officer B (Score: 72)
    Reason: High closure rate (90%)
```

### Admin Dashboard Shows:

```
System-Wide Overview
├─ Total Stations: 12
├─ Total Active Cases: 340
├─ Cases Pending Assignment: 28
├─ Average Assignment Time: 3.2 minutes
└─ Cases Closed This Month: 456

Station Performance
├─ Station A: 45 cases (Normal)
├─ Station B: 38 cases (Normal)
├─ Station C: 62 cases (High - Monitor)
└─ Station D: 18 cases (Low)

Alerts & Exceptions
├─ Station C: High case volume (consider redistribution)
├─ Commander E: On leave (admin coverage active)
└─ Cross-station case #789: Requires coordination
```

---

## 🔧 API Endpoints for Workflow

### For Station Commanders

```bash
# View unassigned cases at my station
GET /api/cases?stationId=<my_station>&status=registered

# Check officer workload
GET /api/users/:officerId/workload

# Assign case
PUT /api/cases/:caseId/assign
Body: { "assignedOfficerIds": ["officer_id"] }

# Approve closure
PUT /api/cases/:caseId/status
Body: { "status": "closed" }
```

### For Admins

```bash
# View all unassigned cases (all stations)
GET /api/cases?status=registered

# View station performance
GET /api/reports/dashboard

# Assign cross-station case
PUT /api/cases/:caseId/assign
Body: { "assignedOfficerIds": ["officer1", "officer2"] }

# Reassign overwhelmed station's cases
PUT /api/cases/:caseId/reassign
Body: { "newStationId": "station_id", "assignedOfficerIds": [...] }
```

---

## ✅ Benefits of New Workflow

### 1. Eliminates Bottleneck
- No single point of failure
- Workload distributed across commanders
- System scales with number of stations

### 2. Faster Response Times
- Commanders know their team
- Immediate assignment decisions
- No waiting for admin availability

### 3. Better Assignment Quality
- Commanders understand local context
- Know officer strengths and availability
- Can make informed decisions quickly

### 4. Improved Accountability
- Clear ownership at station level
- Commander responsible for station performance
- Admin focuses on strategic oversight

### 5. Scalability
- Adding new stations doesn't overload admin
- Each station operates independently
- System capacity grows linearly

---

## 🚀 Implementation Status

### ✅ Already Implemented
- [x] Commander authorization for case assignment
- [x] Station-scoped case filtering
- [x] Workload tracking endpoint
- [x] Role-based access control
- [x] Audit logging for all actions

### ⏳ Recommended Enhancements
- [ ] Commander dashboard with unassigned cases view
- [ ] Officer workload indicators in UI
- [ ] Auto-suggestion system for assignments
- [ ] Station performance analytics
- [ ] Cross-station case coordination tools

---

## 📚 Related Documentation

- **Full Analysis**: `docs/CASE-ASSIGNMENT-OPTIMIZATION.md`
- **Quick Summary**: `docs/ADMIN-BOTTLENECK-SOLUTION.md`
- **System Overview**: `docs/00-System-Overview.md`
- **Roles Reference**: `docs/ROLES-QUICK-REFERENCE.md`

---

**Document Version**: 1.0  
**Date**: April 30, 2026  
**Status**: Active Workflow
