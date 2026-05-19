# SafeNet UPIIS — Roles Quick Reference Guide

## 🔄 WORKFLOW UPDATE (April 30, 2026)

**Important Change**: The case assignment workflow has been updated to eliminate the admin bottleneck:

- **Before**: All cases → Admin (centralized) → Assignment
- **After**: Station cases → Station Commander → Assignment
- **Admin Role**: Strategic oversight + Exception handling

This distributed model scales better and eliminates the bottleneck. See `docs/workflows/UPDATED-WORKFLOW.md` for complete details.

---

## 🎯 Quick Role Overview

| Role | Badge Prefix | Primary Function | Access Level |
|------|--------------|------------------|--------------|
| **Public User** | N/A | Report crimes, view registries | Public Portal |
| **CSO** | CSO### | Review reports, create FIRs | Web Portal (Limited) |
| **Officer** | OFF### | Patrol, field work, evidence | Web + Mobile |
| **Investigator** | INV### | Case investigation, evidence | Web Portal |
| **Administrator** | ADM### | System management, assignments | Web Portal (Full) |
| **Commander** | CMD### | Strategic oversight, approvals | Web Portal (Complete) |

---

## 👤 Public User (Citizen)

### What They Do
Citizens who need to interact with police services

### Key Responsibilities
- Report crimes
- Track case status
- View public registries

### Access
- ✅ Public Portal (no login)
- ❌ Internal systems

### Typical Tasks
1. Submit crime report online
2. Check case status with case number
3. Search wanted persons
4. Search missing persons
5. View crime safety map

---

## 🎧 CSO (Customer Service Officer)

### What They Do
Front-line staff who process public reports and create official cases

### Key Responsibilities
- Review public crime reports
- Validate report information
- Create official FIRs
- **Forward cases to Station Commander** (UPDATED)

### Access
- ✅ Web Portal
- ✅ Dashboard
- ✅ Cases (view/create)
- ✅ Stations
- ✅ Criminal Records
- ✅ Persons
- ✅ Reports
- ✅ Hotspots
- ❌ User Management
- ❌ Audit Logs
- ❌ Case Assignment

### Typical Day
1. Log in to web portal
2. Review new public reports
3. Contact reporters for verification
4. Create official FIR with case number
5. Add initial evidence and notes
6. **Forward to Station Commander for assignment** (UPDATED)
7. Generate daily report

### Important Notes
- Can only see cases from their station
- Cannot assign cases to investigators
- Can add CSO-type notes only
- Must validate all public reports
- **Cases go to Station Commander, not Admin** (UPDATED)

---

## 👮 Police Officer

### What They Do
Field officers who patrol, respond to incidents, and collect evidence

### Key Responsibilities
- Patrol management
- Respond to alerts
- Collect field evidence
- Verify IDs
- Add field notes

### Access
- ✅ Web Portal (limited)
- ✅ Mobile App (primary)
- ✅ Cases (assigned only)
- ✅ Evidence
- ✅ Alerts
- ✅ Patrols
- ✅ Criminal Records
- ❌ Case Creation
- ❌ User Management
- ❌ Full Dashboard

### Typical Day
1. Start patrol shift (mobile app)
2. Receive real-time alert
3. Navigate to incident location
4. Collect evidence (photos/videos)
5. Verify suspect ID (National ID lookup)
6. Add field notes to case
7. End patrol shift

### Mobile App Features
- Patrol HUD
- GPS tracking
- Quick ID verification
- Evidence capture
- Alert notifications
- Offline mode

### Important Notes
- Can only view assigned cases
- Primary tool is mobile app
- Must log patrol start/end
- GPS route automatically tracked

---

## 🔍 Investigator

### What They Do
Detectives who investigate cases, gather evidence, and build case files

### Key Responsibilities
- Investigate assigned cases
- Manage evidence
- Link suspects
- Interview witnesses
- Update case status

### Access
- ✅ Web Portal
- ✅ Dashboard
- ✅ Cases (assigned + create)
- ✅ Evidence (full)
- ✅ Alerts
- ✅ Criminal Records
- ✅ Persons
- ❌ User Management
- ❌ Case Assignment
- ❌ Case Closure

### Typical Day
1. Review assigned cases
2. Analyze evidence
3. Search criminal database
4. Link suspects to case
5. Interview victims/witnesses
6. Add investigation notes
7. Update case status
8. Submit for review

### Case Status Flow
- Receive: `assigned`
- Work: `investigating`
- Submit: `under_review`
- Wait for commander approval

### Important Notes
- Can only work on assigned cases
- Cannot close cases (commander only)
- Must maintain evidence chain of custody
- Can create new cases if needed

---

## 👔 Administrator (STRATEGIC ROLE - Updated April 2026)

### What They Do
System managers who provide strategic oversight, handle exceptions, and manage system-wide operations

### Key Responsibilities
- **Monitor all stations** (strategic oversight)
- **Handle cross-station cases** (crimes spanning multiple jurisdictions)
- **Intervene when stations overwhelmed** (redistribute workload)
- Manage user accounts
- Generate system-wide reports
- Monitor system activity
- Handle exceptional cases

### Access
- ✅ **Full Web Portal Access**
- ✅ All Cases (all stations)
- ✅ All Evidence
- ✅ User Management
- ✅ Station Management
- ✅ Criminal Records
- ✅ Persons
- ✅ Reports
- ✅ Hotspots
- ✅ Audit Logs
- ✅ Can assign any case (but typically doesn't)

### Typical Day (UPDATED WORKFLOW)
1. **Monitor all stations via dashboard**
2. Review system-wide metrics
3. **Handle cross-station cases** (assign to multiple stations)
4. **Check for overwhelmed stations** (redistribute if needed)
5. Create/manage user accounts
6. Generate system-wide reports
7. Review evidence handling
8. Check audit logs
9. Handle exceptional/sensitive cases

### When Admin Assigns Cases (EXCEPTIONS ONLY)
- ✅ Cross-station coordination needed
- ✅ Station commander unavailable
- ✅ Station overwhelmed with cases
- ✅ High-profile/sensitive cases
- ✅ Emergency situations
- ❌ NOT routine station cases (commander handles)

### Key Powers
- **System Oversight**: Monitor all stations
- **User Management**: Create, edit, suspend, delete users
- **Station Management**: Create, edit stations
- **Exception Handling**: Assign cross-station or exceptional cases
- **Evidence Oversight**: Full chain of custody access
- **Reporting**: Generate all report types
- **Audit Access**: View all system activities

### Important Notes
- **Does NOT handle routine case assignments** (commanders do)
- Focuses on strategic oversight and exceptions
- Can intervene when needed
- Monitors system health
- Handles cross-station coordination

---

## ⭐ Commander (ENHANCED ROLE - Updated April 2026)

### What They Do
Station-level leadership providing case assignment, team management, and closure approvals

### Key Responsibilities
- **Assign cases within their station** (NEW PRIMARY DUTY)
- **Manage station team and workload**
- Approve case closures
- Broadcast station/city-wide alerts
- Monitor station performance
- Strategic oversight

### Access
- ✅ **Complete Station Access**
- ✅ Everything Admin can do for their station, PLUS:
- ✅ **Case assignment authority**
- ✅ City-wide alert broadcasting
- ✅ Case closure approval
- ✅ Station analytics
- ✅ Officer workload monitoring
- ✅ Performance metrics

### Typical Day (UPDATED WORKFLOW)
1. Review unassigned cases at station
2. **Check officer workload before assignment**
3. **Assign cases to available investigators**
4. Monitor case progress
5. Review investigation reports
6. Approve case closures
7. Broadcast alerts if needed
8. Analyze station performance
9. Review security audit logs

### Unique Powers
- **Case Assignment**: Assign cases within their station (NEW)
- **Workload Management**: View officer capacity and availability (NEW)
- **Alert Broadcasting**: Create station or city-wide emergency alerts
- **Case Closure**: Final approval authority
- **Station Analytics**: Performance metrics for their station
- **Team Oversight**: Monitor officer performance

### Assignment Process (NEW)
1. View unassigned cases: `GET /api/cases?stationId=<my_station>&status=registered`
2. Check officer workload: `GET /api/users/:id/workload`
3. Assign to best officer: `PUT /api/cases/:id/assign`
4. Officer receives notifications (Socket.io + SMS + Push)

### Assignment Considerations
- Officer current workload (avoid overload)
- Officer expertise (crime type match)
- Officer location (proximity to scene)
- Officer performance (closure rate)

### Important Notes
- **Can only assign cases within their station**
- Knows their team's strengths and availability
- Makes faster assignment decisions than centralized admin
- Responsible for station performance
- Final authority on case closures

---

## 📊 Role Capabilities Matrix

| Capability | Public | CSO | Officer | Investigator | Admin | Commander |
|------------|--------|-----|---------|--------------|-------|-----------|
| **Report Crime** | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **Create FIR** | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **View Cases** | Own | Station | Assigned | Assigned | All | Station/All |
| **Assign Cases** | ❌ | ❌ | ❌ | ❌ | Exceptions | **Station** |
| **Investigate** | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Close Cases** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Patrol** | ❌ | ❌ | ✅ | ❌ | ✅ | ✅ |
| **Collect Evidence** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Manage Users** | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Broadcast Alerts** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **View Audit Logs** | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Generate Reports** | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **View Hotspots** | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **Manage Stations** | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Criminal Records** | View | View/Edit | View | View/Edit | Full | Full |
| **Mobile App** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Check Workload** | ❌ | ❌ | ❌ | ❌ | ✅ | **✅** |

**Updated April 2026**: Commanders now handle station-level case assignments. Admins handle exceptions and strategic oversight.

---

## 🔄 Case Workflow by Role (UPDATED APRIL 2026)

```
1. CITIZEN (Public)
   └─> Submits crime report via public portal

2. CSO (Customer Service Officer)
   └─> Reviews report
   └─> Validates information
   └─> Creates official FIR
   └─> Forwards to Station Commander (UPDATED)

3. STATION COMMANDER (NEW PRIMARY ROLE)
   └─> Reviews FIR at their station
   └─> Checks officer workload
   └─> Assigns to available Investigator
   └─> Monitors progress

4. INVESTIGATOR
   └─> Receives assignment (Socket.io + SMS + Push)
   └─> Investigates case
   └─> Collects evidence
   └─> Links suspects
   └─> Submits for review

5. OFFICER (if needed)
   └─> Responds to alerts
   └─> Collects field evidence
   └─> Verifies IDs
   └─> Adds field notes

6. STATION COMMANDER
   └─> Reviews investigation
   └─> Approves closure
   └─> Case archived

7. ADMINISTRATOR (Strategic Oversight)
   └─> Monitors all stations
   └─> Handles cross-station cases
   └─> Intervenes if station overwhelmed
   └─> Manages system-wide operations
```

**Key Change**: Station Commanders handle routine assignments. Admins focus on strategic oversight and exceptions.

---

## 🎓 Training Recommendations

### For CSOs
- Report validation procedures
- FIR creation process
- Evidence documentation
- Communication with public

### For Officers
- Mobile app usage
- Evidence collection protocols
- ID verification procedures
- Patrol logging

### For Investigators
- Case management workflow
- Evidence chain of custody
- Suspect linking procedures
- Investigation documentation

### For Administrators
- User management
- Case assignment strategies
- Report generation
- System monitoring

### For Commanders
- Strategic dashboard usage
- Alert broadcasting protocols
- Case closure criteria
- Performance analysis

---

## 📞 Support & Resources

### Documentation
- Complete System Guide: `docs/guides/COMPLETE-SYSTEM-GUIDE.md`
- ML Service Role Guide: `docs/guides/ML-SERVICE-ROLE-GUIDE.md`
- API Documentation: `http://localhost:5000/api-docs`
- System Overview: `docs/00-System-Overview.md`

### Default Test Accounts
```
Commander:  CMD001 / password123
Admin:      ADM001 / password123
CSO:        CSO001 / password123
Investigator: INV001 / password123
Officer:    OFF001 / password123
```

### Access URLs
- Web Portal: http://localhost:5173
- Public Portal: http://localhost:5173/report
- API: http://localhost:5000
- ML Service: http://localhost:5001

---

## 🔐 Security Reminders

### All Roles
- ✅ Never share your badge number and password
- ✅ Log out when leaving workstation
- ✅ Report suspicious activity
- ✅ Follow data protection policies

### CSOs & Above
- ✅ Verify reporter identity before creating FIR
- ✅ Maintain confidentiality of case details
- ✅ Follow evidence handling procedures

### Administrators & Commanders
- ✅ Review audit logs regularly
- ✅ Monitor user activity
- ✅ Enforce security policies
- ✅ Manage user access appropriately

---

**Last Updated**: 2024  
**Version**: 1.0.0  
**System**: SafeNet Adama UPIIS
